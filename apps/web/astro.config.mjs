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
    locales: [
      'en', 'zh', 'es', 'ar', 'id', 'pt', 'fr', 'ja', 'ru', 'de', 'hi', 'ko', 'it', 'tr', 'vi', 'bn', 'th', 'pl', 'nl', 'zh-tw',
      'ms', 'uk', 'fa', 'ur', 'ta', 'te', 'mr', 'gu', 'fil', 'he', 'cs', 'ro', 'sv', 'hu', 'el', 'ml', 'kn', 'pa', 'da', 'fi',
      'nb', 'sk', 'bg', 'hr', 'sr', 'ca', 'sw', 'ne', 'uz', 'az', 'kk', 'lt', 'sl', 'ka', 'lv', 'et',
    ],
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
