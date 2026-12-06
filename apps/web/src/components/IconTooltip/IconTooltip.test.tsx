import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { IconTooltip } from './IconTooltip';

function setup() {
  render(
    <>
      <IconTooltip icon={<svg aria-hidden="true" />} label="Confirmed" />
      <p>Outside</p>
    </>,
  );
  return {
    user: userEvent.setup(),
    button: screen.getByRole('button', { name: 'Confirmed' }),
    // Hidden from screen readers (the button's name says the same), so found by its text.
    tooltip: screen.getByText('Confirmed'),
  };
}

// Open/closed is a class on the root; hover and focus are pure CSS, which jsdom does not apply.
const isOpen = (tooltip: HTMLElement) => (tooltip.parentElement?.className ?? '').includes('open');

describe('IconTooltip', () => {
  it('names the icon with the tooltip text and starts closed', () => {
    const { button, tooltip } = setup();

    expect(button).toHaveAccessibleName('Confirmed');
    expect(tooltip).toHaveAttribute('aria-hidden', 'true');
    expect(isOpen(tooltip)).toBe(false);
  });

  it('opens on tap and closes on a second tap', async () => {
    const { user, button, tooltip } = setup();

    await user.click(button);
    expect(isOpen(tooltip)).toBe(true);

    await user.click(button);
    expect(isOpen(tooltip)).toBe(false);
  });

  it('closes on a tap outside and on Escape', async () => {
    const { user, button, tooltip } = setup();

    await user.click(button);
    await user.click(screen.getByText('Outside'));
    expect(isOpen(tooltip)).toBe(false);

    await user.click(button);
    await user.keyboard('{Escape}');
    expect(isOpen(tooltip)).toBe(false);
  });
});
