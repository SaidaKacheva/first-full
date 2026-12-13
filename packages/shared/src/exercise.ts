import { z } from 'zod';

export const EXERCISE_TYPE = {
  SingleChoice: 'single_choice',
  MultipleChoice: 'multiple_choice',
  TextAnswer: 'text_answer',
  FillInBlanks: 'fill_in_blanks',
} as const;

export type ExerciseType = (typeof EXERCISE_TYPE)[keyof typeof EXERCISE_TYPE];

export const GAP_MODE = { Input: 'input', Select: 'select' } as const;

export type GapMode = (typeof GAP_MODE)[keyof typeof GAP_MODE];

export const EXERCISES_PER_LESSON_MAX = 100;
export const EXERCISE_QUESTION_MAX_LENGTH = 1000;
export const EXERCISE_OPTION_MAX_LENGTH = 300;
export const EXERCISE_OPTIONS_MIN = 2;
export const EXERCISE_OPTIONS_MAX = 10;
export const EXERCISE_ANSWER_MAX_LENGTH = 200;
export const EXERCISE_ANSWERS_MAX = 20;
export const FILL_IN_BLANKS_TEXT_MAX_LENGTH = 5000;
export const FILL_IN_BLANKS_GAPS_MAX = 50;

function hasUniqueValues(values: readonly string[]): boolean {
  return new Set(values).size === values.length;
}

const questionSchema = z
  .string()
  .trim()
  .min(1, 'Question is required')
  .max(
    EXERCISE_QUESTION_MAX_LENGTH,
    `Question must be at most ${EXERCISE_QUESTION_MAX_LENGTH} characters`,
  );

const choiceOptionSchema = z.object({
  id: z.uuid(),
  text: z
    .string()
    .trim()
    .min(1, 'Option text is required')
    .max(
      EXERCISE_OPTION_MAX_LENGTH,
      `Option must be at most ${EXERCISE_OPTION_MAX_LENGTH} characters`,
    ),
});

const choiceOptionsSchema = z
  .array(choiceOptionSchema)
  .min(EXERCISE_OPTIONS_MIN, `Add at least ${EXERCISE_OPTIONS_MIN} options`)
  .max(EXERCISE_OPTIONS_MAX, `Add at most ${EXERCISE_OPTIONS_MAX} options`)
  .refine((options) => hasUniqueValues(options.map((option) => option.id)), {
    error: 'Option ids must be unique',
  });

const acceptedAnswerSchema = z
  .string()
  .trim()
  .min(1, 'Answer is required')
  .max(
    EXERCISE_ANSWER_MAX_LENGTH,
    `Answer must be at most ${EXERCISE_ANSWER_MAX_LENGTH} characters`,
  );

const acceptedAnswersSchema = z
  .array(acceptedAnswerSchema)
  .min(1, 'Add at least one accepted answer')
  .max(EXERCISE_ANSWERS_MAX, `Add at most ${EXERCISE_ANSWERS_MAX} answers`);

export const singleChoicePayloadSchema = z
  .object({
    question: questionSchema,
    options: choiceOptionsSchema,
    correctOptionId: z.uuid(),
  })
  .refine((payload) => payload.options.some((option) => option.id === payload.correctOptionId), {
    path: ['correctOptionId'],
    error: 'Mark the correct option',
  });

export const multipleChoicePayloadSchema = z
  .object({
    question: questionSchema,
    options: choiceOptionsSchema,
    correctOptionIds: z.array(z.uuid()).min(1, 'Mark at least one correct option'),
  })
  .refine(
    (payload) =>
      hasUniqueValues(payload.correctOptionIds) &&
      payload.correctOptionIds.every((id) => payload.options.some((option) => option.id === id)),
    { path: ['correctOptionIds'], error: 'Correct options must be listed options, once each' },
  );

export const textAnswerPayloadSchema = z.object({
  question: questionSchema,
  acceptedAnswers: acceptedAnswersSchema,
});

// Plain text between gaps keeps its spaces exactly: they separate it from the gaps.
const textSegmentSchema = z.object({
  kind: z.literal('text'),
  value: z.string().min(1),
});

const gapIdSchema = z.string().regex(/^g\d+$/, 'Invalid gap id');

const inputGapSchema = z.object({
  kind: z.literal('gap'),
  id: gapIdSchema,
  mode: z.literal(GAP_MODE.Input),
  acceptedAnswers: acceptedAnswersSchema,
});

const selectGapSchema = z
  .object({
    kind: z.literal('gap'),
    id: gapIdSchema,
    mode: z.literal(GAP_MODE.Select),
    options: z
      .array(acceptedAnswerSchema)
      .min(EXERCISE_OPTIONS_MIN, `A choice gap needs at least ${EXERCISE_OPTIONS_MIN} options`)
      .max(EXERCISE_OPTIONS_MAX, `A choice gap can have at most ${EXERCISE_OPTIONS_MAX} options`)
      .refine(hasUniqueValues, { error: 'Options of a gap must differ' }),
    correctOption: z.string(),
  })
  .refine((gap) => gap.options.includes(gap.correctOption), {
    path: ['correctOption'],
    error: 'Mark the correct option of the gap',
  });

const gapSegmentSchema = z.union([inputGapSchema, selectGapSchema]);

const segmentSchema = z.union([textSegmentSchema, gapSegmentSchema]);

export const fillInBlanksPayloadSchema = z.object({
  instructions: z
    .string()
    .trim()
    .max(
      EXERCISE_QUESTION_MAX_LENGTH,
      `Instructions must be at most ${EXERCISE_QUESTION_MAX_LENGTH} characters`,
    )
    .transform((value) => (value === '' ? undefined : value))
    .optional(),
  segments: z
    .array(segmentSchema)
    .refine((segments) => segments.some((segment) => segment.kind === 'gap'), {
      error: 'Add at least one gap',
    })
    .refine(
      (segments) =>
        segments.filter((segment) => segment.kind === 'gap').length <= FILL_IN_BLANKS_GAPS_MAX,
      { error: `Add at most ${FILL_IN_BLANKS_GAPS_MAX} gaps` },
    )
    .refine(
      (segments) =>
        hasUniqueValues(
          segments.flatMap((segment) => (segment.kind === 'gap' ? [segment.id] : [])),
        ),
      { error: 'Gap ids must be unique' },
    )
    .refine(
      (segments) =>
        segments.reduce(
          (length, segment) => length + (segment.kind === 'text' ? segment.value.length : 0),
          0,
        ) <= FILL_IN_BLANKS_TEXT_MAX_LENGTH,
      { error: `Text must be at most ${FILL_IN_BLANKS_TEXT_MAX_LENGTH} characters` },
    ),
});

/** What an exercise contains: its type and the payload for that type. */
export const exerciseContentSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal(EXERCISE_TYPE.SingleChoice), payload: singleChoicePayloadSchema }),
  z.object({ type: z.literal(EXERCISE_TYPE.MultipleChoice), payload: multipleChoicePayloadSchema }),
  z.object({ type: z.literal(EXERCISE_TYPE.TextAnswer), payload: textAnswerPayloadSchema }),
  z.object({ type: z.literal(EXERCISE_TYPE.FillInBlanks), payload: fillInBlanksPayloadSchema }),
]);

const exerciseMetaSchema = z.object({
  id: z.uuid(),
  lessonId: z.uuid(),
  position: z.int().positive(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const exerciseSchema = z.intersection(exerciseMetaSchema, exerciseContentSchema);

export const exerciseListSchema = z.array(exerciseSchema);

export const createExerciseSchema = z.object({
  type: z.enum(EXERCISE_TYPE),
});

/** New content for an exercise; `type` must be the exercise's own type, which never changes. */
export const updateExerciseSchema = exerciseContentSchema;

/** The complete new order of a lesson's exercises: every exercise id exactly once. */
export const reorderExercisesSchema = z.object({
  exerciseIds: z
    .array(z.uuid())
    .min(1, 'At least one exercise is required')
    .refine(hasUniqueValues, { error: 'Exercise ids must be unique' }),
});

export const exerciseIdParamsSchema = z.object({
  exerciseId: z.uuid(),
});

export type SingleChoicePayload = z.infer<typeof singleChoicePayloadSchema>;
export type MultipleChoicePayload = z.infer<typeof multipleChoicePayloadSchema>;
export type TextAnswerPayload = z.infer<typeof textAnswerPayloadSchema>;
export type FillInBlanksPayload = z.infer<typeof fillInBlanksPayloadSchema>;
export type FillInBlanksSegment = FillInBlanksPayload['segments'][number];
export type GapSegment = Extract<FillInBlanksSegment, { kind: 'gap' }>;
export type ExerciseContent = z.infer<typeof exerciseContentSchema>;
export type Exercise = z.infer<typeof exerciseSchema>;
export type CreateExerciseDto = z.infer<typeof createExerciseSchema>;
export type UpdateExerciseDto = z.infer<typeof updateExerciseSchema>;
export type ReorderExercisesDto = z.infer<typeof reorderExercisesSchema>;

/**
 * The content a new exercise starts with: valid, so a lesson never holds a broken exercise, and
 * clearly a placeholder for the author to replace, like "Lesson N" for lessons.
 */
export function createExerciseTemplate(type: ExerciseType): ExerciseContent {
  const first = crypto.randomUUID();
  const options = [
    { id: first, text: 'Option 1' },
    { id: crypto.randomUUID(), text: 'Option 2' },
  ];

  switch (type) {
    case EXERCISE_TYPE.SingleChoice:
      return { type, payload: { question: 'Question', options, correctOptionId: first } };
    case EXERCISE_TYPE.MultipleChoice:
      return { type, payload: { question: 'Question', options, correctOptionIds: [first] } };
    case EXERCISE_TYPE.TextAnswer:
      return { type, payload: { question: 'Question', acceptedAnswers: ['Answer'] } };
    case EXERCISE_TYPE.FillInBlanks:
      return {
        type,
        payload: {
          segments: [
            { kind: 'text', value: 'Fill in the ' },
            { kind: 'gap', id: 'g1', mode: GAP_MODE.Input, acceptedAnswers: ['blank'] },
            { kind: 'text', value: '.' },
          ],
        },
      };
  }
}
