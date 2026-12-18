import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base keeps built asset URLs valid when Capacitor loads dist/ inside the Android WebView.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist',
    target: 'es2020',
    chunkSizeWarningLimit: 1500,
  },
  server: {
    host: true,
    port: 5173,
  },
});
