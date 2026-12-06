import styles from './WelcomeSection.module.scss';

const TITLE_ID = 'welcome-title';

/** Greeting at the top of the landing. Holds the page's only h1. */
export function WelcomeSection() {
  return (
    <section className={styles.section} aria-labelledby={TITLE_ID}>
      <h1 id={TITLE_ID} className={styles.title}>
        Welcome! We&apos;re glad you&apos;re here
      </h1>
    </section>
  );
}
