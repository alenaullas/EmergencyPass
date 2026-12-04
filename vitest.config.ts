import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    testTimeout: 20000,
    fileParallelism: false
  },
  resolve: {
    alias: {
      '@emergency-pass/shared': path.resolve(__dirname, './shared/src/index.ts')
    }
  }
});
