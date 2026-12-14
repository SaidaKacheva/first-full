import { EXERCISE_TYPE, type ExerciseContent, type ExerciseType } from '@strainer/shared';

export const EXERCISE_TYPE_LABEL: Record<ExerciseType, string> = {
  [EXERCISE_TYPE.SingleChoice]: 'Single choice',
  [EXERCISE_TYPE.MultipleChoice]: 'Multiple choice',
  [EXERCISE_TYPE.TextAnswer]: 'Typed answer',
  [EXERCISE_TYPE.FillInBlanks]: 'Fill in the blanks',
};

/** How many characters of an exercise's text a list shows. */
const SUMMARY_MAX_LENGTH = 120;

function shorten(text: string): string {
  const oneLine = text.replace(/\s+/g, ' ').trim();
  return oneLine.length > SUMMARY_MAX_LENGTH
    ? `${oneLine.slice(0, SUMMARY_MAX_LENGTH - 1).trimEnd()}…`
    : oneLine;
}

/** One line that tells exercises apart in a list: the question, or the text with blanks. */
export function exerciseSummary(exercise: ExerciseContent): string {
  if (exercise.type !== EXERCISE_TYPE.FillInBlanks) return shorten(exercise.payload.question);

  return shorten(
    exercise.payload.segments
      .map((segment) => (segment.kind === 'text' ? segment.value : '___'))
      .join(''),
  );
}
