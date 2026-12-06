'use client';

import { Plus } from 'lucide-react';

import { Button } from '@/components/Button/Button';
import { FormMessage } from '@/components/FormMessage/FormMessage';
import { usePasskeySupport } from '@/lib/platform/passkey';

import { LOAD_STATUS, usePasskeys } from './common/usePasskeys';
import { PasskeyItem } from './components/PasskeyItem/PasskeyItem';
import styles from './PasskeyList.module.scss';

const ICON_SIZE = 20;

/** Profile section: the user's passkeys and a button to add one on this device. */
export function PasskeyList() {
  const isSupported = usePasskeySupport();
  const { passkeys, status, error, isAdding, reload, add, rename, remove } = usePasskeys();

  return (
    <section className={styles.section} aria-labelledby="passkeys-title">
      <div className={styles.header}>
        <h2 id="passkeys-title" className={styles.title}>
          Passkeys
        </h2>
        {isSupported && status === LOAD_STATUS.Ready && (
          <button
            type="button"
            className={styles.addButton}
            aria-label="Add a passkey"
            disabled={isAdding}
            aria-busy={isAdding || undefined}
            onClick={() => void add()}
          >
            <Plus size={ICON_SIZE} aria-hidden="true" />
          </button>
        )}
      </div>
      <p className={styles.muted}>
        Sign in with your fingerprint, face or screen lock instead of a password.
      </p>

      {status === LOAD_STATUS.Loading && <p className={styles.muted}>Loading…</p>}

      {status === LOAD_STATUS.Error && (
        <div className={styles.error} role="alert">
          <p>{error}</p>
          <Button variant="secondary" onClick={reload}>
            Try again
          </Button>
        </div>
      )}

      {status === LOAD_STATUS.Ready && (
        <>
          {passkeys.length === 0 ? (
            <p className={styles.muted}>You have no passkeys yet.</p>
          ) : (
            <ul className={styles.list} aria-label="Your passkeys">
              {passkeys.map((passkey) => (
                <PasskeyItem
                  key={passkey.id}
                  passkey={passkey}
                  onRename={rename}
                  onRemove={remove}
                />
              ))}
            </ul>
          )}
          <FormMessage message={error} />
        </>
      )}

      {isSupported === false && (
        <p className={styles.muted}>Passkeys are not supported on this device or browser.</p>
      )}
    </section>
  );
}
