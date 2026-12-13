import { Bold, Italic, Link } from 'lucide-react';
import type { MouseEvent } from 'react';

import styles from './FormatToolbar.module.scss';

interface FormatToolbarProps {
  /** Names the field the buttons format, e.g. "Paragraph". */
  label: string;
  onBold: () => void;
  onItalic: () => void;
  onLink: () => void;
}

// Pressing a button would move focus off the textarea; keeping it there keeps the selection visible
// and the on-screen keyboard open.
function keepFocus(event: MouseEvent<HTMLButtonElement>) {
  event.preventDefault();
}

/** Buttons that wrap the selected text in inline markup. */
export function FormatToolbar({ label, onBold, onItalic, onLink }: FormatToolbarProps) {
  return (
    <div className={styles.toolbar} role="group" aria-label={`${label} formatting`}>
      <button
        type="button"
        className={styles.button}
        aria-label="Bold"
        onMouseDown={keepFocus}
        onClick={onBold}
      >
        <Bold size={20} aria-hidden="true" />
      </button>
      <button
        type="button"
        className={styles.button}
        aria-label="Italic"
        onMouseDown={keepFocus}
        onClick={onItalic}
      >
        <Italic size={20} aria-hidden="true" />
      </button>
      <button
        type="button"
        className={styles.button}
        aria-label="Add link"
        onMouseDown={keepFocus}
        onClick={onLink}
      >
        <Link size={20} aria-hidden="true" />
      </button>
    </div>
  );
}
