'use client';

import { Plus } from 'lucide-react';
import Link from 'next/link';

import { PageCard } from '@/components/PageCard/PageCard';
import { LOAD_STATUS } from '@/lib/api/loadStatus';

import { useCourses } from './common/useCourses';
import styles from './CourseList.module.scss';

/** The signed-in user's courses: the home page of the app. */
export function CourseList() {
  const { courses, status, error, reload } = useCourses();

  return (
    <PageCard
      title="Courses"
      actions={
        <Link className={styles.newCourse} href="/courses/new">
          <Plus size={18} aria-hidden="true" />
          New course
        </Link>
      }
    >
      {status === LOAD_STATUS.Loading && <p className={styles.muted}>Loading…</p>}

      {status === LOAD_STATUS.Error && (
        <div className={styles.errorState} role="alert">
          <p>{error}</p>
          <button type="button" className={styles.retryButton} onClick={reload}>
            Try again
          </button>
        </div>
      )}

      {status === LOAD_STATUS.Ready &&
        (courses.length === 0 ? (
          <p className={styles.muted}>No courses yet.</p>
        ) : (
          <ul className={styles.list} aria-label="Your courses">
            {courses.map((course) => (
              <li key={course.id}>
                <Link className={styles.course} href={`/courses/${course.id}`}>
                  <span className={styles.courseTitle}>{course.title}</span>
                  {course.description && (
                    <span className={styles.courseDescription}>{course.description}</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        ))}
    </PageCard>
  );
}
