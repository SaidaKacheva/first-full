'use client';

import {
  COURSE_DESCRIPTION_MAX_LENGTH,
  COURSE_TITLE_MAX_LENGTH,
  courseDescriptionTextSchema,
  createCourseSchema,
  type CreateCourseDto,
} from '@strainer/shared';
import { useEffect, useState, type SubmitEvent } from 'react';
import { z } from 'zod';

import { Button } from '@/components/Button/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog/ConfirmDialog';
import { FORM_MESSAGE_TONE, FormMessage } from '@/components/FormMessage/FormMessage';
import { TextArea } from '@/components/TextArea/TextArea';
import { TextField } from '@/components/TextField/TextField';
import { useFormSubmit } from '@/lib/forms/useFormSubmit';
import { useSchemaForm } from '@/lib/forms/useSchemaForm';
import { useUnsavedChangesGuard } from '@/lib/forms/useUnsavedChangesGuard';

import styles from './CourseForm.module.scss';

export interface CourseFormValues {
  title: string;
  description: string;
}

interface CourseFormProps {
  initialValues?: CourseFormValues;
  submitLabel: string;
  /** Shown after a successful save until the next edit; omit when the page moves on instead. */
  savedMessage?: string;
  onSubmit: (data: CreateCourseDto) => Promise<void>;
  /** Reports unsaved changes, for navigations the guard cannot see (e.g. opening a new lesson). */
  onDirtyChange?: (isDirty: boolean) => void;
}

const EMPTY_VALUES: CourseFormValues = { title: '', description: '' };

// The form always holds strings, while the API also takes null for "no description"; both use the
// same shared rules, and the API stores a blank description as null.
const courseFormSchema = z.object({
  title: createCourseSchema.shape.title,
  description: courseDescriptionTextSchema,
});

function isSameValues(a: CourseFormValues, b: CourseFormValues): boolean {
  return a.title === b.title && a.description === b.description;
}

/** Title and description of a course, for creating one and for editing it. */
export function CourseForm({
  initialValues = EMPTY_VALUES,
  submitLabel,
  savedMessage,
  onSubmit,
  onDirtyChange,
}: CourseFormProps) {
  const { values, fieldProps, validate } = useSchemaForm(courseFormSchema, initialValues);
  const { isSubmitting, formError, submit } = useFormSubmit(onSubmit);
  // What the server has: unsaved changes are measured against it, and it moves on each save.
  const [savedValues, setSavedValues] = useState(initialValues);
  const [isJustSaved, setIsJustSaved] = useState(false);

  const isDirty = !isSameValues(values, savedValues);
  const { isLeaveDialogOpen, confirmLeave, cancelLeave } = useUnsavedChangesGuard(isDirty);

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = validate();
    if (!data) return;

    const submitted = values;
    if (await submit(data)) {
      setSavedValues(submitted);
      setIsJustSaved(true);
    }
  }

  const statusMessage = isJustSaved && !isDirty ? savedMessage : undefined;

  return (
    <>
      <form className={styles.form} noValidate onSubmit={(event) => void handleSubmit(event)}>
        <TextField
          label="Title"
          // Free text: nothing for the browser to fill in, and past entries would only get in the way.
          autoComplete="off"
          maxLength={COURSE_TITLE_MAX_LENGTH}
          required
          {...fieldProps('title')}
        />
        <TextArea
          label="Description"
          hint="Optional"
          maxLength={COURSE_DESCRIPTION_MAX_LENGTH}
          {...fieldProps('description')}
        />
        {formError ? (
          <FormMessage message={formError} />
        ) : (
          <FormMessage message={statusMessage} tone={FORM_MESSAGE_TONE.Success} />
        )}
        <div className={styles.actions}>
          <Button type="submit" isLoading={isSubmitting}>
            {submitLabel}
          </Button>
        </div>
      </form>
      <ConfirmDialog
        isOpen={isLeaveDialogOpen}
        title="Discard changes?"
        message="Your changes to this course have not been saved."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        variant="danger"
        onConfirm={confirmLeave}
        onCancel={cancelLeave}
      />
    </>
  );
}
