import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Expander } from './Expander';

// Visibility is CSS, which jsdom does not apply; `inert` is what keeps closed content out of reach.
function isInert(element: HTMLElement) {
  return element.closest('[inert]') !== null;
}

describe('Expander', () => {
  it('keeps closed content mounted but out of reach', () => {
    render(
      <Expander isOpen={false}>
        <button type="button">Save</button>
      </Expander>,
    );

    expect(isInert(screen.getByRole('button', { name: 'Save' }))).toBe(true);
  });

  it('makes open content reachable', () => {
    render(
      <Expander isOpen>
        <button type="button">Save</button>
      </Expander>,
    );

    expect(isInert(screen.getByRole('button', { name: 'Save' }))).toBe(false);
  });
});
