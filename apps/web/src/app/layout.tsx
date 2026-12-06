import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

import { HydrationMarker } from '@/components/HydrationMarker';
import { PageScrollbar } from '@/components/PageScrollbar/PageScrollbar';
import { SiteHeader } from '@/components/SiteHeader/SiteHeader';
import { ACTIVE_THEME } from '@/lib/theme/theme';
import { getThemeMode } from '@/lib/theme/theme.server';

import './globals.scss';

export const metadata: Metadata = {
  title: { default: 'STrainer', template: '%s · STrainer' },
  // Name for the home-screen shortcut and installed-app listings.
  applicationName: 'STrainer',
  description: 'Fullstack starter: Next.js + Express + PostgreSQL',
  // Prevent iOS from turning numbers into tappable phone links.
  formatDetection: { telephone: false },
  icons: { icon: '/logo.svg', apple: '/apple-touch-icon.png' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // Lets the page draw under notches; content is kept clear via safe-area insets.
  viewportFit: 'cover',
  // Browser/status bar color. Mirrors the header surface of each mode (`src/styles/themes`): metadata
  // cannot read CSS variables.
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#1c2627' },
  ],
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const themeMode = await getThemeMode();

  return (
    <html lang="en" data-theme={ACTIVE_THEME} data-theme-mode={themeMode}>
      <body>
        <SiteHeader />
        {children}
        <HydrationMarker />
        <PageScrollbar />
      </body>
    </html>
  );
}
