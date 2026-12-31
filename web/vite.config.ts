import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react(), {
    name: 'machados-pwa-precache',
    apply: 'build',
    closeBundle() {
      const dist = resolve('dist');
      const assets = readdirSync(resolve(dist, 'assets')).sort().map((file) => `/assets/${file}`);
      const swPath = resolve(dist, 'sw.js');
      const source = readFileSync(swPath, 'utf8');
      const publicFiles = ['manifest.webmanifest', ...readdirSync(resolve(dist, 'icons')).sort().map((file) => 'icons/' + file)];
      const hash = createHash('sha256').update(source)
        .update(readFileSync(resolve(dist, 'index.html')))
        .update(JSON.stringify(assets));
      for (const file of publicFiles) hash.update(readFileSync(resolve(dist, file)));
      const version = hash.digest('hex').slice(0, 16);
      writeFileSync(swPath, source.replace('__BUILD_VERSION__', version)
        .replace('/* BUILD_ASSETS */ []', JSON.stringify(assets)));
    },
  }],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
