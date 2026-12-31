import { defineConfig } from 'vitest/config';

// Separado do vite.config.ts para os testes não carregarem o plugin PWA.
export default defineConfig({ test: { fileParallelism: false, testTimeout: 30_000 } });
