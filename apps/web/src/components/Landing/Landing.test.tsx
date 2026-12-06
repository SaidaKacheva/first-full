import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Landing } from './Landing';

describe('Landing', () => {
  it('is the page main landmark', () => {
    render(<Landing />);

    expect(screen.getByRole('main')).toBeInTheDocument();
  });

  it('has a single h1 with the welcome text', () => {
    render(<Landing />);

    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent("Welcome! We're glad you're here");
  });

  it('names each block by its heading', () => {
    render(<Landing />);

    expect(
      screen.getByRole('region', { name: "Welcome! We're glad you're here" }),
    ).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'See how it works' })).toContainElement(
      screen.getByRole('heading', { level: 2, name: 'See how it works' }),
    );
  });
});
