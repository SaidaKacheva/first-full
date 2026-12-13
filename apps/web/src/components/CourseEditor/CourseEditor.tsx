'use client';

import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Button } from '@/components/Button/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog/ConfirmDialog';
import { CourseForm } from '@/components/CourseForm/CourseForm';
import { LessonList } from '@/components/LessonList/LessonList';
import { PageCard } from '@/components/PageCard/PageCard';
import { getAuthErrorMessage } from '@/lib/api/auth';
import { LOAD_STATUS } from '@/lib/api/loadStatus';

import { useCourse } from './common/useCourse';
import styles from './CourseEditor.module.scss';

interface CourseEditorProps {
  courseId: string;
}

const backLink = (
  <Link href="/">
    <ArrowLeft size={18} aria-hidden="true" />
    All courses
  </Link>
);

/** A course's page: its fields, saved with Save, and deleting it. */
export function CourseEditor({ courseId }: CourseEditorProps) {
  const router = useRouter();
  const { course, status, error, reload, save, remove } = useCourse(courseId);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isFormDirty, setIsFormDirty] = useState(false);

  async function handleDelete() {
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await remove();
      router.push('/');
    } catch (removeError) {
      setDeleteError(getAuthErrorMessage(removeError));
      setIsDeleting(false);
    }
  }

  if (status === LOAD_STATUS.Ready && course) {
    return (
      <PageCard title={course.title} backLink={backLink}>
        <CourseForm
          initialValues={{ title: course.title, description: course.description ?? '' }}
          submitLabel="Save"
          savedMessage="Course saved."
          onSubmit={save}
          onDirtyChange={setIsFormDirty}
        />
        <LessonList courseId={courseId} hasUnsavedChanges={isFormDirty} />
        <div className={styles.danger}>
          <Button
            variant="danger"
            onClick={() => {
              setDeleteError(null);
              setIsDeleteOpen(true);
            }}
          >
            Delete course
          </Button>
        </div>
        <ConfirmDialog
          isOpen={isDeleteOpen}
          title="Delete course?"
          message={`“${course.title}” and everything in it will be deleted. This cannot be undone.`}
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
      <PageCard title="Course not found" backLink={backLink}>
        <p className={styles.muted}>It may have been deleted, or the link is wrong.</p>
      </PageCard>
    );
  }

  return (
    <PageCard title="Course" backLink={backLink}>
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
