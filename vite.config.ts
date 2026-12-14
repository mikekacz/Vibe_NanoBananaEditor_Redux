import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Extra hosts allowed to reach the dev server (comma separated), e.g.
//   ALLOWED_HOSTS=app.example.com,.example.com
// Unset or empty keeps Vite's default (localhost only).
const allowedHosts = (process.env.ALLOWED_HOSTS ?? '')
  .split(',')
  .map((host) => host.trim())
  .filter(Boolean);

export default defineConfig({
  server: {
    port: 3000,
    host: '0.0.0.0',
    ...(allowedHosts.length > 0 ? { allowedHosts } : {}),
  },
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
});
