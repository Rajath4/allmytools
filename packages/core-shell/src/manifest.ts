export type ToolCategory = 'image' | 'pdf' | 'media' | 'dev' | 'data';

/**
 * Priority #1 is always 'local' (100% browser WebGPU/WASM/Web APIs for peak speed & zero uploads).
 * Use 'hybrid' (local default + opt-in zero-retention cloud) or 'server' (ephemeral first-party API)
 * ONLY when server-side logic genuinely delivers superior output quality over browser compute.
 */
export type ToolExecutionMode = 'local' | 'hybrid' | 'server';

export type LocaleCode = 'en' | 'es' | 'de' | 'fr' | 'pt' | 'hi' | 'ja';

export const SUPPORTED_LOCALES: LocaleCode[] = ['en', 'es', 'de', 'fr', 'pt', 'hi', 'ja'];

export const LOCALE_META: Record<
  LocaleCode,
  { code: LocaleCode; label: string; nativeName: string; htmlLang: string; dir: 'ltr' | 'rtl' }
> = {
  en: { code: 'en', label: 'EN', nativeName: 'English', htmlLang: 'en', dir: 'ltr' },
  es: { code: 'es', label: 'ES', nativeName: 'Español', htmlLang: 'es', dir: 'ltr' },
  de: { code: 'de', label: 'DE', nativeName: 'Deutsch', htmlLang: 'de', dir: 'ltr' },
  fr: { code: 'fr', label: 'FR', nativeName: 'Français', htmlLang: 'fr', dir: 'ltr' },
  pt: { code: 'pt', label: 'PT', nativeName: 'Português', htmlLang: 'pt', dir: 'ltr' },
  hi: { code: 'hi', label: 'HI', nativeName: 'हिन्दी', htmlLang: 'hi', dir: 'ltr' },
  ja: { code: 'ja', label: 'JA', nativeName: '日本語', htmlLang: 'ja', dir: 'ltr' },
};

export interface EngineAsset {
  name: string;
  /** Same-origin dev/local path OR production R2 Custom Domain URL */
  url: string;
  /** Local fallback URL served from /models/* or /wasm/* under strict same-origin CSP */
  localUrl?: string;
  sha256: string;
  sizeBytes: number;
  kind?: 'onnx' | 'wasm' | 'js' | 'font';
}

export interface PresetReferenceRow {
  label: string;
  value: string;
  note?: string;
}

export interface PresetReferenceCard {
  title: string;
  subtitle: string;
  rows: PresetReferenceRow[];
}

export interface PresetSEOContent {
  title: string;
  h1: string;
  metaDescription: string;
  badge: string;
  lead: string;
  howToTitle: string;
  howToSteps: Array<{ title: string; body: string }>;
  edgeCasesTitle: string;
  edgeCases: Array<{ title: string; body: string }>;
  qa: Array<{ q: string; a: string }>;
  referenceCard: PresetReferenceCard;
}

export interface ToolPreset {
  slug: string;
  parentToolId: string;
  label: string;
  shortLabel: string;
  defaultConfig: Record<string, unknown>;
  seoKey: string;
  relatedPresets: string[];
  seo: PresetSEOContent;
}

export interface ToolManifest {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  category: ToolCategory;
  phase: 1 | 2;
  /** Defaults to 'local'. Set 'hybrid' or 'server' only when server compute truly adds output quality value. */
  executionMode?: ToolExecutionMode;
  acceptsMime: string[];
  acceptsExt: string[];
  maxFileSizeMB: number;
  mobileMaxFileSizeMB: number;
  maxBatchCount: number;
  requiresCOI: boolean;
  sampleAssetUrl?: string;
  sampleAssetName?: string;
  secondarySampleUrl?: string;
  secondarySampleName?: string;
  icon:
    | 'cutout'
    | 'sparkles'
    | 'merge'
    | 'split'
    | 'compress'
    | 'organize'
    | 'pdf-to-img'
    | 'img-to-pdf'
    | 'lock'
    | 'unlock'
    | 'watermark'
    | 'sign'
    | 'edit'
    | 'crop'
    | 'redact'
    | 'markdown'
    | 'compare'
    | 'repair'
    | 'scan'
    | 'forms'
    | 'ocr';
  engines: EngineAsset[];
  chainTargets: string[];
  defaultConfig?: Record<string, unknown>;
  seo: {
    title: string;
    h1: string;
    metaDescription: string;
    howToSteps: Array<{ title: string; body: string }>;
    edgeCases: Array<{ title: string; body: string }>;
    qa: Array<{ q: string; a: string }>;
    highlights: string[];
  };
  presets?: Array<{
    slug: string;
    defaultConfig: Record<string, unknown>;
    seoKey: string;
  }>;
}

export interface HubDefinition {
  id: string;
  slug: string;
  path: string;
  name: string;
  title: string;
  h1: string;
  metaDescription: string;
  category?: ToolCategory;
  toolIds: string[];
}

export interface CommandPaletteItem {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  group: 'Tools' | 'Presets' | 'Hubs' | 'Trust' | 'Actions';
  keywords: string[];
  icon: string;
}

export interface RouteDescriptor {
  path: string;
  tier: 'hub' | 'tool' | 'preset' | 'trust' | 'i18n';
  locale: LocaleCode;
  toolId?: string;
  presetSlug?: string;
}
