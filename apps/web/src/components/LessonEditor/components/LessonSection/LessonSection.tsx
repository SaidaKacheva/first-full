import { Pencil, Plus } from 'lucide-react';
import Link from 'next/link';
import { useId, type ReactNode } from 'react';

import styles from './LessonSection.module.scss';

interface LessonSectionProps {
  title: string;
  /** The page that edits this part of the lesson. */
  href: string;
  /** Whether the part has anything yet: a pencil to edit it, or "+ add" to start it. */
  hasContent: boolean;
  /** Accessible names of the link, e.g. "Edit article" and "Add article". */
  editLabel: string;
  addLabel: string;
  /** A short summary under the title, e.g. the number of exercises. */
  children?: ReactNode;
}

/** A part of the lesson edited on its own page: its title and a link there. */
export function LessonSection({
  title,
  href,
  hasContent,
  editLabel,
  addLabel,
  children,
}: LessonSectionProps) {
  const titleId = useId();

  return (
    <section className={styles.section} aria-labelledby={titleId}>
      <div className={styles.header}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        {hasContent ? (
          <Link className={styles.iconLink} href={href} aria-label={editLabel}>
            <Pencil size={20} aria-hidden="true" />
          </Link>
        ) : (
          <Link className={styles.addLink} href={href} aria-label={addLabel}>
            <Plus size={18} aria-hidden="true" />
            add
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}
