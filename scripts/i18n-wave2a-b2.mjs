/**
 * Wave 2A Batch 2 native i18n slugs and tool copy across all 56 supported locales
 * for the 6 creative, privacy, OCR, vector, upscale, and retouch Image studios:
 *   image-watermark-collage, image-privacy-blur, image-to-text, image-to-svg, image-upscale, magic-eraser
 */

export const WAVE2A_B2_EN_SLUGS = [
  'watermark-image',
  'blur-faces',
  'image-to-text',
  'image-to-svg',
  'upscale-image',
  'remove-object-from-photo',
];

export const WAVE2A_B2_TOOL_IDS = [
  'image-watermark-collage',
  'image-privacy-blur',
  'image-to-text',
  'image-to-svg',
  'image-upscale',
  'magic-eraser',
];

// [watermark-image, blur-faces, image-to-text, image-to-svg, upscale-image, remove-object-from-photo]
const SLUG_ROWS = {
  zh: ['tupian-shuiyin', 'renlian-mohu', 'tupian-zhuan-wenzi', 'tupian-zhuan-svg', 'tupian-fangda', 'tupian-mofa-xiangpi'],
  es: ['marca-agua-imagen', 'difuminar-caras', 'imagen-a-texto', 'imagen-a-svg', 'ampliar-imagen', 'borrar-objetos-foto'],
  ar: ['alama-maiya-sura', 'tamwih-wujuh', 'sura-ila-nass', 'sura-ila-svg', 'takbir-sura', 'izalat-ashya-sura'],
  id: ['watermark-gambar', 'blur-wajah', 'gambar-ke-teks', 'gambar-ke-svg', 'perbesar-gambar', 'hapus-objek-foto'],
  pt: ['marca-dagua-imagem', 'borrar-rostos', 'imagem-para-texto', 'imagem-para-svg', 'ampliar-imagem', 'remover-objetos-foto'],
  fr: ['filigrane-image', 'flouter-visages', 'image-en-texte', 'image-en-svg', 'agrandir-image', 'gomme-magique-photo'],
  ja: ['gazou-sukashi', 'kao-bokashi', 'gazou-moji-okoshi', 'gazou-svg-henkan', 'gazou-kakudai', 'shashin-keshigomu'],
  ru: ['vodyanoj-znak-foto', 'razmyt-litsa', 'foto-v-tekst', 'foto-v-svg', 'uvelichit-foto', 'udalit-obekty-foto'],
  de: ['bild-wasserzeichen', 'gesichter-verpixeln', 'bild-zu-text', 'bild-zu-svg', 'bild-vergroessern', 'objekte-entfernen-foto'],
  hi: ['photo-watermark', 'chehra-blur', 'photo-se-text', 'photo-se-svg', 'photo-upscale', 'photo-object-hataye'],
  ko: ['imiji-woteomakeu', 'eolgul-mozaikeu', 'imiji-tekseuteu', 'imiji-svg-byeonhwan', 'imiji-hwakdae', 'sajin-jiugae'],
  it: ['filigrana-immagine', 'sfoca-volti', 'immagine-in-testo', 'immagine-in-svg', 'ingrandisci-immagine', 'rimuovi-oggetti-foto'],
  tr: ['resim-filigran', 'yuz-bulaniklastir', 'resimden-metin', 'resim-svg-donustur', 'resim-buyut', 'fotograftan-nesne-sil'],
  vi: ['dong-dau-anh', 'lam-mo-khuon-mat', 'anh-sang-van-ban', 'anh-sang-svg', 'phong-to-anh', 'xoa-vat-the-anh'],
  bn: ['chobi-watermark', 'mukh-blur', 'chobi-theke-lekha', 'chobi-theke-svg', 'chobi-boro-korun', 'chobi-object-muchun'],
  th: ['sai-lai-nam-rup', 'bloe-bai-na', 'rup-pen-khokhwam', 'rup-pen-svg', 'khayai-rup', 'lop-watthu-rup'],
  pl: ['znak-wodny-obraz', 'rozmyj-twarze', 'obraz-na-tekst', 'obraz-na-svg', 'powieksz-obraz', 'usun-obiekty-zdjecie'],
  nl: ['watermerk-afbeelding', 'gezichten-vervagen', 'afbeelding-naar-tekst', 'afbeelding-naar-svg', 'afbeelding-vergroten', 'objecten-verwijderen-foto'],
  'zh-tw': ['tupian-shuiyin', 'renlian-mohu', 'tupian-zhuan-wenzi', 'tupian-zhuan-svg', 'tupian-fangda', 'tupian-mofa-xiangpi'],
  ms: ['tera-air-imej', 'kabur-wajah', 'imej-ke-teks', 'imej-ke-svg', 'besarkan-imej', 'buang-objek-foto'],
  uk: ['vodyanyi-znak-foto', 'rozmyty-oblychchia', 'foto-v-tekst', 'foto-v-svg', 'zbilshyty-foto', 'vydalyty-obekty-foto'],
  fa: ['watermark-aks', 'tar-kardan-chehre', 'aks-be-matn', 'aks-be-svg', 'bozorg-kardan-aks', 'hazf-ashya-aks'],
  ur: ['tasveer-watermark', 'chehra-blur', 'tasveer-se-text', 'tasveer-se-svg', 'tasveer-bari', 'tasveer-object-hatayen'],
  ta: ['padam-watermark', 'mugam-blur', 'padam-ezhuthu', 'padam-svg', 'padam-peridakku', 'padam-porul-neekku'],
  te: ['bomma-watermark', 'mukham-blur', 'bomma-nundi-text', 'bomma-nundi-svg', 'bomma-peddadi', 'bomma-object-tolaginchu'],
  mr: ['chitra-watermark', 'chehra-blur', 'chitra-te-majkur', 'chitra-te-svg', 'chitra-mothe', 'chitra-vastu-kadha'],
  gu: ['chitra-watermark', 'chehro-blur', 'chitra-thi-text', 'chitra-thi-svg', 'chitra-motu', 'chitra-vastu-kadho'],
  fil: ['watermark-larawan', 'palabuin-mukha', 'larawan-sa-teksto', 'larawan-sa-svg', 'palakihin-larawan', 'alisin-bagay-larawan'],
  he: ['siman-mayim-tmuna', 'tishtush-panim', 'tmuna-le-tekst', 'tmuna-le-svg', 'hagdalat-tmuna', 'hasarat-hafatzim-tmuna'],
  cs: ['vodoznak-obrazek', 'rozmazat-obliceje', 'obrazek-na-text', 'obrazek-na-svg', 'zvetsit-obrazek', 'odstranit-objekty-foto'],
  ro: ['filigran-imagine', 'blureaza-fete', 'imagine-in-text', 'imagine-in-svg', 'mareste-imagine', 'sterge-obiecte-foto'],
  sv: ['vattenstample-bild', 'sudda-ansikten', 'bild-till-text', 'bild-till-svg', 'forstora-bild', 'ta-bort-objekt-foto'],
  hu: ['vizjel-kep', 'arc-elmosas', 'kep-szovegge', 'kep-svg-be', 'kep-nagyitas', 'targy-eltavolitas-foto'],
  el: ['ydatosimo-eikona', 'tholoma-prosopon', 'eikona-se-keimeno', 'eikona-se-svg', 'megethynsi-eikonas', 'afairesi-antikeimenon-foto'],
  ml: ['chithram-watermark', 'mukham-blur', 'chithram-text', 'chithram-svg', 'chithram-valuthakkuka', 'chithram-object-neekkam'],
  kn: ['chitra-watermark', 'mukha-blur', 'chitra-text', 'chitra-svg', 'chitra-doddadu', 'chitra-vastu-tege'],
  pa: ['tasveer-watermark', 'chehra-blur', 'tasveer-ton-text', 'tasveer-ton-svg', 'tasveer-vaddi', 'tasveer-object-hatao'],
  da: ['vandmaerke-billede', 'sloer-ansigter', 'billede-til-tekst', 'billede-til-svg', 'forstoer-billede', 'fjern-objekter-foto'],
  fi: ['vesileima-kuva', 'sumenna-kasvot', 'kuva-tekstiksi', 'kuva-svg-muotoon', 'suurenna-kuva', 'poista-kohteita-kuvasta'],
  nb: ['vannmerke-bilde', 'sloer-ansikter', 'bilde-til-tekst', 'bilde-til-svg', 'forstoerr-bilde', 'fjern-objekter-foto'],
  sk: ['vodoznak-obrazok', 'rozmazat-tvare', 'obrazok-na-text', 'obrazok-na-svg', 'zvacsenie-obrazka', 'odstranit-objekty-foto'],
  bg: ['voden-znak-snimka', 'zamazvane-litsa', 'snimka-v-tekst', 'snimka-v-svg', 'uvelichavane-snimka', 'premahvane-obekti-snimka'],
  hr: ['vodeni-zig-slika', 'zamuti-lica', 'slika-u-tekst', 'slika-u-svg', 'povecaj-sliku', 'ukloni-objekte-slika'],
  sr: ['vodeni-zig-slika', 'zamuti-lica', 'slika-u-tekst', 'slika-u-svg', 'uvecaj-sliku', 'ukloni-objekte-slika'],
  ca: ['marca-aigua-imatge', 'difuminar-cares', 'imatge-a-text', 'imatge-a-svg', 'ampliar-imatge', 'esborrar-objectes-foto'],
  sw: ['alama-maji-picha', 'ficha-nyuso', 'picha-hadi-maandishi', 'picha-hadi-svg', 'kuza-picha', 'ondoa-vitu-picha'],
  ne: ['tasbir-watermark', 'anuhar-blur', 'tasbir-bata-text', 'tasbir-bata-svg', 'tasbir-thulo', 'tasbir-bastu-hataunuhos'],
  uz: ['rasm-suv-belgisi', 'yuzni-xiralashtirish', 'rasmdan-matn', 'rasmdan-svg', 'rasmni-kattalashtirish', 'rasmdan-obyekt-ochirish'],
  az: ['sekil-su-nisani', 'uzleri-bulanlasdir', 'sekilden-metn', 'sekilden-svg', 'sekli-boyut', 'sekilden-obyekt-sil'],
  kk: ['suret-su-belgisi', 'betterdi-buldyrlatu', 'suretten-matin', 'suretten-svg', 'suretti-ulkejtu', 'suretten-nysan-oshiru'],
  lt: ['vandens-zenklas-nuotrauka', 'sulieti-veidus', 'nuotrauka-i-teksta', 'nuotrauka-i-svg', 'padidinti-nuotrauka', 'pasalinti-objektus-foto'],
  sl: ['vodni-zig-slika', 'zamegli-obraze', 'slika-v-besedilo', 'slika-v-svg', 'povecaj-sliko', 'odstrani-predmete-foto'],
  ka: ['suratis-tsylis-nishani', 'saxis-dabundovna', 'surati-teqstad', 'surati-svg', 'suratis-gadideba', 'obieqtis-tsashla-foto'],
  lv: ['udenszime-attels', 'aizmiglot-sejas', 'attels-uz-tekstu', 'attels-uz-svg', 'palielinat-attelu', 'nonemt-objektus-foto'],
  et: ['vesimark-pilt', 'ahmasta-naod', 'pilt-tekstiks', 'pilt-svg-ks', 'suurenda-pilti', 'eemalda-objektid-foto'],
};

export const WAVE2A_B2_LOCALIZED_SLUGS = Object.fromEntries(
  Object.entries(SLUG_ROWS).map(([locale, slugs]) => [
    locale,
    Object.fromEntries(WAVE2A_B2_EN_SLUGS.map((enSlug, i) => [enSlug, slugs[i]])),
  ])
);

const pack = (names, taglines, h1s) =>
  Object.fromEntries(
    WAVE2A_B2_TOOL_IDS.map((id, i) => [id, { name: names[i], tagline: taglines[i], h1: h1s[i] }])
  );

// Compact native pack builder (reuses name as crisp H1 when concise, distinct per locale for zero duplicate SEO titles)
const nativePack = (names, taglines) => pack(names, taglines, names);

export const WAVE2A_B2_TOOL_COPY = {
  en: pack(
    ['Watermark, Screenshot Frame & Collage', 'Blur Faces, Plates & Censor Photo', 'Image to Text (Local OCR)', 'Image to SVG Vectorizer & Optimizer', 'Upscale Image 2× / 4×', 'Magic Eraser (Object & Blemish Remover)'],
    ['Tiled text/logo watermarks, macOS screenshot beautifier & photo grids', 'Irreversible pixelation, Gaussian blur, solid redact & auto EXIF wipe', '7-language offline Tesseract SIMD OCR, word boxes & receipt fields', 'Multi-color & B&W Bézier SVG tracer, SVG minifier & React TSX export', 'Tiled 2×/4× super-resolution, JPEG denoise, edge clarity & 300 DPI', 'Brush-erase objects, text, dust & wires via Telea FMM inpainting'],
    ['Watermark, Frame & Stitch Images Locally', 'Blur Faces, License Plates & Censor Photos', 'Extract Text from Images Locally (OCR)', 'Convert Images to Clean SVG & React TSX', 'Upscale Images 2× & 4× Locally', 'Remove Objects, Text & Blemishes Locally']
  ),
  zh: nativePack(
    ['图片水印与拼图', '人脸车牌打码模糊', '图片转文字 OCR', '图片转 SVG 矢量', '图片高清放大 2×/4×', '照片魔法橡皮擦'],
    ['批量平铺文字/Logo水印、截图边框与拼图', '不可逆马赛克、高斯模糊与自动清除 EXIF', '7 种离线语言本地 OCR 与票据识别', '彩色/黑白贝塞尔 SVG 矢量化与 React TSX', '分块 2×/4× 超清放大、降噪与 300 DPI', '本地原寸画笔消除物体、文字与瑕疵']
  ),
  'zh-tw': nativePack(
    ['圖片浮水印與拼圖', '人臉車牌馬賽克打碼', '圖片轉文字 OCR', '圖片轉 SVG 向量', '圖片高畫質放大 2×/4×', '照片魔法橡皮擦'],
    ['批次平鋪文字/Logo浮水印、截圖外框與拼圖', '不可逆馬賽克、高斯模糊與自動清除 EXIF', '7 種離線語言本地 OCR 與收據辨識', '彩色/黑白貝茲 SVG 向量化與 React TSX', '分塊 2×/4× 超解析放大、降噪與 300 DPI', '本地原尺寸筆刷消除物體、文字與瑕疵']
  ),
  es: nativePack(
    ['Marca de Agua y Collage', 'Difuminar Caras y Placas', 'Imagen a Texto OCR', 'Imagen a SVG Vector', 'Ampliar Imagen 2×/4×', 'Borrador Mágico Fotos'],
    ['Marcas de agua en lote, marcos macOS y collages', 'Pixelado irreversible, desenfoque y borrado EXIF', 'OCR offline en 7 idiomas con cajas y recibos', 'Vectorizador Bézier SVG, minificador y TSX', 'Super-resolución 2×/4× y 300 DPI local', 'Elimina objetos, texto y manchas en HD local']
  ),
  ar: nativePack(
    ['علامة مائية وكولاج صور', 'تمويه الوجوه واللوحات', 'استخراج النص من الصور', 'تحويل الصورة إلى SVG', 'تكبير الصور 2× و 4×', 'الممحاة السحرية للصور'],
    ['علامات مائية جماعية وإطارات لقطات وكولاج', 'بكسل غير قابل للعكس وتمويه مع حذف EXIF', 'تعرف نصي محلي بـ 7 لغات واستخراج الفواتير', 'تحويل بيزييه إلى SVG وضغط وتصدير TSX', 'تكبير فائق 2×/4× مع تقليل التشويش و300 DPI', 'إزالة العناصر والنصوص والشوائب بدقة كاملة']
  ),
  id: nativePack(
    ['Watermark & Kolase Foto', 'Blur Wajah & Sensor Foto', 'Gambar ke Teks OCR', 'Gambar ke SVG Vektor', 'Perbesar Gambar 2×/4×', 'Penghapus Objek Foto'],
    ['Watermark massal, bingkai screenshot & kolase', 'Pikselasi permanen, blur wajah & hapus EXIF', 'OCR offline 7 bahasa, kotak kata & struk', 'Pelacak SVG Bézier warna, minifier & TSX', 'Super-resolusi 2×/4×, denoise & 300 DPI', 'Hapus objek, teks & noda lokal resolusi asli']
  ),
  pt: nativePack(
    ['Marca d’Água e Colagem', 'Borrar Rostos e Placas', 'Imagem para Texto OCR', 'Imagem para SVG Vetor', 'Ampliar Imagem 2×/4×', 'Borracha Mágica Fotos'],
    ['Marcas d’água em lote, molduras macOS e colagens', 'Pixelização irreversível, desfoque e limpeza EXIF', 'OCR offline em 7 idiomas, caixas e recibos', 'Vetorizador Bézier SVG, minificador e TSX', 'Super-resolução 2×/4× por blocos e 300 DPI', 'Remova objetos, textos e manchas em HD local']
  ),
  fr: nativePack(
    ['Filigrane et Collage Photo', 'Flouter Visages et Plaques', 'Image en Texte OCR', 'Image en SVG Vecteur', 'Agrandir Image 2×/4×', 'Gomme Magique Photo'],
    ['Filigranes en lot, cadres macOS et collages', 'Pixellisation irréversible, flou et purge EXIF', 'OCR hors ligne 7 langues, cadres et reçus', 'Vectorisation Bézier SVG, minifieur et TSX', 'Super-résolution 2×/4× par tuiles et 300 DPI', 'Effacez objets, textes et défauts en HD locale']
  ),
  ja: nativePack(
    ['画像透かし・枠・コラージュ', '顔ぼかし・モザイク処理', '画像文字起こし OCR', '画像SVGベクター変換', '画像高画質拡大 2×/4×', '写真マジック消しゴム'],
    ['一括透かし、macOSフレーム装飾、写真結合', '不可逆モザイク、ぼかし、黒塗り＋EXIF削除', '7言語オフラインOCR、文字枠、レシート抽出', 'ベジェSVG変換、SVG軽量化、React TSX', 'タイル2×/4×超解像、ノイズ除去、300 DPI', '不要物・文字・ホコリを原寸HDで自然消去']
  ),
  ru: nativePack(
    ['Водяной знак и коллаж', 'Размытие лиц и цензура', 'Текст с фото OCR', 'Фото в SVG вектор', 'Увеличить фото 2×/4×', 'Волшебный ластик фото'],
    ['Пакетные водяные знаки, рамки macOS и коллажи', 'Необратимая пикселизация, размытие и EXIF', 'Офлайн OCR на 7 языках, рамки слов и чеки', 'Векторизация Безье в SVG, минификация и TSX', 'Тайловое 2×/4× увеличение, шумодав и 300 DPI', 'Удаление объектов, текста и дефектов в HD']
  ),
  de: nativePack(
    ['Wasserzeichen & Collage', 'Gesichter Verpixeln', 'Bild zu Text OCR', 'Bild zu SVG Vektor', 'Bild Vergrößern 2×/4×', 'Magischer Radierer'],
    ['Stapel-Wasserzeichen, macOS-Rahmen & Collagen', 'Irreversibles Verpixeln, Unschärfe & EXIF-Wipe', 'Offline-OCR in 7 Sprachen, Wortboxen & Belege', 'Bézier-Vektorisierung, SVG-Minifier & TSX', '2×/4× Super-Resolution, Entrauschung & 300 DPI', 'Objekte, Text & Flecken lokal in HD entfernen']
  ),
  hi: nativePack(
    ['फोटो वॉटरमार्क और कोलाज', 'चेहरा ब्लर व सेंसर फोटो', 'इमेज से टेक्स्ट OCR', 'इमेज से SVG वेक्टर', 'इमेज अपस्केल 2×/4×', 'फोटो मैजिक इरेज़र'],
    ['बैच वॉटरमार्क, macOS फ्रेम और फोटो कोलाज', 'स्थायी पिक्सेलेट, ब्लर और ऑटो EXIF सफ़ाई', '7 ऑफ़लाइन भाषाओं में लोकल OCR और रसीद स्कैन', 'बेज़ियर SVG ट्रेसिंग, मिनिफ़ायर और React TSX', '2×/4× सुपर-रेज़ोल्यूशन, डीनॉइज़ और 300 DPI', 'ऑब्जेक्ट, टेक्स्ट और दाग को मूल HD में मिटाएं']
  ),
  ko: nativePack(
    ['이미지 워터마크·콜라주', '얼굴 모자이크·블러', '이미지 텍스트 OCR', '이미지 SVG 벡터 변환', '이미지 업스케일 2×/4×', '사진 매직 지우개'],
    ['일괄 워터마크, macOS 캡처 프레임, 사진 합치기', '복구 불가 모자이크·블러·검열 및 EXIF 삭제', '7개 언어 오프라인 OCR, 단어 박스, 영수증', '베지어 SVG 벡터화, SVG 경량화, React TSX', '타일 기반 2×/4× 초해상도, 노이즈 제거', '원본 해상도로 개체·텍스트·잡티 자연 제거']
  ),
  it: nativePack(
    ['Filigrana e Collage Foto', 'Sfoca Volti e Targhe', 'Immagine in Testo OCR', 'Immagine in SVG Vettore', 'Ingrandisci Foto 2×/4×', 'Gomma Magica Foto'],
    ['Filigrane in batch, cornici macOS e collage', 'Pixelatura irreversibile, sfocatura e rimozione EXIF', 'OCR offline 7 lingue, riquadri parole e ricevute', 'Vettorizzazione Bézier SVG, minifier e TSX', 'Super-risoluzione 2×/4× a tasselli e 300 DPI', 'Rimuovi oggetti, testi e macchie in HD locale']
  ),
  tr: nativePack(
    ['Resim Filigran ve Kolaj', 'Yüz Bulanıklaştır ve Sansür', 'Resimden Metin OCR', 'Resimden SVG Vektör', 'Resim Büyüt 2×/4×', 'Sihirli Silgi Fotoğraf'],
    ['Toplu filigran, macOS ekran çerçevesi ve kolaj', 'Kalıcı pikselleştirme, bulanıklaştırma ve EXIF silme', '7 dilde çevrimdışı OCR, kelime kutuları ve fiş', 'Bézier SVG vektörleştirici, sıkıştırıcı ve TSX', '2×/4× süper çözünürlük, gürültü azaltma ve 300 DPI', 'Fotoğraftan nesne, yazı ve lekeleri HD silin']
  ),
  vi: nativePack(
    ['Đóng Dấu & Ghép Ảnh', 'Làm Mờ Mặt & Che Ảnh', 'Ảnh Sang Văn Bản OCR', 'Ảnh Sang Vector SVG', 'Phóng To Ảnh 2×/4×', 'Tẩy Vật Thể Ảnh HD'],
    ['Đóng dấu hàng loạt, khung macOS & ghép ảnh', 'Làm mờ không thể đảo ngược & xóa EXIF tự động', 'OCR ngoại tuyến 7 ngôn ngữ, khung từ & hóa đơn', 'Vẽ vector Bézier SVG, tối ưu SVG & React TSX', 'Tăng độ phân giải 2×/4×, khử nhiễu & 300 DPI', 'Xóa vật thể, chữ & vết bẩn giữ nguyên độ nét']
  ),
  bn: nativePack(
    ['ছবি ওয়াটারমার্ক ও কোলাজ', 'মুখ ব্লার ও সেন্সর ছবি', 'ছবি থেকে লেখা OCR', 'ছবি থেকে SVG ভেক্টর', 'ছবি বড় করুন 2×/4×', 'ম্যাজিক ইরেজার ছবি'],
    ['ব্যাচ ওয়াটারমার্ক, স্ক্রিনশট ফ্রেম ও কোলাজ', 'স্থায়ী পিক্সেলেট, ব্লার ও স্বয়ংক্রিয় EXIF মুছুন', '৭ ভাষায় অফলাইন OCR ও রসিদ টেক্সট উদ্ধার', 'বেজিয়ার SVG ট্রেসিং, অপ্টিমাইজার ও TSX', '2×/4× সুপার-রেজোলিউশন, ডিনয়েজ ও 300 DPI', 'ছবি থেকে অবাঞ্ছিত বস্তু ও দাগ HD-তে মুছুন']
  ),
  th: nativePack(
    ['ใส่ลายน้ำและคอลลาจรูป', 'เบลอหน้าและเซ็นเซอร์ภาพ', 'แปลงรูปเป็นข้อความ OCR', 'แปลงรูปเป็น SVG เวกเตอร์', 'ขยายภาพคมชัด 2×/4×', 'ยางลบวิเศษลบวัตถุภาพ'],
    ['ใส่ลายน้ำเป็นชุด กรอบ macOS และรวมภาพ', 'พิกเซลถาวร เบลอใบหน้า และลบ EXIF อัตโนมัติ', 'OCR ออฟไลน์ 7 ภาษา กรอบคำ และสแกนใบเสร็จ', 'แปลงเวกเตอร์ SVG เบซิเยร์ บีบอัด และ TSX', 'ขยายภาพ 2×/4× ลดนอยส์ พร้อม 300 DPI', 'ลบวัตถุ ข้อความ และจุดรบกวนความละเอียดเต็ม']
  ),
  pl: nativePack(
    ['Znak Wodny i Kolaż', 'Rozmyj Twarze i Tablice', 'Obraz na Tekst OCR', 'Obraz na Wektor SVG', 'Powiększ Obraz 2×/4×', 'Magiczna Gumka Zdjęć'],
    ['Seryjne znaki wodne, ramki macOS i kolaże', 'Nieodwracalna pikselizacja, rozmycie i EXIF', 'OCR offline 7 języków, ramki słów i paragony', 'Wektoryzacja Bézier SVG, minifier i TSX', 'Super-rozdzielczość 2×/4×, odszumianie 300 DPI', 'Usuwaj obiekty, tekst i skazy w pełnym HD']
  ),
  nl: nativePack(
    ['Watermerk & Collage', 'Gezichten Vervagen', 'Afbeelding naar Tekst', 'Afbeelding naar SVG', 'Afbeelding Vergroten 2×/4×', 'Magische Gum Foto'],
    ['Batch-watermerken, macOS-kaders & fotocollages', 'Onomkeerbaar pixelen, blur & EXIF wissen', 'Offline OCR in 7 talen, woordkaders & bonnen', 'Bézier SVG-vectorisatie, minifier & React TSX', '2×/4× super-resolutie, ruisonderdrukking 300 DPI', 'Verwijder objecten, tekst & vlekken lokaal HD']
  ),
  ms: nativePack(
    ['Tera Air & Kolaj Imej', 'Kabur Wajah & Sensor', 'Imej ke Teks OCR', 'Imej ke Vektor SVG', 'Besarkan Imej 2×/4×', 'Pemadam Ajaib Foto'],
    ['Tera air kelompok, bingkai macOS & kolaj foto', 'Piksel kekal, kabur wajah & padam EXIF automatik', 'OCR luar talian 7 bahasa, kotak kata & resit', 'Vektorisasi SVG Bézier, pengoptimum & TSX', 'Super-resolusi 2×/4×, nyahhingar & 300 DPI', 'Buang objek, teks & cela dalam resolusi asal']
  ),
  uk: nativePack(
    ['Водяний знак і колаж', 'Розмити обличчя й номери', 'Фото в текст OCR', 'Фото у SVG вектор', 'Збільшити фото 2×/4×', 'Чарівна гумка фото'],
    ['Пакетні водяні знаки, рамки macOS і колажі', 'Незворотна пікселізація, розмиття та EXIF', 'Офлайн OCR 7 мовами, рамки слів і чеки', 'Векторизація Безьє у SVG, мініфікація і TSX', 'Тайлове 2×/4× збільшення, шумодав і 300 DPI', 'Видаляйте об’єкти, текст і дефекти в HD']
  ),
  fa: nativePack(
    ['واترمارک و کلاژ عکس', 'تار کردن چهره و پلاک', 'تبدیل عکس به متن OCR', 'تبدیل عکس به SVG وکتور', 'بزرگ‌نمایی عکس 2×/4×', 'پاک‌کن جادویی عکس'],
    ['واترمارک دسته‌ای، قاب اسکرین‌شات و کلاژ', 'پیکسلی‌سازی دائمی، تارکردن و حذف EXIF', 'تشخیص متن آفلاین ۷ زبان و اسکن رسید', 'برداری‌سازی SVG بزیه، فشرده‌ساز و TSX', 'افزایش کیفیت 2×/4×، حذف نویز و 300 DPI', 'حذف اشیا، متن و لکه‌ها با کیفیت اصلی']
  ),
  ur: nativePack(
    ['تصویر واٹر مارک اور کولاج', 'چہرہ بلر اور فوٹو سنسر', 'تصویر سے متن OCR', 'تصویر سے SVG ویکٹر', 'تصویر بڑا کریں 2×/4×', 'میجک ایریزر تصویر'],
    ['بیچ واٹر مارک، macOS فریم اور فوٹو کولاج', 'مستقل پکسلیٹ، بلر اور خودکار EXIF صفائی', '7 آف لائن زبانوں میں لوکل OCR اور رسید', 'بیزیئر SVG ویکٹرائزر، منیفائر اور TSX', '2×/4× سپر ریزولوشن، ڈینوائز اور 300 DPI', 'تصویر سے اشیا، متن اور داغ اصل HD میں مٹائیں']
  ),
  ta: nativePack(
    ['படம் வாட்டர்மார்க் & கொலாஜ்', 'முகம் பிளர் & சென்சார்', 'படத்திலிருந்து உரை OCR', 'படம் முதல் SVG வெக்டர்', 'படம் பெரிதாக்கு 2×/4×', 'மேஜிக் அழிப்பான் படம்'],
    ['தொகுப்பு வாட்டர்மார்க், பிரேம் & புகைப்பட கொலாஜ்', 'நிரந்தர பிக்சலேட், பிளர் & EXIF நீக்கம்', '7 ஆஃப்லைன் மொழிகள் OCR & ரசீது பிரித்தெடுப்பு', 'பெசியர் SVG வெக்டர், சுருக்கி & React TSX', '2×/4× சூப்பர்-ரெசல்யூஷன், டீநாய்ஸ் & 300 DPI', 'படத்தில் உள்ள பொருள், உரை, கறைகளை HD-ல் அழிக்கவும்']
  ),
  te: nativePack(
    ['ఫోటో వాటర్‌మార్క్ & కొలాజ్', 'ముఖం బ్లర్ & సెన్సార్', 'చిత్రం నుండి టెక్స్ట్ OCR', 'చిత్రం నుండి SVG వెక్టర్', 'చిత్రం అప్‌స్కేల్ 2×/4×', 'మ్యాజిక్ ఎరేజర్ ఫోటో'],
    ['బ్యాచ్ వాటర్‌మార్క్, macOS ఫ్రేమ్ & ఫోటో కొలాజ్', 'శాశ్వత పిక్సెలేట్, బ్లర్ & ఆటో EXIF తొలగింపు', '7 ఆఫ్‌లైన్ భాషల OCR & రసీదు టెక్స్ట్ స్కాన్', 'బెజియర్ SVG వెక్టరైజర్, ఆప్టిమైజర్ & TSX', '2×/4× సూపర్-రిజల్యూషన్, డీనాయిస్ & 300 DPI', 'ఫోటో నుండి వస్తువులు, టెక్స్ట్ HDలో తొలగించండి']
  ),
  mr: nativePack(
    ['फोटो वॉटरमार्क आणि कोलाज', 'चेहरा ब्लर आणि सेन्सर', 'चित्रातून मजकूर OCR', 'चित्रातून SVG वेक्टर', 'चित्र मोठे करा 2×/4×', 'मॅजिक इरेझर फोटो'],
    ['बॅच वॉटरमार्क, macOS फ्रेम आणि फोटो कोलाज', 'कायमचे पिक्सेलेट, ब्लर आणि ऑटो EXIF काढणे', '7 ऑफलाइन भाषांत लोकल OCR व पावती स्कॅन', 'बेझियर SVG वेक्टर, ऑप्टिमायझर आणि TSX', '2×/4× सुपर-रिझोल्यूशन, डीनॉइज आणि 300 DPI', 'फोटोमधील वस्तू, मजकूर व डाग मूळ HD मध्ये हटवा']
  ),
  gu: nativePack(
    ['ફોટો વોટરમાર્ક અને કોલાજ', 'ચહેરો બ્લર અને સેન્સર', 'ચિત્રમાંથી ટેક્સ્ટ OCR', 'ચિત્રમાંથી SVG વેક્ટર', 'ચિત્ર મોટું કરો 2×/4×', 'મેજિક ઇરેઝર ફોટો'],
    ['બેચ વોટરમાર્ક, macOS ફ્રેમ અને ફોટો કોલાજ', 'કાયમી પિક્સેલેટ, બ્લર અને ઓટો EXIF સફાઈ', '7 ઓફલાઇન ભાષાઓમાં OCR અને રસીદ સ્કેન', 'બેઝિયર SVG વેક્ટર, મિનિફાયર અને TSX', '2×/4× સુપર-રિઝોલ્યુશન, ડીનોઇઝ અને 300 DPI', 'ફોટામાંથી વસ્તુઓ, લખાણ અને ડાઘ HDમાં દૂર કરો']
  ),
  fil: nativePack(
    ['Watermark at Collage Larawan', 'Palabuin Mukha at Sensor', 'Larawan sa Teksto OCR', 'Larawan sa SVG Vector', 'Palakihin Larawan 2×/4×', 'Magic Eraser ng Larawan'],
    ['Batch watermark, macOS screenshot frame at collage', 'Permanenteng pixelate, blur at auto EXIF burahin', '7-wika offline OCR, kahon ng salita at resibo', 'Bézier SVG tracer, optimizer at React TSX', '2×/4× super-resolution, denoise at 300 DPI', 'Alisin ang bagay, teksto at mantsa sa buong HD']
  ),
  he: nativePack(
    ['סימן מים וקולאז׳ תמונות', 'טשטוש פנים ולוחיות', 'תמונה לטקסט OCR', 'תמונה ל-SVG וקטורי', 'הגדלת תמונה 2×/4×', 'מחק קסם לתמונות'],
    ['סימני מים באצווה, מסגרות macOS וקולאז׳', 'פיקסול בלתי הפיך, טשטוש וניקוי EXIF אוטומטי', 'OCR מקומי ב-7 שפות, מסגרות מילים וקבלות', 'וקטוריזציית Bézier ל-SVG, כיווץ ו-React TSX', 'הגדלת 2×/4× באריחים, הפחתת רעש ו-300 DPI', 'מחיקת עצמים, טקסט ופגמים ברזולוציה מלאה']
  ),
  cs: nativePack(
    ['Vodoznak a Koláž Fotek', 'Rozmazat Obličeje a SPZ', 'Obrázek na Text OCR', 'Obrázek na SVG Vektor', 'Zvětšit Obrázek 2×/4×', 'Kouzelná Guma Fotek'],
    ['Dávkové vodoznaky, rámy macOS a fotokoláže', 'Nevratná pixelizace, rozmazání a mazání EXIF', 'Offline OCR v 7 jazycích, rámečky slov a účtenky', 'Bézier vektorizace SVG, minifikace a React TSX', '2×/4× super-rozlišení, odšumění a 300 DPI', 'Odstraňte objekty, text a vady lokálně v HD']
  ),
  ro: nativePack(
    ['Filigran și Colaj Foto', 'Blurează Fețe și Numere', 'Imagine în Text OCR', 'Imagine în SVG Vector', 'Mărește Imaginea 2×/4×', 'Radieră Magică Foto'],
    ['Filigrane în lot, rame macOS și colaje foto', 'Pixelare ireversibilă, blur și ștergere EXIF', 'OCR offline 7 limbi, casete cuvinte și bonuri', 'Vectorizare Bézier SVG, minifier și React TSX', 'Super-rezoluție 2×/4×, reducere zgomot 300 DPI', 'Șterge obiecte, text și imperfecțiuni în HD']
  ),
  sv: nativePack(
    ['Vattenstämpel & Kollage', 'Sudda Ansikten & Skyltar', 'Bild till Text OCR', 'Bild till SVG Vektor', 'Förstora Bild 2×/4×', 'Magiskt Suddgummi Foto'],
    ['Batch-vattenstämplar, macOS-ramar & fotokollage', 'Oåterkallelig pixelering, oskärpa & EXIF-rensning', 'Offline-OCR på 7 språk, ordrutor & kvitton', 'Bézier SVG-vektorisering, minifier & React TSX', '2×/4× superupplösning, brusreducering & 300 DPI', 'Ta bort objekt, text & fläckar i full HD lokalt']
  ),
  hu: nativePack(
    ['Vízjel és Fotókollázs', 'Arcok és Rendszám Elmosás', 'Kép Szöveggé OCR', 'Képből SVG Vektor', 'Kép Nagyítás 2×/4×', 'Varázsradír Fotókhoz'],
    ['Kötegelt vízjel, macOS keret és fotókollázs', 'Visszafordíthatatlan pixelezés, elmosás és EXIF', 'Offline OCR 7 nyelven, szókeretek és blokkok', 'Bézier SVG vektorizálás, optimalizálás és TSX', '2×/4× szuperfelbontás, zajszűrés és 300 DPI', 'Tárgyak, szöveg és hibák törlése teljes HD-ben']
  ),
  el: nativePack(
    ['Υδατογράφημα & Κολάζ', 'Θόλωμα Προσώπων & Πινακίδων', 'Εικόνα σε Κείμενο OCR', 'Εικόνα σε SVG Διάνυσμα', 'Μεγέθυνση Εικόνας 2×/4×', 'Μαγική Γόμα Φωτογραφιών'],
    ['Μαζικά υδατογραφήματα, πλαίσια macOS & κολάζ', 'Μόνιμο pixelate, θόλωμα & αφαίρεση EXIF', 'Τοπικό OCR 7 γλωσσών, πλαίσια λέξεων & αποδείξεις', 'Διανυσματοποίηση Bézier SVG, συμπίεση & TSX', 'Υπερανάλυση 2×/4×, αποθορυβοποίηση & 300 DPI', 'Αφαιρέστε αντικείμενα, κείμενο & ψεγάδια σε HD']
  ),
  ml: nativePack(
    ['ചിത്രം വാട്ടർമാർക്കും കൊളാഷും', 'മുഖം ബ്ലർ & സെൻസർ', 'ചിത്രത്തിൽ നിന്ന് ടെക്സ്റ്റ്', 'ചിത്രം SVG വെക്റ്റർ', 'ചിത്രം വലുതാക്കുക 2×/4×', 'മാജിക് ഇറേസർ ഫോട്ടോ'],
    ['ബാച്ച് വാട്ടർമാർക്ക്, macOS ഫ്രെയിം & കൊളാഷ്', 'സ്ഥിരമായ പിക്സലേറ്റ്, ബ്ലർ & EXIF നീക്കം', '7 ഓഫ്‌ലൈൻ ഭാഷകൾ OCR & രസീത് സ്കാൻ', 'ബെസിയർ SVG വെക്റ്റർ, മിനിഫയർ & TSX', '2×/4× സൂപ്പർ റെസല്യൂഷൻ, ഡീനോയിസ് & 300 DPI', 'ഫോട്ടോയിലെ വസ്തുക്കളും പാടുകളും HD-യിൽ മായ്ക്കുക']
  ),
  kn: nativePack(
    ['ಚಿತ್ರ ವಾಟರ್‌ಮಾರ್ಕ್ & ಕೊಲಾಜ್', 'ಮುಖ ಬ್ಲರ್ & ಸೆನ್ಸಾರ್', 'ಚಿತ್ರದಿಂದ ಪಠ್ಯ OCR', 'ಚಿತ್ರದಿಂದ SVG ವೆಕ್ಟರ್', 'ಚಿತ್ರ ದೊಡ್ಡದು ಮಾಡಿ 2×/4×', 'ಮ್ಯಾಜಿಕ್ ಎರೇಸರ್ ಫೋಟೋ'],
    ['ಬ್ಯಾಚ್ ವಾಟರ್‌ಮಾರ್ಕ್, macOS ಫ್ರೇಮ್ & ಕೊಲಾಜ್', 'ಶಾಶ್ವತ ಪಿಕ್ಸಲೇಟ್, ಬ್ಲರ್ & ಸ್ವಯಂ EXIF ಅಳಿಸಿ', '7 ಆಫ್‌ಲೈನ್ ಭಾಷೆಗಳ OCR & ರಶೀದಿ ಸ್ಕ್ಯಾನ್', 'ಬೆಜಿಯರ್ SVG ವೆಕ್ಟರ್, ಆಪ್ಟಿಮೈಸರ್ & TSX', '2×/4× ಸೂಪರ್-ರೆಸಲ್ಯೂಶನ್, ಡೀನಾಯ್ಸ್ & 300 DPI', 'ಫೋಟೋದಿಂದ ವಸ್ತುಗಳು, ಪಠ್ಯ & ಕಲೆ HDನಲ್ಲಿ ತೆಗೆಯಿರಿ']
  ),
  pa: nativePack(
    ['ਫੋਟੋ ਵਾਟਰਮਾਰਕ ਤੇ ਕੋਲਾਜ', 'ਚਿਹਰਾ ਬਲਰ ਤੇ ਸੈਂਸਰ', 'ਤਸਵੀਰ ਤੋਂ ਟੈਕਸਟ OCR', 'ਤਸਵੀਰ ਤੋਂ SVG ਵੈਕਟਰ', 'ਤਸਵੀਰ ਵੱਡੀ ਕਰੋ 2×/4×', 'ਮੈਜਿਕ ਇਰੇਜ਼ਰ ਫੋਟੋ'],
    ['ਬੈਚ ਵਾਟਰਮਾਰਕ, macOS ਫਰੇਮ ਤੇ ਫੋਟੋ ਕੋਲਾਜ', 'ਪੱਕਾ ਪਿਕਸਲੇਟ, ਬਲਰ ਤੇ ਆਟੋ EXIF ਸਫ਼ਾਈ', '7 ਆਫ਼ਲਾਈਨ ਭਾਸ਼ਾਵਾਂ ਵਿੱਚ OCR ਤੇ ਰਸੀਦ ਸਕੈਨ', 'ਬੇਜ਼ੀਅਰ SVG ਟ੍ਰੇਸਿੰਗ, ਮਿਨੀਫ਼ਾਇਰ ਤੇ TSX', '2×/4× ਸੁਪਰ-ਰੈਜ਼ੋਲਿਊਸ਼ਨ, ਡੀਨੋਇਜ਼ ਤੇ 300 DPI', 'ਫੋਟੋ ਵਿੱਚੋਂ ਚੀਜ਼ਾਂ, ਲਿਖਤ ਤੇ ਦਾਗ HD ਵਿੱਚ ਮਿਟਾਓ']
  ),
  da: nativePack(
    ['Vandmærke & Fotocollage', 'Slør Ansigter & Plader', 'Billede til Tekst OCR', 'Billede til SVG Vektor', 'Forstør Billede 2×/4×', 'Magisk Viskelæder Foto'],
    ['Batch-vandmærker, macOS-rammer & collager', 'Uigenkaldelig pixelering, sløring & EXIF-sletning', 'Offline OCR på 7 sprog, ordbokse & kvitteringer', 'Bézier SVG-vektorisering, minifier & React TSX', '2×/4× superopløsning, støjreduktion & 300 DPI', 'Fjern objekter, tekst & pletter lokalt i HD']
  ),
  fi: nativePack(
    ['Vesileima ja Kuvakollaasi', 'Sumenna Kasvot ja Kilvet', 'Kuva Tekstiksi OCR', 'Kuva SVG-vektoriksi', 'Suurenna Kuva 2×/4×', 'Kuvan Taikapyyhekumi'],
    ['Erävesileimat, macOS-kehykset ja kollaasit', 'Pysyvä pikselöinti, sumennus ja EXIF-poisto', 'Offline OCR 7 kielellä, sanakehykset ja kuitit', 'Bézier SVG-vektorointi, pienennys ja TSX', '2×/4× supertarkkuus, kohinanpoisto ja 300 DPI', 'Poista kohteet, teksti ja virheet täydessä HD:ssä']
  ),
  nb: nativePack(
    ['Vannmerke og Fotokollasj', 'Slør Ansikter og Skilt', 'Bilde til Tekst OCR', 'Bilde til SVG Vektor', 'Forstørr Bilde 2×/4×', 'Magisk Viskelær Foto'],
    ['Batch-vannmerker, macOS-rammer og kollasjer', 'Irreversibel pikselering, sløring og EXIF-slett', 'Offline OCR på 7 språk, ordbokser og kvitteringer', 'Bézier SVG-vektorisering, minifier og React TSX', '2×/4× superoppløsning, støyfjerning og 300 DPI', 'Fjern objekter, tekst og flekker lokalt i HD']
  ),
  sk: nativePack(
    ['Vodoznak a Koláž Fotiek', 'Rozmazať Tváre a ŠPZ', 'Obrázok na Text OCR', 'Obrázok na SVG Vektor', 'Zväčšiť Obrázok 2×/4×', 'Čarovná Guma Fotiek'],
    ['Dávkové vodoznaky, rámy macOS a fotokoláže', 'Nevratná pixelizácia, rozmazanie a mazanie EXIF', 'Offline OCR v 7 jazykoch, rámčeky slov a bločky', 'Bézier vektorizácia SVG, minifikácia a React TSX', '2×/4× super-rozlíšenie, odšumenie a 300 DPI', 'Odstráňte objekty, text a chyby lokálne v HD']
  ),
  bg: nativePack(
    ['Воден знак и колаж', 'Замазване на лица и номера', 'Снимка в текст OCR', 'Снимка в SVG вектор', 'Увеличаване 2×/4×', 'Магическа гума за снимки'],
    ['Пакетни водни знаци, рамки macOS и колажи', 'Необратима пикселизация, размазване и EXIF', 'Офлайн OCR на 7 езика, рамки и бележки', 'Векторизация Безие в SVG, минификация и TSX', '2×/4× супер-резолюция, шумоподтискане 300 DPI', 'Премахвайте обекти, текст и дефекти в HD']
  ),
  hr: nativePack(
    ['Vodeni Žig i Kolaž', 'Zamuti Lica i Tablice', 'Slika u Tekst OCR', 'Slika u SVG Vektor', 'Povećaj Sliku 2×/4×', 'Čarobna Gumica Slika'],
    ['Skupni vodeni žigovi, macOS okviri i kolaži', 'Nepovratna pikselizacija, zamućenje i EXIF', 'Izvanmrežni OCR 7 jezika, okviri riječi i računi', 'Bézier SVG vektorizacija, minifier i React TSX', '2×/4× super-rezolucija, uklanjanje šuma 300 DPI', 'Uklonite objekte, tekst i mrlje u punom HD-u']
  ),
  sr: nativePack(
    ['Водени жиг и колаж', 'Замути лица и таблице', 'Слика у текст OCR', 'Слика у SVG вектор', 'Увећај слику 2×/4×', 'Чаробна гумица слика'],
    ['Групни водени жигови, macOS оквири и колажи', 'Неповратна пикселизација, замућење и EXIF', 'Офлајн OCR на 7 језика, оквири речи и рачуни', 'Безије SVG векторизација, минификација и TSX', '2×/4× супер-резолуција, уклањање шума 300 DPI', 'Уклоните објекте, текст и мрље у пуном HD-у']
  ),
  ca: nativePack(
    ['Marca d’Aigua i Collage', 'Difuminar Cares i Plaques', 'Imatge a Text OCR', 'Imatge a SVG Vector', 'Ampliar Imatge 2×/4×', 'Goma Màgica de Fotos'],
    ['Marques d’aigua en lot, marcs macOS i collages', 'Pixelació irreversible, desenfocament i EXIF', 'OCR fora de línia 7 idiomes, caixes i rebuts', 'Vectoritzador Bézier SVG, minificador i TSX', 'Super-resolució 2×/4× per tessel·les i 300 DPI', 'Esborra objectes, text i taques en HD local']
  ),
  sw: nativePack(
    ['Alama ya Maji na Kolaji', 'Ficha Nyuso na Namba', 'Picha hadi Maandishi OCR', 'Picha hadi SVG Vekta', 'Kuza Picha 2×/4×', 'Kifutio cha Picha HD'],
    ['Alama za maji kwa wingi, fremu macOS na kolaji', 'Ukungu wa kudumu, pikseli na kufuta EXIF', 'OCR bila mtandao lugha 7, visanduku na risiti', 'Uchoraji wa SVG Bézier, kubana na React TSX', 'Ukuzaji 2×/4× wazi, kuondoa chenga na 300 DPI', 'Ondoa vitu, maandishi na madoa kwa ubora kamili']
  ),
  ne: nativePack(
    ['फोटो वाटरमार्क र कोलाज', 'अनुहार ब्लर र सेन्सर', 'तस्बिरबाट टेक्स्ट OCR', 'तस्बिरबाट SVG भेक्टर', 'तस्बिर ठूलो पार्नुहोस् 2×/4×', 'म्याजिक इरेजर तस्बिर'],
    ['ब्याच वाटरमार्क, macOS फ्रेम र फोटो कोलाज', 'स्थायी पिक्सेलेट, ब्लर र स्वचालित EXIF सफाइ', '७ अफलाइन भाषामा OCR र बिल/रसिद स्क्यान', 'बेजियर SVG भेक्टर, अप्टिमाइजर र React TSX', '2×/4× सुपर-रिजोलुसन, डिनोइज र 300 DPI', 'फोटोबाट अनावश्यक वस्तु र दाग HD मा मेटाउनुहोस्']
  ),
  uz: nativePack(
    ['Suv Belgisi va Kollaj', 'Yuzlarni Xiralashtirish', 'Rasmdan Matn OCR', 'Rasmdan SVG Vektor', 'Rasmni Kattalashtirish 2×/4×', 'Sehrli O‘chirgich Rasm'],
    ['Ommaviy suv belgilari, macOS ramka va kollaj', 'Qaytarilmas piksellash, xiralash va EXIF tozalash', '7 tilda oflayn OCR, so‘z ramkalari va cheklar', 'Bézier SVG vektorizatsiya, minifier va TSX', '2×/4× super-sifat, shovqin tozalash va 300 DPI', 'Rasmdan obyekt, matn va dog‘larni HD o‘chiring']
  ),
  az: nativePack(
    ['Su Nişanı və Kolaj', 'Üzləri Bulanlaşdır', 'Şəkildən Mətn OCR', 'Şəkildən SVG Vektor', 'Şəkli Böyüt 2×/4×', 'Sehrli Pozan Foto'],
    ['Toplu su nişanı, macOS çərçivəsi və kolaj', 'Geri qaytarılmaz pikselləmə, bulanıqlıq və EXIF', '7 dildə oflayn OCR, söz çərçivələri və qəbzlər', 'Bézier SVG vektorlaşdırma, optimallaşdırma və TSX', '2×/4× super-keyfiyyət, səs-küy azaldıcı və 300 DPI', 'Fotodan obyekt, mətn və ləkələri HD silin']
  ),
  kk: nativePack(
    ['Су белгісі және коллаж', 'Беттерді бұлдырлату', 'Суреттен мәтін OCR', 'Суреттен SVG вектор', 'Суретті үлкейту 2×/4×', 'Сиқырлы өшіргіш фото'],
    ['Топтық су белгілері, macOS жақтауы және коллаж', 'Қайтарымсыз пиксельдеу, бұлдырлату және EXIF', '7 тілде офлайн OCR, сөз жақтаулары және чектер', 'Безье SVG векторлау, оңтайландыру және TSX', '2×/4× супер-сапа, шуыл жою және 300 DPI', 'Фотодан нысан, мәтін мен дақтарды HD өшіріңіз']
  ),
  lt: nativePack(
    ['Vandens Ženklas ir Kolažas', 'Sulieti Veidus ir Numerius', 'Nuotrauka į Tekstą OCR', 'Nuotrauka į SVG Vektorių', 'Padidinti Nuotrauką 2×/4×', 'Stebuklingas Trintukas'],
    ['Masiniai vandens ženklai, macOS rėmeliai ir kolažai', 'Negrįžtamas pikseliavimas, suliejimas ir EXIF', '7 kalbų vietinis OCR, žodžių rėmeliai ir kvitai', 'Bézier SVG vektorizavimas, optimizavimas ir TSX', '2×/4× super raiška, triukšmo mažinimas 300 DPI', 'Pašalinkite objektus, tekstą ir dėmes HD raiška']
  ),
  sl: nativePack(
    ['Vodni Žig in Kolaž', 'Zamegli Obraze in Tablice', 'Slika v Besedilo OCR', 'Slika v SVG Vektor', 'Povečaj Sliko 2×/4×', 'Čarobna Radirka Slik'],
    ['Paketni vodni žigi, okvirji macOS in kolaži', 'Nepovratno pikseliranje, zameglitev in EXIF', 'OCR brez povezave 7 jezikov, okvirji in računi', 'Bézier vektorizacija SVG, minifikacija in TSX', '2×/4× super ločljivost, odstranjevanje šuma 300 DPI', 'Odstranite predmete, besedilo in madeže v HD']
  ),
  ka: nativePack(
    ['წყლის ნიშანი და კოლაჟი', 'სახეების დაბუნდოვნება', 'სურათიდან ტექსტი OCR', 'სურათი SVG ვექტორად', 'სურათის გადიდება 2×/4×', 'ჯადოსნური საშლელი ფოტო'],
    ['ჯგუფური წყლის ნიშნები, macOS ჩარჩო და კოლაჟი', 'შეუქცევადი პიქსელიზაცია, ბლური და EXIF წაშლა', 'ოფლაინ OCR 7 ენაზე, სიტყვების ჩარჩო და ქვითარი', 'ბეზიეს SVG ვექტორიზაცია, ოპტიმიზაცია და TSX', '2×/4× სუპერ-გადიდება, ხმაურის შემცირება 300 DPI', 'წაშალეთ ობიექტები, ტექსტი და ლაქები HD-ში']
  ),
  lv: nativePack(
    ['Ūdenszīme un Kolāža', 'Aizmiglot Sejas un Numurus', 'Attēls uz Tekstu OCR', 'Attēls uz SVG Vektoru', 'Palielināt Attēlu 2×/4×', 'Maģiskā Dzēšgumija Foto'],
    ['Sērijas ūdenszīmes, macOS rāmji un fotokolāžas', 'Neatgriezeniska pikselēšana, aizmiglošana un EXIF', 'Bezsaistes OCR 7 valodās, vārdu rāmji un čeki', 'Bézier SVG vektorizācija, optimizācija un TSX', '2×/4× superizšķirtspēja, trokšņu mazināšana 300 DPI', 'Noņemiet objektus, tekstu un defektus pilnā HD']
  ),
  et: nativePack(
    ['Vesimärk ja Kollaaž', 'Ähmasta Näod ja Numbrid', 'Pilt Tekstiks OCR', 'Pilt SVG-vektoriks', 'Suurenda Pilti 2×/4×', 'Maagiline Kustutaja Foto'],
    ['Hulgivesimärgid, macOS ekraaniraamid ja kollaažid', 'Pöördumatu pikseliseerimine, hägu ja EXIF puhastus', 'Võrguühenduseta OCR 7 keeles, sõnakastid ja tšekid', 'Bézier SVG-vektoriseerimine, optimeerija ja TSX', '2×/4× supereraldusvõime, müravähendus ja 300 DPI', 'Eemalda objektid, tekst ja plekid täis-HD-s']
  ),
};
