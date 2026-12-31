export type ToolCategory = 'image' | 'pdf' | 'video' | 'audio' | 'data' | 'dev' | 'workflow';

export type ToolPermission = 'camera' | 'microphone' | 'display-capture';

export type ToolIconName =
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
  | 'ocr'
  | 'resize'
  | 'convert'
  | 'exif'
  | 'vector'
  | 'upscale'
  | 'eraser'
  | 'blur'
  | 'favicon'
  | 'collage'
  | 'video'
  | 'audio'
  | 'waveform'
  | 'subtitles'
  | 'record'
  | 'sql'
  | 'archive'
  | 'qr'
  | 'diff'
  | 'shield'
  | 'code'
  | 'workflow'
  | 'sliders';

/**
 * Priority #1 is always 'local' (100% browser WebGPU/WASM/Web APIs for peak speed & zero uploads).
 * Use 'hybrid' (local default + opt-in zero-retention cloud) or 'server' (ephemeral first-party API)
 * ONLY when server-side logic genuinely delivers superior output quality over browser compute.
 */
export type ToolExecutionMode = 'local' | 'hybrid' | 'server';

export type { LocaleCode, LocaleMeta } from './locales';
export {
  SUPPORTED_LOCALES,
  LOCALIZED_LOCALES,
  LOCALE_META,
  LOCALE_PREFIXES,
  isLocaleCode,
  localeFromPathname,
} from './locales';
import type { LocaleCode } from './locales';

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
  /** Hardware browser permissions scoped strictly to this route via Permissions-Policy. */
  permissions?: ToolPermission[];
  sampleAssetUrl?: string;
  sampleAssetName?: string;
  secondarySampleUrl?: string;
  secondarySampleName?: string;
  icon: ToolIconName;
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
