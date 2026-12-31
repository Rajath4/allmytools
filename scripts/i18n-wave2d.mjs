/**
 * Wave 2D Batch 1 native i18n slugs and tool copy across all 56 supported locales
 * for 7 Developer, Security, Crypto & PDF Imposition studios + dev-tools hub:
 *   json-yaml-workbench, jwt-auth-inspector, text-diff, password-crypto-vault,
 *   regex-workbench, encode-transform-lab, pdf-impose-nup, plus hub dev-tools
 */

export const WAVE2D_EN_SLUGS = [
  'json-formatter',
  'jwt-decoder',
  'diff-checker',
  'password-generator',
  'regex-tester',
  'cyber-transform',
  'nup-pdf',
];

export const WAVE2D_HUB_SLUGS = ['dev-tools'];

export const WAVE2D_TOOL_IDS = [
  'json-yaml-workbench',
  'jwt-auth-inspector',
  'text-diff',
  'password-crypto-vault',
  'regex-workbench',
  'encode-transform-lab',
  'pdf-impose-nup',
];

// [json-formatter, jwt-decoder, diff-checker, password-generator, regex-tester, cyber-transform, nup-pdf, dev-tools]
const SLUG_ROWS = {
  zh: ['json-geshihua', 'jwt-jiema', 'wenben-duibi', 'mima-shengchengqi', 'zhengze-ceshi', 'base64-bianma', 'pdf-pinban', 'kaifa-gongju'],
  es: ['formateador-json', 'decodificador-jwt', 'comparador-texto', 'generador-contrasenas', 'probador-regex', 'codificador-base64', 'pdf-varias-paginas', 'herramientas-dev'],
  ar: ['munassiq-json', 'fakk-jwt', 'muqarin-nusus', 'muwallid-kalimat-sir', 'mukhtabir-regex', 'tashfir-base64', 'pdf-safahat-mutaaddida', 'adawat-mutawir'],
  id: ['format-json', 'dekoder-jwt', 'bandingkan-teks', 'pembuat-sandi', 'uji-regex', 'enkode-base64', 'pdf-nup-buklet', 'alat-developer'],
  pt: ['formatador-json', 'decodificador-jwt', 'comparador-texto', 'gerador-senhas', 'testador-regex', 'codificador-base64', 'pdf-varias-paginas', 'ferramentas-dev'],
  fr: ['formateur-json', 'decodeur-jwt', 'comparateur-texte', 'generateur-mot-de-passe', 'testeur-regex', 'encodeur-base64', 'pdf-imposition-livret', 'outils-developpeur'],
  ja: ['json-seikei', 'jwt-dekodo', 'tekisuto-hikaku', 'pasuwado-seisei', 'seiki-hyogen-tesuto', 'base64-henkan', 'pdf-waritsuke', 'kaihatsu-tsuru'],
  ru: ['formatirovanie-json', 'dekoder-jwt', 'sravnenie-teksta', 'generator-parolej', 'tester-regex', 'kodirovshik-base64', 'pdf-buklet-nup', 'instrumenty-razrabotchika'],
  de: ['json-formatierer', 'jwt-dekodierer', 'text-vergleich', 'passwort-generator', 'regex-tester-lokal', 'base64-kodierer', 'pdf-broschuere-nup', 'entwickler-tools'],
  hi: ['json-formatter-hindi', 'jwt-decoder-hindi', 'text-diff-hindi', 'password-banaye', 'regex-tester-hindi', 'base64-encoder-hindi', 'pdf-booklet-bates', 'developer-tools-hindi'],
  ko: ['json-pomaeteo', 'jwt-dikodeo', 'tekseuteu-bigyo', 'bimilbeonho-saengseong', 'jeonggyusik-teseuteo', 'base64-inkodeo', 'pdf-moajjigi', 'gaebalja-dogu'],
  it: ['formattatore-json', 'decodificatore-jwt', 'confronta-testo', 'generatore-password', 'tester-regex-it', 'codificatore-base64', 'pdf-opuscolo-nup', 'strumenti-sviluppatori'],
  tr: ['json-bicimlendirici', 'jwt-cozucu', 'metin-karsilastir', 'sifre-olusturucu', 'regex-test-araci', 'base64-kodlayici', 'pdf-kitapcik-nup', 'gelistirici-araclari'],
  vi: ['dinh-dang-json', 'giai-ma-jwt', 'so-sanh-van-ban', 'tao-mat-khau', 'kiem-tra-regex', 'ma-hoa-base64', 'pdf-dan-trang-nup', 'cong-cu-lap-trinh'],
  bn: ['json-formater', 'jwt-dikodar', 'tekst-tulona', 'pasoyard-toiri', 'regex-parikkha', 'base64-enkodar', 'pdf-buklet-nup', 'debhelapar-tuls'],
  th: ['jat-rup-json', 'thot-rahat-jwt', 'priap-thiap-khokhwam', 'sang-rahat-phan', 'thotsop-regex', 'khao-rahat-base64', 'pdf-nangsu-nup', 'khrueang-mue-nak-phatthana'],
  pl: ['formater-json', 'dekoder-jwt', 'porownanie-tekstu', 'generator-hasel', 'tester-regex-pl', 'koder-base64', 'pdf-broszura-nup', 'narzedzia-programisty'],
  nl: ['json-opmaken', 'jwt-decoderen', 'tekst-vergelijken', 'wachtwoord-generator', 'regex-testen', 'base64-coderen', 'pdf-boekje-nup', 'ontwikkelaars-tools'],
  'zh-tw': ['json-geshihua', 'jwt-jiema', 'wenben-duibi', 'mima-shengchengqi', 'zhengze-ceshi', 'base64-bianma', 'pdf-pinban', 'kaifa-gongju'],
  ms: ['format-json-ms', 'penyahkod-jwt', 'banding-teks', 'penjana-kata-laluan', 'penguji-regex', 'pengekod-base64', 'pdf-buku-kecil', 'alat-pembangun'],
  uk: ['formatuvannia-json', 'dekoder-jwt-uk', 'porivniannia-tekstu', 'henerator-paroliv', 'tester-regex-uk', 'koduvach-base64', 'pdf-buklet-nup-uk', 'instrumenty-rozrobnyka'],
  fa: ['format-json-fa', 'ramzgoshayi-jwt', 'moghayese-matn', 'sakht-ramz', 'test-regex-fa', 'tabdil-base64', 'pdf-daftarche-nup', 'abzar-barnamenevisi'],
  ur: ['json-formatter-ur', 'jwt-decoder-ur', 'matn-muqabla', 'password-banayen', 'regex-test-ur', 'base64-encoder-ur', 'pdf-booklet-ur', 'developer-tools-ur'],
  ta: ['json-vadivam', 'jwt-thirappu', 'urai-oppeedu', 'kadavu-sol-uruvakku', 'regex-sothanai', 'base64-maatru', 'pdf-kaiyedu-nup', 'developer-karuvigal'],
  te: ['json-pharmat', 'jwt-dikodar', 'tekst-polika', 'pasvard-tayaru', 'regex-pariksha', 'base64-enkodar', 'pdf-buklet-nup', 'dev-sadhanalu'],
  mr: ['json-format-mr', 'jwt-decoder-mr', 'majkur-tulana', 'password-banva', 'regex-tapasani', 'base64-rupantar', 'pdf-pustika-nup', 'developer-sadhane'],
  gu: ['json-format-gu', 'jwt-decoder-gu', 'tekst-sarkhamani', 'password-banavo', 'regex-tapas', 'base64-rupantar', 'pdf-buklet-nup', 'developer-sadhano'],
  fil: ['format-ng-json', 'decoder-ng-jwt', 'ihambing-teksto', 'gumawa-password', 'subukan-regex', 'base64-encoder-fil', 'pdf-booklet-fil', 'mga-tool-developer'],
  he: ['itzuv-json', 'peanuach-jwt', 'hashvaat-tekst', 'meholl-sismot', 'bdikat-regex', 'kidud-base64', 'pdf-hoveret-nup', 'klei-pituach'],
  cs: ['formatovac-json', 'dekoder-jwt-cs', 'porovnani-textu', 'generator-hesel', 'tester-regex-cs', 'koder-base64-cs', 'pdf-brozura-nup', 'vyvojarske-nastroje'],
  ro: ['formatare-json', 'decodor-jwt', 'comparare-text', 'generator-parole', 'tester-regex-ro', 'codificator-base64', 'pdf-brosura-nup', 'unelte-dezvoltatori'],
  sv: ['formatera-json', 'avkoda-jwt', 'jamfor-text', 'losenordsgenerator', 'testa-regex', 'base64-kodare', 'pdf-hafte-nup', 'utvecklarverktyg'],
  hu: ['json-formazo', 'jwt-dekodolo', 'szoveg-osszehasonlitas', 'jelszo-generator', 'regex-tesztelo', 'base64-kodolo', 'pdf-fuzet-nup', 'fejlesztoi-eszkozok'],
  el: ['morfopoiisi-json', 'apokodikopoiisi-jwt', 'sygkrisi-keimenou', 'dimiourgia-kodikou', 'dokimi-regex', 'kodikopoiisi-base64', 'pdf-fylladio-nup', 'ergaleia-programmatisti'],
  ml: ['json-format-ml', 'jwt-decoder-ml', 'tekst-tharathamyam', 'password-nirmikkuka', 'regex-parishodhana', 'base64-maattam', 'pdf-booklet-ml', 'developer-tools-ml'],
  kn: ['json-format-kn', 'jwt-decoder-kn', 'pathya-holike', 'password-rachisu', 'regex-parikshe', 'base64-badalisu', 'pdf-booklet-kn', 'developer-sadhanagalu'],
  pa: ['json-format-pa', 'jwt-decoder-pa', 'tekst-tulna', 'password-banao', 'regex-test-pa', 'base64-encoder-pa', 'pdf-booklet-pa', 'developer-tools-pa'],
  da: ['formater-json', 'afkod-jwt', 'sammenlign-tekst', 'adgangskode-generator', 'test-regex-da', 'base64-koder', 'pdf-haefte-nup', 'udviklervaerktoejer'],
  fi: ['muotoile-json', 'pura-jwt', 'vertaa-tekstia', 'salasanageneraattori', 'testaa-regex', 'base64-koodaus', 'pdf-vihko-nup', 'kehittajatyokalut'],
  nb: ['formater-json-nb', 'dekod-jwt', 'sammenlign-tekst-nb', 'passordgenerator', 'test-regex-nb', 'base64-koder-nb', 'pdf-hefte-nup', 'utviklerverktoy'],
  sk: ['formatovac-json-sk', 'dekoder-jwt-sk', 'porovnanie-textu', 'generator-hesiel', 'tester-regex-sk', 'koder-base64-sk', 'pdf-brozura-sk', 'vyvojarske-nastroje-sk'],
  bg: ['formatirane-json', 'dekoder-jwt-bg', 'sravnenie-tekst', 'generator-paroli', 'tester-regex-bg', 'kodirane-base64', 'pdf-broshura-nup', 'instrumenti-razrabotchitsi'],
  hr: ['formatiraj-json', 'dekoder-jwt-hr', 'usporedi-tekst', 'generator-lozinki', 'tester-regex-hr', 'koder-base64-hr', 'pdf-brosura-hr', 'alati-za-programere'],
  sr: ['formatiraj-json-sr', 'dekoder-jwt-sr', 'uporedi-tekst', 'generator-lozinki-sr', 'tester-regex-sr', 'koder-base64-sr', 'pdf-brosura-sr', 'alati-programeri'],
  ca: ['formatador-json', 'decodificador-jwt-ca', 'comparador-text', 'generador-contrasenyes', 'provador-regex', 'codificador-base64-ca', 'pdf-fulleto-nup', 'eines-desenvolupador'],
  sw: ['panga-json', 'fumbua-jwt', 'linganisha-maandishi', 'tengeneza-nenosiri', 'jaribu-regex', 'simba-base64', 'pdf-kijitabu-nup', 'zana-za-waundaji'],
  ne: ['json-format-ne', 'jwt-decoder-ne', 'path-tulana', 'password-banaunuhos', 'regex-parikshan', 'base64-encoder-ne', 'pdf-booklet-ne', 'developer-upakaran'],
  uz: ['json-formatlash', 'jwt-dekodlash', 'matn-taqqoslash', 'parol-yaratish', 'regex-tekshirish', 'base64-kodlash', 'pdf-buklet-uz', 'dasturchi-vositalari'],
  az: ['json-formatla', 'jwt-dekoder', 'metn-muqayise', 'sifre-yarat', 'regex-yoxla', 'base64-kodla', 'pdf-buklet-az', 'proqramci-aletleri'],
  kk: ['json-pishimdeu', 'jwt-dekoder-kk', 'matin-salystyru', 'qupiiasoz-zhasau', 'regex-tekseru', 'base64-kodtau', 'pdf-buklet-kk', 'azirleushi-quraldary'],
  lt: ['formatuoti-json', 'dekoduoti-jwt', 'palyginti-teksta', 'slaptazodziu-generatorius', 'tikrinti-regex', 'koduoti-base64', 'pdf-bukletas-nup', 'kureju-irankiai'],
  sl: ['oblikuj-json', 'dekodiraj-jwt', 'primerjaj-besedilo', 'generator-gesel', 'preveri-regex', 'kodiraj-base64', 'pdf-brosura-sl', 'razvijalska-orodja'],
  ka: ['json-formatireba', 'jwt-dekodireba', 'teqstis-shedareba', 'parolis-generatori', 'regex-shemotsmeba', 'base64-kodireba', 'pdf-bukleti-nup', 'developer-xelsatsyoebi'],
  lv: ['formatet-json', 'dekodet-jwt', 'salidzinat-tekstu', 'parolu-generators', 'parbaudit-regex', 'kodet-base64', 'pdf-buklets-nup', 'izstradataju-riki'],
  et: ['vorminda-json', 'dekodeeri-jwt', 'vordle-teksti', 'parooligeneraator', 'testi-regex', 'kodeeri-base64', 'pdf-brosuur-nup', 'arendaja-tooriistad'],
};

const ALL_KEYS = [...WAVE2D_EN_SLUGS, ...WAVE2D_HUB_SLUGS];

export const WAVE2D_LOCALIZED_SLUGS = Object.fromEntries(
  Object.entries(SLUG_ROWS).map(([locale, slugs]) => [
    locale,
    Object.fromEntries(ALL_KEYS.map((enSlug, i) => [enSlug, slugs[i]])),
  ])
);

const pack = (names, taglines, h1s) =>
  Object.fromEntries(
    WAVE2D_TOOL_IDS.map((id, i) => [id, { name: names[i], tagline: taglines[i], h1: h1s[i] }])
  );

const nativePack = (names, taglines) => pack(names, taglines, names);

export const WAVE2D_TOOL_COPY = {
  en: pack(
    ['JSON, YAML & TypeScript Workbench', 'JWT Decoder & Web Crypto Verifier', 'Diff Checker & Semantic JSON Diff', 'Password, SHA-256 & AES-256 File Vault', 'Regex Tester & Cron Schedule Explainer', 'Base64, Cyber Transform & OKLCH Color Lab', 'PDF N-Up, Booklet & Bates Numbering'],
    ['Format, auto-repair, JSONPath query, YAML/TOML/CSV/XML & Zod/TS gen', 'Zero-leak JWT inspector, security audit & HS256/RS256/ES256 verify', 'Side-by-side text/code diff, semantic JSON compare & .patch export', 'CSPRNG passwords, file SHA-256/512 checksums, AES-256-GCM & UUID/ULID', 'Live regex capture groups, replace preview, ReDoS guard & Cron runs', 'Chainable Base64/URL/Hex/Gzip/Case pipeline + OKLCH & WCAG 2.2 checker', 'Vector 2/4/6/9-Up sheets, duplex saddle-stitch booklets & legal Bates'],
    ['Format, Repair & Convert JSON Locally', 'Decode & Verify JWT Tokens Locally', 'Compare Text, Code & JSON Locally', 'CSPRNG Passwords, File Hash & AES-256 Vault', 'Test Regular Expressions & Cron Locally', 'Chainable Encoding & OKLCH Color Studio', 'N-Up Sheets, Booklets & Legal Bates PDF']
  ),
  zh: nativePack(
    ['JSON 格式化与 YAML/TS 转换', 'JWT 本地解码与签名验签', '文本与语义 JSON 对比 Diff', '密码生成、SHA-256 与 AES 加密', '正则表达式与 Cron 定时解析', 'Base64 链式编解码与 OKLCH 配色', 'PDF 拼版 N-Up、小册子与贝茨编号'],
    ['本地格式化、自动修复 JSON、JSONPath 与 Zod/TS 生成', '零泄露 JWT 载荷审计与 Web Crypto 签名校验', '左右分栏对比、忽略键顺序语义 JSON 对比与 .patch', '硬件随机密码、文件 SHA-256/512 校验与 AES-256 加密', '实时正则捕获组、替换预览与 Cron 未来 10 次触发', '链式 Base64/URL/Hex/Gzip 转换与 WCAG 2.2 对比度', '矢量 2/4/6/9 合一拼版、骑马钉小册子与法律编号']
  ),
  'zh-tw': nativePack(
    ['JSON 格式化與 YAML/TS 轉換', 'JWT 本地解碼與簽章驗證', '文字與語意 JSON 比對 Diff', '密碼產生、SHA-256 與 AES 加密', '正規表達式與 Cron 排程解析', 'Base64 鏈式編解碼與 OKLCH 色彩', 'PDF 拼版 N-Up、小冊子與貝茲編號'],
    ['本地格式化、自動修復 JSON、JSONPath 與 Zod/TS 產生', '零外洩 JWT 稽核與 Web Crypto 簽章驗證', '並排比對、忽略鍵順序語意 JSON 比對與 .patch', 'CSPRNG 密碼、檔案 SHA-256/512 與 AES-256 加密', '即時正規捕獲群組、取代預覽與 Cron 排程預測', '鏈式 Base64/URL/Hex/Gzip 與 WCAG 2.2 對比檢測', '向量 2/4/6/9 合一拼版、騎馬釘小冊子與法律編號']
  ),
  es: nativePack(
    ['Formateador JSON, YAML y TypeScript', 'Decodificador y Verificador JWT', 'Comparador Diff y JSON Semántico', 'Generador Contraseñas, SHA-256 y AES', 'Probador Regex y Explicador Cron', 'Base64, Transformaciones y Color OKLCH', 'PDF N-Up, Folleto y Numeración Bates'],
    ['Formatea, repara JSON, JSONPath, YAML/TOML/CSV y Zod/TS', 'Inspecciona y verifica JWT HS256/RS256 localmente sin fugas', 'Diff lado a lado, JSON semántico y descarga .patch', 'Contraseñas CSPRNG, checksum SHA-256/512 y bóveda AES-256', 'Grupos de captura Regex, reemplazo en vivo y Cron UTC', 'Cadena Base64/URL/Hex/Gzip y contraste WCAG 2.2 OKLCH', 'Imposición vectorial 2/4/6/9-Up, folletos y Bates legal']
  ),
  ar: nativePack(
    ['منسق JSON وتحويل YAML وTypeScript', 'فك تشفير والتحقق من JWT محلياً', 'مقارن النصوص وJSON الدلالي', 'مولد كلمات السر وSHA-256 وAES-256', 'مختبر Regex وشرح جداول Cron', 'تشفير Base64 وألوان OKLCH وWCAG', 'تجميع صفحات PDF وكتيب وترقيم Bates'],
    ['تنسيق وإصلاح JSON وتحويل YAML/TOML/CSV وتوليد TypeScript', 'فحص وتدقيق رموز JWT والتحقق عبر Web Crypto دون تسريب', 'مقارنة جنبًا إلى جنب وتصدير .patch ومقارنة JSON دلالية', 'كلمات مرور CSPRNG وتدقيق SHA-256 وتشفير ملفات AES-256', 'اختبار التعبيرات النمطية وحساب مواعيد Cron القادمة', 'سلاسل تحويل Base64/URL/Hex/Gzip وفحص تباين WCAG 2.2', 'تخطيط 2/4/6/9 صفحات بالورقة وكتيبات الطباعة وترقيم Bates']
  ),
  id: nativePack(
    ['Format JSON, YAML & TypeScript', 'Dekoder & Verifikator JWT Lokal', 'Diff Checker & Semantic JSON Diff', 'Generator Sandi, SHA-256 & AES-256', 'Uji Regex & Penjelas Jadwal Cron', 'Base64, Transformasi & Warna OKLCH', 'PDF N-Up, Buklet & Nomor Bates'],
    ['Format, perbaiki JSON, JSONPath, YAML/TOML/CSV & Zod/TS', 'Periksa klaim JWT & verifikasi HS256/RS256 via Web Crypto', 'Diff berdampingan, JSON semantik & ekspor .patch', 'Sandi CSPRNG, checksum SHA-256/512 & enkripsi AES-256', 'Grup tangkapan Regex, ganti langsung & 10 jadwal Cron UTC', 'Pipeline Base64/URL/Hex/Gzip & rasio kontras WCAG 2.2', 'Tata letak vektor 2/4/6/9-Up, buklet & nomor Bates legal']
  ),
  pt: nativePack(
    ['Formatador JSON, YAML e TypeScript', 'Decodificador e Verificador JWT', 'Comparador Diff e JSON Semântico', 'Gerador Senhas, SHA-256 e AES-256', 'Testador Regex e Explicador Cron', 'Base64, Transformação e Cor OKLCH', 'PDF N-Up, Livreto e Numeração Bates'],
    ['Formate, repare JSON, JSONPath, YAML/TOML/CSV e Zod/TS', 'Inspecione e verifique JWT HS256/RS256 localmente sem vazamentos', 'Diff lado a lado, JSON semântico e exportação .patch', 'Senhas CSPRNG, checksum SHA-256/512 e cofre AES-256-GCM', 'Grupos Regex, substituição ao vivo e próximas 10 execuções Cron', 'Cadeia Base64/URL/Hex/Gzip e contraste WCAG 2.2 OKLCH', 'Imposição vetorial 2/4/6/9-Up, livretos e Bates jurídico']
  ),
  fr: nativePack(
    ['Formateur JSON, YAML et TypeScript', 'Décodeur et Vérificateur JWT', 'Comparateur Diff et JSON Sémantique', 'Mots de Passe, SHA-256 et Coffre AES', 'Testeur Regex et Analyseur Cron', 'Base64, Pipeline et Couleur OKLCH', 'PDF N-Up, Livret et Numérotation Bates'],
    ['Formatez, réparez JSON, JSONPath, YAML/TOML/CSV et Zod/TS', 'Inspectez et vérifiez vos JWT via Web Crypto sans fuite', 'Diff côte à côte, JSON sémantique et export .patch', 'Mots de passe CSPRNG, empreinte SHA-256/512 et AES-256-GCM', 'Groupes de capture Regex, remplacement et 10 exécutions Cron', 'Pipeline Base64/URL/Hex/Gzip et contraste WCAG 2.2 OKLCH', 'Imposition vectorielle 2/4/6/9-Up, livret recto-verso et Bates']
  ),
  ja: nativePack(
    ['JSON整形・YAML・TypeScript変換', 'JWTローカルデコード・署名検証', 'テキスト＆意味的JSON差分Diff', 'パスワード・SHA-256・AES-256暗号化', '正規表現テスト＆Cron実行予測', 'Base64連続変換＆OKLCHコントラスト', 'PDF割付N-Up・製本・ベイツ番号'],
    ['JSON整形・自動修復・JSONPath・YAML/TOML/CSV・Zod生成', 'トークン流出ゼロでJWT監査とWeb Crypto署名検証', '左右比較・キー順無視JSON差分・.patch出力', 'CSPRNGパスワード・ファイルSHA-256照合・AES-256暗号化', '正規表現キャプチャ・置換プレビュー・Cron次回10件UTC', 'Base64/URL/Hex/Gzip連結変換とWCAG 2.2コントラスト比', 'ベクター2/4/6/9面付・中綴じ製本・法務ベイツ番号']
  ),
  ru: nativePack(
    ['JSON Форматтер, YAML и TypeScript', 'JWT Декодер и Проверка Подписи', 'Сравнение Текста и JSON Diff', 'Пароли, SHA-256 и Шифрование AES', 'Тестер Regex и Парсер Cron', 'Base64 Конвейер и OKLCH Цвета', 'PDF N-Up, Буклет и Нумерация Bates'],
    ['Форматирование, ремонт JSON, JSONPath, YAML/TOML и Zod/TS', 'Локальный аудит JWT и проверка HS256/RS256 в Web Crypto', 'Построчное сравнение, семантический JSON Diff и .patch', 'CSPRNG пароли, хеш файлов SHA-256/512 и шифрование AES-256', 'Группы захвата Regex, замена и 10 запусков Cron UTC', 'Цепочка Base64/URL/Hex/Gzip и контрастность WCAG 2.2', 'Векторный N-Up 2/4/6/9, буклет для печати и Bates']
  ),
  de: nativePack(
    ['JSON Formatierer, YAML & TypeScript', 'JWT Dekodierer & Signaturprüfer', 'Text-Vergleich & Semantischer Diff', 'Passwort, SHA-256 & AES-256 Tresor', 'Regex-Tester & Cron-Planer', 'Base64-Pipeline & OKLCH Kontrast', 'PDF N-Up, Broschüre & Bates-Nummern'],
    ['JSON formatieren, reparieren, JSONPath, YAML/TOML & Zod/TS', 'Zero-Leak JWT-Audit & Web Crypto HS256/RS256 Prüfung', 'Side-by-Side Diff, semantischer JSON-Vergleich & .patch', 'CSPRNG-Passwörter, Datei-SHA-256/512 & AES-256-GCM', 'Regex-Capture-Gruppen, Ersetzen & nächste 10 Cron-Läufe', 'Verkettbares Base64/URL/Hex/Gzip & WCAG 2.2 Kontrast', 'Vektor 2/4/6/9-Up Druckbogen, Broschüre & Bates-Stempel']
  ),
  hi: nativePack(
    ['JSON फ़ॉर्मेटर, YAML और TypeScript', 'JWT डिकोडर और सिग्नेचर सत्यापन', 'टेक्स्ट और सेमैंटिक JSON Diff', 'पासवर्ड, SHA-256 और AES-256 वॉल्ट', 'Regex टेस्टर और Cron शेड्यूल', 'Base64 पाइपलाइन और OKLCH रंग', 'PDF N-Up, बुकलेट और बेट्स नंबरिंग'],
    ['JSON फ़ॉर्मेट, रिपेयर, JSONPath, YAML/TOML और Zod/TS', 'ज़ीरो-लीक JWT जांच और Web Crypto सिग्नेचर वेरिफ़िकेशन', 'साइड-बाय-साइड Diff, सेमैंटिक JSON तुलना और .patch निर्यात', 'CSPRNG पासवर्ड, फ़ाइल SHA-256/512 और AES-256 एन्क्रिप्शन', 'लाइव Regex कैप्चर ग्रुप और अगले 10 Cron समय (UTC)', 'चेनेबल Base64/URL/Hex/Gzip और WCAG 2.2 कंट्रास्ट जांच', 'वेक्टर 2/4/6/9-Up शीट, डुप्लेक्स बुकलेट और लीगल Bates']
  ),
  ko: nativePack(
    ['JSON 포매터·YAML·TypeScript 생성', 'JWT 로컬 디코더·서명 검증', '텍스트·시맨틱 JSON Diff 비교', '비밀번호·SHA-256·AES-256 암호화', '정규식 테스터·Cron 일정 분석', 'Base64 파이프라인·OKLCH 대비', 'PDF N-Up·소책자·베이츠 번호'],
    ['JSON 정리, 자동 복구, JSONPath, YAML/TOML/CSV 및 Zod/TS', '토큰 유출 없는 JWT 보안 감사 및 Web Crypto 서명 검증', '나란히 비교, 키 순서 무시 JSON Diff 및 .patch 저장', 'CSPRNG 비밀번호, 파일 SHA-256 검증 및 AES-256-GCM', '정규식 캡처 그룹, 실시간 치환 및 Cron 다음 10회 UTC', '연쇄 Base64/URL/Hex/Gzip 변환 및 WCAG 2.2 명암비', '벡터 2/4/6/9면 분할, 양면 소책자 및 법률 베이츠 번호']
  ),
  it: nativePack(
    ['Formattatore JSON, YAML e TypeScript', 'Decodificatore e Verifica JWT', 'Confronto Diff e JSON Semantico', 'Password, SHA-256 e Vault AES-256', 'Tester Regex e Spiegazione Cron', 'Base64, Pipeline e Colore OKLCH', 'PDF N-Up, Opuscolo e Numeri Bates'],
    ['Formatta, ripara JSON, JSONPath, YAML/TOML/CSV e Zod/TS', 'Audit JWT senza fughe e verifica firma Web Crypto', 'Diff affiancato, JSON semantico ed esportazione .patch', 'Password CSPRNG, checksum SHA-256/512 e AES-256-GCM', 'Gruppi Regex, sostituzione live e prossime 10 esecuzioni Cron', 'Catena Base64/URL/Hex/Gzip e contrasto WCAG 2.2 OKLCH', 'Imposizione vettoriale 2/4/6/9-Up, opuscolo e Bates legale']
  ),
  tr: nativePack(
    ['JSON Biçimlendirici, YAML ve TS', 'JWT Çözücü ve İmza Doğrulayıcı', 'Metin ve Anlamsal JSON Diff', 'Şifre, SHA-256 ve AES-256 Kasa', 'Regex Test ve Cron Açıklayıcı', 'Base64 Zinciri ve OKLCH Renk', 'PDF N-Up, Kitapçık ve Bates Numara'],
    ['JSON biçimlendirme, onarım, JSONPath, YAML/TOML ve Zod/TS', 'Sızıntısız JWT denetimi ve Web Crypto imza doğrulama', 'Yan yana karşılaştırma, anlamsal JSON Diff ve .patch', 'CSPRNG şifre, dosya SHA-256/512 doğrulama ve AES-256-GCM', 'Regex yakalama grupları, canlı değiştirme ve 10 Cron zamanı', 'Zincirleme Base64/URL/Hex/Gzip ve WCAG 2.2 kontrast testi', 'Vektör 2/4/6/9-Up sayfa, kitapçık ve hukuki Bates numarası']
  ),
  vi: nativePack(
    ['Định Dạng JSON, YAML & TypeScript', 'Giải Mã & Xác Thực JWT Cục Bộ', 'So Sánh Diff & JSON Ngữ Nghĩa', 'Mật Khẩu, SHA-256 & Mã Hóa AES-256', 'Kiểm Tra Regex & Giải Thích Cron', 'Chuỗi Base64 & Màu OKLCH WCAG', 'PDF N-Up, Sách Gấp & Đánh Số Bates'],
    ['Định dạng, sửa lỗi JSON, JSONPath, YAML/TOML và Zod/TS', 'Kiểm tra JWT không rò rỉ và xác minh chữ ký Web Crypto', 'So sánh song song, JSON bỏ qua thứ tự khóa và xuất .patch', 'Mật khẩu CSPRNG, kiểm tra SHA-256/512 và mã hóa AES-256', 'Nhóm bắt Regex, thay thế trực tiếp và 10 lịch chạy Cron UTC', 'Chuỗi Base64/URL/Hex/Gzip và kiểm tra độ tương phản WCAG', 'Dàn trang vector 2/4/6/9-Up, sách gấp đôi và số Bates']
  ),
  bn: nativePack(
    ['JSON ফরম্যাটার, YAML ও TypeScript', 'JWT ডিকোডার ও সিগনেচার যাচাই', 'টেক্সট ও সেমান্টিক JSON Diff', 'পাসওয়ার্ড, SHA-256 ও AES ভল্ট', 'Regex টেস্টার ও Cron সময়সূচি', 'Base64 পাইপলাইন ও OKLCH রঙ', 'PDF N-Up, বুকলেট ও বেটস নম্বর'],
    ['JSON ফরম্যাট, মেরামত, JSONPath, YAML/TOML ও Zod/TS', 'জিরো-লিক JWT নিরীক্ষা ও Web Crypto সিগনেচার যাচাই', 'পাশাপাশি তুলনা, সেমান্টিক JSON Diff ও .patch ডাউনলোড', 'CSPRNG পাসওয়ার্ড, ফাইল SHA-256/512 ও AES-256 এনক্রিপশন', 'লাইভ Regex ক্যাপচার গ্রুপ ও পরবর্তী ১০টি Cron সময়', 'চেইন Base64/URL/Hex/Gzip এবং WCAG 2.2 কনট্রাস্ট যাচাই', 'ভেক্টর 2/4/6/9-Up শিট, ডুপ্লেক্স বুকলেট ও লিগ্যাল Bates']
  ),
  th: nativePack(
    ['จัดรูป JSON, YAML และ TypeScript', 'ถอดรหัสและตรวจลายเซ็น JWT', 'เปรียบเทียบข้อความและ JSON Diff', 'สร้างรหัสผ่าน SHA-256 และ AES-256', 'ทดสอบ Regex และอธิบาย Cron', 'แปลง Base64 ต่อเนื่องและสี OKLCH', 'จัดหน้า PDF N-Up หนังสือและ Bates'],
    ['จัดรูป ซ่อม JSON, JSONPath, YAML/TOML และสร้าง Zod/TS', 'ตรวจ JWT ปลอดภัยในเครื่องด้วย Web Crypto ไม่รั่วไหล', 'เทียบข้างกัน เทียบ JSON ไม่สนลำดับคีย์ และส่งออก .patch', 'รหัสผ่าน CSPRNG เช็กซัม SHA-256/512 และเข้ารหัส AES-256', 'กลุ่มจับ Regex แทนที่สด และดูเวลา Cron ล่วงหน้า 10 ครั้ง', 'ต่อคิวแปลง Base64/URL/Hex/Gzip และเช็กคอนทราสต์ WCAG 2.2', 'จัดหน้าเวกเตอร์ 2/4/6/9-Up พับเล่ม และเลข Bates กฎหมาย']
  ),
  pl: nativePack(
    ['Formater JSON, YAML i TypeScript', 'Dekoder i Weryfikator JWT', 'Porównywarka Diff i JSON Diff', 'Hasła, SHA-256 i Sejf AES-256', 'Tester Regex i Wyjaśnienie Cron', 'Pipeline Base64 i Kolory OKLCH', 'PDF N-Up, Broszura i Numeracja Bates'],
    ['Formatowanie, naprawa JSON, JSONPath, YAML/TOML i Zod/TS', 'Lokalny audyt JWT i weryfikacja podpisu Web Crypto', 'Diff obok siebie, semantyczny JSON Diff i eksport .patch', 'Hasła CSPRNG, sumy SHA-256/512 i szyfrowanie AES-256-GCM', 'Grupy przechwytujące Regex, podgląd zamiany i 10 dat Cron', 'Łańcuch Base64/URL/Hex/Gzip i kontrast WCAG 2.2 OKLCH', 'Wektorowy N-Up 2/4/6/9, broszura dwustronna i Bates']
  ),
  nl: nativePack(
    ['JSON Formatter, YAML & TypeScript', 'JWT Decoder & Handtekening Check', 'Tekst Diff & Semantische JSON Diff', 'Wachtwoord, SHA-256 & AES-256 Kluis', 'Regex Tester & Cron Uitlegger', 'Base64 Pipeline & OKLCH Kleur Lab', 'PDF N-Up, Boekje & Bates Nummering'],
    ['JSON opmaken, herstellen, JSONPath, YAML/TOML & Zod/TS', 'Zero-leak JWT inspectie & Web Crypto HS256/RS256 check', 'Side-by-side diff, semantische JSON diff & .patch export', 'CSPRNG wachtwoorden, SHA-256/512 checksum & AES-256-GCM', 'Regex capture groepen, live vervangen & 10 Cron tijden UTC', 'Keten Base64/URL/Hex/Gzip & WCAG 2.2 contrastverhouding', 'Vector 2/4/6/9-Up vellen, dubbelzijdig boekje & Bates']
  ),
  ms: nativePack(
    ['Pemformat JSON, YAML & TypeScript', 'Penyahkod & Pengesah JWT Lokal', 'Banding Teks & JSON Semantik', 'Penjana Kata Laluan, SHA-256 & AES', 'Penguji Regex & Jadual Cron', 'Rantaian Base64 & Warna OKLCH', 'PDF N-Up, Buku Kecil & Nombor Bates'],
    ['Format, baiki JSON, JSONPath, YAML/TOML & jana Zod/TS', 'Audit JWT sifar bocor & sahkan tandatangan Web Crypto', 'Diff bersebelahan, JSON semantik & eksport fail .patch', 'Kata laluan CSPRNG, semakan SHA-256/512 & peti AES-256', 'Kumpulan Regex, ganti langsung & 10 jadual Cron UTC', 'Rantaian Base64/URL/Hex/Gzip & nisbah kontras WCAG 2.2', 'Susun atur vektor 2/4/6/9-Up, buku kecil & nombor Bates']
  ),
  uk: nativePack(
    ['Форматування JSON, YAML і TypeScript', 'JWT Декодер і Перевірка Підпису', 'Порівняння Тексту й JSON Diff', 'Паролі, SHA-256 та Шифрування AES', 'Тестер Regex і Парсер Cron', 'Конвеєр Base64 та Кольори OKLCH', 'PDF N-Up, Буклет і Нумерація Bates'],
    ['Форматування, ремонт JSON, JSONPath, YAML/TOML і Zod/TS', 'Локальний аудит JWT та перевірка підпису в Web Crypto', 'Порівняння поруч, семантичний JSON Diff та експорт .patch', 'CSPRNG паролі, хеш файлів SHA-256/512 та AES-256-GCM', 'Групи захоплення Regex, заміна та 10 запусків Cron UTC', 'Ланцюжок Base64/URL/Hex/Gzip і контрастність WCAG 2.2', 'Векторний N-Up 2/4/6/9, буклет для друку та Bates']
  ),
  fa: nativePack(
    ['فرمت‌دهنده JSON، YAML و TypeScript', 'رمزگشا و تایید امضای JWT محلی', 'مقایسه متن و JSON معنایی Diff', 'ساخت رمز، SHA-256 و رمزنگاری AES', 'تست Regex و توضیح زمان‌بندی Cron', 'زنجیره Base64 و رنگ OKLCH WCAG', 'چیدمان PDF N-Up، دفترچه و Bates'],
    ['فرمت، ترمیم JSON، JSONPath، YAML/TOML و تولید Zod/TS', 'بررسی ایمن JWT و تایید امضا با Web Crypto بدون آپلود', 'مقایسه کنار هم، مقایسه معنایی JSON و خروجی .patch', 'رمز تصادفی CSPRNG، چک‌سام SHA-256/512 و گاوصندوق AES-256', 'گروه‌های Regex، جایگزینی زنده و ۱۰ اجرای بعدی Cron', 'زنجیره Base64/URL/Hex/Gzip و نسبت کنتراست WCAG 2.2', 'صفحه‌بندی برداری 2/4/6/9-Up، دفترچه دوطرفه و Bates']
  ),
  ur: nativePack(
    ['JSON فارمیٹر، YAML اور TypeScript', 'JWT ڈیکوڈر اور سگنیچر تصدیق', 'متن اور سیمینٹک JSON Diff', 'پاس ورڈ، SHA-256 اور AES والٹ', 'Regex ٹیسٹر اور Cron شیڈول', 'Base64 پائپ لائن اور OKLCH رنگ', 'PDF N-Up، بُکلیٹ اور بیٹس نمبرنگ'],
    ['JSON فارمیٹ، مرمت، JSONPath، YAML/TOML اور Zod/TS', 'زیرو لیک JWT معائنہ اور Web Crypto سگنیچر تصدیق', 'آمنے سامنے موازنہ، سیمینٹک JSON Diff اور .patch برآمد', 'CSPRNG پاس ورڈ، فائل SHA-256/512 اور AES-256 انکرپشن', 'لائیو Regex کیپچر گروپس اور اگلے 10 Cron اوقات UTC', 'چین ایبل Base64/URL/Hex/Gzip اور WCAG 2.2 کنٹراسٹ', 'ویکٹر 2/4/6/9-Up شیٹس، ڈوپلیکس بُکلیٹ اور قانونی Bates']
  ),
  ta: nativePack(
    ['JSON வடிவமைப்பி, YAML & TS', 'JWT டிகோடர் & கையொப்ப சரிபார்ப்பு', 'உரை & JSON Diff ஒப்பீடு', 'கடவுச்சொல், SHA-256 & AES-256', 'Regex சோதனை & Cron அட்டவணை', 'Base64 மாற்றம் & OKLCH நிறம்', 'PDF N-Up, கையேடு & Bates எண்'],
    ['JSON வடிவமைப்பு, திருத்தம், JSONPath, YAML/TOML & Zod/TS', 'கசிவு இல்லாத JWT தணிக்கை & Web Crypto சரிபார்ப்பு', 'பக்கவாட்டு ஒப்பீடு, JSON Diff & .patch பதிவிறக்கம்', 'CSPRNG கடவுச்சொல், கோப்பு SHA-256/512 & AES-256 பாதுகாப்பு', 'நேரடி Regex குழுக்கள் & அடுத்த 10 Cron UTC நேரங்கள்', 'தொடர் Base64/URL/Hex/Gzip & WCAG 2.2 மாறுபாடு சோதனை', 'வெக்டர் 2/4/6/9-Up தாள், மடிப்பு கையேடு & சட்ட Bates']
  ),
  te: nativePack(
    ['JSON ఫార్మాటర్, YAML & TypeScript', 'JWT డికోడర్ & సిగ్నేచర్ తనిఖీ', 'టెక్స్ట్ & సెమాంటిక్ JSON Diff', 'పాస్‌వర్డ్, SHA-256 & AES-256', 'Regex టెస్టర్ & Cron షెడ్యూల్', 'Base64 పైప్‌లైన్ & OKLCH రంగులు', 'PDF N-Up, బుక్‌లెట్ & బేట్స్ నంబర్'],
    ['JSON ఫార్మాట్, రిపేర్, JSONPath, YAML/TOML & Zod/TS', 'జీరో-లీక్ JWT ఆడిట్ & Web Crypto సిగ్నేచర్ వెరిఫై', 'పక్కపక్కన పోలిక, సెమాంటిక్ JSON Diff & .patch డౌన్‌లోడ్', 'CSPRNG పాస్‌వర్డ్, ఫైల్ SHA-256/512 & AES-256 ఎన్‌క్రిప్షన్', 'లైవ్ Regex క్యాప్చర్ గ్రూప్స్ & తదుపరి 10 Cron సమయాలు', 'చైన్ Base64/URL/Hex/Gzip & WCAG 2.2 కాంట్రాస్ట్ తనిఖీ', 'వెక్టర్ 2/4/6/9-Up షీట్, డ్యూప్లెక్స్ బుక్‌లెట్ & లీగల్ Bates']
  ),
  mr: nativePack(
    ['JSON फॉरमॅटर, YAML आणि TypeScript', 'JWT डीकोडर आणि स्वाक्षरी तपासणी', 'मजकूर आणि सिमैंटिक JSON Diff', 'पासवर्ड, SHA-256 आणि AES-256', 'Regex टेस्टर आणि Cron वेळापत्रक', 'Base64 साखळी आणि OKLCH रंग', 'PDF N-Up, पुस्तिका आणि बेट्स नंबर'],
    ['JSON फॉरमॅट, दुरुस्ती, JSONPath, YAML/TOML आणि Zod/TS', 'झिरो-लीक JWT तपासणी आणि Web Crypto सिग्नेचर पडताळणी', 'शेजारी तुलना, सिमैंटिक JSON Diff आणि .patch डाउनलोड', 'CSPRNG पासवर्ड, फाइल SHA-256/512 आणि AES-256 एन्क्रिप्शन', 'लाइव्ह Regex गट आणि पुढील 10 Cron UTC वेळा', 'Base64/URL/Hex/Gzip रूपांतरण आणि WCAG 2.2 कॉन्ट्रास्ट', 'वेक्टर 2/4/6/9-Up शीट, डुप्लेक्स पुस्तिका आणि कायदेशीर Bates']
  ),
  gu: nativePack(
    ['JSON ફોર્મેટર, YAML અને TypeScript', 'JWT ડીકોડર અને સહી ચકાસણી', 'ટેક્સ્ટ અને સિમેન્ટિક JSON Diff', 'પાસવર્ડ, SHA-256 અને AES-256', 'Regex ટેસ્ટર અને Cron શેડ્યૂલ', 'Base64 પાઇપલાઇન અને OKLCH રંગ', 'PDF N-Up, બુકલેટ અને બેટ્સ નંબર'],
    ['JSON ફોર્મેટ, રિપેર, JSONPath, YAML/TOML અને Zod/TS', 'ઝીરો-લીક JWT ઓડિટ અને Web Crypto સહી ચકાસણી', 'સાઇડ-બાય-સાઇડ સરખામણી, JSON Diff અને .patch ડાઉનલોડ', 'CSPRNG પાસવર્ડ, ફાઇલ SHA-256/512 અને AES-256 એન્ક્રિપ્શન', 'લાઇવ Regex ગ્રુપ અને આગામી 10 Cron UTC સમય', 'ચેઇન Base64/URL/Hex/Gzip અને WCAG 2.2 કોન્ટ્રાસ્ટ', 'વેક્ટર 2/4/6/9-Up શીટ, ડુપ્લેક્સ બુકલેટ અને કાનૂની Bates']
  ),
  fil: nativePack(
    ['JSON Formatter, YAML at TypeScript', 'JWT Decoder at Signature Verifier', 'Diff Checker at Semantic JSON Diff', 'Password, SHA-256 at AES-256 Vault', 'Regex Tester at Cron Explainer', 'Base64 Pipeline at OKLCH Color Lab', 'PDF N-Up, Booklet at Bates Number'],
    ['I-format, ayusin JSON, JSONPath, YAML/TOML at Zod/TS', 'Zero-leak JWT audit at Web Crypto signature verify', 'Magkatabing diff, semantic JSON compare at .patch file', 'CSPRNG password, file SHA-256/512 at AES-256-GCM', 'Live Regex capture groups at susunod na 10 Cron UTC', 'Chainable Base64/URL/Hex/Gzip at WCAG 2.2 contrast', 'Vector 2/4/6/9-Up sheet, booklet at legal Bates stamp']
  ),
  he: nativePack(
    ['מעצב JSON, YAML ו-TypeScript', 'מפענח ומאמת JWT מקומי', 'השוואת טקסט ו-JSON סמנטי', 'סיסמאות, SHA-256 וכספת AES-256', 'בודק Regex ומסביר Cron', 'שרשרת Base64 וצבעי OKLCH', 'PDF N-Up, חוברת ומספור Bates'],
    ['עיצוב, תיקון JSON, JSONPath, YAML/TOML ויצירת Zod/TS', 'ביקורת JWT ללא דליפה ואימות חתימה ב-Web Crypto', 'השוואה זה לצד זה, JSON סמנטי וייצוא קובץ .patch', 'סיסמאות CSPRNG, אימות SHA-256/512 והצפנת AES-256', 'קבוצות לכידה ב-Regex ו-10 הרצות Cron הבאות ב-UTC', 'קידוד משורשר Base64/URL/Hex/Gzip וניגודיות WCAG 2.2', 'עימוד וקטורי 2/4/6/9-Up, חוברת דו-צדדית ומספור Bates']
  ),
  cs: nativePack(
    ['Formátovač JSON, YAML a TypeScript', 'Dekodér a Ověření JWT Lokálně', 'Porovnání Textu a JSON Diff', 'Hesla, SHA-256 a Trezor AES-256', 'Tester Regex a Plánovač Cron', 'Řetězec Base64 a Barvy OKLCH', 'PDF N-Up, Brožura a Bates Číslování'],
    ['Formátování, oprava JSON, JSONPath, YAML/TOML a Zod/TS', 'Bezpečný audit JWT a ověření podpisu přes Web Crypto', 'Porovnání vedle sebe, sémantický JSON Diff a .patch', 'CSPRNG hesla, kontrola SHA-256/512 a šifrování AES-256', 'Skupiny Regex, živé nahrazování a 10 časů Cron UTC', 'Řetězení Base64/URL/Hex/Gzip a kontrast WCAG 2.2 OKLCH', 'Vektorový N-Up 2/4/6/9, brožura a právní Bates razítka']
  ),
  ro: nativePack(
    ['Formatare JSON, YAML și TypeScript', 'Decodor și Verificator JWT Local', 'Comparare Diff și JSON Semantic', 'Parole, SHA-256 și Seif AES-256', 'Tester Regex și Explicator Cron', 'Lanț Base64 și Culori OKLCH WCAG', 'PDF N-Up, Broșură și Numerotare Bates'],
    ['Formatare, reparare JSON, JSONPath, YAML/TOML și Zod/TS', 'Audit JWT fără scurgeri și verificare semnătură Web Crypto', 'Diff alăturat, JSON semantic și export fișier .patch', 'Parole CSPRNG, checksum SHA-256/512 și criptare AES-256', 'Grupuri Regex, înlocuire live și 10 rulări Cron UTC', 'Lanț Base64/URL/Hex/Gzip și raport contrast WCAG 2.2', 'Impoziție vectorială 2/4/6/9-Up, broșură duplex și Bates']
  ),
  sv: nativePack(
    ['JSON-formaterare, YAML & TypeScript', 'JWT-avkodare & Signaturkontroll', 'Text-Diff & Semantisk JSON-Diff', 'Lösenord, SHA-256 & AES-256 Valv', 'Regex-testare & Cron-förklaring', 'Base64-kedja & OKLCH Kontrast', 'PDF N-Up, Häfte & Bates-numrering'],
    ['Formatera, laga JSON, JSONPath, YAML/TOML & Zod/TS', 'Zero-leak JWT-granskning & Web Crypto signaturverifiering', 'Sida vid sida-diff, semantisk JSON-diff & .patch-export', 'CSPRNG-lösenord, SHA-256/512-kontrollsumma & AES-256', 'Regex-grupper, live-ersättning & 10 nästa Cron-körningar', 'Kedjad Base64/URL/Hex/Gzip & WCAG 2.2 kontrasttest', 'Vektor 2/4/6/9-Up ark, dubbelsidigt häfte & Bates']
  ),
  hu: nativePack(
    ['JSON Formázó, YAML és TypeScript', 'JWT Dekódoló és Aláírás-ellenőrző', 'Szöveg Diff és Szemantikus JSON', 'Jelszó, SHA-256 és AES-256 Széf', 'Regex Tesztelő és Cron Magyarázó', 'Base64 Lánc és OKLCH Kontraszt', 'PDF N-Up, Füzet és Bates Számozás'],
    ['JSON formázás, javítás, JSONPath, YAML/TOML és Zod/TS', 'Szivárgásmentes JWT audit és Web Crypto aláírás-ellenőrzés', 'Egymás melletti diff, szemantikus JSON és .patch export', 'CSPRNG jelszavak, SHA-256/512 ellenőrzőösszeg és AES-256', 'Regex csoportok, élő csere és 10 következő Cron futás', 'Láncolható Base64/URL/Hex/Gzip és WCAG 2.2 kontraszt', 'Vektoros 2/4/6/9-Up ív, füzet hajtás és jogi Bates']
  ),
  el: nativePack(
    ['Μορφοποίηση JSON, YAML & TypeScript', 'Αποκωδικοποιητής & Έλεγχος JWT', 'Σύγκριση Diff & Σημασιολογικό JSON', 'Κωδικοί, SHA-256 & Θησαυροφυλάκιο AES', 'Δοκιμή Regex & Εξήγηση Cron', 'Αλυσίδα Base64 & Χρώματα OKLCH', 'PDF N-Up, Φυλλάδιο & Αρίθμηση Bates'],
    ['Μορφοποίηση, διόρθωση JSON, JSONPath, YAML/TOML & Zod/TS', 'Έλεγχος JWT χωρίς διαρροή με Web Crypto επαλήθευση', 'Σύγκριση δίπλα-δίπλα, JSON Diff & εξαγωγή .patch', 'Κωδικοί CSPRNG, έλεγχος SHA-256/512 & κρυπτογράφηση AES', 'Ομάδες Regex, ζωντανή αντικατάσταση & 10 εκτελέσεις Cron', 'Αλυσιδωτό Base64/URL/Hex/Gzip & αντίθεση WCAG 2.2', 'Διανυσματικό 2/4/6/9-Up, φυλλάδιο & νομική αρίθμηση Bates']
  ),
  ml: nativePack(
    ['JSON ഫോർമാറ്റർ, YAML & TypeScript', 'JWT ഡീകോഡർ & സിഗ്നേച്ചർ പരിശോധന', 'ടെക്സ്റ്റ് & സെമാന്റിക് JSON Diff', 'പാസ്‌വേഡ്, SHA-256 & AES-256', 'Regex ടെസ്റ്റർ & Cron ഷെഡ്യൂൾ', 'Base64 പൈപ്പ്‌ലൈൻ & OKLCH നിറം', 'PDF N-Up, ബുക്ക്‌ലെറ്റ് & ബേറ്റ്സ്'],
    ['JSON ഫോർമാറ്റ്, റിപ്പയർ, JSONPath, YAML/TOML & Zod/TS', 'സീറോ-ലീക്ക് JWT പരിശോധനയും Web Crypto വെരിഫിക്കേഷനും', 'വശങ്ങളിലായി താരതമ്യം, JSON Diff & .patch ഡൗൺലോഡ്', 'CSPRNG പാസ്‌വേഡ്, ഫയൽ SHA-256/512 & AES-256 എൻക്രിപ്ഷൻ', 'ലൈവ് Regex ഗ്രൂപ്പുകളും അടുത്ത 10 Cron UTC സമയങ്ങളും', 'ചെയിൻ Base64/URL/Hex/Gzip & WCAG 2.2 കോൺട്രാസ്റ്റ്', 'വെക്റ്റർ 2/4/6/9-Up ഷീറ്റ്, ഡ്യൂപ്ലെക്സ് ബുക്ക്‌ലെറ്റ് & Bates']
  ),
  kn: nativePack(
    ['JSON ಫಾರ್ಮ್ಯಾಟರ್, YAML & TS', 'JWT ಡಿಕೋಡರ್ & ಸಹಿ ಪರಿಶೀಲನೆ', 'ಪಠ್ಯ & ಸೆಮ್ಯಾಂಟಿಕ್ JSON Diff', 'ಪಾಸ್‌ವರ್ಡ್, SHA-256 & AES-256', 'Regex ಟೆಸ್ಟರ್ & Cron ವೇಳಾಪಟ್ಟಿ', 'Base64 ಸರಪಳಿ & OKLCH ಬಣ್ಣ', 'PDF N-Up, ಬುಕ್ಲೆಟ್ & ಬೇಟ್ಸ್ ಸಂಖ್ಯೆ'],
    ['JSON ಫಾರ್ಮ್ಯಾಟ್, ದುರಸ್ತಿ, JSONPath, YAML/TOML & Zod/TS', 'ಶೂನ್ಯ-ಸೋರಿಕೆ JWT ತಪಾಸಣೆ & Web Crypto ಸಹಿ ಪರಿಶೀಲನೆ', 'ಅಕ್ಕಪಕ್ಕ ಹೋಲಿಕೆ, ಸೆಮ್ಯಾಂಟಿಕ್ JSON Diff & .patch ರಫ್ತು', 'CSPRNG ಪಾಸ್‌ವರ್ಡ್, ಫೈಲ್ SHA-256/512 & AES-256 ಗೂಢಲಿಪಿ', 'ಲೈವ್ Regex ಗುಂಪುಗಳು & ಮುಂದಿನ 10 Cron UTC ಸಮಯಗಳು', 'ಸರಪಳಿ Base64/URL/Hex/Gzip & WCAG 2.2 ಕಾಂಟ್ರಾಸ್ಟ್', 'ವೆಕ್ಟರ್ 2/4/6/9-Up ಶೀಟ್, ಬುಕ್ಲೆಟ್ & ಕಾನೂನು Bates']
  ),
  pa: nativePack(
    ['JSON ਫਾਰਮੈਟਰ, YAML ਤੇ TypeScript', 'JWT ਡੀਕੋਡਰ ਤੇ ਦਸਤਖ਼ਤ ਜਾਂਚ', 'ਟੈਕਸਟ ਤੇ ਸਿਮੈਂਟਿਕ JSON Diff', 'ਪਾਸਵਰਡ, SHA-256 ਤੇ AES-256', 'Regex ਟੈਸਟਰ ਤੇ Cron ਸਮਾਂ-ਸਾਰਣੀ', 'Base64 ਲੜੀ ਤੇ OKLCH ਰੰਗ', 'PDF N-Up, ਬੁੱਕਲੈਟ ਤੇ ਬੇਟਸ ਨੰਬਰ'],
    ['JSON ਫਾਰਮੈਟ, ਮੁਰੰਮਤ, JSONPath, YAML/TOML ਤੇ Zod/TS', 'ਜ਼ੀਰੋ-ਲੀਕ JWT ਜਾਂਚ ਤੇ Web Crypto ਦਸਤਖ਼ਤ ਤਸਦੀਕ', 'ਨਾਲ-ਨਾਲ ਤੁਲਨਾ, ਸਿਮੈਂਟਿਕ JSON Diff ਤੇ .patch ਡਾਊਨਲੋਡ', 'CSPRNG ਪਾਸਵਰਡ, ਫਾਈਲ SHA-256/512 ਤੇ AES-256 ਇਨਕ੍ਰਿਪਸ਼ਨ', 'ਲਾਈਵ Regex ਗਰੁੱਪ ਤੇ ਅਗਲੇ 10 Cron UTC ਸਮੇਂ', 'ਚੇਨ Base64/URL/Hex/Gzip ਤੇ WCAG 2.2 ਕੰਟ੍ਰਾਸਟ ਜਾਂਚ', 'ਵੈਕਟਰ 2/4/6/9-Up ਸ਼ੀਟ, ਡੁਪਲੈਕਸ ਬੁੱਕਲੈਟ ਤੇ ਕਾਨੂੰਨੀ Bates']
  ),
  da: nativePack(
    ['JSON Formatering, YAML & TypeScript', 'JWT Afkoder & Signaturtjek', 'Tekst Diff & Semantisk JSON Diff', 'Adgangskode, SHA-256 & AES Boks', 'Regex Tester & Cron Forklarer', 'Base64 Kæde & OKLCH Kontrast', 'PDF N-Up, Hæfte & Bates Numre'],
    ['Formater, reparer JSON, JSONPath, YAML/TOML & Zod/TS', 'Lækagefri JWT-tjek & Web Crypto signaturverificering', 'Side-om-side diff, semantisk JSON-diff & .patch eksport', 'CSPRNG adgangskoder, SHA-256/512 tjeksum & AES-256-GCM', 'Regex grupper, live erstatning & 10 næste Cron kørsler', 'Kædet Base64/URL/Hex/Gzip & WCAG 2.2 kontrasttjek', 'Vektor 2/4/6/9-Up ark, dobbeltsidet hæfte & Bates']
  ),
  fi: nativePack(
    ['JSON Muotoilija, YAML & TypeScript', 'JWT Purkaja & Allekirjoitustarkistus', 'Teksti Diff & Semanttinen JSON', 'Salasana, SHA-256 & AES-256 Holvi', 'Regex Testaaja & Cron Selittäjä', 'Base64 Ketju & OKLCH Kontrasti', 'PDF N-Up, Vihko & Bates Numerointi'],
    ['Muotoile, korjaa JSON, JSONPath, YAML/TOML & Zod/TS', 'Vuotamaton JWT-tarkistus & Web Crypto allekirjoitus', 'Rinnakkainen diff, semanttinen JSON-diff & .patch vienti', 'CSPRNG-salasanat, SHA-256/512 tarkistussumma & AES-256', 'Regex-kaappausryhmät, korvaus & 10 seuraavaa Cron-aikaa', 'Ketjutettava Base64/URL/Hex/Gzip & WCAG 2.2 kontrasti', 'Vektori 2/4/6/9-Up arkit, vihkotulostus & Bates-leima']
  ),
  nb: nativePack(
    ['JSON-formaterer, YAML & TypeScript', 'JWT Dekoder & Signaturkontroll', 'Tekstsammenligning & JSON Diff', 'Passord, SHA-256 & AES-256 Hvelv', 'Regex-verktøy & Cron-forklarer', 'Base64 Kjede & OKLCH Kontrast', 'PDF N-Up, Hefte & Bates Nummer'],
    ['Formater, reparer JSON, JSONPath, YAML/TOML & Zod/TS', 'Lekkasjefri JWT-revisjon & Web Crypto signaturkontroll', 'Side-ved-side diff, semantisk JSON-diff & .patch eksport', 'CSPRNG passord, SHA-256/512 sjekksum & AES-256-GCM', 'Regex grupper, live erstatning & 10 neste Cron kjøringer', 'Kjedet Base64/URL/Hex/Gzip & WCAG 2.2 kontrastforhold', 'Vektor 2/4/6/9-Up ark, tosidig hefte & juridiske Bates']
  ),
  sk: nativePack(
    ['Formátovač JSON, YAML a TypeScript', 'Dekodér a Overenie JWT Lokálne', 'Porovnanie Textu a JSON Diff', 'Heslá, SHA-256 a Trezor AES-256', 'Tester Regex a Plánovač Cron', 'Reťazec Base64 a Farby OKLCH', 'PDF N-Up, Brožúra a Bates Čísla'],
    ['Formátovanie, oprava JSON, JSONPath, YAML/TOML a Zod/TS', 'Bezpečný audit JWT a overenie podpisu cez Web Crypto', 'Porovnanie vedľa seba, sémantický JSON Diff a .patch', 'CSPRNG heslá, kontrola SHA-256/512 a šifrovanie AES-256', 'Skupiny Regex, živé nahradenie a 10 časov Cron UTC', 'Reťazenie Base64/URL/Hex/Gzip a kontrast WCAG 2.2 OKLCH', 'Vektorový N-Up 2/4/6/9, brožúra a právne Bates pečiatky']
  ),
  bg: nativePack(
    ['JSON Форматиране, YAML и TS', 'JWT Декодер и Проверка Подпис', 'Сравнение Текст и JSON Diff', 'Пароли, SHA-256 и AES-256 Сейф', 'Regex Тестер и Cron Обяснение', 'Base64 Верига и OKLCH Контраст', 'PDF N-Up, Брошура и Bates Номера'],
    ['Форматиране, поправка на JSON, JSONPath, YAML и Zod/TS', 'Локален JWT одит и криптографска проверка в Web Crypto', 'Сравнение едно до друго, семантичен JSON Diff и .patch', 'CSPRNG пароли, SHA-256/512 контролна сума и AES-256', 'Regex групи, преглед на замяна и 10 Cron изпълнения', 'Верижен Base64/URL/Hex/Gzip и WCAG 2.2 контраст', 'Векторен 2/4/6/9-Up печат, брошура и правни Bates']
  ),
  hr: nativePack(
    ['JSON Formater, YAML i TypeScript', 'JWT Dekoder i Provjera Potpisa', 'Usporedba Teksta i JSON Diff', 'Lozinke, SHA-256 i AES-256 Trezor', 'Regex Tester i Cron Objašnjenje', 'Base64 Lanac i OKLCH Kontrast', 'PDF N-Up, Brošura i Bates Brojevi'],
    ['Formatiranje, popravak JSON-a, JSONPath, YAML i Zod/TS', 'Sigurna provjera JWT-a bez curenja putem Web Crypto', 'Usporedba jedno uz drugo, semantički JSON Diff i .patch', 'CSPRNG lozinke, SHA-256/512 kontrolni zbroj i AES-256', 'Regex grupe, zamjena uživo i 10 sljedećih Cron termina', 'Lančani Base64/URL/Hex/Gzip i WCAG 2.2 omjer kontrasta', 'Vektorski 2/4/6/9-Up listovi, brošura i pravni Bates']
  ),
  sr: nativePack(
    ['JSON Форматер, YAML и TypeScript', 'JWT Декодер и Провера Потписа', 'Поређење Текста и JSON Diff', 'Лозинке, SHA-256 и AES-256 Трезор', 'Regex Тестер и Cron Објашњење', 'Base64 Ланац и OKLCH Контраст', 'PDF N-Up, Брошура и Bates Бројеви'],
    ['Форматирање, поправка JSON-а, JSONPath, YAML и Zod/TS', 'Сигурна локална провера JWT-а преко Web Crypto', 'Поређење једно уз друго, семантички JSON Diff и .patch', 'CSPRNG лозинке, SHA-256/512 контролни збир и AES-256', 'Regex групе, замена уживо и 10 наредних Cron термина', 'Ланчани Base64/URL/Hex/Gzip и WCAG 2.2 контраст', 'Векторски 2/4/6/9-Up листови, брошура и правни Bates']
  ),
  ca: nativePack(
    ['Formatador JSON, YAML i TypeScript', 'Decodificador i Verificador JWT', 'Comparador Diff i JSON Semàntic', 'Contrasenyes, SHA-256 i AES-256', 'Provador Regex i Explicador Cron', 'Cadena Base64 i Color OKLCH WCAG', 'PDF N-Up, Fulletó i Numeració Bates'],
    ['Formata, repara JSON, JSONPath, YAML/TOML i Zod/TS', 'Auditoria JWT sense fugues i verificació Web Crypto', 'Diff costat a costat, JSON semàntic i exportació .patch', 'Contrasenyes CSPRNG, suma SHA-256/512 i xifratge AES-256', 'Grups de captura Regex, substitució i 10 execucions Cron', 'Cadena Base64/URL/Hex/Gzip i contrast WCAG 2.2 OKLCH', 'Imposició vectorial 2/4/6/9-Up, fulletó i Bates legal']
  ),
  sw: nativePack(
    ['Kipangaji JSON, YAML na TypeScript', 'Kifumbua JWT na Uhakiki Saini', 'Linganisha Maandishi na JSON Diff', 'Nenosiri, SHA-256 na Kifaa AES-256', 'Kijaribu Regex na Ratiba ya Cron', 'Msururu Base64 na Rangi OKLCH', 'PDF N-Up, Kijitabu na Namba Bates'],
    ['Panga, rekebisha JSON, JSONPath, YAML/TOML na Zod/TS', 'Kagua JWT bila kuvuja na hakiki saini kupitia Web Crypto', 'Linganisha pamoja, JSON ya kimaana na pakua .patch', 'Nenosiri za CSPRNG, uhakiki SHA-256/512 na AES-256-GCM', 'Makundi ya Regex, badilisha moja kwa moja na Cron 10 UTC', 'Msururu Base64/URL/Hex/Gzip na uwiano wa WCAG 2.2', 'Kurasa 2/4/6/9-Up za vekta, kijitabu na namba za Bates']
  ),
  ne: nativePack(
    ['JSON फर्म्याटर, YAML र TypeScript', 'JWT डिकोडर र हस्ताक्षर प्रमाणीकरण', 'पाठ र सिम्यान्टिक JSON Diff', 'पासवर्ड, SHA-256 र AES-256 भल्ट', 'Regex परीक्षक र Cron तालिका', 'Base64 शृङ्खला र OKLCH रङ', 'PDF N-Up, पुस्तिका र बेट्स नम्बर'],
    ['JSON फर्म्याट, मर्मत, JSONPath, YAML/TOML र Zod/TS', 'शून्य-लिक JWT जाँच र Web Crypto हस्ताक्षर प्रमाणीकरण', 'छेउछाउ तुलना, सिम्यान्टिक JSON Diff र .patch निर्यात', 'CSPRNG पासवर्ड, फाइल SHA-256/512 र AES-256 इन्क्रिप्सन', 'लाइभ Regex समूह र आगामी १० Cron UTC समयहरू', 'शृङ्खला Base64/URL/Hex/Gzip र WCAG 2.2 कन्ट्रास्ट', 'भेक्टर 2/4/6/9-Up पाना, डुप्लेक्स पुस्तिका र कानुनी Bates']
  ),
  uz: nativePack(
    ['JSON Formatlash, YAML va TypeScript', 'JWT Dekoder va Imzo Tekshirish', 'Matn va Semantik JSON Diff', 'Parol, SHA-256 va AES-256 Xavfsiz', 'Regex Tekshirish va Cron Tushuntirish', 'Base64 Zanjiri va OKLCH Ranglar', 'PDF N-Up, Buklet va Bates Raqam'],
    ['JSON formatlash, tuzatish, JSONPath, YAML/TOML va Zod/TS', 'Sizib chiqishsiz JWT auditi va Web Crypto imzo tekshiruvi', 'Yonma-yon taqqoslash, semantik JSON Diff va .patch fayl', 'CSPRNG parollar, fayl SHA-256/512 va AES-256 shifrlash', 'Regex guruhlari, jonli almashtirish va 10 Cron vaqti UTC', 'Zanjirli Base64/URL/Hex/Gzip va WCAG 2.2 kontrast nisbati', 'Vektor 2/4/6/9-Up varaq, buklet va yuridik Bates raqami']
  ),
  az: nativePack(
    ['JSON Formatla, YAML və TypeScript', 'JWT Dekoder və İmza Yoxlama', 'Mətn və Semantik JSON Diff', 'Şifrə, SHA-256 və AES-256 Seyf', 'Regex Testi və Cron İzahı', 'Base64 Zənciri və OKLCH Rəng', 'PDF N-Up, Buklet və Bates Nömrə'],
    ['JSON formatlama, təmir, JSONPath, YAML/TOML və Zod/TS', 'Sızmasız JWT auditi və Web Crypto imza təsdiqi', 'Yan-yana müqayisə, semantik JSON Diff və .patch yükləmə', 'CSPRNG şifrələr, fayl SHA-256/512 və AES-256 şifrələmə', 'Regex qrupları, canlı əvəzləmə və 10 növbəti Cron vaxtı', 'Zəncirvari Base64/URL/Hex/Gzip və WCAG 2.2 kontrast', 'Vektor 2/4/6/9-Up vərəq, buklet və hüquqi Bates nömrəsi']
  ),
  kk: nativePack(
    ['JSON Пішімдеу, YAML және TypeScript', 'JWT Декодер және Қолтаңба Тексеру', 'Мәтін және Семантикалық JSON Diff', 'Құпиясөз, SHA-256 және AES-256', 'Regex Тексеру және Cron Кестесі', 'Base64 Тізбегі және OKLCH Түс', 'PDF N-Up, Буклет және Bates Нөмір'],
    ['JSON пішімдеу, жөндеу, JSONPath, YAML/TOML және Zod/TS', 'Ағусыз JWT аудиті және Web Crypto қолтаңба тексеру', 'Қатар салыстыру, семантикалық JSON Diff және .patch', 'CSPRNG құпиясөздер, SHA-256/512 тексеру және AES-256', 'Regex топтары, ауыстыру және келесі 10 Cron уақыты', 'Тізбекті Base64/URL/Hex/Gzip және WCAG 2.2 контраст', 'Векторлық 2/4/6/9-Up парақ, буклет және заңды Bates']
  ),
  lt: nativePack(
    ['JSON Formatuoklis, YAML ir TS', 'JWT Dekoderis ir Parašo Tikrinimas', 'Teksto ir Semantinis JSON Diff', 'Slaptažodžiai, SHA-256 ir AES-256', 'Regex Tikrintuvas ir Cron Tvarkaraštis', 'Base64 Grandinė ir OKLCH Spalvos', 'PDF N-Up, Bukletas ir Bates Numeriai'],
    ['JSON formatavimas, taisymas, JSONPath, YAML ir Zod/TS', 'Saugus vietinis JWT auditas ir Web Crypto patikra', 'Palyginimas greta, semantinis JSON Diff ir .patch eksportas', 'CSPRNG slaptažodžiai, SHA-256/512 kontrolinė suma ir AES', 'Regex grupės, keitimas gyvai ir 10 artimiausių Cron laikų', 'Grandininis Base64/URL/Hex/Gzip ir WCAG 2.2 kontrastas', 'Vektorinis 2/4/6/9-Up maketas, bukletas ir teisinis Bates']
  ),
  sl: nativePack(
    ['Oblikovalnik JSON, YAML in TS', 'JWT Dekoder in Preverjanje Podpisa', 'Primerjava Besedila in JSON Diff', 'Gesla, SHA-256 in Trezor AES-256', 'Regex Preverjevalnik in Cron', 'Veriga Base64 in Barve OKLCH', 'PDF N-Up, Brošura in Bates Številke'],
    ['Oblikovanje, popravilo JSON, JSONPath, YAML in Zod/TS', 'Varna lokalna revizija JWT in Web Crypto preverjanje', 'Primerjava vzporedno, semantični JSON Diff in .patch', 'CSPRNG gesla, SHA-256/512 kontrolna vsota in AES-256', 'Regex skupine, zamenjava v živo in 10 naslednjih Cron', 'Verižni Base64/URL/Hex/Gzip in WCAG 2.2 kontrast', 'Vektorski 2/4/6/9-Up listi, brošura in pravni Bates']
  ),
  ka: nativePack(
    ['JSON ფორმატერი, YAML და TS', 'JWT დეკოდერი და ხელმოწერის შემოწმება', 'ტექსტის და JSON Diff შედარება', 'პაროლები, SHA-256 და AES-256', 'Regex ტესტერი და Cron განრიგი', 'Base64 ჯაჭვი და OKLCH ფერები', 'PDF N-Up, ბუკლეტი და Bates ნომერი'],
    ['JSON ფორმატირება, შეკეთება, JSONPath, YAML და Zod/TS', 'უსაფრთხო ლოკალური JWT აუდიტი და Web Crypto შემოწმება', 'გვერდიგვერდ შედარება, სემანტიკური JSON Diff და .patch', 'CSPRNG პაროლები, ფაილის SHA-256/512 და AES-256 დაშიფვრა', 'Regex ჯგუფები, ჩანაცვლება და მომდევნო 10 Cron დრო', 'ჯაჭვური Base64/URL/Hex/Gzip და WCAG 2.2 კონტრასტი', 'ვექტორული 2/4/6/9-Up გვერდები, ბუკლეტი და Bates']
  ),
  lv: nativePack(
    ['JSON Formatētājs, YAML un TypeScript', 'JWT Dekoderis un Paraksta Pārbaude', 'Teksta un Semantiskais JSON Diff', 'Paroles, SHA-256 un AES-256 Seifs', 'Regex Pārbaudītājs un Cron Plānotājs', 'Base64 Ķēde un OKLCH Krāsas', 'PDF N-Up, Buklets un Bates Numuri'],
    ['JSON formatēšana, labošana, JSONPath, YAML un Zod/TS', 'Drošs lokāls JWT audits un Web Crypto paraksta pārbaude', 'Salīdzinājums blakus, semantiskais JSON Diff un .patch', 'CSPRNG paroles, SHA-256/512 kontrolsumma un AES-256', 'Regex grupas, aizstāšana tiešraidē un 10 nākamie Cron', 'Ķēdes Base64/URL/Hex/Gzip un WCAG 2.2 kontrasta koeficients', 'Vektora 2/4/6/9-Up lapas, abpusējs buklets un Bates']
  ),
  et: nativePack(
    ['JSON Vormindaja, YAML ja TypeScript', 'JWT Dekooder ja Allkirja Kontroll', 'Teksti ja Semantiline JSON Diff', 'Paroolid, SHA-256 ja AES-256 Seif', 'Regex Testija ja Cron Selgitaja', 'Base64 Ahel ja OKLCH Värvid', 'PDF N-Up, Brošüür ja Bates Numbrid'],
    ['JSON vormindus, parandus, JSONPath, YAML/TOML ja Zod/TS', 'Lekkekindel JWT audit ja Web Crypto allkirjakontroll', 'Kõrvuti võrdlus, semantiline JSON Diff ja .patch eksport', 'CSPRNG paroolid, faili SHA-256/512 ja AES-256 krüpteering', 'Regex rühmad, reaalajas asendus ja 10 järgmist Cron aega', 'Aheldatav Base64/URL/Hex/Gzip ja WCAG 2.2 kontrast', 'Vektor 2/4/6/9-Up lehed, kahepoolne brošüür ja Bates']
  ),
};
