import { DemoSection } from './components/DemoSection/DemoSection';
import { WelcomeSection } from './components/WelcomeSection/WelcomeSection';
import styles from './Landing.module.scss';

/** Home page for guests. Server-rendered so search engines index the full text. */
export function Landing() {
  return (
    <main className={styles.page}>
      <WelcomeSection />
      <DemoSection />
    </main>
  );
}
