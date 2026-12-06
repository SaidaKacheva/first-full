import { ERROR_CODE } from '@strainer/shared';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/client';
import { profileApi } from '@/lib/api/profile';

import { ProfileForm } from './ProfileForm';

const router = vi.hoisted(() => ({ refresh: vi.fn() }));

vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('@/lib/api/profile', () => ({ profileApi: { update: vi.fn() } }));

const PROFILE = {
  id: '7f1c1a52-3a3c-4b8e-9a43-1f1f0b7f3a11',
  email: 'alice@example.com',
  displayName: 'Alicia',
  role: 'user' as const,
  emailVerified: false,
};

function setup() {
  render(<ProfileForm displayName="Alice" />);
  return {
    user: userEvent.setup(),
    name: screen.getByLabelText('Name'),
    save: screen.getByRole('button', { name: 'Save' }),
  };
}

describe('ProfileForm', () => {
  it('starts with the current name', () => {
    const { name } = setup();

    expect(name).toHaveValue('Alice');
  });

  it('saves the new name and refreshes server components', async () => {
    vi.mocked(profileApi.update).mockResolvedValue(PROFILE);
    const { user, name, save } = setup();

    await user.clear(name);
    await user.type(name, 'Alicia');
    await user.click(save);

    expect(profileApi.update).toHaveBeenCalledWith({ displayName: 'Alicia' });
    expect(await screen.findByRole('status')).toHaveTextContent('Changes saved.');
    expect(router.refresh).toHaveBeenCalled();
  });

  it('does not save an empty name', async () => {
    const { user, name, save } = setup();

    await user.clear(name);
    await user.click(save);

    expect(name).toHaveAccessibleDescription('Name is required');
    expect(profileApi.update).not.toHaveBeenCalled();
  });

  it('shows a generic message instead of the raw server error', async () => {
    vi.mocked(profileApi.update).mockRejectedValue(
      new ApiError(500, ERROR_CODE.InternalError, 'Internal server error'),
    );
    const { user, save } = setup();

    await user.click(save);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Something went wrong. Please try again.',
    );
  });
});
