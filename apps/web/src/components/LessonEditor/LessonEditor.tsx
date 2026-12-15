'use client';

import { ArrowLeft, Eye, Pencil } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { Button } from '@/components/Button/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog/ConfirmDialog';
import { LessonForm } from '@/components/LessonForm/LessonForm';
import { PageCard } from '@/components/PageCard/PageCard';
import { getAuthErrorMessage } from '@/lib/api/auth';
import { LOAD_STATUS } from '@/lib/api/loadStatus';

import { useExerciseCount } from './common/useExerciseCount';
import { useLesson } from './common/useLesson';
import { LessonDetails } from './components/LessonDetails/LessonDetails';
import { LessonSection } from './components/LessonSection/LessonSection';
import styles from './LessonEditor.module.scss';

interface LessonEditorProps {
  courseId: string;
  lessonId: string;
}

/**
 * A lesson's page: its title, topic and description, edited in place; links to the pages that edit
 * its article and its practice; and deleting it.
 */
export function LessonEditor({ courseId, lessonId }: LessonEditorProps) {
  const router = useRouter();
  const { lesson, status, error, reload, save, remove } = useLesson(courseId, lessonId);
  const exerciseCount = useExerciseCount(lessonId);
  const [isEditing, setIsEditing] = useState(false);
  const detailsRef = useRef<HTMLDivElement>(null);
  const editButtonRef = useRef<HTMLButtonElement>(null);
  // Skips moving focus on the first render: only an opened or closed form moves it.
  const wasEditingRef = useRef(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // The form takes the focus when it opens and gives it back to the pencil when it closes.
  useEffect(() => {
    if (isEditing) detailsRef.current?.querySelector('input')?.focus();
    else if (wasEditingRef.current) editButtonRef.current?.focus();
    wasEditingRef.current = isEditing;
  }, [isEditing]);

  const courseHref = `/courses/${courseId}`;
  const lessonHref = `${courseHref}/lessons/${lessonId}`;
  const backLink = (
    <Link href={courseHref}>
      <ArrowLeft size={18} aria-hidden="true" />
      Back to course
    </Link>
  );

  async function handleDelete() {
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await remove();
      router.push(courseHref);
    } catch (removeError) {
      setDeleteError(getAuthErrorMessage(removeError));
      setIsDeleting(false);
    }
  }

  if (status === LOAD_STATUS.Ready && lesson) {
    return (
      <PageCard
        title={lesson.title}
        backLink={backLink}
        actions={
          <div className={styles.actions}>
            {/* Shows the saved lesson; leaving with unsaved changes asks first, like any other link. */}
            <Link className={styles.previewLink} href={`${lessonHref}/preview`}>
              <Eye size={18} aria-hidden="true" />
              Preview
            </Link>
            {!isEditing && (
              <button
                ref={editButtonRef}
                type="button"
                className={styles.iconButton}
                aria-label="Edit lesson details"
                onClick={() => setIsEditing(true)}
              >
                <Pencil size={20} aria-hidden="true" />
              </button>
            )}
          </div>
        }
      >
        <div ref={detailsRef}>
          {isEditing ? (
            <LessonForm
              lesson={lesson}
              onSubmit={save}
              onSaved={() => setIsEditing(false)}
              onCancel={() => setIsEditing(false)}
            />
          ) : (
            <LessonDetails lesson={lesson} />
          )}
        </div>
        <LessonSection
          title="Article"
          href={`${lessonHref}/article`}
          hasContent={lesson.article.blocks.length > 0}
          editLabel="Edit article"
          addLabel="Add article"
        />
        <LessonSection
          title="Practice"
          href={`${lessonHref}/practice`}
          // While the count is unknown, the pencil: it opens the same page either way.
          hasContent={exerciseCount !== 0}
          editLabel="Edit practice"
          addLabel="Add practice"
        >
          {exerciseCount !== null && exerciseCount > 0 && (
            <p className={styles.muted}>
              {exerciseCount === 1 ? '1 exercise' : `${exerciseCount} exercises`}
            </p>
          )}
        </LessonSection>
        <div className={styles.danger}>
          <Button
            variant="danger"
            onClick={() => {
              setDeleteError(null);
              setIsDeleteOpen(true);
            }}
          >
            Delete lesson
          </Button>
        </div>
        <ConfirmDialog
          isOpen={isDeleteOpen}
          title="Delete lesson?"
          message={`“${lesson.title}” and everything in it will be deleted. This cannot be undone.`}
          confirmLabel="Delete"
          variant="danger"
          isLoading={isDeleting}
          error={deleteError}
          onConfirm={() => void handleDelete()}
          onCancel={() => setIsDeleteOpen(false)}
        />
      </PageCard>
    );
  }

  if (status === LOAD_STATUS.NotFound) {
    return (
      <PageCard title="Lesson not found" backLink={backLink}>
        <p className={styles.muted}>It may have been deleted, or the link is wrong.</p>
      </PageCard>
    );
  }

  return (
    <PageCard title="Lesson" backLink={backLink}>
      {status === LOAD_STATUS.Error ? (
        <div className={styles.errorState} role="alert">
          <p>{error}</p>
          <button type="button" className={styles.retryButton} onClick={reload}>
            Try again
          </button>
        </div>
      ) : (
        <p className={styles.muted}>Loading…</p>
      )}
    </PageCard>
  );
}
