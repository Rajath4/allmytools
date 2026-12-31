/**
 * Wave 2D Batch 2 native i18n slugs and tool copy across all 56 supported locales
 * for 5 Data, Archive, QR & Document Publishing studios + data-tools hub:
 *   data-explorer, archive-studio, qr-barcode-studio, markdown-to-pdf, epub-ebook-converter, plus hub data-tools
 */

export const WAVE2D_B2_EN_SLUGS = [
  'csv-explorer',
  'unzip-online',
  'qr-code-generator',
  'markdown-to-pdf',
  'epub-to-pdf',
];

export const WAVE2D_B2_HUB_SLUGS = ['data-tools'];

export const WAVE2D_B2_TOOL_IDS = [
  'data-explorer',
  'archive-studio',
  'qr-barcode-studio',
  'markdown-to-pdf',
  'epub-ebook-converter',
];

// [csv-explorer, unzip-online, qr-code-generator, markdown-to-pdf, epub-to-pdf, data-tools]
const SLUG_ROWS = {
  zh: ['csv-shuju-fenxi', 'zaixian-jieya-zip', 'erweima-shengcheng', 'markdown-zhuan-pdf', 'epub-zhuan-pdf', 'shuju-gongju'],
  es: ['explorador-csv', 'descomprimir-zip', 'generador-codigo-qr', 'markdown-a-pdf', 'epub-a-pdf', 'herramientas-datos'],
  ar: ['mustakshif-csv', 'fakk-daght-zip', 'muwallid-ramz-qr', 'markdown-ila-pdf', 'epub-ila-pdf', 'adawat-bayanat'],
  id: ['penjelajah-csv', 'ekstrak-zip', 'buat-kode-qr', 'markdown-ke-pdf', 'epub-ke-pdf', 'alat-data'],
  pt: ['explorador-csv-json', 'descompactar-zip', 'gerador-qr-code', 'markdown-para-pdf', 'epub-para-pdf', 'ferramentas-dados'],
  fr: ['explorateur-csv', 'decompresser-zip', 'generateur-qr-code', 'markdown-vers-pdf', 'epub-vers-pdf', 'outils-donnees'],
  ja: ['csv-deta-bunseki', 'zip-kaito', 'qr-kodo-sakusei', 'markdown-pdf-henkan', 'epub-pdf-henkan', 'deta-tsuru'],
  ru: ['prosmotr-csv-sql', 'raspakovat-zip', 'generator-qr-koda', 'markdown-v-pdf', 'epub-v-pdf', 'instrumenty-dannyh'],
  de: ['csv-daten-explorer', 'zip-entpacken', 'qr-code-erstellen', 'markdown-zu-pdf', 'epub-zu-pdf', 'daten-tools'],
  hi: ['csv-explorer-hindi', 'zip-kholen', 'qr-code-banaye', 'markdown-se-pdf', 'epub-se-pdf', 'data-tools-hindi'],
  ko: ['csv-deiteo-bunseok', 'zip-apchuk-haeje', 'qr-kodeu-saengseong', 'markdown-pdf-byeonhwan', 'epub-pdf-byeonhwan', 'deiteo-dogu'],
  it: ['esplora-csv', 'estrai-zip', 'generatore-qr-code', 'markdown-in-pdf', 'epub-in-pdf', 'strumenti-dati'],
  tr: ['csv-veri-gezgin', 'zip-acma', 'qr-kod-olusturucu', 'markdown-pdf-cevir', 'epub-pdf-cevir', 'veri-araclari'],
  vi: ['kham-pha-csv', 'giai-nen-zip', 'tao-ma-qr', 'markdown-sang-pdf', 'epub-sang-pdf', 'cong-cu-du-lieu'],
  bn: ['csv-deta-eksprolar', 'zip-ankompres', 'qr-kod-toiri', 'markdown-theke-pdf', 'epub-theke-pdf', 'deta-tuls'],
  th: ['samruat-csv', 'taek-fai-zip', 'sang-qr-code', 'markdown-pen-pdf', 'epub-pen-pdf', 'khrueang-mue-khomun'],
  pl: ['eksplorator-csv', 'rozpakuj-zip', 'generator-kodow-qr', 'markdown-do-pdf', 'epub-do-pdf', 'narzedzia-danych'],
  nl: ['csv-verkenner', 'zip-uitpakken', 'qr-code-maken', 'markdown-naar-pdf', 'epub-naar-pdf', 'data-hulpmiddelen'],
  'zh-tw': ['csv-ziliao-fenxi', 'jieya-zip-dangan', 'erweima-chansheng', 'markdown-zhuan-pdf-tw', 'epub-zhuan-pdf-tw', 'ziliao-gongju'],
  ms: ['peneroka-csv', 'nyahzip-fail', 'penjana-kod-qr', 'markdown-ke-pdf-ms', 'epub-ke-pdf-ms', 'alat-data-ms'],
  uk: ['ohliadach-csv', 'rozpakuvaty-zip', 'henerator-qr-kodu', 'markdown-u-pdf', 'epub-u-pdf', 'instrumenty-danykh'],
  fa: ['moroorgar-csv', 'baz-kardan-zip', 'sakht-ramz-qr', 'markdown-be-pdf', 'epub-be-pdf', 'abzar-dade'],
  ur: ['csv-explorer-ur', 'zip-kholen-ur', 'qr-code-ur', 'markdown-to-pdf-ur', 'epub-to-pdf-ur', 'data-tools-ur'],
  ta: ['csv-aayvalar', 'zip-pirikkavum', 'qr-kuriyeedu', 'markdown-pdf-ta', 'epub-pdf-ta', 'tharavu-karuvigal'],
  te: ['csv-visleshana', 'zip-tiyandi', 'qr-kod-tayaru', 'markdown-nundi-pdf', 'epub-nundi-pdf', 'deta-sadhanalu'],
  mr: ['csv-shodhak', 'zip-ughada', 'qr-code-banva', 'markdown-te-pdf', 'epub-te-pdf', 'data-sadhane'],
  gu: ['csv-tapas-gu', 'zip-kholo', 'qr-code-banavo', 'markdown-thi-pdf', 'epub-thi-pdf', 'data-sadhano'],
  fil: ['suriin-csv', 'buksan-zip', 'gumawa-qr-code', 'markdown-sa-pdf', 'epub-sa-pdf', 'mga-tool-data'],
  he: ['sorek-csv', 'hilutz-zip', 'meholl-qr', 'markdown-le-pdf', 'epub-le-pdf', 'klei-netunim'],
  cs: ['prohlizec-csv', 'rozbalit-zip', 'generator-qr-kodu', 'markdown-do-pdf-cs', 'epub-do-pdf-cs', 'datove-nastroje'],
  ro: ['explorator-csv', 'dezarhivare-zip', 'generator-cod-qr', 'markdown-in-pdf-ro', 'epub-in-pdf-ro', 'unelte-date'],
  sv: ['csv-utforskare', 'packa-upp-zip', 'qr-kod-generator', 'markdown-till-pdf', 'epub-till-pdf', 'dataverktyg'],
  hu: ['csv-bongozo', 'zip-kibontas', 'qr-kod-keszito', 'markdown-pdf-hu', 'epub-pdf-hu', 'adat-eszkozok'],
  el: ['exerevnisi-csv', 'aposympiesi-zip', 'dimiourgia-qr', 'markdown-se-pdf-el', 'epub-se-pdf-el', 'ergaleia-dedomenon'],
  ml: ['csv-parishodhana', 'zip-thurakkuka', 'qr-code-ml', 'markdown-pdf-ml', 'epub-pdf-ml', 'data-tools-ml'],
  kn: ['csv-vishleshane', 'zip-tere', 'qr-code-kn', 'markdown-inda-pdf', 'epub-inda-pdf', 'data-sadhanagalu'],
  pa: ['csv-explorer-pa', 'zip-kholo-pa', 'qr-code-banao', 'markdown-to-pdf-pa', 'epub-to-pdf-pa', 'data-tools-pa'],
  da: ['csv-udforsker', 'udpakk-zip', 'qr-kode-generator', 'markdown-til-pdf', 'epub-til-pdf', 'datavaerktoejer'],
  fi: ['csv-selain', 'pura-zip', 'qr-koodi-luonti', 'markdown-pdf-muunnos', 'epub-pdf-muunnos', 'datatyokalut'],
  nb: ['csv-utforsker-nb', 'pakk-ut-zip', 'qr-kode-lager', 'markdown-til-pdf-nb', 'epub-til-pdf-nb', 'dataverktoy-nb'],
  sk: ['prehliadac-csv', 'rozbalit-zip-sk', 'generator-qr-kodu-sk', 'markdown-do-pdf-sk', 'epub-do-pdf-sk', 'datove-nastroje-sk'],
  bg: ['pregled-csv', 'razarhivirai-zip', 'generator-qr-kod', 'markdown-kam-pdf', 'epub-kam-pdf', 'instrumenti-danni'],
  hr: ['preglednik-csv', 'raspakiraj-zip', 'generator-qr-koda', 'markdown-u-pdf-hr', 'epub-u-pdf-hr', 'alati-za-podatke'],
  sr: ['pregledac-csv', 'raspakuj-zip', 'generator-qr-koda-sr', 'markdown-u-pdf-sr', 'epub-u-pdf-sr', 'alati-podaci'],
  ca: ['explorador-csv-ca', 'descomprimir-zip-ca', 'generador-codi-qr', 'markdown-a-pdf-ca', 'epub-a-pdf-ca', 'eines-dades'],
  sw: ['kichunguza-csv', 'fungua-zip', 'tengeneza-qr', 'markdown-hadi-pdf', 'epub-hadi-pdf', 'zana-za-data'],
  ne: ['csv-explorer-ne', 'zip-kholnuhos', 'qr-code-ne', 'markdown-bata-pdf', 'epub-bata-pdf', 'data-upakaran'],
  uz: ['csv-tahlil', 'zip-ochish', 'qr-kod-yaratish', 'markdown-dan-pdf', 'epub-dan-pdf', 'malumot-vositalari'],
  az: ['csv-arashdirici', 'zip-ac', 'qr-kod-yarat', 'markdown-pdf-az', 'epub-pdf-az', 'melumat-aletleri'],
  kk: ['csv-sholu', 'zip-ashu', 'qr-kod-zhasau', 'markdown-pdf-kk', 'epub-pdf-kk', 'derekter-kuraldary'],
  lt: ['csv-narsykle', 'ispakuoti-zip', 'qr-kodo-generatorius', 'markdown-i-pdf', 'epub-i-pdf', 'duomenu-irankiai'],
  sl: ['raziskovalec-csv', 'razpakiraj-zip-sl', 'generator-qr-kode', 'markdown-v-pdf-sl', 'epub-v-pdf-sl', 'orodja-podatki'],
  ka: ['csv-analizi', 'zip-gaikhseni', 'qr-kodis-shekmna', 'markdown-pdf-ka', 'epub-pdf-ka', 'monacemta-khelsatsqo'],
  lv: ['csv-parluks', 'atpakot-zip', 'qr-koda-generators', 'markdown-uz-pdf', 'epub-uz-pdf', 'datu-riki'],
  et: ['csv-sirvija', 'paki-lahti-zip', 'qr-koodi-looja', 'markdown-pdf-ks', 'epub-pdf-ks', 'andmetooriistad'],
};

const ALL_SLUGS = [...WAVE2D_B2_EN_SLUGS, ...WAVE2D_B2_HUB_SLUGS];
export const WAVE2D_B2_LOCALIZED_SLUGS = Object.fromEntries(
  Object.entries(SLUG_ROWS).map(([locale, vals]) => [
    locale,
    Object.fromEntries(ALL_SLUGS.map((enSlug, i) => [enSlug, vals[i]])),
  ])
);

function pack(names, taglines) {
  return Object.fromEntries(
    WAVE2D_B2_TOOL_IDS.map((id, i) => [
      id,
      { name: names[i], tagline: taglines[i], h1: names[i] },
    ])
  );
}

// [data-explorer, archive-studio, qr-barcode-studio, markdown-to-pdf, epub-ebook-converter]
export const WAVE2D_B2_TOOL_COPY = {
  en: pack(
    ['CSV & JSON Data Explorer', 'Archive & ZIP Studio', 'Permanent QR Code Studio', 'Markdown, Resume & Invoice to PDF', 'EPUB to PDF & Reader'],
    ['Column profiling, local SQL queries & CSV/JSON/NDJSON/SQL export', 'Inspect & extract .ZIP/.GZ inline or build multi-file .ZIP locally', 'Static ISO QR codes for URL, Wi-Fi & vCard — vector SVG & 2048px PNG', 'Live Markdown editor with ATS Resume, Invoice & Tech Spec vector PDFs', 'Read DRM-free .EPUB chapters & typeset A4, Letter or 6×9 vector PDFs']
  ),
  zh: pack(
    ['CSV 与 JSON 数据浏览器', '本地 ZIP 解压与打包', '永久静态二维码生成器', 'Markdown、简历与发票转 PDF', 'EPUB 电子书转 PDF 与阅读'],
    ['自动列统计、本地 SQL 查询及 CSV/JSON/NDJSON/SQL 导出', '在线预览并提取 .ZIP/.GZ 文件或本地压缩多文件 ZIP', '支持网址、Wi-Fi 和名片，导出高清矢量 SVG 与 2048px PNG', '实时预览 Markdown，内置 ATS 简历、发票与技术文档矢量 PDF 模板', '本地解析无 DRM 的 EPUB 章节，排版 A4/Letter/电纸书矢量 PDF']
  ),
  es: pack(
    ['Explorador CSV y JSON con SQL', 'Descomprimir y Crear ZIP Local', 'Generador Código QR Permanente', 'Markdown, Currículum y Factura PDF', 'Convertidor EPUB a PDF y Lector'],
    ['Perfil de columnas, consultas SQL locales y exportación CSV/JSON', 'Inspecciona, previsualiza y extrae .ZIP/.GZ o crea archivos ZIP', 'Códigos QR estáticos sin caducidad para URL, Wi-Fi y vCard SVG/PNG', 'Editor Markdown en vivo con plantillas CV ATS, factura y PDF vectorial', 'Lee capítulos EPUB sin DRM y maqueta PDFs vectoriales A4 o 6×9']
  ),
  ar: pack(
    ['مستكشف بيانات CSV و JSON المحلي', 'استخراج وإنشاء ملفات ZIP محليًا', 'مولد رمز QR ثابت ودائم', 'تحويل Markdown والسيرة والفاتورة إلى PDF', 'تحويل كتب EPUB إلى PDF وقراءتها'],
    ['تحليل الأعمدة واستعلامات SQL محلية وتصدير CSV و JSON و SQL', 'معاينة واستخراج ملفات ZIP و GZ محليًا أو ضغط ملفات متعددة', 'رموز QR ثابتة لا تنتهي للروابط والواي فاي وبطاقة vCard بصيغة SVG', 'محرر Markdown مباشر مع قوالب سيرة ذاتية ATS وفاتورة بصيغة PDF', 'قراءة فصول EPUB الخالية من DRM وتنسيقها في ملف PDF متجهي نظيف']
  ),
  id: pack(
    ['Penjelajah Data CSV & JSON SQL', 'Ekstrak & Buat Arsip ZIP Lokal', 'Pembuat Kode QR Statis Permanen', 'Markdown, CV ATS & Faktur ke PDF', 'Konverter EPUB ke PDF & Pembaca'],
    ['Profil kolom otomatis, kueri SQL lokal & ekspor CSV/JSON/MD/SQL', 'Pratinjau isi .ZIP/.GZ langsung dan bangun arsip ZIP multi-file', 'Kode QR permanen tanpa kedaluwarsa untuk URL, Wi-Fi & vCard SVG/PNG', 'Editor Markdown langsung dengan templat CV ATS, faktur & PDF vektor', 'Baca bab EPUB bebas DRM dan cetak PDF vektor A4, Letter atau 6×9']
  ),
  pt: pack(
    ['Explorador CSV e JSON com SQL', 'Descompactar e Criar ZIP Local', 'Gerador de QR Code Permanente', 'Markdown, Currículo e Fatura PDF', 'Conversor EPUB para PDF e Leitor'],
    ['Perfil de colunas, consultas SQL locais e exportação CSV/JSON/SQL', 'Visualize arquivos .ZIP/.GZ inline ou crie pacotes ZIP localmente', 'QR Codes estáticos que nunca expiram para URL, Wi-Fi e vCard SVG', 'Editor Markdown ao vivo com modelos Currículo ATS, fatura e PDF', 'Leia capítulos EPUB sem DRM e gere PDFs vetoriais A4, Carta ou 6×9']
  ),
  fr: pack(
    ['Explorateur CSV & JSON SQL Local', 'Décompresser et Créer ZIP Local', 'Générateur QR Code Permanent', 'Markdown, CV ATS & Facture en PDF', 'Convertisseur EPUB vers PDF'],
    ['Profilage de colonnes, requêtes SQL locales et export CSV/JSON', 'Inspectez, prévisualisez et extrayez .ZIP/.GZ ou créez un ZIP', 'QR Codes statiques sans expiration pour URL, Wi-Fi et vCard SVG/PNG', 'Éditeur Markdown en direct avec modèles CV ATS, facture et PDF', 'Lisez vos e-books EPUB sans DRM et publiez en PDF vectoriel A4/6×9']
  ),
  ja: pack(
    ['CSV・JSON データ分析・SQL', 'ローカル ZIP 解凍・圧縮スタジオ', '永久静的 QR コード作成 (SVG/PNG)', 'Markdown・履歴書・請求書 PDF', 'EPUB 電子書籍 PDF 変換・閲覧'],
    ['列プロファイリング、ローカル SQL クエリ、CSV/JSON/MD 出力', 'ZIP・GZ の中身をプレビュー抽出または複数ファイルを ZIP 化', '期限切れなしの静的 URL・Wi-Fi・名刺 QR をベクター SVG 出力', 'ATS 履歴書・請求書・技術仕様書テンプレート付きベクター PDF 出力', 'DRM フリー EPUB を章ごとに閲覧し A4・電子書籍サイズ PDF 化']
  ),
  ru: pack(
    ['Анализатор CSV и JSON с SQL', 'Распаковка и Создание ZIP Локально', 'Постоянный Генератор QR-Кодов', 'Markdown, Резюме и Счёт в PDF', 'Конвертер EPUB в PDF и Читалка'],
    ['Профилирование столбцов, локальный SQL и экспорт CSV/JSON/MD', 'Просмотр и извлечение .ZIP/.GZ или упаковка файлов в архив ZIP', 'Статические QR-коды без срока действия для URL, Wi-Fi и vCard', 'Редактор Markdown с шаблонами ATS-резюме и счёта в векторный PDF', 'Чтение глав EPUB без DRM и вёрстка в векторный PDF A4 или 6×9']
  ),
  de: pack(
    ['CSV- & JSON-Daten-Explorer (SQL)', 'ZIP-Archiv Lokal Entpacken & Packen', 'Dauerhafter QR-Code-Generator', 'Markdown, Lebenslauf & Rechnung PDF', 'EPUB in PDF Konverter & Reader'],
    ['Spaltenprofil, lokale SQL-Abfragen und CSV/JSON/NDJSON-Export', 'Inhalte von .ZIP/.GZ direkt ansehen, entpacken oder ZIP erstellen', 'Statische QR-Codes ohne Ablauf für URL, WLAN & vCard als SVG/PNG', 'Live-Markdown-Editor mit ATS-Lebenslauf- und Rechnungsvorlagen', 'DRM-freie EPUB-Kapitel lesen und als A4-, Letter- oder 6×9-PDF']
  ),
  hi: pack(
    ['CSV और JSON डेटा एक्सप्लोरर', 'लोकल ZIP अनज़िप और क्रिएटर', 'स्थायी QR कोड जनरेटर (SVG/PNG)', 'Markdown, रिज्यूमे व इनवॉइस PDF', 'EPUB से PDF कन्वर्टर और रीडर'],
    ['ऑटो कॉलम प्रोफाइलिंग, लोकल SQL क्वेरी और CSV/JSON/SQL एक्सपोर्ट', 'बिना अपलोड .ZIP/.GZ प्रीव्यू व एक्सट्रैक्ट करें या नया ZIP बनाएं', 'URL, Wi-Fi और vCard के लिए बिना एक्सपायरी वाला स्टैटिक QR कोड', 'ATS रिज्यूमे, क्लाइंट इनवॉइस और टेक स्पेक से वेक्टर PDF बनाएं', 'DRM-मुक्त EPUB अध्याय पढ़ें और A4 या 6×9 ई-बुक वेक्टर PDF बनाएं']
  ),
  ko: pack(
    ['CSV·JSON 데이터 탐색기 및 SQL', '로컬 ZIP 압축 해제 및 생성', '영구 정적 QR 코드 생성기', 'Markdown·이력서·인보이스 PDF', 'EPUB 전자책 PDF 변환 및 뷰어'],
    ['열 프로파일링, 로컬 SQL 쿼리 및 CSV/JSON/NDJSON/SQL 내보내기', '업로드 없이 .ZIP/.GZ 미리보기 추출 및 다중 파일 ZIP 압축', '만료 없는 URL, Wi-Fi, vCard 정적 QR 코드를 SVG·2048px PNG 저장', 'ATS 이력서·청구서·기술 문서 템플릿과 실시간 벡터 PDF 출판', 'DRM 없는 EPUB 챕터 읽기 및 A4·이북용 6×9 벡터 PDF 변환']
  ),
  it: pack(
    ['Esplora Dati CSV e JSON con SQL', 'Estrai e Crea Archivi ZIP Locali', 'Generatore Codice QR Permanente', 'Markdown, CV ATS e Fattura in PDF', 'Convertitore EPUB in PDF e Lettore'],
    ['Profilazione colonne, query SQL locali ed export CSV/JSON/MD/SQL', 'Ispeziona e decomprimi .ZIP/.GZ inline o crea archivi ZIP locali', 'Codici QR statici senza scadenza per URL, Wi-Fi e vCard SVG/PNG', 'Editor Markdown live con modelli CV ATS, fattura e PDF vettoriale', 'Leggi capitoli EPUB senza DRM e impagina PDF vettoriali A4 o 6×9']
  ),
  tr: pack(
    ['CSV ve JSON Veri Gezgini (SQL)', 'Yerel ZIP Açma ve Arşiv Oluşturma', 'Kalıcı Statik QR Kod Oluşturucu', 'Markdown, ATS Özgeçmiş ve Fatura PDF', 'EPUB’dan PDF’e Dönüştürücü'],
    ['Sütun analizi, yerel SQL sorguları ve CSV/JSON/NDJSON/SQL dışa aktar', '.ZIP/.GZ içeriğini önizle, çıkar veya çoklu dosya ZIP paketi oluştur', 'URL, Wi-Fi ve vCard için süresiz statik vektör SVG ve PNG QR kod', 'Canlı Markdown editörü ile ATS özgeçmiş, fatura ve vektör PDF', 'DRM’siz EPUB bölümlerini oku ve A4, Letter veya 6×9 PDF’e çevir']
  ),
  vi: pack(
    ['Khám Phá Dữ Liệu CSV & JSON SQL', 'Giải Nén & Tạo File ZIP Cục Bộ', 'Tạo Mã QR Tĩnh Vĩnh Viễn SVG/PNG', 'Markdown, CV ATS & Hóa Đơn sang PDF', 'Chuyển Đổi EPUB sang PDF & Đọc'],
    ['Phân tích cột tự động, truy vấn SQL cục bộ & xuất CSV/JSON/SQL', 'Xem trước nội dung .ZIP/.GZ trực tiếp hoặc nén nhiều tệp thành ZIP', 'Mã QR tĩnh không hết hạn cho URL, Wi-Fi, vCard xuất SVG & 2048px PNG', 'Trình soạn Markdown trực tiếp kèm mẫu CV ATS, hóa đơn PDF vector', 'Đọc chương EPUB không DRM và dàn trang PDF vector A4 hoặc 6×9']
  ),
  bn: pack(
    ['CSV ও JSON ডেটা এক্সপ্লোরার', 'লোকাল ZIP আনজিপ ও আর্কাইভ', 'স্থায়ী স্ট্যাটিক QR কোড তৈরি', 'Markdown, সিভি ও ইনভয়েস PDF', 'EPUB থেকে PDF রূপান্তর ও রিডার'],
    ['কলাম প্রোফাইলিং, লোকাল SQL কোয়েরি এবং CSV/JSON/SQL এক্সপোর্ট', 'আপলোড ছাড়াই .ZIP/.GZ প্রিভিউ ও এক্সট্র্যাক্ট বা নতুন ZIP তৈরি', 'URL, Wi-Fi ও vCard-এর জন্য স্থায়ী SVG ও 2048px PNG QR কোড', 'লাইভ Markdown এডিটরসহ ATS সিভি ও ইনভয়েস ভেক্টর PDF তৈরি', 'DRM-মুক্ত EPUB অধ্যায় পড়ুন এবং A4 বা 6×9 ভেক্টর PDF বানান']
  ),
  th: pack(
    ['ตัวสำรวจข้อมูล CSV และ JSON SQL', 'แตกไฟล์และสร้าง ZIP ในเครื่อง', 'สร้างคิวอาร์โค้ดถาวร SVG/PNG', 'Markdown เรซูเม่และใบแจ้งหนี้ PDF', 'แปลงอีบุ๊ก EPUB เป็น PDF และอ่าน'],
    ['วิเคราะห์คอลัมน์อัตโนมัติ ค้นหาด้วย SQL ในเครื่อง และส่งออก CSV/JSON', 'เปิดดูและแตกไฟล์ .ZIP/.GZ โดยตรง หรือบีบอัดหลายไฟล์เป็น ZIP', 'คิวอาร์โค้ดถาวรไม่หมดอายุสำหรับ URL, Wi-Fi และ vCard แบบ SVG/PNG', 'แก้ไข Markdown พร้อมเทมเพลตเรซูเม่ ATS และใบแจ้งหนี้เป็น PDF เวกเตอร์', 'อ่านบทหนังสือ EPUB ที่ไม่มี DRM และจัดหน้าเป็น PDF A4 หรือ 6×9']
  ),
  pl: pack(
    ['Eksplorator Danych CSV i JSON SQL', 'Rozpakuj i Utwórz Archiwum ZIP', 'Stały Generator Kodów QR SVG/PNG', 'Markdown, CV ATS i Faktura do PDF', 'Konwerter EPUB do PDF i Czytnik'],
    ['Profilowanie kolumn, lokalne zapytania SQL oraz eksport CSV/JSON', 'Podgląd i wypakowanie .ZIP/.GZ lokalnie lub pakowanie plików ZIP', 'Statyczne kody QR bez wygasania dla URL, Wi-Fi i vCard w SVG/PNG', 'Edytor Markdown na żywo z szablonami CV ATS, faktury i wektor PDF', 'Czytaj rozdziały EPUB bez DRM i składaj wektorowe PDF A4 lub 6×9']
  ),
  nl: pack(
    ['CSV- & JSON-Dataverkenner (SQL)', 'ZIP-Archief Lokaal Uitpakken', 'Permanente QR-Code Generator', 'Markdown, CV ATS & Factuur PDF', 'EPUB naar PDF Converter & Lezer'],
    ['Kolomprofilering, lokale SQL-queries en export naar CSV/JSON/SQL', 'Bekijk en pak .ZIP/.GZ direct uit of maak zelf een ZIP-bundel', 'Statische QR-codes zonder vervaldatum voor URL, Wi-Fi & vCard SVG', 'Live Markdown-editor met ATS-cv, factuur en vector PDF-uitvoer', 'Lees DRM-vrije EPUB-hoofdstukken en maak A4-, Letter- of 6×9-PDF']
  ),
  'zh-tw': pack(
    ['CSV 與 JSON 資料探勘與 SQL', '本機 ZIP 解壓縮與打包工具', '永久靜態 QR Code 產生器', 'Markdown、履歷與發票轉 PDF', 'EPUB 電子書轉 PDF 與閱讀器'],
    ['自動欄位統計、本機 SQL 查詢及 CSV/JSON/NDJSON/SQL 匯出', '線上預覽並解壓縮 .ZIP/.GZ 檔案或本機建立多檔 ZIP 壓縮包', '支援網址、Wi-Fi 與名片，匯出向量 SVG 與 2048px PNG 永不過期', '即時 Markdown 編輯器，內建 ATS 履歷、發票與技術文件向量 PDF', '本機解析無 DRM 的 EPUB 章節，排版 A4/Letter/電子紙向量 PDF']
  ),
  ms: pack(
    ['Peneroka Data CSV & JSON SQL', 'Nyahzip & Bina Arkib ZIP Lokal', 'Penjana Kod QR Statik Kekal', 'Markdown, Resume ATS & Invois PDF', 'Penukar EPUB ke PDF & Pembaca'],
    ['Profil lajur automatik, pertanyaan SQL tempatan & eksport CSV/JSON', 'Pratonton dan ekstrak .ZIP/.GZ dalam talian atau cipta ZIP baharu', 'Kod QR statik kekal tanpa tamat tempoh untuk URL, Wi-Fi & vCard', 'Editor Markdown langsung dengan templat Resume ATS & invois PDF', 'Baca bab EPUB bebas DRM dan terbitkan PDF vektor A4 atau 6×9']
  ),
  uk: pack(
    ['Оглядач Даних CSV та JSON із SQL', 'Розпакування й Створення ZIP', 'Постійний Генератор QR-Кодів', 'Markdown, Резюме та Рахунок у PDF', 'Конвертер EPUB у PDF та Читалка'],
    ['Профілювання стовпців, локальні SQL-запити та експорт CSV/JSON', 'Перегляд і витяг .ZIP/.GZ локально або пакування файлів у ZIP', 'Статичні QR-коди без терміну дії для URL, Wi-Fi та vCard у SVG', 'Редактор Markdown наживо із шаблонами ATS-резюме та рахунку PDF', 'Читання розділів EPUB без DRM і верстка векторного PDF A4/6×9']
  ),
  fa: pack(
    ['کاوشگر داده CSV و JSON با SQL', 'باز کردن و ساخت فایل ZIP محلی', 'سازنده کد QR دائمی SVG و PNG', 'تبدیل Markdown، رزومه و فاکتور PDF', 'تبدیل کتاب EPUB به PDF و خواننده'],
    ['تحلیل خودکار ستون‌ها، پرس‌وجوی SQL محلی و خروجی CSV/JSON/SQL', 'پیش‌نمایش و استخراج فایل‌های ZIP و GZ یا فشرده‌سازی چند فایل', 'کد QR ایستا بدون انقضا برای لینک، وای‌فای و کارت ویزیت vCard', 'ویرایشگر زنده Markdown با قالب رزومه ATS و فاکتور به PDF برداری', 'مطالعه فصل‌های EPUB بدون DRM و صفحه‌آرایی PDF برداری A4 یا 6×9']
  ),
  ur: pack(
    ['CSV اور JSON ڈیٹا ایکسپلورر', 'مقامی ZIP ان زپ اور تخلیق کار', 'مستقل QR کوڈ جنریٹر SVG/PNG', 'Markdown، سی وی اور انوائس PDF', 'EPUB سے PDF کنورٹر اور ریڈر'],
    ['کالم پروفائلنگ، مقامی SQL کوئریز اور CSV/JSON/SQL ایکسپورٹ', 'بغیر اپ لوڈ .ZIP/.GZ دیکھیں اور نکالیں یا نیا ZIP آرکائیو بنائیں', 'URL، Wi-Fi اور vCard کے لیے غیر معینہ مدت کے مستقل QR کوڈز', 'لائیو Markdown ایڈیٹر مع ATS ریزیومے اور انوائس ویکٹر PDF', 'DRM سے پاک EPUB ابواب پڑھیں اور A4 یا 6×9 ویکٹر PDF بنائیں']
  ),
  ta: pack(
    ['CSV & JSON தரவு ஆய்வாளர் SQL', 'உள்ளூர் ZIP பிரிப்பு & உருவாக்கம்', 'நிரந்தர QR குறியீடு உருவாக்கி', 'Markdown, விண்ணப்பம் & பில் PDF', 'EPUB முதல் PDF மாற்றி & வாசிப்பான்'],
    ['நெடுவரிசை புள்ளிவிவரம், உள்ளூர் SQL வினவல் & CSV/JSON ஏற்றுமதி', 'பதிவேற்றாமல் .ZIP/.GZ உள்ளடக்கம் பார்க்கவும் அல்லது ZIP உருவாக்கவும்', 'URL, Wi-Fi & vCard க்கான காலாவதியாகாத நிலையான SVG/PNG QR குறியீடு', 'ATS ரெஸ்யூம் மற்றும் இன்வாய்ஸ் வார்ப்புருக்களுடன் நேரடி வெக்டர் PDF', 'DRM இல்லாத EPUB அத்தியாயங்களைப் படித்து A4/6×9 PDF ஆக மாற்றுக']
  ),
  te: pack(
    ['CSV & JSON డేటా విశ్లేషకుడు SQL', 'స్థానిక ZIP అన్‌జిప్ & క్రియేటర్', 'శాశ్వత QR కోడ్ జనరేటర్ SVG/PNG', 'Markdown, రెజ్యూమ్ & ఇన్వాయిస్ PDF', 'EPUB నుండి PDF కన్వర్టర్ & రీడర్'],
    ['కాలమ్ ప్రొఫైలింగ్, స్థానిక SQL క్వెరీలు & CSV/JSON/SQL ఎగుమతి', 'అప్‌లోడ్ లేకుండా .ZIP/.GZ ప్రివ్యూ, ఎక్స్‌ట్రాక్ట్ లేదా కొత్త ZIP సృష్టి', 'URL, Wi-Fi & vCard కోసం గడువు లేని స్టాటిక్ SVG/PNG QR కోడ్', 'ATS రెజ్యూమ్, ఇన్వాయిస్ టెంప్లేట్‌లతో లైవ్ Markdown వెక్టర్ PDF', 'DRM లేని EPUB అధ్యాయాలు చదివి A4 లేదా 6×9 వెక్టర్ PDF చేయండి']
  ),
  mr: pack(
    ['CSV आणि JSON डेटा एक्सप्लोरर', 'लोकल ZIP अनझिप आणि तयार करा', 'कायमस्वरूपी QR कोड जनरेटर', 'Markdown, रिझ्युमे व इनव्हॉइस PDF', 'EPUB ते PDF रूपांतरक आणि वाचक'],
    ['कॉलम प्रोफाइलिंग, लोकल SQL क्वेरी व CSV/JSON/SQL निर्यात', 'अपलोडशिवाय .ZIP/.GZ पहा, काढा किंवा अनेक फायलींचा ZIP तयार करा', 'URL, Wi-Fi आणि vCard साठी कधीही कालबाह्य न होणारा SVG/PNG QR', 'ATS रिझ्युमे व क्लायंट इनव्हॉइस टेम्पलेटसह थेट वेक्टर PDF', 'DRM-मुक्त EPUB प्रकरणे वाचा व A4 किंवा 6×9 वेक्टर PDF तयार करा']
  ),
  gu: pack(
    ['CSV અને JSON ડેટા એક્સપ્લોરર', 'લોકલ ZIP અનઝિપ અને ક્રિએટર', 'કાયમી QR કોડ જનરેટર SVG/PNG', 'Markdown, રિઝ્યુમે અને ઇન્વોઇસ PDF', 'EPUB થી PDF કન્વર્ટર અને રીડર'],
    ['કોલમ પ્રોફાઇલિંગ, લોકલ SQL ક્વેરી અને CSV/JSON/SQL એક્સપોર્ટ', 'અપલોડ વગર .ZIP/.GZ જુઓ અને કાઢો અથવા નવો ZIP આર્કાઇવ બનાવો', 'URL, Wi-Fi અને vCard માટે એક્સપાયરી વગરનો સ્ટેટિક SVG/PNG QR', 'ATS રિઝ્યુમે અને ઇન્વોઇસ ટેમ્પ્લેટ સાથે લાઇવ વેક્ટર PDF', 'DRM-મુક્ત EPUB પ્રકરણો વાંચો અને A4 કે 6×9 વેક્ટર PDF બનાવો']
  ),
  fil: pack(
    ['Tagasuri ng Data CSV at JSON SQL', 'Mag-unzip at Gumawa ng ZIP Lokal', 'Permanenteng QR Code Generator', 'Markdown, ATS Resume at Invoice PDF', 'EPUB patungong PDF at Mambabasa'],
    ['Awtomatikong profiling ng kolum, lokal na SQL at export CSV/JSON', 'Silipin at kunin ang laman ng .ZIP/.GZ o gumawa ng ZIP nang lokal', 'Statikong QR code na hindi nag-eexpire para sa URL, Wi-Fi at vCard', 'Live Markdown editor na may ATS Resume, Invoice at vector PDF', 'Basahin ang DRM-free na EPUB at i-export bilang A4 o 6×9 vector PDF']
  ),
  he: pack(
    ['סורק נתוני CSV ו-JSON עם SQL', 'חילוץ ויצירת קבצי ZIP מקומית', 'מחולל קוד QR קבוע SVG ו-PNG', 'המרת Markdown, קורות חיים וחשבונית', 'המרת ספרי EPUB ל-PDF וקריאה'],
    ['פרופיל עמודות, שאילתות SQL מקומיות וייצוא CSV/JSON/NDJSON', 'תצוגה מקדימה וחילוץ של ZIP ו-GZ או אריזת קבצים ל-ZIP מקומי', 'קודי QR סטטיים ללא תפוגה לקישור, Wi-Fi וכרטיס vCard ב-SVG', 'עורך Markdown חי עם תבניות קורות חיים ATS וחשבונית ל-PDF וקטורי', 'קריאת פרקי EPUB ללא DRM ועימוד ל-PDF וקטורי A4 או 6×9']
  ),
  cs: pack(
    ['Prohlížeč Dat CSV a JSON s SQL', 'Rozbalit a Vytvořit ZIP Lokálně', 'Trvalý Generátor QR Kódů SVG/PNG', 'Markdown, Životopis a Faktura PDF', 'Převodník EPUB do PDF a Čtečka'],
    ['Profilování sloupců, lokální SQL dotazy a export CSV/JSON/MD/SQL', 'Náhled a extrakce .ZIP/.GZ přímo v prohlížeči nebo tvorba ZIP', 'Statické QR kódy bez vypršení pro URL, Wi-Fi a vCard ve vektoru', 'Živý editor Markdown se šablonami ATS životopisu a faktury do PDF', 'Čtení kapitol EPUB bez DRM a sazba do vektorového PDF A4 nebo 6×9']
  ),
  ro: pack(
    ['Explorator Date CSV și JSON SQL', 'Dezarhivare și Creare ZIP Local', 'Generator Cod QR Permanent SVG', 'Markdown, CV ATS și Factură PDF', 'Convertor EPUB în PDF și Cititor'],
    ['Profilare coloane, interogări SQL locale și export CSV/JSON/SQL', 'Inspectează și extrage .ZIP/.GZ local sau creează arhive ZIP noi', 'Coduri QR statice fără expirare pentru URL, Wi-Fi și vCard SVG/PNG', 'Editor Markdown live cu șabloane CV ATS, factură și PDF vectorial', 'Citește capitole EPUB fără DRM și exportă PDF vectorial A4/6×9']
  ),
  sv: pack(
    ['CSV- & JSON-Datautforskare (SQL)', 'Packa Upp & Skapa ZIP Lokalt', 'Permanent QR-Kodgenerator SVG', 'Markdown, CV ATS & Faktura PDF', 'EPUB till PDF-Konverterare'],
    ['Kolumnprofilering, lokala SQL-frågor och export till CSV/JSON/SQL', 'Förhandsgranska och extrahera .ZIP/.GZ eller skapa eget ZIP-arkiv', 'Statiska QR-koder utan utgångsdatum för URL, Wi-Fi och vCard SVG', 'Live Markdown-redigerare med ATS-CV, fakturamall och vektor-PDF', 'Läs DRM-fria EPUB-kapitel och sätt vektor-PDF i A4, Letter eller 6×9']
  ),
  hu: pack(
    ['CSV és JSON Adatböngésző (SQL)', 'Helyi ZIP Kibontó és Létrehozó', 'Állandó QR-Kód Készítő SVG/PNG', 'Markdown, Önéletrajz és Számla PDF', 'EPUB–PDF Konvertáló és Olvasó'],
    ['Oszlopprofilozás, helyi SQL lekérdezések és CSV/JSON/SQL export', '.ZIP/.GZ tartalmának előnézete és kicsomagolása vagy ZIP készítés', 'Lejárat nélküli statikus QR-kód URL, Wi-Fi és vCard adatokhoz SVG', 'Élő Markdown szerkesztő ATS önéletrajz és számla vektoros PDF-hez', 'DRM-mentes EPUB fejezetek olvasása és A4 vagy 6×9 vektor PDF']
  ),
  el: pack(
    ['Εξερεύνηση CSV & JSON με SQL', 'Αποσυμπίεση & Δημιουργία ZIP', 'Μόνιμη Γεννήτρια Κωδικών QR', 'Markdown, Βιογραφικό & Τιμολόγιο', 'Μετατροπή EPUB σε PDF & Ανάγνωση'],
    ['Ανάλυση στηλών, τοπικά ερωτήματα SQL και εξαγωγή CSV/JSON/SQL', 'Προεπισκόπηση και εξαγωγή .ZIP/.GZ ή δημιουργία αρχείου ZIP τοπικά', 'Στατικοί κωδικοί QR χωρίς λήξη για URL, Wi-Fi & vCard σε SVG/PNG', 'Ζωντανός επεξεργαστής Markdown με πρότυπα ATS βιογραφικού σε PDF', 'Ανάγνωση κεφαλαίων EPUB χωρίς DRM και στοιχειοθεσία PDF A4 ή 6×9']
  ),
  ml: pack(
    ['CSV & JSON ഡാറ്റ എക്സ്പ്ലോറർ', 'ലോക്കൽ ZIP അൺസിപ്പ് & ക്രിയേറ്റർ', 'സ്ഥിരമായ QR കോഡ് ജനറേറ്റർ', 'Markdown, റെസ്യൂമെ & ഇൻവോയ്സ് PDF', 'EPUB മുതൽ PDF കൺവെർട്ടർ'],
    ['ഓട്ടോ കോളം പ്രൊഫൈലിംഗ്, ലോക്കൽ SQL & CSV/JSON/SQL എക്സ്പോർട്ട്', 'അപ്‌ലോഡ് ഇല്ലാതെ .ZIP/.GZ കാണാനും എടുക്കാനും പുതിയ ZIP നിർമ്മിക്കാനും', 'URL, Wi-Fi, vCard എന്നിവയ്ക്ക് കാലഹരണപ്പെടാത്ത SVG/PNG QR കോഡ്', 'ATS റെസ്യൂമെ, ഇൻവോയ്സ് ടെംപ്ലേറ്റുകളോടെ ലൈവ് വെക്ടർ PDF', 'DRM ഇല്ലാത്ത EPUB അധ്യായങ്ങൾ വായിച്ച് A4 അല്ലെങ്കിൽ 6×9 PDF ആക്കുക']
  ),
  kn: pack(
    ['CSV & JSON ಡೇಟಾ ವಿಶ್ಲೇಷಕ SQL', 'ಸ್ಥಳೀಯ ZIP ಅನ್‌ಜಿಪ್ ಮತ್ತು ನಿರ್ಮಾಣ', 'ಶಾಶ್ವತ QR ಕೋಡ್ ಜನರೇಟರ್ SVG/PNG', 'Markdown, ರೆಸ್ಯೂಮೆ & ಇನ್ವಾಯ್ಸ್ PDF', 'EPUB ನಿಂದ PDF ಪರಿವರ್ತಕ & ರೀಡರ್'],
    ['ಕಾಲಂ ಪ್ರೊಫೈಲಿಂಗ್, ಸ್ಥಳೀಯ SQL ಪ್ರಶ್ನೆಗಳು & CSV/JSON/SQL ರಫ್ತು', 'ಅಪ್‌ಲೋಡ್ ಇಲ್ಲದೆ .ZIP/.GZ ಪೂರ್ವವೀಕ್ಷಣೆ, ಹೊರತೆಗೆಯುವಿಕೆ ಅಥವಾ ZIP ರಚನೆ', 'URL, Wi-Fi & vCard ಗಾಗಿ ಅವಧಿ ಮುಗಿಯದ ಸ್ಟ್ಯಾಟಿಕ್ SVG/PNG QR ಕೋಡ್', 'ATS ರೆಸ್ಯೂಮೆ ಮತ್ತು ಇನ್ವಾಯ್ಸ್ ಟೆಂಪ್ಲೇಟ್‌ಗಳೊಂದಿಗೆ ವೆಕ್ಟರ್ PDF', 'DRM-ಮುಕ್ತ EPUB ಅಧ್ಯಾಯಗಳನ್ನು ಓದಿ A4 ಅಥವಾ 6×9 ವೆಕ್ಟರ್ PDF ಮಾಡಿ']
  ),
  pa: pack(
    ['CSV ਤੇ JSON ਡੇਟਾ ਐਕਸਪਲੋਰਰ SQL', 'ਲੋਕਲ ZIP ਅਨਜ਼ਿਪ ਅਤੇ ਆਰਕਾਈਵ', 'ਸਥਾਈ QR ਕੋਡ ਜਨਰੇਟਰ SVG/PNG', 'Markdown, ਰਿਜ਼ਿਊਮੇ ਤੇ ਇਨਵੌਇਸ PDF', 'EPUB ਤੋਂ PDF ਕਨਵਰਟਰ ਅਤੇ ਰੀਡਰ'],
    ['ਕਾਲਮ ਪ੍ਰੋਫਾਈਲਿੰਗ, ਲੋਕਲ SQL ਕੁਐਰੀਆਂ ਅਤੇ CSV/JSON/SQL ਐਕਸਪੋਰਟ', 'ਅਪਲੋਡ ਤੋਂ ਬਿਨਾਂ .ZIP/.GZ ਦੇਖੋ ਤੇ ਕੱਢੋ ਜਾਂ ਨਵੀਂ ZIP ਫਾਈਲ ਬਣਾਓ', 'URL, Wi-Fi ਤੇ vCard ਲਈ ਬਿਨਾਂ ਮਿਆਦ ਖਤਮ ਹੋਣ ਵਾਲਾ SVG/PNG QR ਕੋਡ', 'ATS ਰਿਜ਼ਿਊਮੇ ਅਤੇ ਕਲਾਇੰਟ ਇਨਵੌਇਸ ਟੈਂਪਲੇਟਾਂ ਨਾਲ ਵੈਕਟਰ PDF ਬਣਾਓ', 'DRM-ਮੁਕਤ EPUB ਅਧਿਆਏ ਪੜ੍ਹੋ ਅਤੇ A4 ਜਾਂ 6×9 ਵੈਕਟਰ PDF ਬਣਾਓ']
  ),
  da: pack(
    ['CSV- & JSON-Dataudforsker (SQL)', 'Udpak og Opret ZIP-Arkiv Lokalt', 'Permanent QR-Kode Generator SVG', 'Markdown, CV og Faktura til PDF', 'EPUB til PDF Konverter & Læser'],
    ['Kolonneprofilering, lokale SQL-forespørgsler og CSV/JSON-eksport', 'Forhåndsvis og udpak .ZIP/.GZ lokalt eller byg ZIP-pakke', 'Statiske QR-koder uden udløb til URL, Wi-Fi og vCard i SVG/PNG', 'Live Markdown-editor med ATS-CV, fakturaskabelon og vektor-PDF', 'Læs DRM-frie EPUB-kapitler og udgiv som A4, Letter eller 6×9 PDF']
  ),
  fi: pack(
    ['CSV- ja JSON-Dataselain (SQL)', 'Pura ja Luo ZIP-Arkisto Paikallisesti', 'Pysyvä QR-Koodin Luonti SVG/PNG', 'Markdown, Ansioluettelo & Lasku PDF', 'EPUB–PDF-Muunnin ja Lukija'],
    ['Sarakkeiden profilointi, paikalliset SQL-haut ja CSV/JSON-vienti', 'Esikatsele ja pura .ZIP/.GZ selaimessa tai luo monen tiedoston ZIP', 'Vanhentumattomat staattiset QR-koodit URL-, Wi-Fi- ja vCard-käyttöön', 'Live Markdown-editori ATS-ansioluettelo- ja laskupohjilla PDF:ksi', 'Lue DRM-vapaita EPUB-lukuja ja taita A4-, Letter- tai 6×9-PDF']
  ),
  nb: pack(
    ['CSV- og JSON-Datautforsker (SQL)', 'Pakk Ut og Lag ZIP-Arkiv Lokalt', 'Varig QR-Kodelager i SVG og PNG', 'Markdown, ATS-CV og Faktura PDF', 'EPUB til PDF-Omformer og Leser'],
    ['Kolonneprofilering, lokale SQL-spørringer og CSV/JSON-eksport', 'Forhåndsvis og pakk ut .ZIP/.GZ lokalt eller bygg ny ZIP-fil', 'Statiske QR-koder uten utløpsdato for URL, Wi-Fi og vCard SVG', 'Sanntids Markdown-redigering med ATS-CV, fakturamal og vektor-PDF', 'Les DRM-frie EPUB-kapitler og lag vektor-PDF i A4, Letter eller 6×9']
  ),
  sk: pack(
    ['Prehliadač Dát CSV a JSON s SQL', 'Rozbaliť a Vytvoriť ZIP Lokálne', 'Trvalý Generátor QR Kódov SVG', 'Markdown, Životopis a Faktúra PDF', 'Prevodník EPUB do PDF a Čítačka'],
    ['Profilovanie stĺpcov, lokálne SQL dopyty a export CSV/JSON/SQL', 'Náhľad a extrakcia .ZIP/.GZ priamo v prehliadači alebo tvorba ZIP', 'Statické QR kódy bez expirácie pre URL, Wi-Fi a vCard vo vektore', 'Živý editor Markdown so šablónami ATS životopisu a faktúry do PDF', 'Čítanie kapitol EPUB bez DRM a sadzba vektorového PDF A4 alebo 6×9']
  ),
  bg: pack(
    ['Анализатор на CSV и JSON с SQL', 'Разархивиране и Създаване на ZIP', 'Постоянен QR Код Генератор SVG', 'Markdown, Автобиография и Фактура', 'Конвертор EPUB към PDF и Четец'],
    ['Профилиране на колони, локални SQL заявки и експорт CSV/JSON/SQL', 'Преглед и извличане на .ZIP/.GZ или създаване на локален ZIP архив', 'Статични QR кодове без изтичане за URL, Wi-Fi и vCard в SVG/PNG', 'Редактор Markdown на живо с шаблони за ATS CV и фактура в PDF', 'Четене на глави от EPUB без DRM и оформление във векторен PDF A4']
  ),
  hr: pack(
    ['Preglednik Podataka CSV i JSON SQL', 'Raspakiraj i Izradi ZIP Lokalno', 'Trajni Generator QR Kodova SVG', 'Markdown, Životopis i Račun u PDF', 'Pretvarač EPUB u PDF i Čitač'],
    ['Profiliranje stupaca, lokalni SQL upiti i izvoz u CSV/JSON/SQL', 'Pregledaj i izdvoji .ZIP/.GZ lokalno ili izradi novi ZIP paket', 'Statični QR kodovi bez isteka za URL, Wi-Fi i vCard u SVG/PNG', 'Markdown uređivač uživo s predlošcima ATS životopisa i računa PDF', 'Čitaj EPUB poglavlja bez DRM-a i pripremi vektorski PDF A4 ili 6×9']
  ),
  sr: pack(
    ['Прегледач Података CSV и JSON SQL', 'Распакуј и Направи ZIP Локално', 'Трајни Генератор QR Кодова SVG', 'Markdown, Биографија и Фактура PDF', 'Конвертор EPUB у PDF и Читач'],
    ['Профилисање колона, локални SQL упити и извоз у CSV/JSON/SQL', 'Прегледај и издвој .ZIP/.GZ локално или направи нови ZIP архив', 'Статички QR кодови без истека за URL, Wi-Fi и vCard у SVG/PNG', 'Markdown едитор уживо са шаблонима ATS биографије и фактуре PDF', 'Читај EPUB поглавља без DRM-а и преломи векторски PDF A4 или 6×9']
  ),
  ca: pack(
    ['Explorador de Dades CSV i JSON SQL', 'Descomprimir i Crear ZIP Local', 'Generador Codi QR Permanent SVG', 'Markdown, Currículum i Factura PDF', 'Convertidor EPUB a PDF i Lector'],
    ['Perfilat de columnes, consultes SQL locals i exportació CSV/JSON', 'Inspecciona i extreu .ZIP/.GZ localment o crea un arxiu ZIP nou', 'Codis QR estàtics sense caducitat per a URL, Wi-Fi i vCard SVG/PNG', 'Editor Markdown en directe amb plantilles CV ATS, factura i PDF', 'Llegeix capítols EPUB sense DRM i maqueta PDFs vectorials A4/6×9']
  ),
  sw: pack(
    ['Kichunguza Data CSV na JSON SQL', 'Fungua na Unda Faili la ZIP', 'Mtengenezaji wa QR Code ya Kudumu', 'Markdown, Wasifu na Ankara PDF', 'Kigeuzi cha EPUB kwenda PDF'],
    ['Uchambuzi wa safu, hoja za SQL za ndani na uhamishaji CSV/JSON', 'Kagua na dondoo .ZIP/.GZ ndani ya kivinjari au tengeneza ZIP mpya', 'Misimbo ya QR isiyoisha muda kwa URL, Wi-Fi na vCard ya SVG/PNG', 'Kihariri cha Markdown chenye violezo vya Wasifu ATS na Ankara PDF', 'Soma sura za EPUB bila DRM na chapisha PDF ya vekta A4 au 6×9']
  ),
  ne: pack(
    ['CSV र JSON डेटा एक्सप्लोरर SQL', 'लोकल ZIP अनजिप र सिर्जनाकर्ता', 'स्थायी QR कोड जनरेटर SVG/PNG', 'Markdown, बायोडाटा र इनभ्वाइस PDF', 'EPUB बाट PDF रूपान्तरक र रिडर'],
    ['स्तम्भ प्रोफाइलिङ, लोकल SQL क्वेरी र CSV/JSON/SQL निर्यात', 'अपलोड बिना .ZIP/.GZ पूर्वावलोकन र निकाल्नुहोस् वा नयाँ ZIP बनाउनुहोस्', 'URL, Wi-Fi र vCard का लागि कहिल्यै म्याद नसकिने SVG/PNG QR कोड', 'ATS बायोडाटा र इनभ्वाइस टेम्प्लेटसहित लाइभ भेक्टर PDF प्रकाशन', 'DRM-रहित EPUB अध्याय पढ्नुहोस् र A4 वा 6×9 भेक्टर PDF बनाउनुहोस्']
  ),
  uz: pack(
    ['CSV va JSON Ma’lumot Tahlilchisi', 'Mahalliy ZIP Ochish va Yaratish', 'Doimiy QR Kod Yaratuvchi SVG/PNG', 'Markdown, Rezyume va Hisob PDF', 'EPUB dan PDF ga O‘tkazish'],
    ['Ustunlarni tahlil qilish, mahalliy SQL so‘rovlari va CSV/JSON eksport', '.ZIP/.GZ fayllarni ko‘rish va chiqarish yoki yangi ZIP arxivi tuzish', 'URL, Wi-Fi va vCard uchun muddatsiz statik SVG va 2048px PNG QR', 'ATS rezyume va mijoz hisob-fakturasi shablonlari bilan vektor PDF', 'DRM-siz EPUB boblarini o‘qish va A4 yoki 6×9 vektor PDF tayyorlash']
  ),
  az: pack(
    ['CSV və JSON Məlumat Araşdırıcısı', 'Yerli ZIP Açma və Arxiv Yaratma', 'Daimi Statik QR Kod Yaradıcı', 'Markdown, CV ATS və Faktura PDF', 'EPUB-dan PDF-ə Çevirici və Oxucu'],
    ['Sütun analizi, yerli SQL sorğuları və CSV/JSON/NDJSON/SQL ixracı', '.ZIP/.GZ fayllarına ön baxış və çıxarma və ya yeni ZIP yaratma', 'URL, Wi-Fi və vCard üçün müddətsiz statik vektor SVG və PNG QR', 'Canlı Markdown redaktoru ilə ATS CV, faktura və vektor PDF ixracı', 'DRM-siz EPUB fəsillərini oxuyun və A4 və ya 6×9 vektor PDF alın']
  ),
  kk: pack(
    ['CSV және JSON Деректер Шолушысы', 'Жергілікті ZIP Ашу және Құру', 'Тұрақты QR Код Жасаушы SVG/PNG', 'Markdown, Түйіндеме және Шот PDF', 'EPUB-тен PDF-ке Түрлендіргіш'],
    ['Бағандарды талдау, жергілікті SQL сұраулары және CSV/JSON экспорт', '.ZIP/.GZ мазмұнын қарау және шығару немесе жаңа ZIP мұрағат құру', 'URL, Wi-Fi және vCard үшін мерзімсіз статикалық SVG/PNG QR код', 'ATS түйіндеме мен шот-фактура үлгілері бар тікелей векторлық PDF', 'DRM-сіз EPUB тарауларын оқып, A4 немесе 6×9 векторлық PDF жасау']
  ),
  lt: pack(
    ['CSV ir JSON Duomenų Naršyklė SQL', 'Išpakuoti ir Kurti ZIP Vietiškai', 'Nuolatinis QR Kodų Generatorius', 'Markdown, CV ATS ir Sąskaita PDF', 'EPUB į PDF Keitiklis ir Skaityklė'],
    ['Stulpelių profiliavimas, vietinės SQL užklausos ir CSV/JSON eksportas', 'Peržiūrėkite ir išpakuokite .ZIP/.GZ arba sukurkite naują ZIP archyvą', 'Statiniai QR kodai be galiojimo pabaigos URL, Wi-Fi ir vCard SVG/PNG', 'Tiesioginis Markdown redaktorius su ATS CV ir sąskaitos vektor PDF', 'Skaitykite EPUB be DRM ir maketuokite A4, Letter arba 6×9 PDF']
  ),
  sl: pack(
    ['Raziskovalec Podatkov CSV in JSON', 'Razpakiraj in Ustvari ZIP Lokalno', 'Trajni Generator QR Kod SVG/PNG', 'Markdown, Življenjepis in Račun PDF', 'Pretvornik EPUB v PDF in Bralnik'],
    ['Profiliranje stolpcev, lokalne SQL poizvedbe in izvoz CSV/JSON/SQL', 'Predogled in razpakiranje .ZIP/.GZ v brskalniku ali izdelava ZIP', 'Statične QR kode brez poteka za URL, Wi-Fi in vCard v SVG in PNG', 'Urejevalnik Markdown v živo s predlogami ATS CV in računa za PDF', 'Beri poglavja EPUB brez DRM in pretvori v vektorski PDF A4 ali 6×9']
  ),
  ka: pack(
    ['CSV და JSON მონაცემთა ანალიზი', 'ლოკალური ZIP გახსნა და შექმნა', 'მუდმივი QR კოდის გენერატორი', 'Markdown, რეზიუმე და ინვოისი PDF', 'EPUB-დან PDF-ში გადაყვანა'],
    ['სვეტების პროფილირება, ლოკალური SQL მოთხოვნები და CSV/JSON ექსპორტი', '.ZIP/.GZ ფაილების წინასწარი ნახვა, ამოღება ან ახალი ZIP შექმნა', 'მუდმივი სტატიკური QR კოდები URL, Wi-Fi და vCard-ისთვის SVG/PNG', 'ცოცხალი Markdown რედაქტორი ATS რეზიუმესა და ინვოისის ვექტორ PDF-ით', 'წაიკითხეთ DRM-ის გარეშე EPUB თავები და გადაიყვანეთ A4/6×9 PDF-ში']
  ),
  lv: pack(
    ['CSV un JSON Datu Pārlūks ar SQL', 'Lokāla ZIP Atpakošana un Izveide', 'Pastāvīgs QR Kodu Ģenerators SVG', 'Markdown, CV ATS un Rēķins PDF', 'EPUB uz PDF Pārveidotājs'],
    ['Kolonnu profilēšana, lokāli SQL vaicājumi un CSV/JSON/SQL eksports', 'Priekšskatiet un atpakojiet .ZIP/.GZ pārlūkā vai izveidojiet ZIP', 'Statiski QR kodi bez derīguma termiņa URL, Wi-Fi un vCard SVG/PNG', 'Tiešsaistes Markdown redaktors ar ATS CV un rēķina vektora PDF', 'Lasiet EPUB bez DRM un sagatavojiet A4, Letter vai 6×9 vektora PDF']
  ),
  et: pack(
    ['CSV ja JSON Andmesirvija (SQL)', 'Paki ZIP Lahti ja Loo Lokaalselt', 'Püsiv QR-Koodi Generaator SVG', 'Markdown, ATS CV ja Arve PDF-iks', 'EPUB-ist PDF-iks Teisendaja'],
    ['Veergude profileerimine, lokaalsed SQL-päringud ja CSV/JSON eksport', 'Vaata ja paki .ZIP/.GZ lahti brauseris või koosta uus ZIP-arhiiv', 'Aegumatud staatilised QR-koodid URL-i, Wi-Fi ja vCardi jaoks SVG', 'Reaalajas Markdown-redaktor ATS CV ja arve vektor-PDF mallidega', 'Loe DRM-vabu EPUB-peatükke ning küljenda A4, Letter või 6×9 PDF']
  ),
};
