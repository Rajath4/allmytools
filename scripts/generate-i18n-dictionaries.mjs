import fs from 'node:fs';
import path from 'node:path';
import { CHROME_A } from './i18n-chrome-a.mjs';
import { CHROME_B } from './i18n-chrome-b.mjs';
import { CHROME_KEYS } from './i18n-chrome-keys.mjs';
import { UI_EXTRAS } from './i18n-ui-extras.mjs';
import { TOOL_IDS, toolsFromRows } from './i18n-tools-ids.mjs';
import { WAVE2A_TOOL_COPY, WAVE2A_TOOL_IDS } from './i18n-wave2a.mjs';
import { WAVE2A_B2_TOOL_COPY, WAVE2A_B2_TOOL_IDS } from './i18n-wave2a-b2.mjs';
import { WAVE2D_TOOL_COPY, WAVE2D_TOOL_IDS } from './i18n-wave2d.mjs';
import { WAVE2D_B2_TOOL_COPY, WAVE2D_B2_TOOL_IDS } from './i18n-wave2d-b2.mjs';
import { WAVE2B_TOOL_COPY, WAVE2B_TOOL_IDS } from './i18n-wave2b.mjs';
import { WAVE2C_TOOL_COPY, WAVE2C_TOOL_IDS } from './i18n-wave2c.mjs';
import { WAVE2E_TOOL_COPY, WAVE2E_TOOL_IDS } from './i18n-wave2e.mjs';
import { TOOLS_NEW_1 } from './i18n-tools-new-1.mjs';
import { TOOLS_NEW_2 } from './i18n-tools-new-2.mjs';
import { TOOLS_NEW_3 } from './i18n-tools-new-3.mjs';
import { TOOLS_NEW_4 } from './i18n-tools-new-4.mjs';
import { TOOLS_NEW_5 } from './i18n-tools-new-5.mjs';
import { TOOLS_NEW_6 } from './i18n-tools-new-6.mjs';
import { TOOLS_NEW_7 } from './i18n-tools-new-7.mjs';
import { TOOLS_NEW_8 } from './i18n-tools-new-8.mjs';
import { TOOLS_NEW_9 } from './i18n-tools-new-9.mjs';
import existing from './i18n-tools-existing.json' with { type: 'json' };
import enTools from './i18n-tools-en.json' with { type: 'json' };

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT_DIR = path.join(ROOT, 'apps/web/src/i18n/catalogs');

const SUPPORTED_LOCALES = [
  'en', 'zh', 'es', 'ar', 'id', 'pt', 'fr', 'ja', 'ru', 'de', 'hi', 'ko', 'it', 'tr', 'vi', 'bn', 'th', 'pl', 'nl', 'zh-tw',
  'ms', 'uk', 'fa', 'ur', 'ta', 'te', 'mr', 'gu', 'fil', 'he', 'cs', 'ro', 'sv', 'hu', 'el', 'ml', 'kn', 'pa', 'da', 'fi',
  'nb', 'sk', 'bg', 'hr', 'sr', 'ca', 'sw', 'ne', 'uz', 'az', 'kk', 'lt', 'sl', 'ka', 'lv', 'et',
];

function asTools(value) {
  return Array.isArray(value) ? toolsFromRows(value) : value;
}

/**
 * Enforce Monolith & Signal rule: visible tool H1s stay clean & authoritative
 * without spammy dash-stuffed SEO suffixes (`— Без загрузки`, `— Ohne Upload`, etc.).
 */
function cleanToolH1(rawH1) {
  return rawH1.replace(/\s+[—–-]\s+[^—–-]+$/u, '').trim();
}

const chrome = { ...CHROME_A, ...CHROME_B };
for (let i = 1; i <= 13; i += 1) {
  const mod = await import(`./i18n-chrome-rows-${i}.mjs`);
  Object.assign(chrome, mod[`CHROME_ROWS_${i}`]);
}

const tools = { en: asTools(enTools) };
for (const [locale, rows] of Object.entries(existing)) tools[locale] = asTools(rows);
Object.assign(
  tools,
  TOOLS_NEW_1,
  TOOLS_NEW_2,
  TOOLS_NEW_3,
  TOOLS_NEW_4,
  TOOLS_NEW_5,
  TOOLS_NEW_6,
  TOOLS_NEW_7,
  TOOLS_NEW_8,
  TOOLS_NEW_9
);

const ALL_TOOL_IDS = [...TOOL_IDS, ...WAVE2A_TOOL_IDS, ...WAVE2A_B2_TOOL_IDS, ...WAVE2D_TOOL_IDS, ...WAVE2D_B2_TOOL_IDS, ...WAVE2B_TOOL_IDS, ...WAVE2C_TOOL_IDS, ...WAVE2E_TOOL_IDS];
for (const locale of SUPPORTED_LOCALES) {
  if (tools[locale]) {
    tools[locale] = {
      ...tools[locale],
      ...(WAVE2A_TOOL_COPY[locale] || {}),
      ...(WAVE2A_B2_TOOL_COPY[locale] || {}),
      ...(WAVE2D_TOOL_COPY[locale] || {}),
      ...(WAVE2D_B2_TOOL_COPY[locale] || {}),
      ...(WAVE2B_TOOL_COPY[locale] || {}),
      ...(WAVE2C_TOOL_COPY[locale] || {}),
      ...(WAVE2E_TOOL_COPY[locale] || {}),
    };
  }
}

const missingChrome = SUPPORTED_LOCALES.filter((locale) => !chrome[locale]);
const missingTools = SUPPORTED_LOCALES.filter((locale) => !tools[locale]);
const missingExtras = SUPPORTED_LOCALES.filter((locale) => !UI_EXTRAS[locale]);
if (missingChrome.length || missingTools.length || missingExtras.length) {
  throw new Error(
    `Missing catalogs chrome=${missingChrome.join(',')} tools=${missingTools.join(',')} extras=${missingExtras.join(',')}`
  );
}

fs.mkdirSync(OUT_DIR, { recursive: true });

for (const locale of SUPPORTED_LOCALES) {
  const chromeEntry = chrome[locale];
  for (const key of CHROME_KEYS) {
    if (typeof chromeEntry[key] !== 'string' || !chromeEntry[key].trim()) {
      throw new Error(`Empty chrome ${locale}.${key}`);
    }
  }
  const extraChrome = Object.keys(chromeEntry).filter((key) => !CHROME_KEYS.includes(key));
  if (extraChrome.length) throw new Error(`Extra chrome keys in ${locale}: ${extraChrome.join(',')}`);

  // Enforce strict SERP metadata length gates at generation time
  for (const titleKey of ['homeTitle', 'pdfHubTitle', 'imageHubTitle']) {
    if (chromeEntry[titleKey].length > 60) {
      throw new Error(`SERP title > 60 chars: ${locale}.${titleKey} (${chromeEntry[titleKey].length}) = ${chromeEntry[titleKey]}`);
    }
  }
  for (const descKey of ['homeMetaDescription', 'pdfHubDescription', 'imageHubDescription']) {
    if (chromeEntry[descKey].length > 160 || chromeEntry[descKey].length < 50) {
      throw new Error(`SERP desc out of 50-160 range: ${locale}.${descKey} (${chromeEntry[descKey].length}) = ${chromeEntry[descKey]}`);
    }
  }

  const toolPrefix = {};
  for (const id of ALL_TOOL_IDS) {
    const tool = tools[locale][id];
    if (!tool?.name || !tool?.tagline || !tool?.h1) throw new Error(`Incomplete tool ${locale}.${id}`);
    toolPrefix[id] = {
      name: tool.name.trim(),
      tagline: tool.tagline.trim(),
      h1: cleanToolH1(tool.h1),
    };
  }

  const catalog = { ...chromeEntry, ...UI_EXTRAS[locale], toolPrefix };
  const file = path.join(OUT_DIR, `${locale}.json`);
  fs.writeFileSync(file, `${JSON.stringify(catalog, null, 2)}\n`);
}

const index = `/* Generated by scripts/generate-i18n-dictionaries.mjs — do not edit by hand. */
import type { LocaleCode } from '@allmytools/core-shell';
import type { LocalizedStrings } from './types';
${SUPPORTED_LOCALES.map((locale) => `import ${locale.replace('-', '_')} from './catalogs/${locale}.json';`).join('\n')}

export const I18N_STRINGS: Record<LocaleCode, LocalizedStrings> = {
${SUPPORTED_LOCALES.map((locale) => `  '${locale}': ${locale.replace('-', '_')} as LocalizedStrings,`).join('\n')}
};

export function tReplace(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\\{(\\w+)\\}/g, (_, key: string) => String(vars[key] ?? ''));
}
`;

fs.writeFileSync(path.join(ROOT, 'apps/web/src/i18n/dictionaries.ts'), index);
console.log(`Wrote ${SUPPORTED_LOCALES.length} locale catalogs to ${OUT_DIR}`);
