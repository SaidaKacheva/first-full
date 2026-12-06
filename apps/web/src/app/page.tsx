import type { Metadata } from 'next';

import { Landing } from '@/components/Landing/Landing';
import { TodoApp } from '@/components/TodoApp/TodoApp';
import { getCurrentProfile } from '@/lib/api/session.server';

const DESCRIPTION = 'Welcome to STrainer — a simple place to keep track of your tasks.';

// Crawlers visit as guests, so this describes the landing.
export const metadata: Metadata = {
  description: DESCRIPTION,
  openGraph: { type: 'website', title: 'STrainer', description: DESCRIPTION },
};

export default async function HomePage() {
  // Guests must always get the landing (it is the page search engines index), so an unreachable
  // API shows the landing instead of the error page.
  const profile = await getCurrentProfile().catch(() => null);

  return profile ? <TodoApp /> : <Landing />;
}
