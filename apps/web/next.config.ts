import type { NextConfig } from 'next';

const config: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  transpilePackages: [
    '@jobsnap/core',
    '@jobsnap/types',
    '@jobsnap/validation',
    '@jobsnap/design-tokens',
  ],
};

export default config;
