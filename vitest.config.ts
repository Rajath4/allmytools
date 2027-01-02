import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: {
    alias: {
      '@allmytools/core-shell/client': path.resolve(__dirname, 'packages/core-shell/src/client.ts'),
      '@allmytools/core-shell': path.resolve(__dirname, 'packages/core-shell/src/index.ts'),
      '@allmytools/ai-runtime': path.resolve(__dirname, 'packages/ai-runtime/src/index.ts'),
      '@allmytools/storage-opfs': path.resolve(__dirname, 'packages/storage-opfs/src/index.ts'),
      '@allmytools/worker-bridge': path.resolve(__dirname, 'packages/worker-bridge/src/index.ts'),
      '@allmytools/pdf-shared-engine/thumbnails': path.resolve(__dirname, 'tools/pdf-shared-engine/src/thumbnail-renderer.ts'),
      '@allmytools/pdf-shared-engine': path.resolve(__dirname, 'tools/pdf-shared-engine/src/index.ts'),
      '@allmytools/image-shared-engine': path.resolve(__dirname, 'tools/image-shared-engine/src/index.ts'),
      '@allmytools/image-to-svg/vectorizer': path.resolve(__dirname, 'tools/image-to-svg/src/vectorizer.ts'),
      '@allmytools/image-to-text/engine': path.resolve(__dirname, 'tools/image-to-text/src/ocr-image-engine.ts'),
      '@allmytools/image-upscale/engine': path.resolve(__dirname, 'tools/image-upscale/src/upscale-engine.ts'),
      '@allmytools/magic-eraser/engine': path.resolve(__dirname, 'tools/magic-eraser/src/inpaint-engine.ts'),
      '@allmytools/json-yaml-workbench/engine': path.resolve(__dirname, 'tools/json-yaml-workbench/src/engine.ts'),
      '@allmytools/jwt-auth-inspector/engine': path.resolve(__dirname, 'tools/jwt-auth-inspector/src/engine.ts'),
      '@allmytools/text-diff/engine': path.resolve(__dirname, 'tools/text-diff/src/engine.ts'),
      '@allmytools/password-crypto-vault/engine': path.resolve(__dirname, 'tools/password-crypto-vault/src/engine.ts'),
      '@allmytools/regex-workbench/engine': path.resolve(__dirname, 'tools/regex-workbench/src/engine.ts'),
      '@allmytools/encode-transform-lab/engine': path.resolve(__dirname, 'tools/encode-transform-lab/src/engine.ts'),
      '@allmytools/pdf-impose-nup/engine': path.resolve(__dirname, 'tools/pdf-impose-nup/src/engine.ts'),
      '@allmytools/data-explorer/engine': path.resolve(__dirname, 'tools/data-explorer/src/engine.ts'),
      '@allmytools/archive-studio/engine': path.resolve(__dirname, 'tools/archive-studio/src/engine.ts'),
      '@allmytools/qr-barcode-studio/encoder': path.resolve(__dirname, 'tools/qr-barcode-studio/src/qr-encoder.ts'),
      '@allmytools/markdown-to-pdf/engine': path.resolve(__dirname, 'tools/markdown-to-pdf/src/engine.ts'),
      '@allmytools/epub-ebook-converter/engine': path.resolve(__dirname, 'tools/epub-ebook-converter/src/engine.ts'),
      '@allmytools/media-shared-engine': path.resolve(__dirname, 'tools/media-shared-engine/src/index.ts'),
      '@allmytools/ocr-pdf/engine': path.resolve(__dirname, 'tools/ocr-pdf/src/ocr-engine.ts'),
      '@allmytools/pdf-forms/engine': path.resolve(__dirname, 'tools/pdf-forms/src/forms-engine.ts'),
      '@allmytools/scan-to-pdf/engine': path.resolve(__dirname, 'tools/scan-to-pdf/src/scan-engine.ts'),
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
