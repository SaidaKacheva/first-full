import type { Lesson } from '@strainer/shared';

import styles from './LessonDetails.module.scss';

interface LessonDetailsProps {
  lesson: Lesson;
}

/** The saved title, topic and description of a lesson, as text. */
export function LessonDetails({ lesson }: LessonDetailsProps) {
  const rows = [
    { label: 'Title:', value: lesson.title },
    { label: 'Topic:', value: lesson.topic },
    { label: 'Description:', value: lesson.description },
  ];

  return (
    <dl className={styles.details}>
      {rows.map(({ label, value }) => (
        <div key={label} className={styles.row}>
          <dt className={styles.label}>{label}</dt>
          <dd className={value ? styles.value : styles.empty}>{value ?? 'Not set'}</dd>
        </div>
      ))}
    </dl>
  );
}
