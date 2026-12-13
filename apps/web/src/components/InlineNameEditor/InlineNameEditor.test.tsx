import { ERROR_CODE, displayNameSchema } from '@strainer/shared';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/client';

import { InlineNameEditor } from './InlineNameEditor';

function setup({
  onSave = vi.fn<(name: string) => Promise<void>>().mockResolvedValue(),
  isActionsHidden = false,
} = {}) {
  render(
    <InlineNameEditor
      name="Alice"
      label="Name"
      editLabel="Edit name"
      schema={displayNameSchema}
      maxLength={100}
      savedMessage="Name saved."
      onSave={onSave}
      isActionsHidden={isActionsHidden}
      actions={<button type="button">Delete Alice</button>}
    />,
  );
  return {
    user: userEvent.setup(),
    onSave,
    edit: screen.getByRole('button', { name: 'Edit name' }),
  };
}

// Looked up on every use, so each assertion sees the current state of the controls.
const field = () => screen.getByRole('textbox', { name: 'Name' });
const save = () => screen.getByRole('button', { name: 'Save' });
const cancel = () => screen.getByRole('button', { name: 'Cancel' });

// Closed parts stay mounted for their animations; `inert` keeps them out of reach.
function isInert(element: HTMLElement) {
  return element.closest('[inert]') !== null;
}

describe('InlineNameEditor', () => {
  it('shows the name with its buttons and a collapsed form', () => {
    const { edit } = setup();

    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(isInert(edit)).toBe(false);
    expect(isInert(screen.getByRole('button', { name: 'Delete Alice' }))).toBe(false);
    expect(isInert(field())).toBe(true);
    expect(isInert(save())).toBe(true);
  });

  it('opens the form focused on the field and hides all buttons in the row', async () => {
    const { user, edit } = setup();

    await user.click(edit);

    expect(isInert(field())).toBe(false);
    expect(field()).toHaveFocus();
    expect(field()).toHaveValue('Alice');
    expect(isInert(edit)).toBe(true);
    expect(isInert(screen.getByRole('button', { name: 'Delete Alice' }))).toBe(true);
  });

  it('hides the buttons when the parent asks', () => {
    const { edit } = setup({ isActionsHidden: true });

    expect(isInert(edit)).toBe(true);
  });

  it('enables Save only for a changed, valid name', async () => {
    const { user, edit } = setup();
    await user.click(edit);

    expect(save()).toBeDisabled();
    expect(cancel()).toBeEnabled();

    await user.type(field(), '  ');
    expect(save()).toBeDisabled();

    await user.clear(field());
    expect(save()).toBeDisabled();
    expect(field()).toHaveAccessibleDescription('Name is required');

    await user.type(field(), 'Alicia');
    expect(save()).toBeEnabled();
  });

  it('cancels with the button or Escape and starts over next time', async () => {
    const { user, edit, onSave } = setup();

    await user.click(edit);
    await user.type(field(), 'x');
    await user.click(cancel());

    expect(isInert(field())).toBe(true);
    expect(edit).toHaveFocus();

    await user.click(edit);
    expect(field()).toHaveValue('Alice');

    await user.keyboard('{Escape}');
    expect(isInert(field())).toBe(true);
    expect(onSave).not.toHaveBeenCalled();
  });

  it('saves the trimmed name, shows it and collapses', async () => {
    const { user, edit, onSave } = setup();

    await user.click(edit);
    await user.clear(field());
    await user.type(field(), '  Alicia {Enter}');

    expect(onSave).toHaveBeenCalledWith('Alicia');
    expect(await screen.findByRole('status')).toHaveTextContent('Name saved.');
    expect(screen.getByText('Alicia')).toBeInTheDocument();
    expect(isInert(field())).toBe(true);
    expect(edit).toHaveFocus();
  });

  it('keeps the form open with a generic message when saving fails', async () => {
    const onSave = vi
      .fn<(name: string) => Promise<void>>()
      .mockRejectedValue(new ApiError(500, ERROR_CODE.InternalError, 'Internal server error'));
    const { user, edit } = setup({ onSave });

    await user.click(edit);
    await user.type(field(), 'a');
    await user.click(save());

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Something went wrong. Please try again.',
    );
    expect(isInert(field())).toBe(false);
    expect(screen.getByText('Alice')).toBeInTheDocument();
  });
});
