import {
  EXERCISE_TYPE,
  GAP_MODE,
  type Exercise,
  type ExerciseAnswer,
  type ExerciseContent,
} from '@strainer/shared';

function gapsOf(exercise: Extract<ExerciseContent, { type: typeof EXERCISE_TYPE.FillInBlanks }>) {
  return exercise.payload.segments.filter((segment) => segment.kind === 'gap');
}

/** An answer with nothing chosen or typed yet. */
export function emptyAnswer(exercise: ExerciseContent): ExerciseAnswer {
  switch (exercise.type) {
    case EXERCISE_TYPE.SingleChoice:
      return { type: exercise.type, optionId: null };
    case EXERCISE_TYPE.MultipleChoice:
      return { type: exercise.type, optionIds: [] };
    case EXERCISE_TYPE.TextAnswer:
      return { type: exercise.type, text: '' };
    case EXERCISE_TYPE.FillInBlanks:
      return { type: exercise.type, gaps: {} };
  }
}

/** The answer "Show answer" fills in: the correct options, or the first accepted answer. */
export function correctAnswer(exercise: ExerciseContent): ExerciseAnswer {
  switch (exercise.type) {
    case EXERCISE_TYPE.SingleChoice:
      return { type: exercise.type, optionId: exercise.payload.correctOptionId };
    case EXERCISE_TYPE.MultipleChoice:
      return { type: exercise.type, optionIds: [...exercise.payload.correctOptionIds] };
    case EXERCISE_TYPE.TextAnswer:
      return { type: exercise.type, text: exercise.payload.acceptedAnswers[0] ?? '' };
    case EXERCISE_TYPE.FillInBlanks:
      return {
        type: exercise.type,
        gaps: Object.fromEntries(
          gapsOf(exercise).map((gap) => [
            gap.id,
            gap.mode === GAP_MODE.Select ? gap.correctOption : (gap.acceptedAnswers[0] ?? ''),
          ]),
        ),
      };
  }
}

/** Empty answers, one per exercise, by exercise id. */
export function emptyAnswers(exercises: readonly Exercise[]): Record<string, ExerciseAnswer> {
  return Object.fromEntries(exercises.map((exercise) => [exercise.id, emptyAnswer(exercise)]));
}
