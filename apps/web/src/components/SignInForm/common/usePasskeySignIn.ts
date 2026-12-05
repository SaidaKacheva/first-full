'use client';

import { useEffect, useEffectEvent, useState } from 'react';

import {
  authApi,
  cancelPasskeyRequest,
  getAuthErrorMessage,
  isPasskeyCancelled,
} from '@/lib/api/auth';
import { isPasskeyAutofillSupported, usePasskeySupport } from '@/lib/platform/passkey';

/**
 * Passkey sign-in for the sign-in form: a button that opens the browser's passkey dialog, and
 * autofill, where the browser lists passkeys under the email field.
 */
export function usePasskeySignIn(onSuccess: () => void) {
  const isSupported = usePasskeySupport();
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleSuccess = useEffectEvent(onSuccess);

  // Autofill waits in the background until the user picks a passkey. Starting another passkey
  // request (the button) cancels it, so cancellations are expected and stay silent.
  useEffect(() => {
    // An object, not a boolean: the flag flips after the closures below are created.
    const request = { isActive: true };

    void isPasskeyAutofillSupported().then(async (isAvailable) => {
      if (!isAvailable) return;
      try {
        await authApi.signInWithPasskey({ autoFill: true });
        if (request.isActive) handleSuccess();
      } catch (autofillError) {
        if (request.isActive && !isPasskeyCancelled(autofillError)) {
          setError(getAuthErrorMessage(autofillError));
        }
      }
    });

    return () => {
      request.isActive = false;
      cancelPasskeyRequest();
    };
  }, []);

  async function signIn() {
    setError(null);
    setIsSigningIn(true);
    try {
      await authApi.signInWithPasskey();
      onSuccess();
    } catch (signInError) {
      setError(getAuthErrorMessage(signInError));
    } finally {
      setIsSigningIn(false);
    }
  }

  return { isSupported, isSigningIn, error, signIn };
}
