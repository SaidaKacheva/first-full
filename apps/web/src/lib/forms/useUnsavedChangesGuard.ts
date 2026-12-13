'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

/** The in-app link a click asked to follow, as a same-origin path; null to let the click through. */
function getGuardedHref(event: MouseEvent): string | null {
  // Only plain left clicks navigate this tab; modified clicks open new tabs or windows.
  if (event.defaultPrevented || event.button !== 0) return null;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;

  const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
  if (!(anchor instanceof HTMLAnchorElement)) return null;
  if ((anchor.target && anchor.target !== '_self') || anchor.hasAttribute('download')) return null;

  const url = new URL(anchor.href);
  if (url.origin !== window.location.origin) return null;
  // A link to this very page (e.g. an in-page anchor) does not leave the form.
  if (url.pathname === window.location.pathname && url.search === window.location.search) {
    return null;
  }
  return `${url.pathname}${url.search}${url.hash}`;
}

/**
 * Warns before unsaved changes are lost. While `isDirty`, closing or reloading the tab shows the
 * browser's own prompt, and following an in-app link asks first: the returned state drives a
 * ConfirmDialog. The App Router cannot block other navigations, so the browser and Android back
 * button pass unasked (see docs/webview/navigation.md).
 */
export function useUnsavedChangesGuard(isDirty: boolean) {
  const router = useRouter();
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  useEffect(() => {
    if (!isDirty) return;

    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
    }

    function handleClick(event: MouseEvent) {
      const href = getGuardedHref(event);
      if (href === null) return;

      // Capture phase on document runs before Next.js <Link> sees the click; stopping it there
      // keeps the router from navigating.
      event.preventDefault();
      event.stopPropagation();
      setPendingHref(href);
    }

    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('click', handleClick, true);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('click', handleClick, true);
    };
  }, [isDirty]);

  const confirmLeave = useCallback(() => {
    if (pendingHref === null) return;
    setPendingHref(null);
    router.push(pendingHref);
  }, [pendingHref, router]);

  const cancelLeave = useCallback(() => {
    setPendingHref(null);
  }, []);

  return { isLeaveDialogOpen: pendingHref !== null, confirmLeave, cancelLeave };
}
