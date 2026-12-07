import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages sert le site sous /cites-et-merveilles/
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/cites-et-merveilles/' : '/',
  plugins: [react()],
  test: { include: ['src/**/*.test.ts'] },
}));
