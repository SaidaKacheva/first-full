'use client';

import { Button } from '@/components/Button/Button';
import { usePasskeySupport } from '@/lib/platform/passkey';

import { LOAD_STATUS, usePasskeys } from './common/usePasskeys';
import { PasskeyItem } from './components/PasskeyItem/PasskeyItem';
import styles from './PasskeyList.module.scss';

/** Profile section: the user's passkeys and a button to add one on this device. */
export function PasskeyList() {
  const isSupported = usePasskeySupport();
  const { passkeys, status, error, isAdding, reload, add, rename, remove } = usePasskeys();

  return (
    <section className={styles.section} aria-labelledby="passkeys-title">
      <h2 id="passkeys-title" className={styles.title}>
        Passkeys
      </h2>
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
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
        </>
      )}

      {isSupported === false && (
        <p className={styles.muted}>Passkeys are not supported on this device or browser.</p>
      )}
      {isSupported && status === LOAD_STATUS.Ready && (
        <Button variant="secondary" isLoading={isAdding} onClick={() => void add()}>
          Add a passkey
        </Button>
      )}
    </section>
  );
}
