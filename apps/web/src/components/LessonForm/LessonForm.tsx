'use client';

import {
  articleSchema,
  CHECK_MODE,
  defaultLessonTitle,
  LESSON_DESCRIPTION_MAX_LENGTH,
  LESSON_TITLE_MAX_LENGTH,
  LESSON_TOPIC_MAX_LENGTH,
  lessonDescriptionTextSchema,
  lessonTitleTextSchema,
  lessonTopicTextSchema,
  type Article,
  type CheckMode,
  type Lesson,
  type UpdateLessonDto,
} from '@strainer/shared';
import { useEffect, useState, type SubmitEvent } from 'react';
import { z } from 'zod';

import { ArticleEditor } from '@/components/ArticleEditor/ArticleEditor';
import { Button } from '@/components/Button/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog/ConfirmDialog';
import { FORM_MESSAGE_TONE, FormMessage } from '@/components/FormMessage/FormMessage';
import { SelectField } from '@/components/SelectField/SelectField';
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
  /** Saves the fields and the article; resolves to the lesson as the server stored it. */
  onSubmit: (data: UpdateLessonDto) => Promise<Lesson>;
  /** Called when the form gains or loses unsaved changes. */
  onDirtyChange?: (isDirty: boolean) => void;
}

// The form always holds strings; the API turns blank ones into null (a blank title into the
// default "Lesson N"). Both use the same shared rules.
const lessonFormSchema = z.object({
  title: lessonTitleTextSchema,
  topic: lessonTopicTextSchema,
  description: lessonDescriptionTextSchema,
});

const CHECK_MODE_OPTIONS = [
  { value: CHECK_MODE.EachExercise, label: 'Check each exercise' },
  { value: CHECK_MODE.AtEnd, label: 'Check all at the end' },
] as const;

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

function isSameArticle(a: Article, b: Article): boolean {
  return a === b || JSON.stringify(a) === JSON.stringify(b);
}

/** A lesson's title, topic, description and article, saved together with one Save. */
export function LessonForm({ lesson, onSubmit, onDirtyChange }: LessonFormProps) {
  const { values, setValues, fieldProps, validate } = useSchemaForm(
    lessonFormSchema,
    toValues(lesson),
  );
  // What the server has: unsaved changes are measured against it, and it moves on each save.
  const [savedValues, setSavedValues] = useState(() => toValues(lesson));
  const [checkMode, setCheckMode] = useState<CheckMode>(lesson.checkMode);
  const [savedCheckMode, setSavedCheckMode] = useState<CheckMode>(lesson.checkMode);
  const [article, setArticle] = useState(lesson.article);
  const [savedArticle, setSavedArticle] = useState(lesson.article);
  const [articleValidationCount, setArticleValidationCount] = useState(0);
  const [isJustSaved, setIsJustSaved] = useState(false);
  const { isSubmitting, formError, submit } = useFormSubmit(async (data: UpdateLessonDto) => {
    // The server may store something else than was typed: a blank title becomes "Lesson N".
    const lessonSaved = await onSubmit(data);
    const saved = toValues(lessonSaved);
    setValues(saved);
    setSavedValues(saved);
    setCheckMode(lessonSaved.checkMode);
    setSavedCheckMode(lessonSaved.checkMode);
    setArticle(lessonSaved.article);
    setSavedArticle(lessonSaved.article);
    setArticleValidationCount(0);
    setIsJustSaved(true);
  });

  const isDirty =
    !isSameValues(values, savedValues) ||
    checkMode !== savedCheckMode ||
    !isSameArticle(article, savedArticle);
  const { isLeaveDialogOpen, confirmLeave, cancelLeave } = useUnsavedChangesGuard(isDirty);

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = validate();
    const articleResult = articleSchema.safeParse(article);
    if (!articleResult.success) {
      setArticleValidationCount((count) => count + 1);
      return;
    }
    if (data) await submit({ ...data, checkMode, article: articleResult.data });
  }

  const statusMessage = isJustSaved && !isDirty ? 'Lesson saved.' : undefined;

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
        <SelectField
          label="Answer checking"
          name="checkMode"
          value={checkMode}
          options={CHECK_MODE_OPTIONS}
          onChange={setCheckMode}
        />
        <ArticleEditor
          article={article}
          onChange={setArticle}
          validationCount={articleValidationCount}
        />
        {/* Stays in view on a long lesson, so Save is always one tap away. */}
        <div className={styles.saveBar}>
          {formError ? (
            <FormMessage message={formError} />
          ) : (
            <FormMessage message={statusMessage} tone={FORM_MESSAGE_TONE.Success} />
          )}
          <Button type="submit" isLoading={isSubmitting}>
            Save
          </Button>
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
