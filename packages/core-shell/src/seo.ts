import type { ToolCategory } from './manifest';

export const SITE_URL = 'https://allmytools.app';
export const SITE_NAME = 'allmytools.app';

export function buildCanonicalUrl(path: string): string {
  if (!path || path === '/') return `${SITE_URL}/`;
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${clean.replace(/\/+$/, '')}`;
}

export function buildPageTitle(verbAndNoun: string, suffix = 'Free Online — Local'): string {
  const full = `${verbAndNoun} ${suffix} | ${SITE_NAME}`;
  if (full.length <= 60) return full;
  const shorter = `${verbAndNoun} Free — No Upload | ${SITE_NAME}`;
  if (shorter.length <= 60) return shorter;
  const minimal = `${verbAndNoun} | ${SITE_NAME}`;
  return minimal.length <= 60 ? minimal : minimal.slice(0, 59) + '…';
}

const LOCALIZED_TITLE_SUFFIX: Record<string, string> = {
  zh: '免费 — 无需上传',
  es: 'Gratis — Sin Subidas',
  ar: 'مجانًا — بدون رفع',
  id: 'Gratis — Tanpa Unggah',
  pt: 'Grátis — Sem Upload',
  fr: 'Gratuit — Sans envoi',
  ja: '無料 — アップロード不要',
  ru: 'Бесплатно — Без загрузки',
  de: 'Kostenlos — Ohne Upload',
  hi: 'मुफ़्त — बिना अपलोड',
  ko: '무료 — 업로드 없음',
  it: 'Gratis — Senza caricamenti',
  tr: 'Ücretsiz — Yükleme yok',
  vi: 'Miễn phí — Không tải lên',
  bn: 'বিনামূল্যে — আপলোড নেই',
  th: 'ฟรี — ไม่อัปโหลด',
  pl: 'Za darmo — Bez wysyłania',
  nl: 'Gratis — Geen upload',
  'zh-tw': '免費 — 無需上傳',
  ms: 'Percuma — Tiada muat naik',
  uk: 'Безкоштовно — Без завантаження',
  fa: 'رایگان — بدون آپلود',
  ur: 'مفت — بغیر اپ لوڈ',
  ta: 'இலவசம் — பதிவேற்றம் இல்லை',
  te: 'ఉచితం — అప్‌లోడ్ లేదు',
  mr: 'मोफत — अपलोड नाही',
  gu: 'મફત — અપલોડ નહીં',
  fil: 'Libre — Walang upload',
  he: 'בחינם — בלי העלאה',
  cs: 'Zdarma — Bez nahrání',
  ro: 'Gratuit — Fără încărcare',
  sv: 'Gratis — Ingen uppladdning',
  hu: 'Ingyenes — Feltöltés nélkül',
  el: 'Δωρεάν — Χωρίς μεταφόρτωση',
  ml: 'സൗജന്യം — അപ്‌ലോഡ് ഇല്ല',
  kn: 'ಉಚಿತ — ಅಪ್‌ಲೋಡ್ ಇಲ್ಲ',
  pa: 'ਮੁਫ਼ਤ — ਅੱਪਲੋਡ ਨਹੀਂ',
  da: 'Gratis — Ingen upload',
  fi: 'Ilmainen — Ei latausta',
  nb: 'Gratis — Ingen opplasting',
  sk: 'Zadarmo — Bez nahratia',
  bg: 'Безплатно — Без качване',
  hr: 'Besplatno — Bez prijenosa',
  sr: 'Бесплатно — Без отпремања',
  ca: 'Gratis — Sense pujades',
  sw: 'Bure — Bila kupakia',
  ne: 'निःशुल्क — अपलोड छैन',
  uz: 'Bepul — Yuklamasdan',
  az: 'Pulsuz — Yükləmədən',
  kk: 'Тегін — Жүктеусіз',
  lt: 'Nemokamai — Be įkėlimo',
  sl: 'Brezplačno — Brez nalaganja',
  ka: 'უფასოდ — ატვირთვის გარეშე',
  lv: 'Bezmaksas — Bez augšupielādes',
  et: 'Tasuta — Üleslaadimiseta',
};

const LOCALIZED_TITLE_SHORT_SUFFIX: Record<string, string> = {
  zh: '免费本地',
  es: 'Gratis',
  ar: 'مجانًا',
  id: 'Gratis',
  pt: 'Grátis',
  fr: 'Gratuit',
  ja: '無料',
  ru: 'Бесплатно',
  de: 'Kostenlos',
  hi: 'मुफ़्त',
  ko: '무료',
  it: 'Gratis',
  tr: 'Ücretsiz',
  vi: 'Miễn phí',
  bn: 'বিনামূল্যে',
  th: 'ฟรี',
  pl: 'Za darmo',
  nl: 'Gratis',
  'zh-tw': '免費本機',
  ms: 'Percuma',
  uk: 'Безкоштовно',
  fa: 'رایگان',
  ur: 'مفت',
  ta: 'இலவசம்',
  te: 'ఉచితం',
  mr: 'मोफत',
  gu: 'મફત',
  fil: 'Libre',
  he: 'בחינם',
  cs: 'Zdarma',
  ro: 'Gratuit',
  sv: 'Gratis',
  hu: 'Ingyenes',
  el: 'Δωρεάν',
  ml: 'സൗജന്യം',
  kn: 'ಉಚಿತ',
  pa: 'ਮੁਫ਼ਤ',
  da: 'Gratis',
  fi: 'Ilmainen',
  nb: 'Gratis',
  sk: 'Zadarmo',
  bg: 'Безплатно',
  hr: 'Besplatno',
  sr: 'Бесплатно',
  ca: 'Gratis',
  sw: 'Bure',
  ne: 'निःशुल्क',
  uz: 'Bepul',
  az: 'Pulsuz',
  kk: 'Тегін',
  lt: 'Nemokamai',
  sl: 'Brezplačno',
  ka: 'უფასოდ',
  lv: 'Bezmaksas',
  et: 'Tasuta',
};

const LOCALIZED_DESC_TAIL: Record<string, string> = {
  zh: '在浏览器本地处理，零上传、无水印、可离线使用。',
  es: 'Procesamiento local en el navegador. Cero subidas.',
  ar: 'معالجة محلية في المتصفح. بدون رفع.',
  id: 'Diproses lokal di browser. Tanpa unggahan.',
  pt: 'Processamento local no navegador. Zero uploads.',
  fr: 'Traitement local dans le navigateur. Zéro envoi.',
  ja: 'ブラウザ内でローカル処理。アップロード不要・透かしなし・オフライン対応。',
  ru: 'Локальная обработка в браузере. Без загрузки.',
  de: 'Lokale Verarbeitung im Browser. Keine Uploads.',
  hi: 'ब्राउज़र में लोकल प्रोसेसिंग। शून्य अपलोड।',
  ko: '브라우저에서 로컬 처리. 업로드 없음, 워터마크 없음, 오프라인 지원.',
  it: 'Elaborazione locale nel browser. Zero caricamenti.',
  tr: 'Tarayıcıda yerel işleme. Yükleme yok.',
  vi: 'Xử lý cục bộ trên trình duyệt. Không tải lên.',
  bn: 'ব্রাউজারে স্থানীয় প্রক্রিয়াকরণ। কোনো আপলোড নেই।',
  th: 'ประมวลผลในเบราว์เซอร์ ไม่มีการอัปโหลด',
  pl: 'Lokalne przetwarzanie w przeglądarce. Bez wysyłania.',
  nl: 'Lokale verwerking in de browser. Geen uploads.',
  'zh-tw': '在瀏覽器本機處理，零上傳、無浮水印、可離線使用。',
  ms: 'Diproses secara setempat dalam pelayar. Tiada muat naik.',
  uk: 'Локальна обробка в браузері. Без завантаження.',
  fa: 'پردازش محلی در مرورگر. بدون آپلود.',
  ur: 'براؤزر میں مقامی پروسیسنگ۔ کوئی اپ لوڈ نہیں۔',
  ta: 'உலாவியில் உள்ளூர் செயலாக்கம். பதிவேற்றம் இல்லை.',
  te: 'బ్రౌజర్‌లో స్థానిక ప్రాసెసింగ్. అప్‌లోడ్ లేదు.',
  mr: 'ब्राउझरमध्ये स्थानिक प्रक्रिया. अपलोड नाही.',
  gu: 'બ્રાઉઝરમાં સ્થાનિક પ્રક્રિયા. અપલોડ નહીં.',
  fil: 'Lokal na proseso sa browser. Walang upload.',
  he: 'עיבוד מקומי בדפדפן. בלי העלאה.',
  cs: 'Místní zpracování v prohlížeči. Žádné nahrávání.',
  ro: 'Procesare locală în browser. Zero încărcări.',
  sv: 'Lokal bearbetning i webbläsaren. Ingen uppladdning.',
  hu: 'Helyi feldolgozás a böngészőben. Nincs feltöltés.',
  el: 'Τοπική επεξεργασία στο πρόγραμμα περιήγησης. Χωρίς μεταφόρτωση.',
  ml: 'ബ്രൗസറിൽ ലോക്കൽ പ്രോസസ്സിംഗ്. അപ്‌ലോഡ് ഇല്ല.',
  kn: 'ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಸ್ಥಳೀಯ ಸಂಸ್ಕರಣೆ. ಅಪ್‌ಲೋಡ್ ಇಲ್ಲ.',
  pa: 'ਬ੍ਰਾਊਜ਼ਰ ਵਿੱਚ ਲੋਕਲ ਪ੍ਰੋਸੈਸਿੰਗ। ਅੱਪਲੋਡ ਨਹੀਂ।',
  da: 'Lokal behandling i browseren. Ingen upload.',
  fi: 'Paikallinen käsittely selaimessa. Ei latauksia.',
  nb: 'Lokal behandling i nettleseren. Ingen opplasting.',
  sk: 'Miestne spracovanie v prehliadači. Žiadne nahrávanie.',
  bg: 'Локална обработка в браузъра. Без качване.',
  hr: 'Lokalna obrada u pregledniku. Bez prijenosa.',
  sr: 'Локална обрада у прегледачу. Без отпремања.',
  ca: 'Processament local al navegador. Zero pujades.',
  sw: 'Uchakataji wa ndani kwenye kivinjari. Hakuna upakiaji.',
  ne: 'ब्राउजरमा स्थानीय प्रशोधन। अपलोड छैन।',
  uz: 'Brauzerda mahalliy qayta ishlash. Yuklashsiz.',
  az: 'Brauzerdə yerli emal. Fayl yüklənmir.',
  kk: 'Браузерде жергілікті өңдеу. Жүктеусіз.',
  lt: 'Vietinis apdorojimas naršyklėje. Be įkėlimo.',
  sl: 'Lokalna obdelava v brskalniku. Brez nalaganja.',
  ka: 'ლოკალური დამუშავება ბრაუზერში. ატვირთვის გარეშე.',
  lv: 'Lokāla apstrāde pārlūkā. Bez augšupielādes.',
  et: 'Kohalik töötlus brauseris. Üleslaadimiseta.',
};

export function buildLocalizedToolTitle(name: string, locale: string): string {
  const suffix = LOCALIZED_TITLE_SUFFIX[locale];
  if (!suffix) return buildPageTitle(name);
  const full = `${name} ${suffix} | ${SITE_NAME}`;
  if (full.length <= 60) return full;
  const shortSuffix = LOCALIZED_TITLE_SHORT_SUFFIX[locale];
  if (shortSuffix) {
    const medium = `${name} — ${shortSuffix} | ${SITE_NAME}`;
    if (medium.length <= 60) return medium;
  }
  const minimal = `${name} | ${SITE_NAME}`;
  return minimal.length <= 60 ? minimal : `${minimal.slice(0, 59)}…`;
}

const CJK_OR_INDIC_PERIOD = new Set(['zh', 'zh-tw', 'ja']);
const DANDA_LOCALES = new Set(['hi', 'bn', 'mr', 'pa', 'ne']);

function joinLocalizedSentences(parts: string[], locale: string): string {
  const sep = CJK_OR_INDIC_PERIOD.has(locale)
    ? '。'
    : DANDA_LOCALES.has(locale)
      ? '। '
      : locale === 'ur'
        ? '۔ '
        : '. ';
  return parts
    .map((p) => p.replace(/[.。।۔\s]+$/u, '').trim())
    .filter(Boolean)
    .join(sep)
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildLocalizedToolDescription(h1: string, tagline: string, locale: string): string {
  const tail = LOCALIZED_DESC_TAIL[locale] || 'Local browser processing. Zero uploads.';
  const endMark = CJK_OR_INDIC_PERIOD.has(locale) ? '。' : DANDA_LOCALES.has(locale) ? '।' : locale === 'ur' ? '۔' : '.';
  const combined = `${joinLocalizedSentences([h1, tagline, tail], locale)}${endMark}`;
  if (combined.length <= 160) return combined;
  const shorter = `${joinLocalizedSentences([tagline, tail], locale)}${endMark}`;
  if (shorter.length <= 160) return shorter;
  return `${shorter.slice(0, 157).trimEnd()}…`;
}

const ORGANIZATION_ID = `${SITE_URL}/#organization`;

function buildOrganizationEntity(): Record<string, unknown> {
  return {
    '@type': 'Organization',
    '@id': ORGANIZATION_ID,
    name: SITE_NAME,
    alternateName: 'allmytools',
    url: `${SITE_URL}/`,
    description:
      'Local-first browser utility platform for AI background removal and PDF engineering using WebGPU and WebAssembly with zero file uploads.',
    knowsAbout: [
      'WebGPU AI Image Segmentation',
      'Client-Side PDF Engineering',
      'WebAssembly Document Security',
      'Offline Browser OCR',
      'Zero-Upload Privacy Architecture',
    ],
    logo: {
      '@type': 'ImageObject',
      url: buildCanonicalUrl('/icons/apple-touch-icon.png'),
      width: 180,
      height: 180,
    },
  };
}

export function buildWebSiteJsonLd(
  itemList: Array<{ name: string; url: string }>,
  opts?: {
    url?: string;
    description?: string;
    listName?: string;
    locale?: string;
    searchUrl?: string;
  }
): Record<string, unknown> {
  const pageUrl = buildCanonicalUrl(opts?.url || '/');
  const searchBase = opts?.searchUrl ? buildCanonicalUrl(opts.searchUrl) : pageUrl;
  const inLanguage = opts?.locale || 'en';
  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationEntity(),
      {
        '@type': 'WebSite',
        '@id': `${pageUrl}#website`,
        name: SITE_NAME,
        alternateName: 'allmytools',
        url: pageUrl,
        inLanguage,
        publisher: { '@id': ORGANIZATION_ID },
        description:
          opts?.description ||
          'Enterprise-grade, local-first browser utility platform. Remove image backgrounds with WebGPU AI and edit, merge, compress, and encrypt PDFs with zero uploads.',
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${searchBase}?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'ItemList',
        name: opts?.listName || 'allmytools.app Local Image & PDF Tools',
        numberOfItems: itemList.length,
        itemListElement: itemList.map((item, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: item.name,
          url: buildCanonicalUrl(item.url),
        })),
      },
    ],
  };
}

const CATEGORY_SUB_LABEL: Record<ToolCategory, string> = {
  image: 'Image Editing',
  pdf: 'PDF Utilities',
  video: 'Video Utilities',
  audio: 'Audio & Speech Utilities',
  data: 'Data & Archive Utilities',
  dev: 'Developer Utilities',
  workflow: 'Local Workflow Automation',
};

export function buildWebApplicationJsonLd(opts: {
  name: string;
  description: string;
  url: string;
  breadcrumbs: Array<{ name: string; url: string }>;
  locale?: string;
  category?: ToolCategory;
  featureList?: string[];
  screenshot?: string;
}): Record<string, unknown> {
  const canonical = buildCanonicalUrl(opts.url);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationEntity(),
      {
        '@type': 'WebApplication',
        name: opts.name,
        description: opts.description,
        url: canonical,
        applicationCategory: 'UtilitiesApplication',
        ...(opts.category ? { applicationSubCategory: CATEGORY_SUB_LABEL[opts.category] || 'Utilities' } : {}),
        operatingSystem: 'Any (WebGPU / WebAssembly Browser)',
        browserRequirements: 'Requires JavaScript and WebAssembly. WebGPU optional for hardware acceleration.',
        inLanguage: opts.locale || 'en',
        isAccessibleForFree: true,
        ...(opts.featureList?.length ? { featureList: opts.featureList } : {}),
        ...(opts.screenshot ? { screenshot: buildCanonicalUrl(opts.screenshot) } : {}),
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
          availability: 'https://schema.org/InStock',
        },
        softwareHelp: {
          '@type': 'WebPage',
          url: buildCanonicalUrl('/privacy-architecture'),
        },
        publisher: { '@id': ORGANIZATION_ID },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: opts.breadcrumbs.map((crumb, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: crumb.name,
          item: buildCanonicalUrl(crumb.url),
        })),
      },
    ],
  };
}

export function buildWebPageJsonLd(opts: {
  name: string;
  description: string;
  url: string;
  breadcrumbs: Array<{ name: string; url: string }>;
  locale?: string;
  speakableSelectors?: string[];
}): Record<string, unknown> {
  const canonical = buildCanonicalUrl(opts.url);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationEntity(),
      {
        '@type': 'WebPage',
        '@id': `${canonical}#webpage`,
        name: opts.name,
        description: opts.description,
        url: canonical,
        inLanguage: opts.locale || 'en',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        publisher: { '@id': ORGANIZATION_ID },
        ...(opts.speakableSelectors?.length
          ? { speakable: { '@type': 'SpeakableSpecification', cssSelector: opts.speakableSelectors } }
          : {}),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: opts.breadcrumbs.map((crumb, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: crumb.name,
          item: buildCanonicalUrl(crumb.url),
        })),
      },
    ],
  };
}

export function buildArticleJsonLd(opts: {
  headline: string;
  description: string;
  url: string;
  image: string;
  datePublished: string;
  dateModified: string;
  breadcrumbs: Array<{ name: string; url: string }>;
  about?: string[];
  locale?: string;
}): Record<string, unknown> {
  const canonical = buildCanonicalUrl(opts.url);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationEntity(),
      {
        '@type': 'TechArticle',
        '@id': `${canonical}#article`,
        headline: opts.headline,
        description: opts.description,
        url: canonical,
        mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
        image: buildCanonicalUrl(opts.image),
        datePublished: opts.datePublished,
        dateModified: opts.dateModified,
        inLanguage: opts.locale || 'en',
        author: { '@id': ORGANIZATION_ID },
        publisher: { '@id': ORGANIZATION_ID },
        proficiencyLevel: 'Beginner',
        ...(opts.about?.length ? { about: opts.about } : {}),
        speakable: {
          '@type': 'SpeakableSpecification',
          cssSelector: ['h1', '.amt-summary'],
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: opts.breadcrumbs.map((crumb, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: crumb.name,
          item: buildCanonicalUrl(crumb.url),
        })),
      },
    ],
  };
}

export function buildHubItemListJsonLd(opts: {
  name: string;
  url: string;
  breadcrumbs: Array<{ name: string; url: string }>;
  items: Array<{ name: string; url: string; description: string }>;
  locale?: string;
  description?: string;
}): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationEntity(),
      {
        '@type': 'CollectionPage',
        name: opts.name,
        url: buildCanonicalUrl(opts.url),
        inLanguage: opts.locale || 'en',
        publisher: { '@id': ORGANIZATION_ID },
        ...(opts.description ? { description: opts.description } : {}),
      },
      {
        '@type': 'ItemList',
        name: opts.name,
        numberOfItems: opts.items.length,
        itemListElement: opts.items.map((item, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: item.name,
          description: item.description,
          url: buildCanonicalUrl(item.url),
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: opts.breadcrumbs.map((crumb, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: crumb.name,
          item: buildCanonicalUrl(crumb.url),
        })),
      },
    ],
  };
}
