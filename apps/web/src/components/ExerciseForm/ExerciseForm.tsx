'use client';

import { EXERCISE_TYPE, type Exercise, type ExerciseContent } from '@strainer/shared';
import { useEffect, useRef, useState, type SubmitEvent } from 'react';

import { Button } from '@/components/Button/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog/ConfirmDialog';
import { FORM_MESSAGE_TONE, FormMessage } from '@/components/FormMessage/FormMessage';
import { useFormSubmit } from '@/lib/forms/useFormSubmit';
import { useUnsavedChangesGuard } from '@/lib/forms/useUnsavedChangesGuard';

import { fromDraft, isSameDraft, toDraft, type ExerciseDraft } from './common/helpers';
import { ChoiceEditor } from './components/ChoiceEditor/ChoiceEditor';
import { FillInBlanksEditor } from './components/FillInBlanksEditor/FillInBlanksEditor';
import { TextAnswerEditor } from './components/TextAnswerEditor/TextAnswerEditor';
import styles from './ExerciseForm.module.scss';

/** What to do once the exercise is saved: which save button was used. */
export const AFTER_SAVE = { BackToList: 'back_to_list', CreateNext: 'create_next' } as const;

export type AfterSave = (typeof AFTER_SAVE)[keyof typeof AFTER_SAVE];

interface ExerciseFormProps {
  exercise: Exercise;
  /** Saves the content; resolves to the exercise as the server stored it. */
  onSubmit: (content: ExerciseContent) => Promise<Exercise>;
  /** Called after a successful save, with the button that asked for it. */
  onSaved: (afterSave: AfterSave) => void;
}

/** The content of one exercise, edited for its type and saved with Save or "Save and create next". */
export function ExerciseForm({ exercise, onSubmit, onSaved }: ExerciseFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  // Set by "Save and create next" just before it submits; any other submit is a plain Save.
  const afterSaveRef = useRef<AfterSave>(AFTER_SAVE.BackToList);
  const [draft, setDraft] = useState(() => toDraft(exercise));
  // What the server has: unsaved changes are measured against it, and it moves on each save.
  const [savedDraft, setSavedDraft] = useState(() => toDraft(exercise));
  // How many times Save found errors; above 0 they are shown and kept up to date while typing.
  const [validationCount, setValidationCount] = useState(0);
  const [isJustSaved, setIsJustSaved] = useState(false);
  const { isSubmitting, formError, submit } = useFormSubmit(
    async ({ content, afterSave }: { content: ExerciseContent; afterSave: AfterSave }) => {
      // The server stores trimmed texts, so the form shows what was saved, not what was typed.
      const saved = toDraft(await onSubmit(content));
      setDraft(saved);
      setSavedDraft(saved);
      setValidationCount(0);
      setIsJustSaved(true);
      onSaved(afterSave);
    },
  );

  const isDirty = !isSameDraft(draft, savedDraft);
  const { isLeaveDialogOpen, confirmLeave, cancelLeave } = useUnsavedChangesGuard(isDirty);
  const result = fromDraft(draft);
  const errors = validationCount > 0 && 'errors' in result ? result.errors : {};

  useEffect(() => {
    if (validationCount === 0) return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [validationCount]);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const afterSave = afterSaveRef.current;
    afterSaveRef.current = AFTER_SAVE.BackToList;
    if ('errors' in result) {
      setValidationCount((count) => count + 1);
      return;
    }
    await submit({ content: result.content, afterSave });
  }

  function renderEditor(current: ExerciseDraft) {
    switch (current.type) {
      case EXERCISE_TYPE.SingleChoice:
      case EXERCISE_TYPE.MultipleChoice:
        return <ChoiceEditor draft={current} errors={errors} onChange={setDraft} />;
      case EXERCISE_TYPE.TextAnswer:
        return <TextAnswerEditor draft={current} errors={errors} onChange={setDraft} />;
      case EXERCISE_TYPE.FillInBlanks:
        return <FillInBlanksEditor draft={current} errors={errors} onChange={setDraft} />;
    }
  }

  const statusMessage = isJustSaved && !isDirty ? 'Exercise saved.' : undefined;
  // Errors sit next to their fields, which may be out of view on a phone; this says why nothing saved.
  const validationMessage =
    validationCount > 0 && 'errors' in result ? 'Fix the highlighted fields to save.' : undefined;

  return (
    <>
      <form
        ref={formRef}
        className={styles.form}
        noValidate
        onSubmit={(event) => void handleSubmit(event)}
      >
        {renderEditor(draft)}
        {/* Stays in view on a long exercise, so Save is always one tap away. */}
        <div className={styles.saveBar}>
          {formError || validationMessage ? (
            <FormMessage message={formError ?? validationMessage} />
          ) : (
            <FormMessage message={statusMessage} tone={FORM_MESSAGE_TONE.Success} />
          )}
          <div className={styles.buttons}>
            {/* Not a submit button: Enter in a field "clicks" the first submit button, which must be Save. */}
            <Button
              variant="secondary"
              disabled={isSubmitting}
              onClick={() => {
                afterSaveRef.current = AFTER_SAVE.CreateNext;
                formRef.current?.requestSubmit();
              }}
            >
              Save and create next
            </Button>
            <Button type="submit" isLoading={isSubmitting}>
              Save
            </Button>
          </div>
        </div>
      </form>
      <ConfirmDialog
        isOpen={isLeaveDialogOpen}
        title="Discard changes?"
        message="Your changes to this exercise have not been saved."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        variant="danger"
        onConfirm={confirmLeave}
        onCancel={cancelLeave}
      />
    </>
  );
}
