'use client';

import {
  EXERCISE_TYPE,
  type ExerciseAnswer,
  type MultipleChoicePayload,
  type SingleChoicePayload,
} from '@strainer/shared';
import { useId } from 'react';

import styles from './ChoicePlayer.module.scss';

type ChoiceExercise =
  | { type: typeof EXERCISE_TYPE.SingleChoice; payload: SingleChoicePayload }
  | { type: typeof EXERCISE_TYPE.MultipleChoice; payload: MultipleChoicePayload };

type ChoiceAnswer = Extract<
  ExerciseAnswer,
  { type: typeof EXERCISE_TYPE.SingleChoice | typeof EXERCISE_TYPE.MultipleChoice }
>;

interface ChoicePlayerProps {
  exercise: ChoiceExercise;
  answer: ChoiceAnswer;
  /** After a check: the answer can no longer change. */
  isLocked: boolean;
  onChange: (answer: ChoiceAnswer) => void;
}

/** Options to pick from: radio buttons for one correct option, checkboxes for several. */
export function ChoicePlayer({ exercise, answer, isLocked, onChange }: ChoicePlayerProps) {
  const name = useId();
  const isMultiple = exercise.type === EXERCISE_TYPE.MultipleChoice;

  function isChosen(optionId: string): boolean {
    return answer.type === EXERCISE_TYPE.MultipleChoice
      ? answer.optionIds.includes(optionId)
      : answer.optionId === optionId;
  }

  function toggle(optionId: string, checked: boolean) {
    if (answer.type === EXERCISE_TYPE.SingleChoice) {
      onChange({ ...answer, optionId });
      return;
    }
    const others = answer.optionIds.filter((id) => id !== optionId);
    onChange({ ...answer, optionIds: checked ? [...others, optionId] : others });
  }

  return (
    <fieldset className={styles.fieldset}>
      <legend className={styles.question}>{exercise.payload.question}</legend>
      {isMultiple && <p className={styles.hint}>Choose all that apply.</p>}
      <div className={styles.options}>
        {exercise.payload.options.map((option) => (
          // The whole row is the tap target of the small native control.
          <label key={option.id} className={styles.option}>
            <input
              type={isMultiple ? 'checkbox' : 'radio'}
              name={name}
              checked={isChosen(option.id)}
              disabled={isLocked}
              onChange={(event) => toggle(option.id, event.target.checked)}
            />
            <span className={styles.optionText}>{option.text}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
