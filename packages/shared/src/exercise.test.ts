import { describe, expect, it } from 'vitest';

import {
  createExerciseTemplate,
  EXERCISE_TYPE,
  exerciseContentSchema,
  exerciseSchema,
  reorderExercisesSchema,
  updateExerciseSchema,
} from './exercise.js';

const A = '7f1c1a52-3a3c-4b8e-9a43-1f1f0b7f3a11';
const B = '2b8e3c1d-4f5a-4e6b-8c7d-9e0f1a2b3c4d';
const C = '9d0e1f2a-3b4c-4d5e-8f6a-7b8c9d0e1f2a';

const options = [
  { id: A, text: 'Hola' },
  { id: B, text: 'Adiós' },
];

function issues(value: unknown) {
  const result = exerciseContentSchema.safeParse(value);
  return result.error?.issues.map((issue) => [issue.path.join('.'), issue.message]) ?? [];
}

describe('exercise content', () => {
  it('accepts every type and trims texts', () => {
    expect(
      exerciseContentSchema.parse({
        type: 'single_choice',
        payload: { question: ' Hello? ', options, correctOptionId: A },
      }),
    ).toEqual({
      type: 'single_choice',
      payload: { question: 'Hello?', options, correctOptionId: A },
    });

    for (const content of [
      { type: 'multiple_choice', payload: { question: 'Q', options, correctOptionIds: [A, B] } },
      { type: 'text_answer', payload: { question: 'Q', acceptedAnswers: ['hola'] } },
      {
        type: 'fill_in_blanks',
        payload: {
          instructions: 'Choose',
          segments: [
            { kind: 'text', value: 'She ' },
            { kind: 'gap', id: 'g1', mode: 'select', options: ['is', 'are'], correctOption: 'is' },
            { kind: 'text', value: ' here, ' },
            { kind: 'gap', id: 'g2', mode: 'input', acceptedAnswers: ['cat', 'kitten'] },
          ],
        },
      },
    ]) {
      expect(exerciseContentSchema.safeParse(content).success).toBe(true);
    }
  });

  it('requires a correct option that is one of the options', () => {
    expect(
      issues({ type: 'single_choice', payload: { question: 'Q', options, correctOptionId: C } }),
    ).toEqual([['payload.correctOptionId', 'Mark the correct option']]);
    expect(
      issues({
        type: 'multiple_choice',
        payload: { question: 'Q', options, correctOptionIds: [] },
      }),
    ).toEqual([['payload.correctOptionIds', 'Mark at least one correct option']]);
    expect(
      issues({
        type: 'multiple_choice',
        payload: { question: 'Q', options, correctOptionIds: [A, A] },
      }),
    ).toEqual([['payload.correctOptionIds', 'Correct options must be listed options, once each']]);
  });

  it('limits the options and requires their texts', () => {
    expect(
      issues({
        type: 'single_choice',
        payload: { question: '', options: [{ id: A, text: ' ' }], correctOptionId: A },
      }),
    ).toEqual([
      ['payload.question', 'Question is required'],
      ['payload.options.0.text', 'Option text is required'],
      ['payload.options', 'Add at least 2 options'],
    ]);
  });

  it('needs at least one gap, and a choice gap needs its correct option', () => {
    expect(
      issues({
        type: 'fill_in_blanks',
        payload: { segments: [{ kind: 'text', value: 'No gaps' }] },
      }),
    ).toEqual([['payload.segments', 'Add at least one gap']]);

    const result = exerciseContentSchema.safeParse({
      type: 'fill_in_blanks',
      payload: {
        segments: [
          { kind: 'gap', id: 'g1', mode: 'select', options: ['is', 'are'], correctOption: 'am' },
        ],
      },
    });
    expect(result.success).toBe(false);
  });

  it('rejects a payload of another type', () => {
    expect(
      updateExerciseSchema.safeParse({
        type: 'text_answer',
        payload: { question: 'Q', options, correctOptionId: A },
      }).success,
    ).toBe(false);
  });
});

describe('exerciseSchema', () => {
  it('combines the metadata with the content', () => {
    const exercise = {
      id: A,
      lessonId: B,
      position: 1,
      type: 'text_answer',
      payload: { question: 'Q', acceptedAnswers: ['a'] },
      createdAt: '2026-01-01T10:00:00.000Z',
      updatedAt: '2026-01-01T10:00:00.000Z',
    };

    expect(exerciseSchema.parse(exercise)).toEqual(exercise);
  });
});

describe('createExerciseTemplate', () => {
  it('creates valid content for every type', () => {
    for (const type of Object.values(EXERCISE_TYPE)) {
      const content = createExerciseTemplate(type);

      expect(content.type).toBe(type);
      expect(exerciseContentSchema.safeParse(content).success).toBe(true);
    }
  });
});

describe('reorderExercisesSchema', () => {
  it('rejects duplicates and an empty list', () => {
    expect(reorderExercisesSchema.safeParse({ exerciseIds: [A, A] }).success).toBe(false);
    expect(reorderExercisesSchema.safeParse({ exerciseIds: [] }).success).toBe(false);
  });
});
