import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { profileApi } from '@/lib/api/profile';

import { ProfileForm } from './ProfileForm';

const router = vi.hoisted(() => ({ refresh: vi.fn() }));

vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('@/lib/api/profile', () => ({ profileApi: { update: vi.fn() } }));

// Editing itself is covered by InlineNameEditor's tests; this checks what the profile adds to it.
describe('ProfileForm', () => {
  it('shows the name under its heading', () => {
    render(<ProfileForm displayName="Alice" />);

    expect(screen.getByRole('region', { name: 'Name' })).toHaveTextContent('Alice');
  });

  it('saves the display name and refreshes server components', async () => {
    vi.mocked(profileApi.update).mockResolvedValue({
      id: '7f1c1a52-3a3c-4b8e-9a43-1f1f0b7f3a11',
      email: 'alice@example.com',
      displayName: 'Alicia',
      role: 'user',
      emailVerified: false,
    });
    const user = userEvent.setup();
    render(<ProfileForm displayName="Alice" />);

    await user.click(screen.getByRole('button', { name: 'Edit name' }));
    const field = screen.getByRole('textbox', { name: 'Name' });
    await user.clear(field);
    await user.type(field, 'Alicia{Enter}');

    expect(profileApi.update).toHaveBeenCalledWith({ displayName: 'Alicia' });
    expect(await screen.findByRole('status')).toHaveTextContent('Name saved.');
    expect(router.refresh).toHaveBeenCalled();
  });
});
