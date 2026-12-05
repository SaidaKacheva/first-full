'use client';

import { useEffect } from 'react';

/**
 * Sets `data-hydrated` on <html> once React has hydrated the page. Text typed into a controlled
 * input before hydration is dropped, so E2E tests wait for this flag before filling forms.
 */
export function HydrationMarker() {
  useEffect(() => {
    document.documentElement.dataset.hydrated = 'true';
  }, []);

  return null;
}
