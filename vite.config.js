import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => ({
  base: '/five-crowns-scorekeeper/',
  plugins: [react(), tailwindcss()],
  // `npm run demo`: swap Firebase for a local stand-in with made-up games.
  resolve: mode === 'demo'
    ? { alias: [{ find: /^firebase\/.*/, replacement: fileURLToPath(new URL('./src/demo/firebase.js', import.meta.url)) }] }
    : undefined,
}));
