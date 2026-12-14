'use client';

import {
  EXERCISE_ANSWER_MAX_LENGTH,
  EXERCISE_ANSWERS_MAX,
  EXERCISE_QUESTION_MAX_LENGTH,
  type EXERCISE_TYPE,
  type TextAnswerPayload,
} from '@strainer/shared';
import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useRef } from 'react';

import { Button } from '@/components/Button/Button';
import { TextArea } from '@/components/TextArea/TextArea';
import { TextField } from '@/components/TextField/TextField';

import type { DraftErrors } from '../../common/helpers';

import styles from './TextAnswerEditor.module.scss';

interface TextAnswerDraft {
  type: typeof EXERCISE_TYPE.TextAnswer;
  payload: TextAnswerPayload;
}

interface TextAnswerEditorProps {
  draft: TextAnswerDraft;
  errors: DraftErrors;
  onChange: (draft: TextAnswerDraft) => void;
}

/** A question the learner answers by typing; any of the accepted answers is right. */
export function TextAnswerEditor({ draft, errors, onChange }: TextAnswerEditorProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const shouldFocusLast = useRef(false);
  const answers = draft.payload.acceptedAnswers;

  useEffect(() => {
    if (!shouldFocusLast.current) return;
    shouldFocusLast.current = false;
    const inputs = listRef.current?.querySelectorAll<HTMLInputElement>('input');
    inputs?.[inputs.length - 1]?.focus();
  });

  function setAnswers(acceptedAnswers: string[]) {
    onChange({ ...draft, payload: { ...draft.payload, acceptedAnswers } });
  }

  function addAnswer() {
    shouldFocusLast.current = true;
    setAnswers([...answers, '']);
  }

  return (
    <div className={styles.editor}>
      <TextArea
        label="Question"
        name="question"
        value={draft.payload.question}
        onChange={(event) =>
          onChange({ ...draft, payload: { ...draft.payload, question: event.target.value } })
        }
        autoComplete="off"
        maxLength={EXERCISE_QUESTION_MAX_LENGTH}
        rows={2}
        error={errors.question}
      />

      <fieldset className={styles.answers}>
        <legend className={styles.legend}>Accepted answers</legend>
        <p className={styles.hint}>Answers are checked ignoring case and extra spaces.</p>
        <ul ref={listRef} className={styles.list}>
          {answers.map((answer, index) => (
            // Answers have no ids; the inputs are controlled, so index keys keep the right values.
            <li key={index} className={styles.answer}>
              <div className={styles.field}>
                <TextField
                  label={`Answer ${index + 1}`}
                  name={`answer-${index}`}
                  value={answer}
                  onChange={(event) =>
                    setAnswers(answers.map((item, i) => (i === index ? event.target.value : item)))
                  }
                  autoComplete="off"
                  maxLength={EXERCISE_ANSWER_MAX_LENGTH}
                  error={errors[`acceptedAnswers.${index}`]}
                />
              </div>
              <button
                type="button"
                className={styles.deleteButton}
                disabled={answers.length <= 1}
                onClick={() => setAnswers(answers.filter((_, i) => i !== index))}
                aria-label={`Delete answer ${index + 1}`}
              >
                <Trash2 size={20} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        {errors.acceptedAnswers && (
          <p className={styles.error} role="alert">
            {errors.acceptedAnswers}
          </p>
        )}
      </fieldset>

      <div className={styles.addBar}>
        <Button
          variant="secondary"
          disabled={answers.length >= EXERCISE_ANSWERS_MAX}
          onClick={addAnswer}
        >
          <Plus size={18} aria-hidden="true" />
          Add answer
        </Button>
      </div>
    </div>
  );
}
