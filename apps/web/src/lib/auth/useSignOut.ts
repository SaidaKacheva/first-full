'use client';

import { useRouter } from 'next/navigation';

import { authApi } from '@/lib/api/auth';
import { useFormSubmit } from '@/lib/forms/useFormSubmit';

/** Ends the session and sends the visitor to sign in; shared by every sign-out control. */
export function useSignOut() {
  const router = useRouter();
  const { isSubmitting, formError, submit } = useFormSubmit(authApi.signOut);

  async function signOut() {
    if (!(await submit(undefined))) return;

    router.replace('/sign-in');
    router.refresh();
  }

  return { isSigningOut: isSubmitting, signOutError: formError, signOut };
}
