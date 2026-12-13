import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { SelectField } from './SelectField';

const OPTIONS = [
  { value: 'info', label: 'Info' },
  { value: 'tip', label: 'Tip' },
] as const;

describe('SelectField', () => {
  it('shows the value and reports the chosen option', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <SelectField label="Kind" name="kind" value="info" options={OPTIONS} onChange={onChange} />,
    );

    const select = screen.getByRole('combobox', { name: 'Kind' });
    expect(select).toHaveValue('info');

    await user.selectOptions(select, 'Tip');

    expect(onChange).toHaveBeenCalledWith('tip');
  });
});
