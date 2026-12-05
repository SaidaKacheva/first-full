'use client';

import { AuthCard } from '@/components/AuthCard/AuthCard';
import { Button } from '@/components/Button/Button';

// Server-side data loading failed (e.g. the API is down or the connection dropped).
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <AuthCard title="Something went wrong">
      <p role="alert">We could not load this page. Check your connection and try again.</p>
      <Button onClick={retry}>Try again</Button>
    </AuthCard>
  );
}
