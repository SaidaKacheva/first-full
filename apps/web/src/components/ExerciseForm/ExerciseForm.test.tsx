import type { Exercise, ExerciseContent } from '@strainer/shared';
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ExerciseForm, type AfterSave } from './ExerciseForm';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

const A = '7f1c1a52-3a3c-4b8e-9a43-1f1f0b7f3a11';
const B = '2b8e3c1d-4f5a-4e6b-8c7d-9e0f1a2b3c4d';

const meta = {
  id: '00000000-0000-4000-8000-000000000001',
  lessonId: '00000000-0000-4000-8000-000000000002',
  position: 1,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
};

const options = [
  { id: A, text: 'Hola' },
  { id: B, text: 'Adiós' },
];

function renderForm(content: ExerciseContent) {
  const exercise: Exercise = { ...meta, ...content };
  const onSubmit = vi.fn((saved: ExerciseContent) =>
    Promise.resolve<Exercise>({ ...meta, ...saved }),
  );
  const onSaved = vi.fn<(afterSave: AfterSave) => void>();
  render(<ExerciseForm exercise={exercise} onSubmit={onSubmit} onSaved={onSaved} />);
  return { onSubmit, onSaved, user: userEvent.setup() };
}

describe('ExerciseForm', () => {
  it('reports which save button was used, and treats Enter as Save', async () => {
    const { onSaved, user } = renderForm({
      type: 'text_answer',
      payload: { question: 'Hello?', acceptedAnswers: ['Hola'] },
    });

    await user.click(screen.getByRole('button', { name: 'Save and create next' }));
    await waitFor(() => expect(onSaved).toHaveBeenLastCalledWith('create_next'));

    await user.type(screen.getByRole('textbox', { name: 'Answer 1' }), '{Enter}');
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(2));
    expect(onSaved).toHaveBeenLastCalledWith('back_to_list');
  });

  it('saves a single choice with the newly marked correct option', async () => {
    const { onSubmit, onSaved, user } = renderForm({
      type: 'single_choice',
      payload: { question: 'Hello?', options, correctOptionId: A },
    });

    await user.click(screen.getByRole('radio', { name: 'Option 2 is correct' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit).toHaveBeenCalledWith({
      type: 'single_choice',
      payload: { question: 'Hello?', options, correctOptionId: B },
    });
    expect(await screen.findByText('Exercise saved.')).toBeInTheDocument();
    expect(onSaved).toHaveBeenCalledWith('back_to_list');
  });

  it('adds and deletes options, keeping at least two', async () => {
    const { user } = renderForm({
      type: 'multiple_choice',
      payload: { question: 'Hello?', options, correctOptionIds: [A] },
    });

    expect(screen.getByRole('button', { name: 'Delete Option 1' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Add option' }));

    expect(screen.getByRole('textbox', { name: 'Option 3' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Delete Option 1' }));
    expect(screen.getAllByRole('checkbox', { name: /is correct/ })).toHaveLength(2);
  });

  it('does not save without a correct option and says why', async () => {
    const { onSubmit, user } = renderForm({
      type: 'multiple_choice',
      payload: { question: 'Hello?', options, correctOptionIds: [A] },
    });

    await user.click(screen.getByRole('checkbox', { name: 'Option 1 is correct' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Mark at least one correct option')).toBeInTheDocument();
    expect(screen.getByText('Fix the highlighted fields to save.')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Option 1 is correct' })).toHaveFocus();
  });

  it('edits the accepted answers of a typed answer', async () => {
    const { onSubmit, user } = renderForm({
      type: 'text_answer',
      payload: { question: 'Hello?', acceptedAnswers: ['Hola'] },
    });

    expect(screen.getByRole('button', { name: 'Delete answer 1' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Add answer' }));
    await user.type(screen.getByRole('textbox', { name: 'Answer 2' }), 'Buenas');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit).toHaveBeenCalledWith({
      type: 'text_answer',
      payload: { question: 'Hello?', acceptedAnswers: ['Hola', 'Buenas'] },
    });
  });

  it('shows an empty answer next to its field', async () => {
    const { onSubmit, user } = renderForm({
      type: 'text_answer',
      payload: { question: 'Hello?', acceptedAnswers: ['Hola'] },
    });

    await user.clear(screen.getByRole('textbox', { name: 'Answer 1' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit).not.toHaveBeenCalled();
    const answer = screen.getByRole('textbox', { name: 'Answer 1' });
    expect(answer).toHaveAttribute('aria-invalid', 'true');
    expect(answer).toHaveAccessibleDescription(/Answer is required/);
  });

  it('makes gaps with the buttons and lists them', async () => {
    const { onSubmit, user } = renderForm({
      type: 'fill_in_blanks',
      payload: {
        segments: [
          { kind: 'text', value: 'I have a ' },
          { kind: 'gap', id: 'g1', mode: 'input', acceptedAnswers: ['cat'] },
        ],
      },
    });
    const text = screen.getByRole('textbox', { name: 'Text' });
    expect(text).toHaveValue('I have a [cat]');

    await user.click(text);
    await user.keyboard('{End} She is here.');
    const value = (text as HTMLTextAreaElement).value;
    (text as HTMLTextAreaElement).setSelectionRange(value.indexOf('is '), value.indexOf('is ') + 2);
    await user.click(screen.getByRole('button', { name: 'Choice gap' }));
    await user.keyboard('are');

    expect(text).toHaveValue('I have a [cat] She {*is|are} here.');
    const gaps = within(screen.getByRole('region', { name: 'Gaps' })).getAllByRole('listitem');
    expect(gaps.map((gap) => gap.textContent)).toEqual(['Typed: cat', 'Choice: is ✓ · are']);

    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenCalledWith({
      type: 'fill_in_blanks',
      payload: {
        segments: [
          { kind: 'text', value: 'I have a ' },
          { kind: 'gap', id: 'g1', mode: 'input', acceptedAnswers: ['cat'] },
          { kind: 'text', value: ' She ' },
          { kind: 'gap', id: 'g2', mode: 'select', options: ['is', 'are'], correctOption: 'is' },
          { kind: 'text', value: ' here.' },
        ],
      },
    });
  });

  it('explains broken markup and does not save it', async () => {
    const { onSubmit, user } = renderForm({
      type: 'fill_in_blanks',
      payload: { segments: [{ kind: 'gap', id: 'g1', mode: 'input', acceptedAnswers: ['a'] }] },
    });
    const text = screen.getByRole('textbox', { name: 'Text' });

    await user.clear(text);
    // In user-event, `[[` types one `[`.
    await user.type(text, 'Open [[gap');

    expect(
      within(screen.getByRole('region', { name: 'Gaps' })).getByText(
        'A gap is not closed: add “]”.',
      ),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(text).toHaveAttribute('aria-invalid', 'true');
  });
});
