import styles from './DemoSection.module.scss';

const TITLE_ID = 'demo-title';

/** Product demo on the landing. */
export function DemoSection() {
  return (
    <section className={styles.section} aria-labelledby={TITLE_ID}>
      <h2 id={TITLE_ID} className={styles.title}>
        See how it works
      </h2>
    </section>
  );
}
