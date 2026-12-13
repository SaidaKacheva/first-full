'use client';

import type { LessonSummary } from '@strainer/shared';
import { Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useId, useState } from 'react';

import { Button } from '@/components/Button/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog/ConfirmDialog';
import { FormMessage } from '@/components/FormMessage/FormMessage';
import { SortableList } from '@/components/SortableList/SortableList';
import { getAuthErrorMessage } from '@/lib/api/auth';
import { LOAD_STATUS } from '@/lib/api/loadStatus';

import { useLessons } from './common/useLessons';
import styles from './LessonList.module.scss';

interface LessonListProps {
  courseId: string;
  /** The course form above has unsaved changes, which opening a new lesson would throw away. */
  hasUnsavedChanges: boolean;
}

/** The lessons of a course: added, reordered and deleted at once, without the course's Save. */
export function LessonList({ courseId, hasUnsavedChanges }: LessonListProps) {
  const router = useRouter();
  const titleId = useId();
  const { lessons, status, error, actionError, isReordering, reload, add, move, remove } =
    useLessons(courseId);
  const [isAdding, setIsAdding] = useState(false);
  const [isDiscardOpen, setIsDiscardOpen] = useState(false);
  const [lessonToDelete, setLessonToDelete] = useState<LessonSummary | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function addAndOpen() {
    setIsDiscardOpen(false);
    setIsAdding(true);
    const lesson = await add();
    if (lesson) {
      router.push(`/courses/${courseId}/lessons/${lesson.id}`);
      return;
    }
    setIsAdding(false);
  }

  function handleAdd() {
    // Opening the new lesson is a router navigation, which the unsaved-changes guard cannot see.
    if (hasUnsavedChanges) {
      setIsDiscardOpen(true);
      return;
    }
    void addAndOpen();
  }

  async function handleDelete() {
    if (!lessonToDelete) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await remove(lessonToDelete.id);
      setLessonToDelete(null);
    } catch (removeError) {
      setDeleteError(getAuthErrorMessage(removeError));
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <section className={styles.section} aria-labelledby={titleId}>
      <div className={styles.header}>
        <h2 id={titleId} className={styles.title}>
          Lessons
        </h2>
        {status === LOAD_STATUS.Ready && (
          <Button variant="secondary" isLoading={isAdding} onClick={handleAdd}>
            <Plus size={18} aria-hidden="true" />
            Add lesson
          </Button>
        )}
      </div>

      {status === LOAD_STATUS.Loading && <p className={styles.muted}>Loading…</p>}

      {status === LOAD_STATUS.Error && (
        <div className={styles.errorState} role="alert">
          <p>{error}</p>
          <button type="button" className={styles.retryButton} onClick={reload}>
            Try again
          </button>
        </div>
      )}

      {status === LOAD_STATUS.Ready && (
        <>
          <FormMessage message={actionError} />
          {lessons.length === 0 ? (
            <p className={styles.muted}>No lessons yet.</p>
          ) : (
            <SortableList
              items={lessons}
              getId={(lesson) => lesson.id}
              getLabel={(lesson) => lesson.title}
              label="Lessons"
              disabled={isReordering}
              onMove={move}
              renderItem={(lesson) => (
                <Link className={styles.lesson} href={`/courses/${courseId}/lessons/${lesson.id}`}>
                  <span className={styles.lessonTitle}>
                    {lesson.position}. {lesson.title}
                  </span>
                  {lesson.topic && <span className={styles.lessonTopic}>{lesson.topic}</span>}
                </Link>
              )}
              renderActions={(lesson) => (
                <button
                  type="button"
                  className={styles.deleteButton}
                  disabled={isReordering}
                  onClick={() => {
                    setDeleteError(null);
                    setLessonToDelete(lesson);
                  }}
                  aria-label={`Delete ${lesson.title}`}
                >
                  <Trash2 size={20} aria-hidden="true" />
                </button>
              )}
            />
          )}
        </>
      )}

      <ConfirmDialog
        isOpen={lessonToDelete !== null}
        title="Delete lesson?"
        message={`“${lessonToDelete?.title ?? ''}” and everything in it will be deleted. This cannot be undone.`}
        confirmLabel="Delete"
        variant="danger"
        isLoading={isDeleting}
        error={deleteError}
        onConfirm={() => void handleDelete()}
        onCancel={() => setLessonToDelete(null)}
      />
      <ConfirmDialog
        isOpen={isDiscardOpen}
        title="Discard changes?"
        message="Your changes to this course have not been saved."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        variant="danger"
        onConfirm={() => void addAndOpen()}
        onCancel={() => setIsDiscardOpen(false)}
      />
    </section>
  );
}
