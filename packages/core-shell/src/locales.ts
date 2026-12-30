/**
 * Market-ordered locale registry for allmytools.app.
 * Order follows internet-user scale and search demand: largest markets first,
 * then remaining commercially viable language markets across EU, Asia, MENA, and Africa.
 */
export type LocaleCode =
  | 'en'
  | 'zh'
  | 'es'
  | 'ar'
  | 'id'
  | 'pt'
  | 'fr'
  | 'ja'
  | 'ru'
  | 'de'
  | 'hi'
  | 'ko'
  | 'it'
  | 'tr'
  | 'vi'
  | 'bn'
  | 'th'
  | 'pl'
  | 'nl'
  | 'zh-tw'
  | 'ms'
  | 'uk'
  | 'fa'
  | 'ur'
  | 'ta'
  | 'te'
  | 'mr'
  | 'gu'
  | 'fil'
  | 'he'
  | 'cs'
  | 'ro'
  | 'sv'
  | 'hu'
  | 'el'
  | 'ml'
  | 'kn'
  | 'pa'
  | 'da'
  | 'fi'
  | 'nb'
  | 'sk'
  | 'bg'
  | 'hr'
  | 'sr'
  | 'ca'
  | 'sw'
  | 'ne'
  | 'uz'
  | 'az'
  | 'kk'
  | 'lt'
  | 'sl'
  | 'ka'
  | 'lv'
  | 'et';

export interface LocaleMeta {
  code: LocaleCode;
  label: string;
  nativeName: string;
  htmlLang: string;
  /** Strictly ISO 639-1 (plus optional ISO 15924 script) per Google Search hreflang spec */
  hreflang: string;
  ogLocale: string;
  dir: 'ltr' | 'rtl';
  marketRank: number;
}

/** Default locale is unprefixed. Remaining locales are URL prefixes. */
export const SUPPORTED_LOCALES: LocaleCode[] = [
  'en',
  'zh',
  'es',
  'ar',
  'id',
  'pt',
  'fr',
  'ja',
  'ru',
  'de',
  'hi',
  'ko',
  'it',
  'tr',
  'vi',
  'bn',
  'th',
  'pl',
  'nl',
  'zh-tw',
  'ms',
  'uk',
  'fa',
  'ur',
  'ta',
  'te',
  'mr',
  'gu',
  'fil',
  'he',
  'cs',
  'ro',
  'sv',
  'hu',
  'el',
  'ml',
  'kn',
  'pa',
  'da',
  'fi',
  'nb',
  'sk',
  'bg',
  'hr',
  'sr',
  'ca',
  'sw',
  'ne',
  'uz',
  'az',
  'kk',
  'lt',
  'sl',
  'ka',
  'lv',
  'et',
];

export const LOCALIZED_LOCALES = SUPPORTED_LOCALES.filter((code): code is Exclude<LocaleCode, 'en'> => code !== 'en');

export const LOCALE_META: Record<LocaleCode, LocaleMeta> = {
  en: { code: 'en', label: 'EN', nativeName: 'English', htmlLang: 'en', hreflang: 'en', ogLocale: 'en_US', dir: 'ltr', marketRank: 1 },
  zh: { code: 'zh', label: 'ZH', nativeName: '简体中文', htmlLang: 'zh-Hans', hreflang: 'zh-Hans', ogLocale: 'zh_CN', dir: 'ltr', marketRank: 2 },
  es: { code: 'es', label: 'ES', nativeName: 'Español', htmlLang: 'es', hreflang: 'es', ogLocale: 'es_ES', dir: 'ltr', marketRank: 3 },
  ar: { code: 'ar', label: 'AR', nativeName: 'العربية', htmlLang: 'ar', hreflang: 'ar', ogLocale: 'ar_AR', dir: 'rtl', marketRank: 4 },
  id: { code: 'id', label: 'ID', nativeName: 'Bahasa Indonesia', htmlLang: 'id', hreflang: 'id', ogLocale: 'id_ID', dir: 'ltr', marketRank: 5 },
  pt: { code: 'pt', label: 'PT', nativeName: 'Português', htmlLang: 'pt', hreflang: 'pt', ogLocale: 'pt_BR', dir: 'ltr', marketRank: 6 },
  fr: { code: 'fr', label: 'FR', nativeName: 'Français', htmlLang: 'fr', hreflang: 'fr', ogLocale: 'fr_FR', dir: 'ltr', marketRank: 7 },
  ja: { code: 'ja', label: 'JA', nativeName: '日本語', htmlLang: 'ja', hreflang: 'ja', ogLocale: 'ja_JP', dir: 'ltr', marketRank: 8 },
  ru: { code: 'ru', label: 'RU', nativeName: 'Русский', htmlLang: 'ru', hreflang: 'ru', ogLocale: 'ru_RU', dir: 'ltr', marketRank: 9 },
  de: { code: 'de', label: 'DE', nativeName: 'Deutsch', htmlLang: 'de', hreflang: 'de', ogLocale: 'de_DE', dir: 'ltr', marketRank: 10 },
  hi: { code: 'hi', label: 'HI', nativeName: 'हिन्दी', htmlLang: 'hi', hreflang: 'hi', ogLocale: 'hi_IN', dir: 'ltr', marketRank: 11 },
  ko: { code: 'ko', label: 'KO', nativeName: '한국어', htmlLang: 'ko', hreflang: 'ko', ogLocale: 'ko_KR', dir: 'ltr', marketRank: 12 },
  it: { code: 'it', label: 'IT', nativeName: 'Italiano', htmlLang: 'it', hreflang: 'it', ogLocale: 'it_IT', dir: 'ltr', marketRank: 13 },
  tr: { code: 'tr', label: 'TR', nativeName: 'Türkçe', htmlLang: 'tr', hreflang: 'tr', ogLocale: 'tr_TR', dir: 'ltr', marketRank: 14 },
  vi: { code: 'vi', label: 'VI', nativeName: 'Tiếng Việt', htmlLang: 'vi', hreflang: 'vi', ogLocale: 'vi_VN', dir: 'ltr', marketRank: 15 },
  bn: { code: 'bn', label: 'BN', nativeName: 'বাংলা', htmlLang: 'bn', hreflang: 'bn', ogLocale: 'bn_BD', dir: 'ltr', marketRank: 16 },
  th: { code: 'th', label: 'TH', nativeName: 'ไทย', htmlLang: 'th', hreflang: 'th', ogLocale: 'th_TH', dir: 'ltr', marketRank: 17 },
  pl: { code: 'pl', label: 'PL', nativeName: 'Polski', htmlLang: 'pl', hreflang: 'pl', ogLocale: 'pl_PL', dir: 'ltr', marketRank: 18 },
  nl: { code: 'nl', label: 'NL', nativeName: 'Nederlands', htmlLang: 'nl', hreflang: 'nl', ogLocale: 'nl_NL', dir: 'ltr', marketRank: 19 },
  'zh-tw': { code: 'zh-tw', label: 'TW', nativeName: '繁體中文', htmlLang: 'zh-Hant', hreflang: 'zh-Hant', ogLocale: 'zh_TW', dir: 'ltr', marketRank: 20 },
  ms: { code: 'ms', label: 'MS', nativeName: 'Bahasa Melayu', htmlLang: 'ms', hreflang: 'ms', ogLocale: 'ms_MY', dir: 'ltr', marketRank: 21 },
  uk: { code: 'uk', label: 'UK', nativeName: 'Українська', htmlLang: 'uk', hreflang: 'uk', ogLocale: 'uk_UA', dir: 'ltr', marketRank: 22 },
  fa: { code: 'fa', label: 'FA', nativeName: 'فارسی', htmlLang: 'fa', hreflang: 'fa', ogLocale: 'fa_IR', dir: 'rtl', marketRank: 23 },
  ur: { code: 'ur', label: 'UR', nativeName: 'اردو', htmlLang: 'ur', hreflang: 'ur', ogLocale: 'ur_PK', dir: 'rtl', marketRank: 24 },
  ta: { code: 'ta', label: 'TA', nativeName: 'தமிழ்', htmlLang: 'ta', hreflang: 'ta', ogLocale: 'ta_IN', dir: 'ltr', marketRank: 25 },
  te: { code: 'te', label: 'TE', nativeName: 'తెలుగు', htmlLang: 'te', hreflang: 'te', ogLocale: 'te_IN', dir: 'ltr', marketRank: 26 },
  mr: { code: 'mr', label: 'MR', nativeName: 'मराठी', htmlLang: 'mr', hreflang: 'mr', ogLocale: 'mr_IN', dir: 'ltr', marketRank: 27 },
  gu: { code: 'gu', label: 'GU', nativeName: 'ગુજરાતી', htmlLang: 'gu', hreflang: 'gu', ogLocale: 'gu_IN', dir: 'ltr', marketRank: 28 },
  fil: { code: 'fil', label: 'FIL', nativeName: 'Filipino', htmlLang: 'fil', hreflang: 'tl', ogLocale: 'tl_PH', dir: 'ltr', marketRank: 29 },
  he: { code: 'he', label: 'HE', nativeName: 'עברית', htmlLang: 'he', hreflang: 'he', ogLocale: 'he_IL', dir: 'rtl', marketRank: 30 },
  cs: { code: 'cs', label: 'CS', nativeName: 'Čeština', htmlLang: 'cs', hreflang: 'cs', ogLocale: 'cs_CZ', dir: 'ltr', marketRank: 31 },
  ro: { code: 'ro', label: 'RO', nativeName: 'Română', htmlLang: 'ro', hreflang: 'ro', ogLocale: 'ro_RO', dir: 'ltr', marketRank: 32 },
  sv: { code: 'sv', label: 'SV', nativeName: 'Svenska', htmlLang: 'sv', hreflang: 'sv', ogLocale: 'sv_SE', dir: 'ltr', marketRank: 33 },
  hu: { code: 'hu', label: 'HU', nativeName: 'Magyar', htmlLang: 'hu', hreflang: 'hu', ogLocale: 'hu_HU', dir: 'ltr', marketRank: 34 },
  el: { code: 'el', label: 'EL', nativeName: 'Ελληνικά', htmlLang: 'el', hreflang: 'el', ogLocale: 'el_GR', dir: 'ltr', marketRank: 35 },
  ml: { code: 'ml', label: 'ML', nativeName: 'മലയാളം', htmlLang: 'ml', hreflang: 'ml', ogLocale: 'ml_IN', dir: 'ltr', marketRank: 36 },
  kn: { code: 'kn', label: 'KN', nativeName: 'ಕನ್ನಡ', htmlLang: 'kn', hreflang: 'kn', ogLocale: 'kn_IN', dir: 'ltr', marketRank: 37 },
  pa: { code: 'pa', label: 'PA', nativeName: 'ਪੰਜਾਬੀ', htmlLang: 'pa', hreflang: 'pa', ogLocale: 'pa_IN', dir: 'ltr', marketRank: 38 },
  da: { code: 'da', label: 'DA', nativeName: 'Dansk', htmlLang: 'da', hreflang: 'da', ogLocale: 'da_DK', dir: 'ltr', marketRank: 39 },
  fi: { code: 'fi', label: 'FI', nativeName: 'Suomi', htmlLang: 'fi', hreflang: 'fi', ogLocale: 'fi_FI', dir: 'ltr', marketRank: 40 },
  nb: { code: 'nb', label: 'NB', nativeName: 'Norsk', htmlLang: 'nb', hreflang: 'nb', ogLocale: 'nb_NO', dir: 'ltr', marketRank: 41 },
  sk: { code: 'sk', label: 'SK', nativeName: 'Slovenčina', htmlLang: 'sk', hreflang: 'sk', ogLocale: 'sk_SK', dir: 'ltr', marketRank: 42 },
  bg: { code: 'bg', label: 'BG', nativeName: 'Български', htmlLang: 'bg', hreflang: 'bg', ogLocale: 'bg_BG', dir: 'ltr', marketRank: 43 },
  hr: { code: 'hr', label: 'HR', nativeName: 'Hrvatski', htmlLang: 'hr', hreflang: 'hr', ogLocale: 'hr_HR', dir: 'ltr', marketRank: 44 },
  sr: { code: 'sr', label: 'SR', nativeName: 'Српски', htmlLang: 'sr', hreflang: 'sr', ogLocale: 'sr_RS', dir: 'ltr', marketRank: 45 },
  ca: { code: 'ca', label: 'CA', nativeName: 'Català', htmlLang: 'ca', hreflang: 'ca', ogLocale: 'ca_ES', dir: 'ltr', marketRank: 46 },
  sw: { code: 'sw', label: 'SW', nativeName: 'Kiswahili', htmlLang: 'sw', hreflang: 'sw', ogLocale: 'sw_KE', dir: 'ltr', marketRank: 47 },
  ne: { code: 'ne', label: 'NE', nativeName: 'नेपाली', htmlLang: 'ne', hreflang: 'ne', ogLocale: 'ne_NP', dir: 'ltr', marketRank: 48 },
  uz: { code: 'uz', label: 'UZ', nativeName: 'Oʻzbek', htmlLang: 'uz', hreflang: 'uz', ogLocale: 'uz_UZ', dir: 'ltr', marketRank: 49 },
  az: { code: 'az', label: 'AZ', nativeName: 'Azərbaycan', htmlLang: 'az', hreflang: 'az', ogLocale: 'az_AZ', dir: 'ltr', marketRank: 50 },
  kk: { code: 'kk', label: 'KK', nativeName: 'Қазақша', htmlLang: 'kk', hreflang: 'kk', ogLocale: 'kk_KZ', dir: 'ltr', marketRank: 51 },
  lt: { code: 'lt', label: 'LT', nativeName: 'Lietuvių', htmlLang: 'lt', hreflang: 'lt', ogLocale: 'lt_LT', dir: 'ltr', marketRank: 52 },
  sl: { code: 'sl', label: 'SL', nativeName: 'Slovenščina', htmlLang: 'sl', hreflang: 'sl', ogLocale: 'sl_SI', dir: 'ltr', marketRank: 53 },
  ka: { code: 'ka', label: 'KA', nativeName: 'ქართული', htmlLang: 'ka', hreflang: 'ka', ogLocale: 'ka_GE', dir: 'ltr', marketRank: 54 },
  lv: { code: 'lv', label: 'LV', nativeName: 'Latviešu', htmlLang: 'lv', hreflang: 'lv', ogLocale: 'lv_LV', dir: 'ltr', marketRank: 55 },
  et: { code: 'et', label: 'ET', nativeName: 'Eesti', htmlLang: 'et', hreflang: 'et', ogLocale: 'et_EE', dir: 'ltr', marketRank: 56 },
};

export const LOCALE_PREFIXES = new Set<string>(LOCALIZED_LOCALES);

export function isLocaleCode(value: string): value is LocaleCode {
  return (SUPPORTED_LOCALES as string[]).includes(value);
}

export function localeFromPathname(pathname: string): LocaleCode {
  const first = pathname.split('/').filter(Boolean)[0] || '';
  return isLocaleCode(first) && first !== 'en' ? first : 'en';
}
