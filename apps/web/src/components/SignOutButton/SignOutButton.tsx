'use client';

import { LogOut } from 'lucide-react';

import { Button } from '@/components/Button/Button';
import { FormMessage } from '@/components/FormMessage/FormMessage';
import { useSignOut } from '@/lib/auth/useSignOut';

import styles from './SignOutButton.module.scss';

export function SignOutButton() {
  const { isSigningOut, signOutError, signOut } = useSignOut();

  return (
    <div className={styles.wrapper}>
      <Button variant="danger" isLoading={isSigningOut} onClick={() => void signOut()}>
        <LogOut size={18} aria-hidden="true" />
        Sign out
      </Button>
      <FormMessage message={signOutError} />
    </div>
  );
}
