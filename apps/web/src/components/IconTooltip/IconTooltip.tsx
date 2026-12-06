'use client';

import { clsx } from 'clsx';
import { useEffect, useRef, useState, type ReactNode } from 'react';

import styles from './IconTooltip.module.scss';

interface IconTooltipProps {
  /** The icon, marked `aria-hidden`; `label` names it. */
  icon: ReactNode;
  /** Shown in the tooltip and read by screen readers as the button's name. */
  label: string;
  className?: string;
}

/**
 * An icon that explains itself in a tooltip: on hover and keyboard focus with a mouse, on tap on touch
 * screens (they have no hover, and the native `title` never shows there).
 */
export function IconTooltip({ icon, label, className }: IconTooltipProps) {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    function closeOnOutsidePointer(event: PointerEvent) {
      if (event.target instanceof Node && rootRef.current?.contains(event.target)) return;
      setIsOpen(false);
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setIsOpen(false);
    }

    document.addEventListener('pointerdown', closeOnOutsidePointer);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePointer);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isOpen]);

  return (
    <span ref={rootRef} className={clsx(styles.root, isOpen && styles.open, className)}>
      <button
        type="button"
        className={styles.button}
        aria-label={label}
        onClick={() => setIsOpen((open) => !open)}
        onBlur={() => setIsOpen(false)}
      >
        {icon}
      </button>
      {/* Always in the DOM so CSS can show it on hover and focus. Hidden from screen readers: the
          button's name already says the same, and reading it twice is noise. */}
      <span className={styles.tooltip} aria-hidden="true">
        {label}
      </span>
    </span>
  );
}
