import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

import { HydrationMarker } from '@/components/HydrationMarker';
import { SiteHeader } from '@/components/SiteHeader/SiteHeader';

import './globals.scss';

export const metadata: Metadata = {
  title: 'Todos',
  description: 'Fullstack starter: Next.js + Express + PostgreSQL',
  // Prevent iOS from turning numbers into tappable phone links.
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // Lets the page draw under notches; content is kept clear via safe-area insets.
  viewportFit: 'cover',
  themeColor: '#f6f7f9',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SiteHeader />
        {children}
        <HydrationMarker />
      </body>
    </html>
  );
}
