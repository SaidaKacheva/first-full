import { EXERCISE_TYPE, GAP_MODE, type ExerciseContent, type GapSegment } from './exercise.js';

/** What the learner gave, by exercise type. */
export type ExerciseAnswer =
  | { type: typeof EXERCISE_TYPE.SingleChoice; optionId: string | null }
  | { type: typeof EXERCISE_TYPE.MultipleChoice; optionIds: string[] }
  | { type: typeof EXERCISE_TYPE.TextAnswer; text: string }
  /** Typed text or chosen option, by gap id. */
  | { type: typeof EXERCISE_TYPE.FillInBlanks; gaps: Partial<Record<string, string>> };

export interface AnswerResult {
  isCorrect: boolean;
  /** For fill-in-the-blanks: whether each gap is right, by gap id. */
  gaps?: Record<string, boolean>;
}

/** Typed answers match regardless of case, surrounding spaces and repeated spaces. */
export function normalizeAnswer(text: string): string {
  return text.trim().replace(/\s+/g, ' ').toLocaleLowerCase();
}

function matchesAccepted(text: string, accepted: readonly string[]): boolean {
  const normalized = normalizeAnswer(text);
  return normalized !== '' && accepted.some((answer) => normalizeAnswer(answer) === normalized);
}

function isGapCorrect(gap: GapSegment, given: string | undefined): boolean {
  if (given === undefined) return false;
  // A chosen option is one of the author's own strings, so it must match exactly.
  return gap.mode === GAP_MODE.Select
    ? given === gap.correctOption
    : matchesAccepted(given, gap.acceptedAnswers);
}

/** Checks an answer against the exercise; an answer for another type is wrong. */
export function checkAnswer(exercise: ExerciseContent, answer: ExerciseAnswer): AnswerResult {
  switch (exercise.type) {
    case EXERCISE_TYPE.SingleChoice:
      return {
        isCorrect:
          answer.type === exercise.type && answer.optionId === exercise.payload.correctOptionId,
      };

    case EXERCISE_TYPE.MultipleChoice: {
      if (answer.type !== exercise.type) return { isCorrect: false };
      const chosen = new Set(answer.optionIds);
      const correct = exercise.payload.correctOptionIds;
      return { isCorrect: chosen.size === correct.length && correct.every((id) => chosen.has(id)) };
    }

    case EXERCISE_TYPE.TextAnswer:
      return {
        isCorrect:
          answer.type === exercise.type &&
          matchesAccepted(answer.text, exercise.payload.acceptedAnswers),
      };

    case EXERCISE_TYPE.FillInBlanks: {
      const given = answer.type === exercise.type ? answer.gaps : {};
      const gaps: Record<string, boolean> = {};
      for (const segment of exercise.payload.segments) {
        if (segment.kind === 'gap') gaps[segment.id] = isGapCorrect(segment, given[segment.id]);
      }
      return { isCorrect: Object.values(gaps).every(Boolean), gaps };
    }
  }
}
