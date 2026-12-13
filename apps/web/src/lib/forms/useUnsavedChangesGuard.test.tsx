import { act, render, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useUnsavedChangesGuard } from './useUnsavedChangesGuard';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

function Page({ isDirty }: { isDirty: boolean }) {
  const { isLeaveDialogOpen, confirmLeave, cancelLeave } = useUnsavedChangesGuard(isDirty);
  return (
    <div>
      <a href="/profile">Profile</a>
      <a href="https://example.com/">External</a>
      {/* Any named target opens elsewhere; _blank itself is banned by lint. */}
      <a href="/profile" target="preview">
        New tab
      </a>
      {isLeaveDialogOpen && (
        <div role="dialog" aria-label="Discard changes?">
          <button type="button" onClick={confirmLeave}>
            Discard
          </button>
          <button type="button" onClick={cancelLeave}>
            Keep editing
          </button>
        </div>
      )}
    </div>
  );
}

// jsdom does not navigate; this records whether a click was allowed to reach the link.
function wasNavigationPrevented(link: HTMLElement, init: MouseEventInit = {}): boolean {
  const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...init });
  act(() => {
    link.dispatchEvent(event);
  });
  return event.defaultPrevented;
}

describe('useUnsavedChangesGuard', () => {
  beforeEach(() => {
    push.mockReset();
  });

  it('lets links through while the form is clean', () => {
    render(<Page isDirty={false} />);

    expect(wasNavigationPrevented(screen.getByRole('link', { name: 'Profile' }))).toBe(false);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('asks before following an in-app link and leaves on confirm', async () => {
    const user = userEvent.setup();
    render(<Page isDirty />);

    expect(wasNavigationPrevented(screen.getByRole('link', { name: 'Profile' }))).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Discard' }));

    expect(push).toHaveBeenCalledWith('/profile');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('stays on the page when the user keeps editing', async () => {
    const user = userEvent.setup();
    render(<Page isDirty />);

    wasNavigationPrevented(screen.getByRole('link', { name: 'Profile' }));
    await user.click(screen.getByRole('button', { name: 'Keep editing' }));

    expect(push).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('ignores external links, new-tab links and modified clicks', () => {
    render(<Page isDirty />);

    expect(wasNavigationPrevented(screen.getByRole('link', { name: 'External' }))).toBe(false);
    expect(wasNavigationPrevented(screen.getByRole('link', { name: 'New tab' }))).toBe(false);
    expect(
      wasNavigationPrevented(screen.getByRole('link', { name: 'Profile' }), { metaKey: true }),
    ).toBe(false);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('asks the browser to confirm closing the tab only while dirty', () => {
    const { rerender } = renderHook(({ isDirty }) => useUnsavedChangesGuard(isDirty), {
      initialProps: { isDirty: true },
    });

    const dirtyUnload = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(dirtyUnload);
    expect(dirtyUnload.defaultPrevented).toBe(true);

    rerender({ isDirty: false });
    const cleanUnload = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(cleanUnload);
    expect(cleanUnload.defaultPrevented).toBe(false);
  });
});
