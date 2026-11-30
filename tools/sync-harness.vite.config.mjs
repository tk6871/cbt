/* 학습 기록 동기화 검사용 브라우저 진입점의 Vite 빌드를 설정한다. */

import { defineConfig } from 'vite';

export default defineConfig({
  publicDir: false,
  define: { 'process.env.NODE_ENV': JSON.stringify('test') },
  build: {
    outDir: 'work',
    emptyOutDir: false,
    lib: {
      entry: 'tools/sync-test-harness.ts',
      name: 'CBTSyncFixture',
      formats: ['iife'],
      fileName: () => 'sync-test-harness.js',
    },
  },
});
