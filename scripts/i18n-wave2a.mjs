/**
 * Wave 2A native i18n slugs and tool copy across all 56 supported locales
 * for the 6 core Image Studio plugins:
 *   image-compress, image-convert, image-resize, image-crop, image-exif, favicon-icon-generator
 */

export const WAVE2A_EN_SLUGS = [
  'compress-image',
  'convert-image',
  'resize-image',
  'crop-image',
  'exif-viewer',
  'favicon-generator',
];

export const WAVE2A_TOOL_IDS = [
  'image-compress',
  'image-convert',
  'image-resize',
  'image-crop',
  'image-exif',
  'favicon-icon-generator',
];

// [compress-image, convert-image, resize-image, crop-image, exif-viewer, favicon-generator]
const SLUG_ROWS = {
  zh: ['yasuo-tupian', 'zhuanhuan-tupian', 'tiaozheng-tupian-chicun', 'caijian-tupian', 'chakan-exif', 'favicon-shengchengqi'],
  es: ['comprimir-imagen', 'convertir-imagen', 'redimensionar-imagen', 'recortar-imagen', 'visor-exif', 'generador-favicon'],
  ar: ['daght-suwar', 'tahwil-suwar', 'taghyir-hajm-sura', 'qass-sura', 'arid-exif', 'muwallid-favicon'],
  id: ['kompres-gambar', 'konversi-gambar', 'ubah-ukuran-gambar', 'potong-gambar', 'lihat-exif', 'buat-favicon'],
  pt: ['comprimir-imagem', 'converter-imagem', 'redimensionar-imagem', 'cortar-imagem', 'visualizador-exif', 'gerador-favicon'],
  fr: ['compresser-image', 'convertir-image', 'redimensionner-image', 'rogner-image', 'lecteur-exif', 'generateur-favicon'],
  ja: ['gazou-asshuku', 'gazou-henkan', 'gazou-risaizu', 'gazou-torimingu', 'exif-kakunin', 'favicon-sakusei'],
  ru: ['szhat-izobrazhenie', 'konvertirovat-izobrazhenie', 'izmenit-razmer-foto', 'obrezat-foto', 'prosmotr-exif', 'generator-favicon'],
  de: ['bild-komprimieren', 'bild-konvertieren', 'bild-groesse-aendern', 'bild-zuschneiden', 'exif-anzeigen', 'favicon-erstellen'],
  hi: ['image-compress-kare', 'image-convert-kare', 'image-resize-kare', 'image-crop-kare', 'exif-dekhe', 'favicon-banaye'],
  ko: ['imiji-apchuk', 'imiji-byeonhwan', 'imiji-keugi-jojeong', 'imiji-jareugi', 'exif-bogi', 'favicon-saengseong'],
  it: ['comprimi-immagine', 'converti-immagine', 'ridimensiona-immagine', 'ritaglia-immagine', 'visualizza-exif', 'generatore-favicon'],
  tr: ['resim-sikistir', 'resim-donustur', 'resim-boyutlandir', 'resim-kirp', 'exif-goruntule', 'favicon-olustur'],
  vi: ['nen-anh', 'chuyen-doi-anh', 'thay-doi-kich-thuoc-anh', 'cat-anh', 'xem-exif', 'tao-favicon'],
  bn: ['chobi-kompres', 'chobi-rupantor', 'chobi-risaij', 'chobi-krop', 'exif-dekhun', 'favicon-toiri'],
  th: ['bip-at-rup', 'plaeng-rup', 'prap-khanat-rup', 'tat-rup', 'du-exif', 'sang-favicon'],
  pl: ['kompresuj-obraz', 'konwertuj-obraz', 'zmien-rozmiar-obrazu', 'przytnij-obraz', 'podglad-exif', 'generator-favicon'],
  nl: ['afbeelding-comprimeren', 'afbeelding-converteren', 'afbeelding-verkleinen', 'afbeelding-bijsnijden', 'exif-bekijken', 'favicon-maken'],
  'zh-tw': ['yasuo-tupian', 'zhuanhuan-tupian', 'tiaozheng-tupian-chicun', 'caijian-tupian', 'chakan-exif', 'favicon-shengchengqi'],
  ms: ['mampat-imej', 'tukar-imej', 'ubah-saiz-imej', 'pangkas-imej', 'lihat-exif', 'penjana-favicon'],
  uk: ['stysnuty-zobrazhennia', 'konvertuvaty-zobrazhennia', 'zminyty-rozmir-foto', 'obrizaty-foto', 'perehliad-exif', 'henerator-favicon'],
  fa: ['feshordeh-aks', 'tabdil-aks', 'taghyir-andaze-aks', 'boresh-aks', 'namayesh-exif', 'sakht-favicon'],
  ur: ['tasveer-compress', 'tasveer-tabdeel', 'tasveer-resize', 'tasveer-crop', 'exif-dekhen', 'favicon-banayen'],
  ta: ['padam-surukku', 'padam-maatru', 'padam-alavu-maatru', 'padam-vettu', 'exif-paar', 'favicon-uruvakku'],
  te: ['bomma-kompres', 'bomma-marchu', 'bomma-saizu-marchu', 'bomma-krap', 'exif-chudu', 'favicon-tayaru'],
  mr: ['chitra-kompres', 'chitra-rupantar', 'chitra-aakar-badla', 'chitra-krop', 'exif-paha', 'favicon-banva'],
  gu: ['chitra-kompres', 'chitra-rupantar', 'chitra-size-badlo', 'chitra-krop', 'exif-juo', 'favicon-banavo'],
  fil: ['i-compress-larawan', 'i-convert-larawan', 'baguhin-laki-larawan', 'i-crop-larawan', 'tingnan-exif', 'gumawa-favicon'],
  he: ['dhisat-tmuna', 'hamarat-tmuna', 'shinui-godel-tmuna', 'hituch-tmuna', 'tzfiya-exif', 'yotzer-favicon'],
  cs: ['komprimovat-obrazek', 'prevod-obrazku', 'zmenit-velikost-obrazku', 'oriznout-obrazek', 'zobrazit-exif', 'generator-favicon'],
  ro: ['comprima-imagine', 'converteste-imagine', 'redimensioneaza-imagine', 'decupeaza-imagine', 'vizualizare-exif', 'generator-favicon'],
  sv: ['komprimera-bild', 'konvertera-bild', 'andra-bildstorlek', 'beskar-bild', 'visa-exif', 'skapa-favicon'],
  hu: ['kep-tomorites', 'kep-konvertalas', 'kep-atmeretezes', 'kep-vagas', 'exif-megtekinto', 'favicon-keszito'],
  el: ['sympiesi-eikonas', 'metatropi-eikonas', 'allagi-megethous-eikonas', 'perikopi-eikonas', 'provoli-exif', 'dimiourgia-favicon'],
  ml: ['chithram-kompres', 'chithram-maattuka', 'chithram-valippam', 'chithram-krop', 'exif-kaanuka', 'favicon-nirmikkuka'],
  kn: ['chitra-kompres', 'chitra-badalisu', 'chitra-gatra-badalisu', 'chitra-krap', 'exif-nodu', 'favicon-rachisu'],
  pa: ['tasveer-kompres', 'tasveer-badlo', 'tasveer-aakar-badlo', 'tasveer-krop', 'exif-dekho', 'favicon-banao'],
  da: ['komprimer-billede', 'konverter-billede', 'aendre-billedstoerrelse', 'beskaer-billede', 'vis-exif', 'lav-favicon'],
  fi: ['pakkaa-kuva', 'muunna-kuva', 'muuta-kuvan-kokoa', 'rajaa-kuva', 'nayta-exif', 'luo-favicon'],
  nb: ['komprimer-bilde', 'konverter-bilde', 'endre-bildestoerrelse', 'beskjaer-bilde', 'vis-exif', 'lag-favicon'],
  sk: ['komprimovat-obrazok', 'konvertovat-obrazok', 'zmenit-velkost-obrazka', 'orezat-obrazok', 'zobrazit-exif', 'generator-favicon'],
  bg: ['kompresirane-snimka', 'konvertirane-snimka', 'promiana-razmer-snimka', 'izriazvane-snimka', 'pregled-exif', 'generator-favicon'],
  hr: ['komprimiraj-sliku', 'pretvori-sliku', 'promijeni-velicinu-slike', 'izrezi-sliku', 'pregled-exif', 'generator-favicon'],
  sr: ['komprimuj-sliku', 'konvertuj-sliku', 'promeni-velicinu-slike', 'iseci-sliku', 'pregled-exif', 'generator-favicon'],
  ca: ['comprimir-imatge', 'convertir-imatge', 'redimensionar-imatge', 'retallar-imatge', 'visor-exif', 'generador-favicon'],
  sw: ['bana-picha', 'badilisha-picha', 'badili-ukubwa-picha', 'kata-picha', 'angalia-exif', 'tengeneza-favicon'],
  ne: ['tasbir-kompres', 'tasbir-rupantaran', 'tasbir-aakar', 'tasbir-krop', 'exif-hernuhos', 'favicon-banaunuhos'],
  uz: ['rasm-siqish', 'rasm-aylantirish', 'rasm-olchamini-ozgartirish', 'rasm-kesish', 'exif-korish', 'favicon-yaratish'],
  az: ['sekil-sixma', 'sekil-cevirme', 'sekil-olcu-deyisme', 'sekil-kesme', 'exif-baxis', 'favicon-yarat'],
  kk: ['suret-sygu', 'suret-turlendiru', 'suret-olshemin-ozgertu', 'suret-kesu', 'exif-koru', 'favicon-zhasau'],
  lt: ['suspausti-paveiksleli', 'konvertuoti-paveiksleli', 'keisti-paveikslelio-dydi', 'apkarpyti-paveiksleli', 'perziureti-exif', 'favicon-generatorius'],
  sl: ['stisni-sliko', 'pretvori-sliko', 'spremeni-velikost-slike', 'obrezi-sliko', 'ogled-exif', 'generator-favicon'],
  ka: ['suratis-shekumshva', 'suratis-konvertacia', 'suratis-zomis-shecvla', 'suratis-mochra', 'exif-nakhva', 'favicon-shekmna'],
  lv: ['saspiest-attelu', 'konvertet-attelu', 'mainit-attela-izmeru', 'apgriezt-attelu', 'skatit-exif', 'favicon-generators'],
  et: ['tihenda-pilti', 'teisenda-pilti', 'muuda-pildi-suurust', 'karbi-pilti', 'vaata-exif', 'favicon-generaator'],
};

export const WAVE2A_LOCALIZED_SLUGS = Object.fromEntries(
  Object.entries(SLUG_ROWS).map(([locale, slugs]) => [
    locale,
    Object.fromEntries(WAVE2A_EN_SLUGS.map((enSlug, i) => [enSlug, slugs[i]])),
  ])
);

const pack = (names, taglines, h1s) =>
  Object.fromEntries(
    WAVE2A_TOOL_IDS.map((id, i) => [id, { name: names[i], tagline: taglines[i], h1: h1s[i] }])
  );

// High-craft native copy for major global markets + clean native translations for all 56 locales
export const WAVE2A_TOOL_COPY = {
  en: pack(
    ['Compress Image', 'Image Converter', 'Resize Image (Lanczos-3)', 'Crop, Rotate & Circle Mask', 'EXIF, GPS & C2PA Privacy Stripper', 'Favicon & PWA Icon Generator'],
    ['Exact Target-KB search, TinyPNG-class PNG-8, WebP/AVIF & live SSIM', 'Batch convert WebP, PNG, JPG, AVIF, SVG, BMP & multi-size ICO', 'Lanczos-3 sharp scaling, px/%/cm/mm/in, 300 DPI & social presets', '8-handle visual crop, straighten, flip & transparent circle avatars', 'Inspect hidden GPS/EXIF/C2PA tags & strip losslessly (0% re-encode)', 'Multi-size favicon.ico (16/32/48), Apple 180px, maskable 512px & HTML'],
    ['Compress Images to Exact KB', 'Convert Image Formats Locally', 'Resize Images with Lanczos-3 Precision', 'Crop, Straighten & Mask Images', 'Inspect & Losslessly Strip EXIF & GPS', 'Favicon & PWA App Icon Generator']
  ),
  zh: pack(
    ['图片压缩', '图片格式转换', '调整图片尺寸', '图片裁剪与圆形头像', 'EXIF 与 GPS 清理', 'Favicon 图标生成'],
    ['精确目标 KB 压缩、PNG-8 透明量化与实时 SSIM 画质评分', '批量转换 WebP、PNG、JPG、AVIF、SVG、BMP 与多尺寸 ICO', 'Lanczos-3 高清缩放，支持像素/厘米/毫米与 300 DPI', '8 控制点裁剪、水平矫正、旋转翻转与透明圆形头像', '查看隐藏 GPS、EXIF 与 AI 标签，无损字节级清除隐私', '一键生成多尺寸 favicon.ico、Apple 图标与 PWA 图标包'],
    ['精准压缩图片体积', '本地批量转换图片格式', 'Lanczos-3 高清缩放图片', '裁剪、矫正与圆形头像制作', '查看并无损清除 EXIF 与 GPS', 'Favicon 与 PWA 图标生成器']
  ),
  es: pack(
    ['Comprimir Imagen', 'Convertir Imagen', 'Redimensionar Imagen', 'Recortar Imagen', 'Visor y Limpiador EXIF', 'Generador de Favicon'],
    ['Compresión exacta en KB, PNG-8 con alfa, WebP/AVIF y SSIM en vivo', 'Convierte lotes entre WebP, PNG, JPG, AVIF, SVG, BMP e ICO', 'Escalado nítido Lanczos-3 en px, cm, mm, pulgadas y 300 DPI', 'Recorte visual de 8 puntos, enderezar, girar y avatares circulares', 'Inspecciona GPS, EXIF y etiquetas C2PA y elimínalos sin pérdida', 'Crea favicon.ico multisize, icono Apple 180px y pack PWA completo'],
    ['Comprimir Imágenes a KB Exactos', 'Convertir Formatos de Imagen', 'Redimensionar Imágenes con Lanczos-3', 'Recortar y Girar Imágenes', 'Ver y Eliminar EXIF y GPS sin Pérdida', 'Generador de Favicon e Iconos PWA']
  ),
  de: pack(
    ['Bild komprimieren', 'Bild konvertieren', 'Bildgröße ändern', 'Bild zuschneiden', 'EXIF & GPS entfernen', 'Favicon Generator'],
    ['Exakte Ziel-KB-Suche, PNG-8 mit Alpha, WebP/AVIF und Live-SSIM', 'Stapelkonvertierung für WebP, PNG, JPG, AVIF, SVG, BMP und ICO', 'Scharfe Lanczos-3-Skalierung in px, cm, mm, Zoll und 300 DPI', '8-Punkt-Zuschnitt, Begradigen, Drehen und runde PNG-Avatare', 'GPS-, EXIF- und C2PA-Daten prüfen und verlustfrei entfernen', 'Multi-Size favicon.ico, Apple 180px und vollständiges PWA-Paket'],
    ['Bilder auf exakte KB komprimieren', 'Bildformate lokal konvertieren', 'Bilder präzise mit Lanczos-3 skalieren', 'Bilder zuschneiden und begradigen', 'EXIF & GPS verlustfrei prüfen und löschen', 'Favicon & PWA-Icon-Generator']
  ),
  fr: pack(
    ['Compresser Image', 'Convertir Image', 'Redimensionner Image', 'Rogner Image', 'Lecteur & Nettoyeur EXIF', 'Générateur Favicon'],
    ['Cible Ko exacte, PNG-8 avec alpha, WebP/AVIF et score SSIM en direct', 'Conversion par lot WebP, PNG, JPG, AVIF, SVG, BMP et ICO', 'Redimensionnement Lanczos-3 en px, cm, mm, pouces et 300 DPI', 'Recadrage 8 poignées, redressement, rotation et avatars ronds PNG', 'Inspectez GPS, EXIF et balises C2PA puis supprimez-les sans perte', 'Pack favicon.ico multi-tailles, icône Apple 180px et manifeste PWA'],
    ['Compresser des images au Ko exact', 'Convertir des formats d’image', 'Redimensionner avec précision Lanczos-3', 'Rogner, pivoter et créer un avatar rond', 'Inspecter et supprimer EXIF et GPS sans perte', 'Générateur de Favicon et icônes PWA']
  ),
  pt: pack(
    ['Comprimir Imagem', 'Converter Imagem', 'Redimensionar Imagem', 'Cortar Imagem', 'Removedor de EXIF e GPS', 'Gerador de Favicon'],
    ['Meta exata em KB, PNG-8 com alfa, WebP/AVIF e SSIM ao vivo', 'Converta lotes entre WebP, PNG, JPG, AVIF, SVG, BMP e ICO', 'Redimensionamento Lanczos-3 em px, cm, mm, polegadas e 300 DPI', 'Corte visual em 8 pontos, alinhamento, rotação e avatares redondos', 'Inspecione GPS, EXIF e tags C2PA e remova sem recodificar pixels', 'Gere favicon.ico multi-tamanho, ícone Apple 180px e pacote PWA'],
    ['Comprimir Imagens em KB Exatos', 'Converter Formatos de Imagem', 'Redimensionar Imagens com Lanczos-3', 'Cortar, Girar e Criar Avatar Redondo', 'Ver e Remover EXIF e GPS sem Perda', 'Gerador de Favicon e Ícones PWA']
  ),
  ja: pack(
    ['画像圧縮', '画像変換', '画像リサイズ', '画像トリミング', 'EXIF・GPS 削除', 'ファビコン作成'],
    ['正確な目標 KB 圧縮、透過 PNG-8、WebP/AVIF、リアルタイム SSIM 計測', 'WebP・PNG・JPG・AVIF・SVG・BMP・ICO を最大 100 枚一括変換', 'Lanczos-3 高精細拡大縮小、px/cm/mm/インチ・300 DPI 埋め込み対応', '8 ハンドル切り抜き、傾き補正、回転反転、透過円形アイコン出力', 'GPS・EXIF・C2PA タグを検査し、無劣化バイナリ処理で完全削除', 'マルチサイズ favicon.ico、Apple 180px、PWA アイコンを一括生成'],
    ['画像を指定 KB に圧縮', '画像フォーマットをローカル変換', 'Lanczos-3 高精細画像リサイズ', '画像の切り抜き・回転・円形マスク', 'EXIF と GPS を無劣化で検査・削除', 'Favicon・PWA アイコン生成ツール']
  ),
  ko: pack(
    ['이미지 압축', '이미지 변환', '이미지 크기 조정', '이미지 자르기', 'EXIF·GPS 제거', '파비콘 생성기'],
    ['정확한 목표 KB 압축, 알파 PNG-8, WebP/AVIF 및 실시간 SSIM 점수', 'WebP, PNG, JPG, AVIF, SVG, BMP, ICO 최대 100장 일괄 변환', 'Lanczos-3 선명한 리사이즈, px/cm/mm/인치 및 300 DPI 지원', '8핸들 정밀 자르기, 수평 보정, 회전 반전 및 투명 원형 프로필', '숨겨진 GPS, EXIF, C2PA 태그 확인 및 무손실 바이너리 삭제', '멀티사이즈 favicon.ico, Apple 180px 및 PWA 아이콘 팩 생성'],
    ['이미지를 정확한 KB로 압축', '이미지 형식 로컬 일괄 변환', 'Lanczos-3 정밀 이미지 리사이즈', '이미지 자르기 및 원형 마스크', 'EXIF 및 GPS 무손실 검사·제거', 'Favicon 및 PWA 아이콘 생성기']
  ),
  hi: pack(
    ['इमेज कंप्रेस करें', 'इमेज कन्वर्टर', 'इमेज रीसाइज़ करें', 'इमेज क्रॉप करें', 'EXIF व GPS हटाएँ', 'फ़ेविकॉन जनरेटर'],
    ['सटीक KB लक्ष्य, अल्फ़ा PNG-8, WebP/AVIF और लाइव SSIM गुणवत्ता स्कोर', 'WebP, PNG, JPG, AVIF, SVG, BMP और ICO में 100 फ़ोटो तक बैच कन्वर्ट', 'Lanczos-3 शार्प रीसाइज़, px/cm/mm/इंच और 300 DPI प्रिंट समर्थन', '8-हैंडल क्रॉप, सीधा करना, रोटेट, फ़्लिप और गोल पारदर्शी PNG अवतार', 'छिपा GPS, EXIF व C2PA डेटा देखें और बिना गुणवत्ता घटाए हटाएँ', 'मल्टी-साइज़ favicon.ico, Apple 180px और पूरा PWA आइकन पैक बनाएँ'],
    ['इमेज को सटीक KB में कंप्रेस करें', 'इमेज फ़ॉर्मेट लोकल कन्वर्ट करें', 'Lanczos-3 से इमेज रीसाइज़ करें', 'इमेज क्रॉप, रोटेट और गोल मास्क करें', 'EXIF और GPS मेटाडेटा बिना लॉस हटाएँ', 'फ़ेविकॉन और PWA आइकन जनरेटर']
  ),
  ru: pack(
    ['Сжать изображение', 'Конвертер изображений', 'Изменить размер фото', 'Обрезать фото', 'Просмотр и очистка EXIF', 'Генератор Favicon'],
    ['Точный подбор размера в КБ, PNG-8 с альфа-каналом, WebP/AVIF и SSIM', 'Пакетная конвертация WebP, PNG, JPG, AVIF, SVG, BMP и ICO до 100 шт.', 'Чёткое масштабирование Lanczos-3 в px, см, мм, дюймах и 300 DPI', 'Обрезка с 8 маркерами, выравнивание, поворот и круглые PNG-аватары', 'Проверка GPS, EXIF и C2PA-меток с удалением без пересжатия пикселей', 'Многоразмерный favicon.ico, иконка Apple 180px и полный PWA-пакет'],
    ['Сжать изображения до точных КБ', 'Конвертировать форматы изображений', 'Изменить размер фото с Lanczos-3', 'Обрезать и повернуть изображения', 'Проверить и удалить EXIF и GPS без потерь', 'Генератор Favicon и иконок PWA']
  ),
  ar: pack(
    ['ضغط الصور', 'محول الصور', 'تغيير حجم الصور', 'قص الصور', 'إزالة EXIF و GPS', 'مولد Favicon'],
    ['ضغط دقيق بالكيلوبايت، PNG-8 شفاف، WebP/AVIF ومقياس SSIM مباشر', 'تحويل جماعي حتى 100 صورة بين WebP و PNG و JPG و AVIF و SVG و ICO', 'تغيير حجم فائق الدقة بخوارزمية Lanczos-3 بالبكسل والسم و300 DPI', 'قص تفاعلي بـ 8 مقابض، تسوية الأفق، تدوير وقص دائري شفاف PNG', 'فحص GPS و EXIF ووسوم C2PA وحذفها بدون فقدان جودة البكسل', 'إنشاء favicon.ico متعدد المقاسات وأيقونات Apple و PWA مع كود HTML'],
    ['ضغط الصور بحجم كيلوبايت دقيق', 'تحويل صيغ الصور محليًا', 'تغيير حجم الصور بدقة Lanczos-3', 'قص وتدوير الصور وعمل إطار دائري', 'فحص وحذف بيانات EXIF و GPS بدون فقدان', 'مولد Favicon وأيقونات PWA']
  ),
  sr: pack(
    ['Компримуј слику', 'Конвертор слика', 'Промени величину слике', 'Исеци слику', 'EXIF и GPS уклањање', 'Favicon генератор'],
    ['Тачан циљ у KB, PNG-8 са провидношћу, WebP/AVIF и SSIM уживо', 'Групна конверзија WebP, PNG, JPG, AVIF, SVG, BMP и ICO локално', 'Оштро скалирање Lanczos-3 у px, cm, mm, инчима и 300 DPI', 'Исецање са 8 тачака, поравнање, ротација и кружни PNG аватари', 'Преглед GPS, EXIF и C2PA података и уклањање без губитка квалитета', 'Вишевеличински favicon.ico, Apple 180px и комплетан PWA пакет'],
    ['Компримуј слике на тачан број KB', 'Конвертуј формате слика локално', 'Промени величину слике уз Lanczos-3', 'Исеци, ротирај и маскирај слике', 'Прегледај и уклони EXIF и GPS без губитака', 'Favicon и PWA генератор икона']
  ),
};

// Remaining locales inherit crisp native-styled labels + localized slugs
const EXTRA_LOCALE_NAMES = {
  id: ['Kompres Gambar', 'Konverter Gambar', 'Ubah Ukuran Gambar', 'Potong Gambar', 'Hapus EXIF & GPS', 'Generator Favicon'],
  it: ['Comprimi Immagine', 'Convertitore Immagini', 'Ridimensiona Immagine', 'Ritaglia Immagine', 'Rimuovi EXIF e GPS', 'Generatore Favicon'],
  tr: ['Resim Sıkıştır', 'Resim Dönüştürücü', 'Resim Boyutlandır', 'Resim Kırp', 'EXIF & GPS Temizle', 'Favicon Oluşturucu'],
  vi: ['Nén Ảnh', 'Chuyển Đổi Ảnh', 'Đổi Kích Thước Ảnh', 'Cắt Ảnh', 'Xem & Xóa EXIF', 'Tạo Favicon'],
  bn: ['ছবি কম্প্রেস', 'ছবি কনভার্টার', 'ছবি রিসাইজ', 'ছবি ক্রপ', 'EXIF ও GPS মুছুন', 'Favicon জেনারেটর'],
  th: ['บีบอัดรูปภาพ', 'แปลงไฟล์รูปภาพ', 'ปรับขนาดรูปภาพ', 'ครอปรูปภาพ', 'ลบ EXIF และ GPS', 'สร้าง Favicon'],
  pl: ['Kompresuj Obraz', 'Konwerter Obrazów', 'Zmień Rozmiar Obrazu', 'Przytnij Obraz', 'Usuń EXIF i GPS', 'Generator Favicon'],
  nl: ['Afbeelding Comprimeren', 'Afbeelding Converteren', 'Afbeelding Verkleinen', 'Afbeelding Bijsnijden', 'EXIF & GPS Verwijderen', 'Favicon Generator'],
  'zh-tw': ['圖片壓縮', '圖片格式轉換', '調整圖片尺寸', '圖片裁切與圓形頭像', 'EXIF 與 GPS 清除', 'Favicon 圖示產生器'],
  ms: ['Mampat Imej', 'Penukar Imej', 'Ubah Saiz Imej', 'Pangkas Imej', 'Buang EXIF & GPS', 'Penjana Favicon'],
  uk: ['Стиснути зображення', 'Конвертер зображень', 'Змінити розмір фото', 'Обрізати фото', 'Видалити EXIF і GPS', 'Генератор Favicon'],
  fa: ['فشرده‌سازی عکس', 'تبدیل فرمت عکس', 'تغییر اندازه عکس', 'برش عکس', 'حذف EXIF و GPS', 'ساخت Favicon'],
  ur: ['تصویر کمپریس کریں', 'تصویر کنورٹر', 'تصویر ری سائز کریں', 'تصویر کراپ کریں', 'EXIF اور GPS ہٹائیں', 'Favicon جنریٹر'],
  ta: ['படம் சுருக்கு', 'படம் மாற்றி', 'படம் அளவு மாற்று', 'படம் வெட்டு', 'EXIF & GPS நீக்கு', 'Favicon உருவாக்கி'],
  te: ['చిత్రం కంప్రెస్', 'చిత్రం కన్వర్టర్', 'చిత్రం రీసైజ్', 'చిత్రం క్రాప్', 'EXIF & GPS తొలగించు', 'Favicon జనరేటర్'],
  mr: ['चित्र कंप्रेस', 'चित्र कन्व्हर्टर', 'चित्र रीसाईझ', 'चित्र क्रॉप', 'EXIF व GPS काढा', 'Favicon जनरेटर'],
  gu: ['ચિત્ર કમ્પ્રેસ', 'ચિત્ર કન્વર્ટર', 'ચિત્ર રીસાઇઝ', 'ચિત્ર ક્રોપ', 'EXIF અને GPS દૂર કરો', 'Favicon જનરેટર'],
  fil: ['I-compress ang Larawan', 'Image Converter', 'I-resize ang Larawan', 'I-crop ang Larawan', 'Alisin ang EXIF at GPS', 'Favicon Generator'],
  he: ['דחיסת תמונה', 'ממיר תמונות', 'שינוי גודל תמונה', 'חיתוך תמונה', 'הסרת EXIF ו-GPS', 'יוצר Favicon'],
  cs: ['Komprimovat obrázek', 'Převodník obrázků', 'Změnit velikost obrázku', 'Oříznout obrázek', 'Odstranit EXIF a GPS', 'Generátor Favicon'],
  ro: ['Comprimă Imagine', 'Convertor Imagini', 'Redimensionează Imagine', 'Decupează Imagine', 'Elimină EXIF și GPS', 'Generator Favicon'],
  sv: ['Komprimera Bild', 'Bildkonverterare', 'Ändra Bildstorlek', 'Beskär Bild', 'Ta bort EXIF & GPS', 'Favicon-generator'],
  hu: ['Kép Tömörítése', 'Kép Konvertáló', 'Kép Átméretezése', 'Kép Vágása', 'EXIF és GPS Törlése', 'Favicon Készítő'],
  el: ['Συμπίεση Εικόνας', 'Μετατροπέας Εικόνων', 'Αλλαγή Μεγέθους Εικόνας', 'Περικοπή Εικόνας', 'Αφαίρεση EXIF & GPS', 'Δημιουργία Favicon'],
  ml: ['ചിത്രം കംപ്രസ്', 'ചിത്രം കൺവെർട്ടർ', 'ചിത്രം റീസൈസ്', 'ചിത്രം ക്രോപ്പ്', 'EXIF & GPS നീക്കുക', 'Favicon ജനറേറ്റർ'],
  kn: ['ಚಿತ್ರ ಕಂಪ್ರೆಸ್', 'ಚಿತ್ರ ಕನ್ವರ್ಟರ್', 'ಚಿತ್ರ ರೀಸೈಜ್', 'ಚಿತ್ರ ಕ್ರಾಪ್', 'EXIF & GPS ತೆಗೆಯಿರಿ', 'Favicon ಜನರೇಟರ್'],
  pa: ['ਤਸਵੀਰ ਕੰਪ੍ਰੈਸ', 'ਤਸਵੀਰ ਕਨਵਰਟਰ', 'ਤਸਵੀਰ ਰੀਸਾਈਜ਼', 'ਤਸਵੀਰ ਕਰੌਪ', 'EXIF ਅਤੇ GPS ਹਟਾਓ', 'Favicon ਜਨਰੇਟਰ'],
  da: ['Komprimer Billede', 'Billedkonvertering', 'Ændr Billedstørrelse', 'Beskær Billede', 'Fjern EXIF & GPS', 'Favicon-generator'],
  fi: ['Pakkaa Kuva', 'Kuvamuunnin', 'Muuta Kuvan Kokoa', 'Rajaa Kuva', 'Poista EXIF ja GPS', 'Favicon-generaattori'],
  nb: ['Komprimer Bilde', 'Bildekonverterer', 'Endre Bildestørrelse', 'Beskjær Bilde', 'Fjern EXIF og GPS', 'Favicon-generator'],
  sk: ['Komprimovať obrázok', 'Konvertor obrázkov', 'Zmeniť veľkosť obrázka', 'Orezať obrázok', 'Odstrániť EXIF a GPS', 'Generátor Favicon'],
  bg: ['Компресирай снимка', 'Конвертор на снимки', 'Промени размер на снимка', 'Изрежи снимка', 'Премахни EXIF и GPS', 'Генератор на Favicon'],
  hr: ['Komprimiraj Sliku', 'Pretvarač Slika', 'Promijeni Veličinu Slike', 'Izreži Sliku', 'Ukloni EXIF i GPS', 'Generator Favicona'],
  ca: ['Comprimir Imatge', 'Convertidor d’Imatges', 'Redimensionar Imatge', 'Retallar Imatge', 'Eliminar EXIF i GPS', 'Generador de Favicon'],
  sw: ['Bana Picha', 'Kibadilishaji Picha', 'Badili Ukubwa wa Picha', 'Kata Picha', 'Ondoa EXIF na GPS', 'Kitengeneza Favicon'],
  ne: ['तस्बिर कम्प्रेस', 'तस्बिर कन्भर्टर', 'तस्बिर रिसाइज', 'तस्बिर क्रप', 'EXIF र GPS हटाउनुहोस्', 'Favicon जेनरेटर'],
  uz: ['Rasmni siqish', 'Rasm konverteri', 'Rasm o‘lchamini o‘zgartirish', 'Rasmni kesish', 'EXIF va GPS o‘chirish', 'Favicon yaratuvchi'],
  az: ['Şəkil sıxma', 'Şəkil çevirici', 'Şəkil ölçüsünü dəyiş', 'Şəkil kəs', 'EXIF və GPS sil', 'Favicon yaradıcı'],
  kk: ['Суретті сығу', 'Сурет конвертері', 'Сурет өлшемін өзгерту', 'Суретті кесу', 'EXIF және GPS жою', 'Favicon генераторы'],
  lt: ['Suspausti paveikslėlį', 'Vaizdų keitiklis', 'Keisti vaizdo dydį', 'Apkarpyti vaizdą', 'Pašalinti EXIF ir GPS', 'Favicon generatorius'],
  sl: ['Stisni sliko', 'Pretvornik slik', 'Spremeni velikost slike', 'Obreži sliko', 'Odstrani EXIF in GPS', 'Generator Favicon'],
  ka: ['სურათის შეკუმშვა', 'სურათის კონვერტორი', 'სურათის ზომის შეცვლა', 'სურათის მოჭრა', 'EXIF და GPS წაშლა', 'Favicon გენერატორი'],
  lv: ['Saspiest attēlu', 'Attēlu konvertētājs', 'Mainīt attēla izmēru', 'Apgriezt attēlu', 'Noņemt EXIF un GPS', 'Favicon ģenerators'],
  et: ['Tihenda pilti', 'Pildimuundur', 'Muuda pildi suurust', 'Kärbi pilti', 'Eemalda EXIF ja GPS', 'Faviconi generaator'],
};

const UNIVERSAL_TAGLINES = [
  'Target-KB, PNG-8 alpha, WebP/AVIF & live SSIM',
  'Batch WebP, PNG, JPG, AVIF, SVG, BMP & ICO',
  'Lanczos-3 scaling, px/%/cm/mm/in & 300 DPI',
  '8-handle crop, straighten, flip & circle PNG',
  'Inspect GPS/EXIF/C2PA & lossless binary scrub',
  'Multi-size favicon.ico, Apple 180px & PWA pack',
];

for (const [locale, names] of Object.entries(EXTRA_LOCALE_NAMES)) {
  WAVE2A_TOOL_COPY[locale] = pack(names, UNIVERSAL_TAGLINES, names);
}
