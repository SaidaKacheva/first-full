import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type * as AuthModule from '@/lib/api/auth';
import { authApi } from '@/lib/api/auth';
import { NetworkError } from '@/lib/api/client';

import { UserMenu } from './UserMenu';

const navigation = vi.hoisted(() => ({
  router: { replace: vi.fn(), refresh: vi.fn() },
  pathname: '/',
}));

vi.mock('next/navigation', () => ({
  useRouter: () => navigation.router,
  usePathname: () => navigation.pathname,
}));
vi.mock('@/lib/api/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof AuthModule>();
  return { ...actual, authApi: { signOut: vi.fn() } };
});

function setup() {
  const view = render(
    <>
      <UserMenu displayName="Alice" />
      <p>Outside</p>
    </>,
  );
  const trigger = screen.getByRole('button', { name: 'Alice' });
  return { user: userEvent.setup(), trigger, rerender: view.rerender };
}

describe('UserMenu', () => {
  beforeEach(() => {
    navigation.pathname = '/';
    vi.mocked(authApi.signOut).mockResolvedValue();
  });

  it('starts closed', () => {
    const { trigger } = setup();

    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('link', { name: 'Profile' })).not.toBeInTheDocument();
  });

  it('opens with the account actions and closes on a second press', async () => {
    const { user, trigger } = setup();

    await user.click(trigger);

    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: 'Profile' })).toHaveAttribute('href', '/profile');
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument();

    await user.click(trigger);

    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes on Escape and returns focus to the trigger', async () => {
    const { user, trigger } = setup();

    await user.click(trigger);
    await user.tab();
    expect(screen.getByRole('link', { name: 'Profile' })).toHaveFocus();
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('link', { name: 'Profile' })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('closes on a press outside the menu', async () => {
    const { user, trigger } = setup();

    await user.click(trigger);
    await user.click(screen.getByText('Outside'));

    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes after picking Profile', async () => {
    const { user, trigger } = setup();

    await user.click(trigger);
    await user.click(screen.getByRole('link', { name: 'Profile' }));

    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes when the page changes', async () => {
    const { user, trigger, rerender } = setup();

    await user.click(trigger);
    navigation.pathname = '/profile';
    rerender(<UserMenu displayName="Alice" />);

    expect(screen.getByRole('button', { name: 'Alice' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('signs out and sends the visitor to sign in', async () => {
    const { user, trigger } = setup();

    await user.click(trigger);
    await user.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(authApi.signOut).toHaveBeenCalled();
    expect(navigation.router.replace).toHaveBeenCalledWith('/sign-in');
    expect(navigation.router.refresh).toHaveBeenCalled();
  });

  it('keeps the menu open with an error when signing out fails', async () => {
    vi.mocked(authApi.signOut).mockRejectedValue(new NetworkError());
    const { user, trigger } = setup();

    await user.click(trigger);
    await user.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/no connection/i);
    expect(navigation.router.replace).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeEnabled();
  });
});
