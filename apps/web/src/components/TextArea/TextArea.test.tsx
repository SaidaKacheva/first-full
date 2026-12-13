import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';

import { TextArea } from './TextArea';

function ControlledTextArea(props: { error?: string; hint?: string }) {
  const [value, setValue] = useState('');
  return (
    <TextArea
      label="Description"
      name="description"
      value={value}
      onChange={(event) => setValue(event.target.value)}
      {...props}
    />
  );
}

describe('TextArea', () => {
  it('is labelled and keeps line breaks', async () => {
    const user = userEvent.setup();
    render(<ControlledTextArea />);

    const textarea = screen.getByRole('textbox', { name: 'Description' });
    await user.type(textarea, 'First line{Enter}Second line');

    expect(textarea).toHaveValue('First line\nSecond line');
  });

  it('describes the field with its hint and error', () => {
    render(<ControlledTextArea hint="Optional" error="Too long" />);

    const textarea = screen.getByRole('textbox', { name: 'Description' });
    expect(textarea).toHaveAccessibleDescription('Optional Too long');
    expect(textarea).toBeInvalid();
  });
});
