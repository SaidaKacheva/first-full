'use client';

import { clsx } from 'clsx';
import { useEffect, useRef, useState } from 'react';

import styles from './PageScrollbar.module.scss';

/** How long the thumb stays visible after the page stops moving. */
export const SCROLL_IDLE_DELAY_MS = 800;
const MIN_THUMB_HEIGHT = 32;
// Gap between the thumb and the window edges, matching `.thumb` in the styles.
const EDGE_GAP = 2;

/** Thumb size and offset for the page's scroll position; null when the page does not scroll. */
export function getThumbGeometry(viewportHeight: number, scrollHeight: number, scrollTop: number) {
  const maxScroll = scrollHeight - viewportHeight;
  if (maxScroll <= 0) return null;

  const track = viewportHeight - 2 * EDGE_GAP;
  const height = Math.max(MIN_THUMB_HEIGHT, (track * viewportHeight) / scrollHeight);
  // Rubber-band scrolling can report positions outside the range.
  const progress = Math.min(Math.max(scrollTop / maxScroll, 0), 1);
  return { height, top: progress * (track - height) };
}

/**
 * A thin scroll thumb drawn over the page while it scrolls. The native desktop scrollbar is hidden
 * (globals.scss) because it takes room and shifts the layout when it appears; this one takes none.
 * It only shows the position: wheel, keyboard and touch scrolling stay native.
 */
export function PageScrollbar() {
  const thumbRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    let idleTimer: ReturnType<typeof setTimeout> | undefined;

    function handleScroll() {
      const thumb = thumbRef.current;
      const geometry = getThumbGeometry(root.clientHeight, root.scrollHeight, window.scrollY);
      if (!thumb || !geometry) return;

      // Written straight to the element: it changes on every scroll frame and needs no re-render.
      thumb.style.height = `${geometry.height}px`;
      thumb.style.transform = `translateY(${geometry.top}px)`;
      setIsVisible(true);
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => setIsVisible(false), SCROLL_IDLE_DELAY_MS);
    }

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      clearTimeout(idleTimer);
    };
  }, []);

  return (
    <div
      ref={thumbRef}
      className={clsx(styles.thumb, isVisible && styles.visible)}
      aria-hidden="true"
      // Decorative, with no role or text to find it by.
      data-testid="page-scrollbar"
    />
  );
}
