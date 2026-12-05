'use client';

import { useSyncExternalStore } from 'react';

/**
 * Passkeys need the WebAuthn API. Some browsers and native WebViews lack it (see
 * docs/webview/auth.md), so passkey UI is shown only where it can work; email + password always
 * remains available.
 */
export function isPasskeySupported(): boolean {
  return typeof window !== 'undefined' && typeof window.PublicKeyCredential === 'function';
}

/** Whether the browser can offer passkeys in the autofill list of the email field. */
export async function isPasskeyAutofillSupported(): Promise<boolean> {
  // The check itself is missing in older browsers and WebViews.
  if (!isPasskeySupported() || !('isConditionalMediationAvailable' in PublicKeyCredential)) {
    return false;
  }
  return PublicKeyCredential.isConditionalMediationAvailable().catch(() => false);
}

// Support never changes while the page is open, so there is nothing to subscribe to.
const subscribe = () => () => undefined;

/**
 * Passkey support of the current device, or null while unknown (server render and hydration),
 * so the server HTML and the first client render match.
 */
export function usePasskeySupport(): boolean | null {
  return useSyncExternalStore(subscribe, isPasskeySupported, () => null);
}
