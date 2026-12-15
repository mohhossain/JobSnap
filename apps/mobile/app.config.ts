import type { ExpoConfig } from 'expo/config';
import { productConfig } from '@jobsnap/core';

const config: ExpoConfig = {
  name: productConfig.name,
  slug: 'jobsnap',
  scheme: 'jobsnap',
  version: '0.0.0',
  orientation: 'portrait',
  userInterfaceStyle: 'automatic',
  plugins: ['expo-router'],
  experiments: { typedRoutes: true },
  web: { bundler: 'metro', output: 'single' },
};

export default config;
