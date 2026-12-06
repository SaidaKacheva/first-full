import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { FORM_MESSAGE_TONE, FormMessage } from './FormMessage';

describe('FormMessage', () => {
  it('shows nothing without a message', () => {
    render(<FormMessage message={null} />);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('announces an error', () => {
    render(<FormMessage message="Something went wrong." />);

    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong.');
  });

  it('announces a success politely', () => {
    render(<FormMessage message="Changes saved." tone={FORM_MESSAGE_TONE.Success} />);

    expect(screen.getByRole('status')).toHaveTextContent('Changes saved.');
  });
});
