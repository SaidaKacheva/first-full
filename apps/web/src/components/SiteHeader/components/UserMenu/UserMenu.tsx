'use client';

import { ChevronDown, LogOut, User } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';

import { FormMessage } from '@/components/FormMessage/FormMessage';
import { useSignOut } from '@/lib/auth/useSignOut';

import styles from './UserMenu.module.scss';

const ICON_SIZE = 18;

interface UserMenuProps {
  displayName: string;
}

/** Signed-in user's menu in the header: a disclosure button with links to account actions. */
export function UserMenu({ displayName }: UserMenuProps) {
  const pathname = usePathname();
  // The page the menu was opened on: navigating anywhere else closes it without an effect.
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  const isOpen = openedOn === pathname;
  const { isSigningOut, signOutError, signOut } = useSignOut();
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    function closeOnOutsidePointer(event: PointerEvent) {
      if (event.target instanceof Node && rootRef.current?.contains(event.target)) return;
      setOpenedOn(null);
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setOpenedOn(null);
      triggerRef.current?.focus();
    }

    document.addEventListener('pointerdown', closeOnOutsidePointer);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePointer);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isOpen]);

  return (
    <div className={styles.root} ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setOpenedOn(isOpen ? null : pathname)}
      >
        <span className={styles.name}>{displayName}</span>
        <ChevronDown className={styles.chevron} size={ICON_SIZE} aria-hidden="true" />
      </button>
      {isOpen && (
        <div id={panelId} className={styles.panel}>
          <ul className={styles.list}>
            <li>
              <Link className={styles.item} href="/profile" onClick={() => setOpenedOn(null)}>
                <User size={ICON_SIZE} aria-hidden="true" />
                Profile
              </Link>
            </li>
            <li>
              <button
                type="button"
                className={styles.item}
                disabled={isSigningOut}
                aria-busy={isSigningOut}
                onClick={() => void signOut()}
              >
                <LogOut className={styles.signOutIcon} size={ICON_SIZE} aria-hidden="true" />
                Sign out
              </button>
            </li>
          </ul>
          {signOutError && (
            <div className={styles.error}>
              <FormMessage message={signOutError} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
