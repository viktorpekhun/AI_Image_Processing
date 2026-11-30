import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Both workers are module workers ({ type: 'module' }) and import shared domain
  // code plus brain.js, so they must be emitted as ES modules.
  worker: { format: 'es' },
  build: {
    target: 'es2022',
    // brain.js alone is ~540 kB; it lives only in the worker and the lazy benchmark chunk.
    chunkSizeWarningLimit: 800,
  },
});
