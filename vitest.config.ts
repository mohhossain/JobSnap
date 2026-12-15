import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['packages/**/*.test.ts', 'apps/{web,mobile}/**/*.test.ts', 'scripts/**/*.test.ts'],
    clearMocks: true,
    restoreMocks: true,
  },
});
