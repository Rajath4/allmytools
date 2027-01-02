import fs from 'node:fs';
import path from 'node:path';
import { EN_TOOL_SLUGS, HUB_SLUGS, LOCALIZED_SLUG_TABLE } from './i18n-slugs.mjs';
import { LOCALIZED_SLUG_TABLE_REST } from './i18n-slugs-rest.mjs';
import { WAVE2A_EN_SLUGS, WAVE2A_LOCALIZED_SLUGS } from './i18n-wave2a.mjs';
import { WAVE2A_B2_EN_SLUGS, WAVE2A_B2_LOCALIZED_SLUGS } from './i18n-wave2a-b2.mjs';
import { WAVE2D_EN_SLUGS, WAVE2D_HUB_SLUGS, WAVE2D_LOCALIZED_SLUGS } from './i18n-wave2d.mjs';
import { WAVE2D_B2_EN_SLUGS, WAVE2D_B2_HUB_SLUGS, WAVE2D_B2_LOCALIZED_SLUGS } from './i18n-wave2d-b2.mjs';
import { WAVE2B_EN_SLUGS, WAVE2B_HUB_SLUGS, WAVE2B_LOCALIZED_SLUGS } from './i18n-wave2b.mjs';
import { WAVE2C_EN_SLUGS, WAVE2C_LOCALIZED_SLUGS } from './i18n-wave2c.mjs';
import { WAVE2E_EN_SLUGS, WAVE2E_LOCALIZED_SLUGS } from './i18n-wave2e.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const baseTable = { ...LOCALIZED_SLUG_TABLE, ...LOCALIZED_SLUG_TABLE_REST };
const table = Object.fromEntries(
  Object.entries(baseTable).map(([locale, map]) => [
    locale,
    {
      ...map,
      ...(WAVE2A_LOCALIZED_SLUGS[locale] || {}),
      ...(WAVE2A_B2_LOCALIZED_SLUGS[locale] || {}),
      ...(WAVE2D_LOCALIZED_SLUGS[locale] || {}),
      ...(WAVE2D_B2_LOCALIZED_SLUGS[locale] || {}),
      ...(WAVE2B_LOCALIZED_SLUGS[locale] || {}),
      ...(WAVE2C_LOCALIZED_SLUGS[locale] || {}),
      ...(WAVE2E_LOCALIZED_SLUGS[locale] || {}),
    },
  ])
);
const ALL_EN_TOOL_SLUGS = [...EN_TOOL_SLUGS, ...WAVE2A_EN_SLUGS, ...WAVE2A_B2_EN_SLUGS, ...WAVE2D_EN_SLUGS, ...WAVE2D_B2_EN_SLUGS, ...WAVE2B_EN_SLUGS, ...WAVE2C_EN_SLUGS, ...WAVE2E_EN_SLUGS];
const ALL_HUB_SLUGS = [...HUB_SLUGS, ...WAVE2D_HUB_SLUGS, ...WAVE2D_B2_HUB_SLUGS, ...WAVE2B_HUB_SLUGS];
const required = [...ALL_EN_TOOL_SLUGS, ...ALL_HUB_SLUGS];
const locales = Object.keys(table);

for (const locale of locales) {
  const map = table[locale];
  for (const slug of required) {
    if (!map[slug]) throw new Error(`Missing ${locale} slug for ${slug}`);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(map[slug])) {
      throw new Error(`Invalid slug ${locale}/${map[slug]}`);
    }
  }
  const values = required.map((slug) => map[slug]);
  if (new Set(values).size !== values.length) {
    throw new Error(`Duplicate slugs in ${locale}: ${values.join(', ')}`);
  }
}

const body = `import type { LocaleCode } from './locales';
import { LOCALIZED_LOCALES } from './locales';

export const EN_TOOL_SLUGS = ${JSON.stringify(ALL_EN_TOOL_SLUGS, null, 2)} as const;

export const EN_HUB_SLUGS = ${JSON.stringify(ALL_HUB_SLUGS, null, 2)} as const;

export type LocalizedSlugMap = Record<string, string>;

/** Localized Tier-1 tool and hub slugs across every supported market. */
export const LOCALIZED_SLUGS: Record<Exclude<LocaleCode, 'en'>, LocalizedSlugMap> = ${JSON.stringify(table, null, 2)};

export function assertLocalizedSlugCoverage(): void {
  for (const locale of LOCALIZED_LOCALES) {
    const map = LOCALIZED_SLUGS[locale];
    if (!map) throw new Error(\`Missing localized slugs for \${locale}\`);
    for (const slug of [...EN_TOOL_SLUGS, ...EN_HUB_SLUGS]) {
      if (!map[slug]) throw new Error(\`Missing \${locale} slug for \${slug}\`);
    }
    const values = Object.values(map);
    if (new Set(values).size !== values.length) {
      throw new Error(\`Duplicate localized slugs in \${locale}\`);
    }
  }
}
`;

fs.writeFileSync(path.join(ROOT, 'packages/core-shell/src/localized-slugs.ts'), body);
console.log(`Wrote localized slugs for ${locales.length} locales`);
