'use client';

import {
  EXERCISE_ANSWER_MAX_LENGTH,
  GAP_MODE,
  type AnswerResult,
  type EXERCISE_TYPE,
  type ExerciseAnswer,
  type FillInBlanksPayload,
  type GapSegment,
} from '@strainer/shared';
import { clsx } from 'clsx';

import styles from './FillInBlanksPlayer.module.scss';

type FillInBlanksAnswer = Extract<ExerciseAnswer, { type: typeof EXERCISE_TYPE.FillInBlanks }>;

interface FillInBlanksPlayerProps {
  exercise: { type: typeof EXERCISE_TYPE.FillInBlanks; payload: FillInBlanksPayload };
  answer: FillInBlanksAnswer;
  /** After a check: which gaps are right. */
  result: AnswerResult | undefined;
  /** After a check: the answer can no longer change. */
  isLocked: boolean;
  onChange: (answer: FillInBlanksAnswer) => void;
}

// Room for the longest answer, so the field does not hint at it by fitting it exactly.
function inputWidth(gap: Extract<GapSegment, { mode: 'input' }>): string {
  const longest = Math.max(...gap.acceptedAnswers.map((answer) => answer.length));
  return `${Math.min(Math.max(longest, 4) + 3, 24)}ch`;
}

/** The text with fields and lists in place of the gaps. */
export function FillInBlanksPlayer({
  exercise,
  answer,
  result,
  isLocked,
  onChange,
}: FillInBlanksPlayerProps) {
  // Gaps are numbered in reading order for their labels: "Gap 1", "Gap 2"…
  const gapNumbers = new Map(
    exercise.payload.segments
      .filter((segment) => segment.kind === 'gap')
      .map((gap, index) => [gap.id, index + 1]),
  );

  function setGap(gapId: string, value: string) {
    onChange({ ...answer, gaps: { ...answer.gaps, [gapId]: value } });
  }

  function renderGap(gap: GapSegment) {
    const label = `Gap ${gapNumbers.get(gap.id) ?? ''}`;
    const isRight = result?.gaps?.[gap.id];
    const className = clsx(
      styles.gap,
      isRight === true && styles.gapRight,
      isRight === false && styles.gapWrong,
    );
    const value = answer.gaps[gap.id] ?? '';

    const control =
      gap.mode === GAP_MODE.Select ? (
        <select
          className={className}
          aria-label={label}
          aria-invalid={isRight === false || undefined}
          value={value}
          disabled={isLocked}
          onChange={(event) => setGap(gap.id, event.target.value)}
        >
          <option value="">Choose…</option>
          {gap.options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      ) : (
        <input
          className={className}
          // The width depends on the answers of this very gap.
          style={{ width: inputWidth(gap) }}
          type="text"
          aria-label={label}
          aria-invalid={isRight === false || undefined}
          value={value}
          maxLength={EXERCISE_ANSWER_MAX_LENGTH}
          readOnly={isLocked}
          onChange={(event) => setGap(gap.id, event.target.value)}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
        />
      );

    return (
      <span key={gap.id} className={styles.gapWrap}>
        {control}
        {isRight !== undefined && (
          <span className={styles.visuallyHidden}>{isRight ? '(right)' : '(wrong)'}</span>
        )}
      </span>
    );
  }

  return (
    <div className={styles.player}>
      {exercise.payload.instructions && (
        <p className={styles.instructions}>{exercise.payload.instructions}</p>
      )}
      <p className={styles.text}>
        {exercise.payload.segments.map((segment, index) =>
          segment.kind === 'text' ? (
            // Text segments have no ids and never move, so their place is their key.
            <span key={index}>{segment.value}</span>
          ) : (
            renderGap(segment)
          ),
        )}
      </p>
    </div>
  );
}
