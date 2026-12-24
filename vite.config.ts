import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { tripMountsPlugin } from './scripts/vite-plugin-trip-mounts';

export default defineConfig({
  plugins: [react(), tripMountsPlugin()],
  build: {
    assetsDir: 'assets/app'
  },
  test: {
    environment: 'node'
  }
});
