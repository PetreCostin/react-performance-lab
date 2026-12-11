/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  base: './', // relative asset paths so the build works on GitHub Pages
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
  },
});
