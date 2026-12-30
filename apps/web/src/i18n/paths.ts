import {
  TOOL_REGISTRY,
  getLocaleHomePath,
  getLocalizedHubPath,
  getLocalizedToolPath,
  type LocaleCode,
} from '@allmytools/core-shell';
import type { LocalizedStrings } from './types';

export function buildToolPathMap(locale: LocaleCode): Record<string, string> {
  return {
    ...Object.fromEntries(TOOL_REGISTRY.map((tool) => [tool.slug, getLocalizedToolPath(tool.slug, locale)])),
    'pdf-tools': getLocalizedHubPath('pdf-tools', locale),
    'image-tools': getLocalizedHubPath('image-tools', locale),
  };
}

export function localizedToolName(t: LocalizedStrings, toolId: string, fallback: string): string {
  return t.toolPrefix[toolId]?.name || fallback;
}

export function localizedToolTagline(t: LocalizedStrings, toolId: string, fallback: string): string {
  return t.toolPrefix[toolId]?.tagline || fallback;
}

export function localeHome(locale: LocaleCode): string {
  return getLocaleHomePath(locale);
}

export function localeHub(hub: 'pdf-tools' | 'image-tools', locale: LocaleCode): string {
  return getLocalizedHubPath(hub, locale);
}
