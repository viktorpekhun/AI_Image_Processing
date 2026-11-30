import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    // The package "main" entry needs the optional gpu.js peer, which is not installed (see .npmrc).
    // The browser bundle is self-contained and runs in Node as well.
    alias: { 'brain.js': fileURLToPath(new URL('./node_modules/brain.js/dist/browser.js', import.meta.url)) },
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    testTimeout: 30_000,
  },
});
