'use client';

import {
  EXERCISE_TYPE,
  type AnswerResult,
  type Exercise,
  type ExerciseAnswer,
} from '@strainer/shared';
import { clsx } from 'clsx';
import { useId } from 'react';

import { Button } from '@/components/Button/Button';

import { ChoicePlayer } from './components/ChoicePlayer/ChoicePlayer';
import { FillInBlanksPlayer } from './components/FillInBlanksPlayer/FillInBlanksPlayer';
import { TextAnswerPlayer } from './components/TextAnswerPlayer/TextAnswerPlayer';
import styles from './ExercisePlayer.module.scss';

interface ExercisePlayerProps {
  exercise: Exercise;
  answer: ExerciseAnswer;
  /** The result of the last check; undefined until checked. */
  result: AnswerResult | undefined;
  /** "Show answer" filled in the correct answer. */
  isRevealed: boolean;
  /** The answer can no longer change, e.g. after checking all exercises. */
  isLocked: boolean;
  onAnswerChange: (answer: ExerciseAnswer) => void;
  /** Checks this exercise alone; without it there is no Check button (all are checked at the end). */
  onCheck?: () => void;
  onReveal: () => void;
}

function resultText(result: AnswerResult): string {
  if (result.isCorrect) return 'Correct';
  const gaps = Object.values(result.gaps ?? {});
  if (gaps.length > 1) {
    const right = gaps.filter(Boolean).length;
    return `Not quite: ${right} of ${gaps.length} gaps are right`;
  }
  return 'Not quite';
}

/** One exercise to solve: the answer controls for its type, its result and what to do next. */
export function ExercisePlayer({
  exercise,
  answer,
  result,
  isRevealed,
  isLocked,
  onAnswerChange,
  onCheck,
  onReveal,
}: ExercisePlayerProps) {
  const titleId = useId();

  function renderControls() {
    switch (exercise.type) {
      case EXERCISE_TYPE.SingleChoice:
      case EXERCISE_TYPE.MultipleChoice:
        return answer.type === EXERCISE_TYPE.SingleChoice ||
          answer.type === EXERCISE_TYPE.MultipleChoice ? (
          <ChoicePlayer
            exercise={exercise}
            answer={answer}
            isLocked={isLocked}
            onChange={onAnswerChange}
          />
        ) : null;
      case EXERCISE_TYPE.TextAnswer:
        return answer.type === EXERCISE_TYPE.TextAnswer ? (
          <TextAnswerPlayer
            exercise={exercise}
            answer={answer}
            isLocked={isLocked}
            onChange={onAnswerChange}
          />
        ) : null;
      case EXERCISE_TYPE.FillInBlanks:
        return answer.type === EXERCISE_TYPE.FillInBlanks ? (
          <FillInBlanksPlayer
            exercise={exercise}
            answer={answer}
            result={isRevealed ? undefined : result}
            isLocked={isLocked}
            onChange={onAnswerChange}
          />
        ) : null;
    }
  }

  const canReveal = result !== undefined && !result.isCorrect && !isRevealed;

  return (
    <article className={styles.player} aria-labelledby={titleId}>
      <h3 id={titleId} className={styles.title}>
        Exercise {exercise.position}
      </h3>
      {renderControls()}
      <div className={styles.footer}>
        {/* Read out when a check finishes; empty until then. */}
        <p
          className={clsx(
            styles.result,
            !isRevealed && result?.isCorrect === true && styles.right,
            !isRevealed && result?.isCorrect === false && styles.wrong,
          )}
          role="status"
        >
          {isRevealed ? 'The correct answer is filled in.' : result && resultText(result)}
        </p>
        <div className={styles.actions}>
          {canReveal && (
            <Button variant="secondary" onClick={onReveal}>
              Show answer
            </Button>
          )}
          {onCheck && (
            <Button disabled={isLocked} onClick={onCheck}>
              Check
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
