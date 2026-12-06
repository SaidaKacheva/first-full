import type { PasskeySummary } from '@strainer/shared';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type * as AuthModule from '@/lib/api/auth';
import { AuthError, passkeyApi } from '@/lib/api/auth';
import { NetworkError } from '@/lib/api/client';
import { usePasskeySupport } from '@/lib/platform/passkey';

import { PasskeyList } from './PasskeyList';

vi.mock('@/lib/api/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof AuthModule>();
  return {
    ...actual,
    passkeyApi: { list: vi.fn(), add: vi.fn(), rename: vi.fn(), remove: vi.fn() },
  };
});
vi.mock('@/lib/platform/passkey', () => ({ usePasskeySupport: vi.fn() }));

const LAPTOP: PasskeySummary = {
  id: 'passkey-1',
  name: 'Laptop',
  createdAt: '2026-12-01T10:00:00.000Z',
  backedUp: true,
};

describe('PasskeyList', () => {
  beforeEach(() => {
    vi.mocked(usePasskeySupport).mockReturnValue(true);
    vi.mocked(passkeyApi.list).mockResolvedValue([LAPTOP]);
    vi.mocked(passkeyApi.add).mockResolvedValue();
    vi.mocked(passkeyApi.rename).mockResolvedValue();
    vi.mocked(passkeyApi.remove).mockResolvedValue();
  });

  it('lists the passkeys', async () => {
    render(<PasskeyList />);

    const list = await screen.findByRole('list', { name: 'Your passkeys' });
    expect(within(list).getByText('Laptop')).toBeVisible();
    expect(within(list).getByText('Added Dec 1, 2026 · Synced across your devices')).toBeVisible();
  });

  it('shows the empty state', async () => {
    vi.mocked(passkeyApi.list).mockResolvedValue([]);
    render(<PasskeyList />);

    expect(await screen.findByText('You have no passkeys yet.')).toBeVisible();
  });

  it('reports a load failure and retries', async () => {
    vi.mocked(passkeyApi.list).mockRejectedValueOnce(new NetworkError());
    const user = userEvent.setup();
    render(<PasskeyList />);

    expect(await screen.findByRole('alert')).toHaveTextContent(/no connection/i);
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Laptop')).toBeVisible();
  });

  it('adds a passkey and reloads the list', async () => {
    const user = userEvent.setup();
    render(<PasskeyList />);

    await user.click(await screen.findByRole('button', { name: 'Add a passkey' }));

    expect(passkeyApi.add).toHaveBeenCalled();
    expect(passkeyApi.list).toHaveBeenCalledTimes(2);
  });

  it('explains why adding failed', async () => {
    vi.mocked(passkeyApi.add).mockRejectedValue(
      new AuthError(403, 'SESSION_NOT_FRESH', 'Session is not fresh'),
    );
    const user = userEvent.setup();
    render(<PasskeyList />);

    await user.click(await screen.findByRole('button', { name: 'Add a passkey' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/sign in again/);
  });

  it('hides the add button on devices without passkey support', async () => {
    vi.mocked(usePasskeySupport).mockReturnValue(false);
    render(<PasskeyList />);

    expect(await screen.findByText(/not supported on this device/)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Add a passkey' })).not.toBeInTheDocument();
  });

  it('renames a passkey in place after validating the name', async () => {
    const user = userEvent.setup();
    render(<PasskeyList />);

    await user.click(await screen.findByRole('button', { name: 'Rename Laptop' }));
    const name = screen.getByRole('textbox', { name: 'Passkey name' });
    await user.clear(name);

    expect(name).toHaveAccessibleDescription('Name is required');
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();

    await user.type(name, '  Work laptop ');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(passkeyApi.rename).toHaveBeenCalledWith('passkey-1', 'Work laptop');
    expect(await screen.findByText('Work laptop')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Rename Work laptop' })).toBeInTheDocument();
  });

  it('deletes a passkey only after confirmation', async () => {
    const user = userEvent.setup();
    render(<PasskeyList />);

    await user.click(await screen.findByRole('button', { name: 'Delete Laptop' }));
    expect(screen.getByText(/Delete this passkey\?/)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Delete' })).toHaveFocus();
    expect(passkeyApi.remove).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Delete' }));

    expect(passkeyApi.remove).toHaveBeenCalledWith('passkey-1');
    expect(await screen.findByText('You have no passkeys yet.')).toBeVisible();
  });

  it('cancels a deletion with the button or Escape', async () => {
    const user = userEvent.setup();
    render(<PasskeyList />);
    const deleteIcon = await screen.findByRole('button', { name: 'Delete Laptop' });

    await user.click(deleteIcon);
    const confirmation = screen.getByRole('group', { name: /Delete this passkey\?/ });
    await user.click(within(confirmation).getByRole('button', { name: 'Cancel' }));
    expect(deleteIcon).toHaveFocus();

    await user.click(deleteIcon);
    await user.keyboard('{Escape}');
    expect(deleteIcon).toHaveFocus();
    expect(passkeyApi.remove).not.toHaveBeenCalled();
  });
});
