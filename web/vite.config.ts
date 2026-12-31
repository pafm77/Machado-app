import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

/** Cabeçalhos de produção (vercel.json) aplicados nos testes, com os emuladores autorizados. */
function e2eHeaders(): Record<string, string> {
  const vercel = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8')) as {
    headers: { source: string; headers: { key: string; value: string }[] }[];
  };
  const app = vercel.headers.find((h) => h.source === '/((?!__/).*)')!;
  return Object.fromEntries(app.headers.map(({ key, value }) => [key, value
    .replace("connect-src 'self'", "connect-src 'self' http://127.0.0.1:9099 http://127.0.0.1:8085")
    .replace("frame-src 'self'", "frame-src 'self' http://127.0.0.1:9099")]));
}

export default defineConfig(({ mode }) => ({
  preview: mode === 'e2e' ? { headers: e2eHeaders() } : {},
  plugins: [
    react(),
    VitePWA({
      filename: 'sw.js',
      registerType: 'prompt',
      injectRegister: false,
      manifestFilename: 'manifest.webmanifest',
      manifest: {
        name: "Machado's Family",
        short_name: "Machado's",
        description: 'Planeamento familiar privado 2027.',
        lang: 'pt-PT',
        dir: 'ltr',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#141414',
        theme_color: '#090909',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Apenas ficheiros da própria app. Não há runtimeCaching: pedidos ao Firebase nunca são guardados.
        globPatterns: ['**/*.{js,css,html,png,woff2,webmanifest}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/__\//],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  build: {
    sourcemap: false,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'firebase', test: /node_modules[\\/](@firebase|firebase|idb)[\\/]/ },
            { name: 'react', test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/ },
          ],
        },
      },
    },
    // O SDK do Firebase (Auth + Firestore offline) é um único bloco de ~600 kB, em cache pelo service worker.
    chunkSizeWarningLimit: 700,
  },
}));
