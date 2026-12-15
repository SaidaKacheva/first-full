'use client';

import {
  defaultLessonTitle,
  LESSON_DESCRIPTION_MAX_LENGTH,
  LESSON_TITLE_MAX_LENGTH,
  LESSON_TOPIC_MAX_LENGTH,
  lessonDescriptionTextSchema,
  lessonTitleTextSchema,
  lessonTopicTextSchema,
  type Lesson,
  type UpdateLessonDto,
} from '@strainer/shared';
import type { SubmitEvent } from 'react';
import { z } from 'zod';

import { Button } from '@/components/Button/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog/ConfirmDialog';
import { FormMessage } from '@/components/FormMessage/FormMessage';
import { TextArea } from '@/components/TextArea/TextArea';
import { TextField } from '@/components/TextField/TextField';
import { useFormSubmit } from '@/lib/forms/useFormSubmit';
import { useSchemaForm } from '@/lib/forms/useSchemaForm';
import { useUnsavedChangesGuard } from '@/lib/forms/useUnsavedChangesGuard';

import styles from './LessonForm.module.scss';

interface LessonFormValues {
  title: string;
  topic: string;
  description: string;
}

interface LessonFormProps {
  lesson: Lesson;
  /** Saves the fields; resolves to the lesson as the server stored it. */
  onSubmit: (data: UpdateLessonDto) => Promise<Lesson>;
  /** Called after a successful save, with the lesson as the server stored it. */
  onSaved: (lesson: Lesson) => void;
  /** Called by Cancel: the changes are dropped without asking. */
  onCancel: () => void;
}

// The form always holds strings; the API turns blank ones into null (a blank title into the
// default "Lesson N"). Both use the same shared rules.
const lessonFormSchema = z.object({
  title: lessonTitleTextSchema,
  topic: lessonTopicTextSchema,
  description: lessonDescriptionTextSchema,
});

function toValues(lesson: Lesson): LessonFormValues {
  return {
    title: lesson.title,
    topic: lesson.topic ?? '',
    description: lesson.description ?? '',
  };
}

function isSameValues(a: LessonFormValues, b: LessonFormValues): boolean {
  return a.title === b.title && a.topic === b.topic && a.description === b.description;
}

/** A lesson's title, topic and description, saved with Save or dropped with Cancel. */
export function LessonForm({ lesson, onSubmit, onSaved, onCancel }: LessonFormProps) {
  const { values, fieldProps, validate } = useSchemaForm(lessonFormSchema, toValues(lesson));
  const { isSubmitting, formError, submit } = useFormSubmit(async (data: UpdateLessonDto) => {
    onSaved(await onSubmit(data));
  });

  const isDirty = !isSameValues(values, toValues(lesson));
  const { isLeaveDialogOpen, confirmLeave, cancelLeave } = useUnsavedChangesGuard(isDirty);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = validate();
    if (data) await submit(data);
  }

  return (
    <>
      <form className={styles.form} noValidate onSubmit={(event) => void handleSubmit(event)}>
        <TextField
          label="Title"
          // Free text: nothing for the browser to fill in, and past entries would only get in the way.
          autoComplete="off"
          hint={`Leave empty to use “${defaultLessonTitle(lesson.position)}”`}
          maxLength={LESSON_TITLE_MAX_LENGTH}
          {...fieldProps('title')}
        />
        <TextField
          label="Topic"
          autoComplete="off"
          hint="Optional"
          maxLength={LESSON_TOPIC_MAX_LENGTH}
          {...fieldProps('topic')}
        />
        <TextArea
          label="Description"
          hint="Optional"
          maxLength={LESSON_DESCRIPTION_MAX_LENGTH}
          {...fieldProps('description')}
        />
        <div className={styles.actions}>
          <FormMessage message={formError} />
          <div className={styles.buttons}>
            <Button variant="secondary" disabled={isSubmitting} onClick={onCancel}>
              Cancel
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
        message="Your changes to this lesson have not been saved."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        variant="danger"
        onConfirm={confirmLeave}
        onCancel={cancelLeave}
      />
    </>
  );
}
