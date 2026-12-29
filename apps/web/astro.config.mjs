import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import tailwindcss from '@tailwindcss/vite';
import intentDirective from './src/integrations/client-intent.ts';

export default defineConfig({
  output: 'static',
  site: 'https://allmytools.app',
  trailingSlash: 'never',
  build: {
    format: 'directory',
    inlineStylesheets: 'never',
  },
  integrations: [preact(), intentDirective()],
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'es', 'de', 'fr', 'pt', 'hi', 'ja'],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  vite: {
    plugins: [tailwindcss()],
    worker: {
      format: 'es',
    },
    optimizeDeps: {
      exclude: ['onnxruntime-web', '@wasm-zoo/qpdf'],
    },
    build: {
      target: 'es2022',
      cssMinify: true,
    },
  },
});
