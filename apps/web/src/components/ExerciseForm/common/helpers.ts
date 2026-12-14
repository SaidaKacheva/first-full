import {
  EXERCISE_TYPE,
  exerciseContentSchema,
  formatGapMarkup,
  parseGapMarkup,
  type ExerciseContent,
  type FillInBlanksPayload,
} from '@strainer/shared';

/**
 * What the author types for a fill-in-the-blanks exercise: the gaps stay as markup text while
 * editing and become segments only on Save, so half-typed markup never gets lost.
 */
export interface FillInBlanksDraft {
  type: typeof EXERCISE_TYPE.FillInBlanks;
  instructions: string;
  markup: string;
}

/** The exercise as the form holds it: the content itself, except for fill-in-the-blanks. */
export type ExerciseDraft =
  Exclude<ExerciseContent, { type: typeof EXERCISE_TYPE.FillInBlanks }> | FillInBlanksDraft;

/** Messages by field: `question`, `options`, `options.2.text`, `acceptedAnswers.0`, `markup`… */
export type DraftErrors = Partial<Record<string, string>>;

export function toDraft(content: ExerciseContent): ExerciseDraft {
  if (content.type !== EXERCISE_TYPE.FillInBlanks) return content;
  return {
    type: content.type,
    instructions: content.payload.instructions ?? '',
    markup: formatGapMarkup(content.payload.segments),
  };
}

export function isSameDraft(a: ExerciseDraft, b: ExerciseDraft): boolean {
  return a === b || JSON.stringify(a) === JSON.stringify(b);
}

// Problems with the segments are problems with the text the author typed.
function fieldOf(path: readonly PropertyKey[]): string {
  const [first, ...rest] = path.slice(1).map(String);
  if (first === undefined) return '';
  return first === 'segments' ? 'markup' : [first, ...rest].join('.');
}

export type DraftResult = { content: ExerciseContent } | { errors: DraftErrors };

/** The content to save, or the messages to show by field. */
export function fromDraft(draft: ExerciseDraft): DraftResult {
  let candidate: unknown = draft;

  if (draft.type === EXERCISE_TYPE.FillInBlanks) {
    const parsed = parseGapMarkup(draft.markup);
    if ('error' in parsed) return { errors: { markup: parsed.error } };
    const payload: FillInBlanksPayload = { segments: parsed.segments };
    if (draft.instructions.trim()) payload.instructions = draft.instructions;
    candidate = { type: draft.type, payload };
  }

  const result = exerciseContentSchema.safeParse(candidate);
  if (result.success) return { content: result.data };

  const errors: DraftErrors = {};
  for (const issue of result.error.issues) {
    const field = fieldOf(issue.path);
    // The first message per field: it is the one to fix first.
    errors[field] ??= issue.message;
  }
  return { errors };
}
