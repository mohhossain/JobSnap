import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { productConfig } from '@jobsnap/core';
import { getServerEnv } from '@/env/server';
import './globals.css';

export const metadata: Metadata = {
  title: `${productConfig.name} — Foundation`,
  description: 'Phase 0 technical foundation verification.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  getServerEnv();
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
