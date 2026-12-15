'use client';

import { articleSchema, type Article, type Lesson, type UpdateLessonDto } from '@strainer/shared';
import { useState, type SubmitEvent } from 'react';

import { ArticleEditor } from '@/components/ArticleEditor/ArticleEditor';
import { Button } from '@/components/Button/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog/ConfirmDialog';
import { FORM_MESSAGE_TONE, FormMessage } from '@/components/FormMessage/FormMessage';
import { useFormSubmit } from '@/lib/forms/useFormSubmit';
import { useUnsavedChangesGuard } from '@/lib/forms/useUnsavedChangesGuard';

import styles from './ArticleForm.module.scss';

interface ArticleFormProps {
  lesson: Lesson;
  /** Saves the article; resolves to the lesson as the server stored it. */
  onSubmit: (data: UpdateLessonDto) => Promise<Lesson>;
}

function isSameArticle(a: Article, b: Article): boolean {
  return a === b || JSON.stringify(a) === JSON.stringify(b);
}

/** A lesson's article, saved with Save; leaving with unsaved changes asks first. */
export function ArticleForm({ lesson, onSubmit }: ArticleFormProps) {
  const [article, setArticle] = useState(lesson.article);
  // What the server has: unsaved changes are measured against it, and it moves on each save.
  const [savedArticle, setSavedArticle] = useState(lesson.article);
  const [validationCount, setValidationCount] = useState(0);
  const [isJustSaved, setIsJustSaved] = useState(false);
  const { isSubmitting, formError, submit } = useFormSubmit(async (data: UpdateLessonDto) => {
    const saved = await onSubmit(data);
    setArticle(saved.article);
    setSavedArticle(saved.article);
    setValidationCount(0);
    setIsJustSaved(true);
  });

  const isDirty = !isSameArticle(article, savedArticle);
  const { isLeaveDialogOpen, confirmLeave, cancelLeave } = useUnsavedChangesGuard(isDirty);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = articleSchema.safeParse(article);
    if (!result.success) {
      setValidationCount((count) => count + 1);
      return;
    }
    await submit({ article: result.data });
  }

  const statusMessage = isJustSaved && !isDirty ? 'Article saved.' : undefined;

  return (
    <>
      <form noValidate onSubmit={(event) => void handleSubmit(event)}>
        <ArticleEditor article={article} onChange={setArticle} validationCount={validationCount} />
        {/* Stays in view on a long article, so Save is always one tap away. */}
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
        message="Your changes to this article have not been saved."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        variant="danger"
        onConfirm={confirmLeave}
        onCancel={cancelLeave}
      />
    </>
  );
}
