'use client';

import {
  EXERCISE_OPTION_MAX_LENGTH,
  EXERCISE_OPTIONS_MAX,
  EXERCISE_OPTIONS_MIN,
  EXERCISE_QUESTION_MAX_LENGTH,
  EXERCISE_TYPE,
  type MultipleChoicePayload,
  type SingleChoicePayload,
} from '@strainer/shared';
import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';

import { Button } from '@/components/Button/Button';
import { moveItem } from '@/components/SortableList/common/helpers';
import { SortableList } from '@/components/SortableList/SortableList';
import { TextArea } from '@/components/TextArea/TextArea';
import { TextField } from '@/components/TextField/TextField';

import type { DraftErrors } from '../../common/helpers';

import styles from './ChoiceEditor.module.scss';

type ChoiceDraft =
  | { type: typeof EXERCISE_TYPE.SingleChoice; payload: SingleChoicePayload }
  | { type: typeof EXERCISE_TYPE.MultipleChoice; payload: MultipleChoicePayload };

type Option = SingleChoicePayload['options'][number];

interface ChoiceEditorProps {
  draft: ChoiceDraft;
  errors: DraftErrors;
  onChange: (draft: ChoiceDraft) => void;
}

function withQuestion(draft: ChoiceDraft, question: string): ChoiceDraft {
  return draft.type === EXERCISE_TYPE.MultipleChoice
    ? { ...draft, payload: { ...draft.payload, question } }
    : { ...draft, payload: { ...draft.payload, question } };
}

/** A question with options; one (single choice) or several (multiple choice) of them are correct. */
export function ChoiceEditor({ draft, errors, onChange }: ChoiceEditorProps) {
  const id = useId();
  const listRef = useRef<HTMLDivElement>(null);
  // The option whose text field gets the focus after the next render: the one just added.
  const optionToFocus = useRef<string | null>(null);
  const { options } = draft.payload;
  const isMultiple = draft.type === EXERCISE_TYPE.MultipleChoice;
  const correctError = isMultiple ? errors.correctOptionIds : errors.correctOptionId;

  useEffect(() => {
    const optionId = optionToFocus.current;
    if (!optionId) return;
    optionToFocus.current = null;
    listRef.current
      ?.querySelector<HTMLElement>(`[data-option-id="${optionId}"] input[type="text"]`)
      ?.focus();
  });

  function isCorrect(option: Option): boolean {
    return draft.type === EXERCISE_TYPE.MultipleChoice
      ? draft.payload.correctOptionIds.includes(option.id)
      : draft.payload.correctOptionId === option.id;
  }

  function setOptions(next: Option[]) {
    if (draft.type === EXERCISE_TYPE.MultipleChoice) {
      // A deleted option cannot stay marked correct.
      const ids = new Set(next.map((option) => option.id));
      const correctOptionIds = draft.payload.correctOptionIds.filter((optionId) =>
        ids.has(optionId),
      );
      onChange({ ...draft, payload: { ...draft.payload, options: next, correctOptionIds } });
      return;
    }
    onChange({ ...draft, payload: { ...draft.payload, options: next } });
  }

  function setCorrect(option: Option, checked: boolean) {
    if (draft.type === EXERCISE_TYPE.SingleChoice) {
      onChange({ ...draft, payload: { ...draft.payload, correctOptionId: option.id } });
      return;
    }
    const others = draft.payload.correctOptionIds.filter((optionId) => optionId !== option.id);
    // Kept in the order of the options, so the saved list does not depend on the clicking order.
    const correctOptionIds = options
      .map((item) => item.id)
      .filter((optionId) => (optionId === option.id ? checked : others.includes(optionId)));
    onChange({ ...draft, payload: { ...draft.payload, correctOptionIds } });
  }

  function addOption() {
    const option = { id: crypto.randomUUID(), text: '' };
    optionToFocus.current = option.id;
    setOptions([...options, option]);
  }

  const optionLabel = (option: Option) => `Option ${options.indexOf(option) + 1}`;

  return (
    <div className={styles.editor}>
      <TextArea
        label="Question"
        name="question"
        value={draft.payload.question}
        onChange={(event) => onChange(withQuestion(draft, event.target.value))}
        autoComplete="off"
        maxLength={EXERCISE_QUESTION_MAX_LENGTH}
        rows={2}
        error={errors.question}
      />

      <fieldset className={styles.options}>
        <legend className={styles.legend}>Options</legend>
        <p className={styles.hint}>
          {isMultiple ? 'Mark every correct option.' : 'Mark the correct option.'}
        </p>
        <div ref={listRef}>
          <SortableList
            items={options}
            getId={(option) => option.id}
            getLabel={optionLabel}
            label="Options"
            onMove={(from, to) => setOptions(moveItem(options, from, to))}
            renderItem={(option, index) => (
              <div className={styles.option} data-option-id={option.id}>
                <TextField
                  label={optionLabel(option)}
                  name={`option-${option.id}`}
                  value={option.text}
                  onChange={(event) =>
                    setOptions(
                      options.map((item) =>
                        item.id === option.id ? { ...item, text: event.target.value } : item,
                      ),
                    )
                  }
                  autoComplete="off"
                  maxLength={EXERCISE_OPTION_MAX_LENGTH}
                  error={errors[`options.${index}.text`]}
                />
                <label className={styles.correct}>
                  <input
                    type={isMultiple ? 'checkbox' : 'radio'}
                    name={`${id}-correct`}
                    checked={isCorrect(option)}
                    onChange={(event) => setCorrect(option, event.target.checked)}
                    aria-label={`${optionLabel(option)} is correct`}
                    aria-invalid={correctError ? true : undefined}
                  />
                  Correct
                </label>
              </div>
            )}
            renderActions={(option) => (
              <button
                type="button"
                className={styles.deleteButton}
                disabled={options.length <= EXERCISE_OPTIONS_MIN}
                onClick={() => setOptions(options.filter((item) => item.id !== option.id))}
                aria-label={`Delete ${optionLabel(option)}`}
              >
                <Trash2 size={20} aria-hidden="true" />
              </button>
            )}
          />
        </div>
        {(correctError ?? errors.options) && (
          <p className={styles.error} role="alert">
            {correctError ?? errors.options}
          </p>
        )}
      </fieldset>

      <div className={styles.addBar}>
        <Button
          variant="secondary"
          disabled={options.length >= EXERCISE_OPTIONS_MAX}
          onClick={addOption}
        >
          <Plus size={18} aria-hidden="true" />
          Add option
        </Button>
      </div>
    </div>
  );
}
