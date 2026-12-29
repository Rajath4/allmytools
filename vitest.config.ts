import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: {
    alias: {
      '@allmytools/core-shell/client': path.resolve(__dirname, 'packages/core-shell/src/client.ts'),
      '@allmytools/core-shell': path.resolve(__dirname, 'packages/core-shell/src/index.ts'),
      '@allmytools/storage-opfs': path.resolve(__dirname, 'packages/storage-opfs/src/index.ts'),
      '@allmytools/worker-bridge': path.resolve(__dirname, 'packages/worker-bridge/src/index.ts'),
      '@allmytools/pdf-shared-engine': path.resolve(__dirname, 'tools/pdf-shared-engine/src/index.ts'),
      '@allmytools/bg-remover/decontamination': path.resolve(__dirname, 'tools/bg-remover/src/decontamination.ts'),
      '@allmytools/bg-remover/preset-crop': path.resolve(__dirname, 'tools/bg-remover/src/preset-crop.ts'),
    },
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    testTimeout: 30_000,
    environment: 'node',
  },
});
