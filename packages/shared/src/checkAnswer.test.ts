import { describe, expect, it } from 'vitest';

import { checkAnswer, normalizeAnswer } from './checkAnswer.js';
import type { ExerciseContent } from './exercise.js';

const A = '7f1c1a52-3a3c-4b8e-9a43-1f1f0b7f3a11';
const B = '2b8e3c1d-4f5a-4e6b-8c7d-9e0f1a2b3c4d';
const C = '9d0e1f2a-3b4c-4d5e-8f6a-7b8c9d0e1f2a';
const options = [
  { id: A, text: 'a' },
  { id: B, text: 'b' },
  { id: C, text: 'c' },
];

const single: ExerciseContent = {
  type: 'single_choice',
  payload: { question: 'Q', options, correctOptionId: B },
};
const multiple: ExerciseContent = {
  type: 'multiple_choice',
  payload: { question: 'Q', options, correctOptionIds: [A, C] },
};
const text: ExerciseContent = {
  type: 'text_answer',
  payload: { question: 'Q', acceptedAnswers: ['Buenos días', 'Hola'] },
};
const fill: ExerciseContent = {
  type: 'fill_in_blanks',
  payload: {
    segments: [
      { kind: 'text', value: 'I have a ' },
      { kind: 'gap', id: 'g1', mode: 'input', acceptedAnswers: ['cat', 'kitten'] },
      { kind: 'text', value: '. She ' },
      { kind: 'gap', id: 'g2', mode: 'select', options: ['Is', 'are'], correctOption: 'Is' },
    ],
  },
};

describe('normalizeAnswer', () => {
  it('ignores case, surrounding and repeated spaces', () => {
    expect(normalizeAnswer('  Buenos \n  DÍAS ')).toBe('buenos días');
  });
});

describe('checkAnswer', () => {
  it('checks a single choice', () => {
    expect(checkAnswer(single, { type: 'single_choice', optionId: B })).toEqual({
      isCorrect: true,
    });
    expect(checkAnswer(single, { type: 'single_choice', optionId: A })).toEqual({
      isCorrect: false,
    });
    expect(checkAnswer(single, { type: 'single_choice', optionId: null })).toEqual({
      isCorrect: false,
    });
  });

  it('needs exactly the correct options for a multiple choice', () => {
    expect(checkAnswer(multiple, { type: 'multiple_choice', optionIds: [C, A] }).isCorrect).toBe(
      true,
    );
    expect(checkAnswer(multiple, { type: 'multiple_choice', optionIds: [A] }).isCorrect).toBe(
      false,
    );
    expect(checkAnswer(multiple, { type: 'multiple_choice', optionIds: [A, B, C] }).isCorrect).toBe(
      false,
    );
    expect(checkAnswer(multiple, { type: 'multiple_choice', optionIds: [A, A] }).isCorrect).toBe(
      false,
    );
  });

  it('accepts any accepted text answer after normalizing', () => {
    expect(checkAnswer(text, { type: 'text_answer', text: '  buenos   DÍAS ' }).isCorrect).toBe(
      true,
    );
    expect(checkAnswer(text, { type: 'text_answer', text: 'hola' }).isCorrect).toBe(true);
    expect(checkAnswer(text, { type: 'text_answer', text: 'buenas' }).isCorrect).toBe(false);
    expect(checkAnswer(text, { type: 'text_answer', text: '   ' }).isCorrect).toBe(false);
  });

  it('checks every gap and reports each one', () => {
    expect(
      checkAnswer(fill, { type: 'fill_in_blanks', gaps: { g1: ' Kitten', g2: 'Is' } }),
    ).toEqual({
      isCorrect: true,
      gaps: { g1: true, g2: true },
    });
    // A chosen option must match exactly; only typed answers are normalized.
    expect(checkAnswer(fill, { type: 'fill_in_blanks', gaps: { g1: 'dog', g2: 'is' } })).toEqual({
      isCorrect: false,
      gaps: { g1: false, g2: false },
    });
    expect(checkAnswer(fill, { type: 'fill_in_blanks', gaps: {} })).toEqual({
      isCorrect: false,
      gaps: { g1: false, g2: false },
    });
  });

  it('treats an answer for another type as wrong', () => {
    expect(checkAnswer(single, { type: 'text_answer', text: 'b' }).isCorrect).toBe(false);
    expect(checkAnswer(fill, { type: 'text_answer', text: 'cat' }).isCorrect).toBe(false);
  });
});
