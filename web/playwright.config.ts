import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 240_000,
  expect: { timeout: 10_000 },
  workers: 1,
  reporter: 'list',
  use: { ...devices['Pixel 7'], baseURL: 'http://localhost:4173', locale: 'pt-PT', timezoneId: 'Europe/Lisbon', actionTimeout: 10_000 },
  webServer: { command: 'npx vite preview --mode e2e --outDir dist-e2e --port 4173 --strictPort', port: 4173 },
});
