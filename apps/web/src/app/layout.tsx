import localFont from 'next/font/local';
import { designTokenStyles } from './design-tokens';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { productConfig } from '@jobsnap/core';
import { getServerEnv } from '@/env/server';
import './globals.css';

const inter = localFont({
  src: [
    { path: '../../../../packages/design-tokens/fonts/Inter-400.ttf', weight: '400' },
    { path: '../../../../packages/design-tokens/fonts/Inter-600.ttf', weight: '600' },
    { path: '../../../../packages/design-tokens/fonts/Inter-700.ttf', weight: '700' },
  ],
  variable: '--jobsnap-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: `${productConfig.name} — Foundation`,
  description: 'Phase 0 technical foundation verification.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  getServerEnv();
  return (
    <html lang="en" className={inter.variable}>
      <head>
        <style>{designTokenStyles}</style>
      </head>
      <body>{children}</body>
    </html>
  );
}
