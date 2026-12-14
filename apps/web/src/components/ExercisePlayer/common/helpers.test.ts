import { checkAnswer, type ExerciseContent } from '@strainer/shared';
import { describe, expect, it } from 'vitest';

import { correctAnswer, emptyAnswer } from './helpers';

const A = '7f1c1a52-3a3c-4b8e-9a43-1f1f0b7f3a11';
const B = '2b8e3c1d-4f5a-4e6b-8c7d-9e0f1a2b3c4d';
const options = [
  { id: A, text: 'Hola' },
  { id: B, text: 'Adiós' },
];

const fillInBlanks: ExerciseContent = {
  type: 'fill_in_blanks',
  payload: {
    segments: [
      { kind: 'gap', id: 'g1', mode: 'input', acceptedAnswers: ['cat', 'kitten'] },
      { kind: 'text', value: ' ' },
      { kind: 'gap', id: 'g2', mode: 'select', options: ['is', 'are'], correctOption: 'is' },
    ],
  },
};

const exercises: ExerciseContent[] = [
  { type: 'single_choice', payload: { question: 'Q', options, correctOptionId: B } },
  { type: 'multiple_choice', payload: { question: 'Q', options, correctOptionIds: [A, B] } },
  {
    type: 'text_answer',
    payload: { question: 'Q', acceptedAnswers: ['Gracias', 'Muchas gracias'] },
  },
  fillInBlanks,
];

describe('correctAnswer', () => {
  it.each(exercises)('is accepted by checkAnswer for $type', (exercise) => {
    expect(checkAnswer(exercise, correctAnswer(exercise)).isCorrect).toBe(true);
  });

  it('uses the first accepted answer', () => {
    expect(correctAnswer(fillInBlanks)).toEqual({
      type: 'fill_in_blanks',
      gaps: { g1: 'cat', g2: 'is' },
    });
  });
});

describe('emptyAnswer', () => {
  it.each(exercises)('is wrong for $type', (exercise) => {
    expect(checkAnswer(exercise, emptyAnswer(exercise)).isCorrect).toBe(false);
  });
});
