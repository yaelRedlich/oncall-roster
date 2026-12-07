import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // The browser talks to one origin; /api is forwarded to the Express server
    proxy: { '/api': 'http://localhost:4000' },
  },
});
