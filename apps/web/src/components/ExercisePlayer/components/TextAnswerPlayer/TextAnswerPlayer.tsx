'use client';

import {
  EXERCISE_ANSWER_MAX_LENGTH,
  type EXERCISE_TYPE,
  type ExerciseAnswer,
  type TextAnswerPayload,
} from '@strainer/shared';
import { useId } from 'react';

import styles from './TextAnswerPlayer.module.scss';

type TextAnswer = Extract<ExerciseAnswer, { type: typeof EXERCISE_TYPE.TextAnswer }>;

interface TextAnswerPlayerProps {
  exercise: { type: typeof EXERCISE_TYPE.TextAnswer; payload: TextAnswerPayload };
  answer: TextAnswer;
  /** After a check: the answer can no longer change. */
  isLocked: boolean;
  onChange: (answer: TextAnswer) => void;
}

/** A question answered by typing. */
export function TextAnswerPlayer({ exercise, answer, isLocked, onChange }: TextAnswerPlayerProps) {
  const id = useId();

  return (
    <div className={styles.player}>
      <label className={styles.question} htmlFor={id}>
        {exercise.payload.question}
      </label>
      <input
        id={id}
        className={styles.input}
        type="text"
        value={answer.text}
        placeholder="Your answer"
        maxLength={EXERCISE_ANSWER_MAX_LENGTH}
        readOnly={isLocked}
        onChange={(event) => onChange({ ...answer, text: event.target.value })}
        // The learner's own spelling is what gets checked: no suggestions, corrections or capitals.
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
      />
    </div>
  );
}
