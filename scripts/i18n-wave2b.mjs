/**
 * Wave 2B native i18n slugs and tool copy across all 56 supported locales
 * for 7 Video & Core Audio studios + 2 hubs (video-tools, audio-tools):
 *   video-compress, video-convert, video-trim-merge, video-to-gif,
 *   video-to-audio, screen-recorder, audio-convert-trim
 */

export const WAVE2B_EN_SLUGS = [
  'compress-video',
  'convert-video',
  'trim-video',
  'video-to-gif',
  'video-to-mp3',
  'screen-recorder',
  'convert-audio',
];

export const WAVE2B_HUB_SLUGS = ['video-tools', 'audio-tools'];

export const WAVE2B_TOOL_IDS = [
  'video-compress',
  'video-convert',
  'video-trim-merge',
  'video-to-gif',
  'video-to-audio',
  'screen-recorder',
  'audio-convert-trim',
];

// [compress-video, convert-video, trim-video, video-to-gif, video-to-mp3, screen-recorder, convert-audio, video-tools, audio-tools]
const SLUG_ROWS = {
  zh: ['yasuo-shipin', 'zhuanhuan-shipin', 'jianji-shipin', 'shipin-zhuan-gif', 'shipin-tiqu-yinpin', 'zaixian-luping', 'yinpin-jianji', 'shipin-gongju', 'yinpin-gongju'],
  es: ['comprimir-video', 'convertir-video', 'recortar-video', 'video-a-gif', 'video-a-audio', 'grabador-pantalla', 'recortar-audio', 'herramientas-video', 'herramientas-audio'],
  ar: ['daght-video', 'tahwil-video', 'qass-video', 'video-ila-gif', 'istikhraj-sawt', 'musajjil-shasha', 'tahwil-sawt', 'adawat-video', 'adawat-sawt'],
  id: ['kompres-video', 'konversi-video', 'potong-video', 'video-ke-gif', 'video-ke-audio', 'rekam-layar', 'edit-audio', 'alat-video', 'alat-audio'],
  pt: ['comprimir-video-pt', 'converter-video', 'cortar-video', 'video-para-gif', 'video-para-audio', 'gravador-tela', 'editar-audio', 'ferramentas-video', 'ferramentas-audio'],
  fr: ['compresser-video', 'convertir-video', 'couper-video', 'video-en-gif', 'extraire-audio-video', 'enregistreur-ecran', 'editer-audio', 'outils-video', 'outils-audio'],
  ja: ['doga-asshuku', 'doga-henkan', 'doga-torimingu', 'doga-gif-henkan', 'doga-onsei-chushutsu', 'gamen-rokuga', 'onsei-henshu', 'doga-tsuru', 'onsei-tsuru'],
  ru: ['szhat-video', 'konvertirovat-video', 'obrezat-video', 'video-v-gif', 'izvlech-audio', 'zapis-ekrana', 'obrezat-audio', 'instrumenty-video', 'instrumenty-audio'],
  de: ['video-komprimieren', 'video-konvertieren', 'video-schneiden', 'video-zu-gif', 'audio-aus-video', 'bildschirm-aufnehmen', 'audio-schneiden', 'video-tools-de', 'audio-tools-de'],
  hi: ['video-compress-hindi', 'video-badlen', 'video-katna', 'video-se-gif', 'video-se-audio', 'screen-record-hindi', 'audio-katna', 'video-tools-hindi', 'audio-tools-hindi'],
  ko: ['bidio-apchuk', 'bidio-byeonhwan', 'bidio-jareugi', 'bidio-gif-byeonhwan', 'bidio-odio-chuchul', 'hwamyeon-nokhwa', 'odio-pyeonjip', 'bidio-dogu', 'odio-dogu'],
  it: ['comprimi-video', 'converti-video', 'taglia-video', 'video-in-gif', 'estrai-audio-video', 'registra-schermo', 'taglia-audio', 'strumenti-video', 'strumenti-audio'],
  tr: ['video-sikistir', 'video-donustur', 'video-kirp', 'video-gif-yap', 'videodan-ses-al', 'ekran-kaydedici', 'ses-kirpma', 'video-araclari', 'ses-araclari'],
  vi: ['nen-video', 'chuyen-doi-video', 'cat-video', 'video-sang-gif', 'tach-am-thanh-video', 'quay-man-hinh', 'cat-am-thanh', 'cong-cu-video', 'cong-cu-am-thanh'],
  bn: ['bhidio-kompres', 'bhidio-rupantor', 'bhidio-kata', 'bhidio-theke-gif', 'bhidio-theke-odio', 'skrin-rekordar', 'odio-kata', 'bhidio-tuls', 'odio-tuls'],
  th: ['bip-at-widi-o', 'plaeng-widi-o', 'tat-widi-o', 'widi-o-pen-gif', 'yaek-siang-widi-o', 'banthuek-najo', 'tat-siang', 'khrueang-mue-widi-o', 'khrueang-mue-siang'],
  pl: ['kompresuj-wideo', 'konwertuj-wideo', 'przytnij-wideo', 'wideo-do-gif', 'wyodrebnij-audio', 'nagrywanie-ekranu', 'przytnij-audio', 'narzedzia-wideo', 'narzedzia-audio'],
  nl: ['video-comprimeren', 'video-converteren', 'video-knippen', 'video-naar-gif', 'audio-uit-video', 'scherm-opnemen', 'audio-knippen', 'video-hulpmiddelen', 'audio-hulpmiddelen'],
  'zh-tw': ['yasuo-yingpian', 'zhuanhuan-yingpian', 'jianji-yingpian', 'yingpian-zhuan-gif', 'yingpian-chiqu-yinxun', 'pingmu-luying', 'yinxun-jianji', 'yingpian-gongju', 'yinxun-gongju'],
  ms: ['mampat-video', 'tukar-video', 'potong-video-ms', 'video-ke-gif-ms', 'ekstrak-audio-video', 'perakam-skrin', 'potong-audio', 'alat-video-ms', 'alat-audio-ms'],
  uk: ['stysnuty-video', 'konvertuvaty-video', 'obrizaty-video', 'video-u-gif', 'vytyahty-audio', 'zapys-ekranu', 'obrizaty-audio', 'instrumenty-video-uk', 'instrumenty-audio-uk'],
  fa: ['feshorde-video', 'tabdil-video', 'boresh-video', 'video-be-gif', 'estekhraj-seda', 'zabt-safhe', 'boresh-seda', 'abzar-video', 'abzar-seda'],
  ur: ['video-compress-ur', 'video-convert-ur', 'video-trim-ur', 'video-to-gif-ur', 'video-to-audio-ur', 'screen-recorder-ur', 'audio-trim-ur', 'video-tools-ur', 'audio-tools-ur'],
  ta: ['kanoli-surukku', 'kanoli-maatru', 'kanoli-vettu', 'kanoli-gif', 'kanoli-oli-piri', 'thirai-pathivu', 'oli-vettu', 'kanoli-karuvigal', 'oli-karuvigal'],
  te: ['vidiyo-kompres', 'vidiyo-marpu', 'vidiyo-kat', 'vidiyo-gif', 'vidiyo-adiyo', 'skrin-rikardar', 'adiyo-kat', 'vidiyo-sadhanalu', 'adiyo-sadhanalu'],
  mr: ['video-kompres-mr', 'video-rupantar', 'video-kapne', 'video-te-gif', 'video-te-audio', 'skrin-rekordar-mr', 'audio-kapne', 'video-sadhane', 'audio-sadhane'],
  gu: ['video-kompres-gu', 'video-rupantar-gu', 'video-kapo', 'video-thi-gif', 'video-thi-audio', 'skrin-rekord-gu', 'audio-kapo', 'video-sadhano', 'audio-sadhano'],
  fil: ['i-compress-video', 'i-convert-video', 'gupitin-video', 'video-sa-gif', 'kunin-audio-video', 'recorder-ng-screen', 'gupitin-audio', 'mga-tool-video', 'mga-tool-audio'],
  he: ['dhisat-video', 'hamarat-video', 'hituch-video', 'video-le-gif', 'hilutz-audio', 'haklatat-masach', 'hituch-audio', 'klei-video', 'klei-audio'],
  cs: ['komprimovat-video', 'prevod-videa', 'oriznout-video', 'video-na-gif', 'extrahovat-zvuk', 'nahravani-obrazovky', 'oriznout-audio', 'video-nastroje', 'audio-nastroje'],
  ro: ['comprimare-video', 'conversie-video', 'decupare-video', 'video-in-gif-ro', 'extrage-audio', 'inregistrare-ecran', 'decupare-audio', 'unelte-video', 'unelte-audio'],
  sv: ['komprimera-video', 'konvertera-video', 'klipp-video', 'video-till-gif', 'extrahera-ljud', 'skarminspelare', 'klipp-ljud', 'videoverktyg', 'ljudverktyg'],
  hu: ['video-tomorites', 'video-konvertalas', 'video-vagas', 'video-gif-hu', 'hang-kinyeres', 'kepernyofelvetel', 'hang-vagas', 'video-eszkozok', 'hang-eszkozok'],
  el: ['sympiesi-video', 'metatropi-video', 'perikopi-video', 'video-se-gif-el', 'exagogi-ichou', 'egrafi-othonis', 'perikopi-ichou', 'ergaleia-video', 'ergaleia-ichou'],
  ml: ['video-compress-ml', 'video-convert-ml', 'video-trim-ml', 'video-gif-ml', 'video-audio-ml', 'screen-record-ml', 'audio-trim-ml', 'video-tools-ml', 'audio-tools-ml'],
  kn: ['video-sankuchita', 'video-parivartane', 'video-kattarisu', 'video-gif-kn', 'video-dhvani', 'parade-dakhale', 'dhvani-kattarisu', 'video-sadhanagalu', 'dhvani-sadhanagalu'],
  pa: ['video-compress-pa', 'video-convert-pa', 'video-trim-pa', 'video-gif-pa', 'video-audio-pa', 'screen-record-pa', 'audio-trim-pa', 'video-tools-pa', 'audio-tools-pa'],
  da: ['komprimer-video', 'konverter-video', 'klip-video', 'video-til-gif', 'udtraek-lyd', 'skaermoptager', 'klip-lyd', 'videovaerktoejer', 'lydvaerktoejer'],
  fi: ['pakkaa-video', 'muunna-video', 'leikkaa-video', 'video-gif-muunnos', 'irrota-aani', 'nayton-tallennus', 'leikkaa-aani', 'videotyokalut', 'aanityokalut'],
  nb: ['komprimer-video-nb', 'konverter-video-nb', 'trim-video-nb', 'video-til-gif-nb', 'hent-lyd-fra-video', 'skjermopptaker', 'trim-lyd-nb', 'videoverktoy-nb', 'lydverktoy-nb'],
  sk: ['komprimovat-video-sk', 'prevod-videa-sk', 'orezat-video', 'video-na-gif-sk', 'extrahovat-zvuk-sk', 'nahravanie-obrazovky', 'orezat-audio', 'video-nastroje-sk', 'audio-nastroje-sk'],
  bg: ['kompresirane-video', 'konvertirane-video', 'izryazvane-video', 'video-kam-gif', 'izvlichane-audio', 'zapis-ekran', 'izryazvane-audio', 'instrumenti-video-bg', 'instrumenti-audio-bg'],
  hr: ['komprimiraj-video', 'pretvori-video', 'izrezi-video', 'video-u-gif-hr', 'izdvoji-zvuk', 'snimac-zaslona', 'izrezi-zvuk', 'alati-za-video', 'alati-za-zvuk'],
  sr: ['komprimuj-video', 'konvertuj-video', 'iseci-video', 'video-u-gif-sr', 'izvuci-zvuk', 'snimac-ekrana', 'iseci-zvuk', 'alati-video-sr', 'alati-zvuk-sr'],
  ca: ['comprimir-video-ca', 'convertir-video-ca', 'retallar-video', 'video-a-gif-ca', 'extreure-audio', 'gravador-pantalla', 'retallar-audio', 'eines-video', 'eines-audio'],
  sw: ['bana-video', 'badilisha-video', 'kata-video', 'video-hadi-gif', 'toa-sauti-video', 'rekodi-skrini', 'kata-sauti', 'zana-za-video', 'zana-za-sauti'],
  ne: ['video-compress-ne', 'video-convert-ne', 'video-katne', 'video-bata-gif', 'video-bata-audio', 'screen-record-ne', 'audio-katne', 'video-upakaran', 'audio-upakaran'],
  uz: ['video-siqish', 'video-aylantirish', 'video-kesish', 'video-dan-gif', 'videodan-ovoz', 'ekran-yozish', 'audio-kesish', 'video-vositalari', 'audio-vositalari'],
  az: ['video-sixma', 'video-cevirme', 'video-kesme', 'video-gif-az', 'videodan-ses', 'ekran-qeydi', 'ses-kesme', 'video-aletleri', 'ses-aletleri'],
  kk: ['video-sygu', 'video-turlendiru', 'video-kesu', 'video-gif-kk', 'videodan-dybys', 'ekran-zhazu', 'audio-kesu', 'video-kuraldary', 'audio-kuraldary'],
  lt: ['suspausti-vaizda', 'konvertuoti-vaizda', 'apkarpyti-vaizda', 'vaizdas-i-gif', 'istraukti-garsa', 'ekrano-irasymas', 'apkarpyti-garsa', 'vaizdo-irankiai', 'garso-irankiai'],
  sl: ['stisni-video', 'pretvori-video-sl', 'obrezi-video', 'video-v-gif-sl', 'izvleci-zvok', 'snemalnik-zaslona', 'obrezi-zvok', 'orodja-video', 'orodja-zvok'],
  ka: ['video-shekumshva', 'video-konvertacia', 'video-mochra', 'video-gif-ka', 'video-khmis-amogeba', 'ekranis-chawera', 'khmis-mochra', 'video-khelsatsqo', 'audio-khelsatsqo'],
  lv: ['saspiest-video', 'konvertet-video', 'apgriezt-video', 'video-uz-gif', 'izvilkt-audio', 'ekrana-ieraksts', 'apgriezt-audio', 'video-riki', 'audio-riki'],
  et: ['paki-video', 'teisenda-video', 'loika-video', 'video-gif-ks', 'eralda-heli', 'ekraanisalvesti', 'loika-heli', 'videotooriistad', 'helitooriistad'],
};

const ALL_SLUGS = [...WAVE2B_EN_SLUGS, ...WAVE2B_HUB_SLUGS];
export const WAVE2B_LOCALIZED_SLUGS = Object.fromEntries(
  Object.entries(SLUG_ROWS).map(([locale, vals]) => [
    locale,
    Object.fromEntries(ALL_SLUGS.map((enSlug, i) => [enSlug, vals[i]])),
  ])
);

function pack(names, taglines) {
  return Object.fromEntries(
    WAVE2B_TOOL_IDS.map((id, i) => [
      id,
      { name: names[i], tagline: taglines[i], h1: names[i] },
    ])
  );
}

// [video-compress, video-convert, video-trim-merge, video-to-gif, video-to-audio, screen-recorder, audio-convert-trim]
export const WAVE2B_TOOL_COPY = {
  en: pack(
    ['Compress Video (Target MB)', 'Video Converter (MP4 / WebM)', 'Trim Video & Capture Frames', 'Video to GIF Studio', 'Extract Audio from Video', 'Local Screen Recorder', 'Audio Trimmer & WAV Studio'],
    ['Hit exact Discord 10MB, WhatsApp 16MB & Email 25MB limits locally', 'Hardware-accelerated MOV, MP4, WebM & MKV conversion locally', 'Interactive In/Out timeline scrubber & 1-click HD PNG frame capture', 'Pure-TS LZW GIF89a encoder with FPS, width, palette & timeline trim', 'Demux soundtracks locally with waveform trim, -16 LUFS & 16/24-bit WAV', 'Zero-watermark screen, window & tab capture up to 60fps + mic audio', 'Waveform trim, cosine fades, -16/-14 LUFS loudness, speed & 24-bit WAV']
  ),
  zh: pack(
    ['本地视频压缩 (精确 MB)', '视频格式转换 (MP4/WebM)', '视频裁剪与高清截帧', '视频转 GIF 动图工作室', '从视频提取无损音频', '本地无水印录屏工具', '音频裁剪、淡入淡出与 WAV'],
    ['本地自动计算码率，精准满足 Discord 10MB、WhatsApp 16MB 与邮件限制', '硬件加速本地转换 MOV、MP4、WebM 与 MKV，无每日时长限制', '可视化时间轴精确裁剪起止点，一键导出原始分辨率 PNG 帧画面', '纯本地 GIF89a LZW 编码，自定义帧率、宽度与 64/128/256 色板', '本地分离视频音轨，支持波形裁剪、-16 LUFS 响度均衡与 24 位 WAV', '无 5 分钟限制与水印，最高 60fps 录制屏幕、窗口与麦克风音频', '交互式波形裁剪、余弦淡入淡出、-16/-14 LUFS 标准化与变速导出']
  ),
  es: pack(
    ['Comprimir Video a MB Exacto', 'Convertidor de Video MP4/WebM', 'Recortar Video y Capturar PNG', 'Convertir Video a GIF Local', 'Extraer Audio de Video (WAV)', 'Grabador de Pantalla Sin Marca', 'Editor, Recorte y Mastering WAV'],
    ['Ajusta tus clips a 10MB Discord, 16MB WhatsApp y 25MB correo localmente', 'Convierte MOV, MP4, WebM y MKV en tu navegador sin límites diarios', 'Línea de tiempo visual In/Out y captura instantánea de fotogramas PNG', 'Codificador GIF89a LZW local con FPS, ancho y paleta de 64–256 colores', 'Separa pistas de audio con recorte de onda, -16 LUFS y WAV 16/24 bits', 'Graba pantalla, ventana o pestaña hasta 60fps con micrófono y sin marcas', 'Recorta onda visual, fundidos coseno, -16/-14 LUFS, velocidad y WAV']
  ),
  ar: pack(
    ['ضغط الفيديو لحجم MB محدد', 'محول صيغ الفيديو MP4 و WebM', 'قص الفيديو والتقاط إطار PNG', 'تحويل الفيديو إلى GIF محليًا', 'استخراج الصوت من الفيديو WAV', 'مسجل الشاشة المحلي بلا علامة', 'قص وتحسين الصوت وتصدير WAV'],
    ['ضغط الفيديوهات محليًا لتناسب حدود Discord 10MB و WhatsApp 16MB', 'تحويل ملفات MOV و MP4 و WebM و MKV بسرعة في المتصفح دون رفع', 'قص دقيق عبر الخط الزمني التفاعلي مع التقاط صور PNG بدقة أصلية', 'إنشاء صور GIF89a متحركة محليًا مع التحكم بالإطارات والألوان دون إعلانات', 'استخلاص المسار الصوتي بسهولة مع تطبيع -16 LUFS وتصدير WAV عالي النقاء', 'تسجيل الشاشة أو النافذة حتى 60 إطارًا مع الميكروفون بلا حد زمني', 'قص الموجة الصوتية مع التلاشي الناعم وضبط الجهورية -16/-14 LUFS والسرعة']
  ),
  id: pack(
    ['Kompres Video Target MB Lokal', 'Konverter Video MP4 & WebM', 'Potong Video & Tangkap Frame', 'Ubah Video ke GIF89a Lokal', 'Ekstrak Audio dari Video WAV', 'Perekam Layar Tanpa Watermark', 'Pemotong & Normalizer Audio WAV'],
    ['Hitung bitrate otomatis untuk batas Discord 10MB, WhatsApp 16MB & Email', 'Konversi MOV, MP4, WebM & MKV langsung di browser tanpa batas harian', 'Garis waktu In/Out visual dan tangkap frame PNG resolusi asli 1 klik', 'Encoder GIF89a LZW lokal dengan pengaturan FPS, lebar & palet warna', 'Pisahkan trek audio dengan potong gelombang, -16 LUFS & WAV 16/24-bit', 'Rekam layar, jendela & tab hingga 60fps + mikrofon tanpa batas 5 menit', 'Potong waveform, fade halus, normalisasi -16/-14 LUFS, tempo & WAV']
  ),
  pt: pack(
    ['Comprimir Vídeo (MB Exato)', 'Conversor de Vídeo MP4/WebM', 'Cortar Vídeo e Capturar Frame', 'Converter Vídeo para GIF Local', 'Extrair Áudio de Vídeo (WAV)', 'Gravador de Tela Sem Marca', 'Cortador e Mastering de Áudio'],
    ['Atinja limites de 10MB Discord, 16MB WhatsApp e 25MB e-mail localmente', 'Converta MOV, MP4, WebM e MKV no navegador sem cotas diárias', 'Linha do tempo visual In/Out e captura instantânea de quadros PNG HD', 'Codificador GIF89a LZW local com controle de FPS, largura e paleta', 'Extraia trilhas de áudio com corte de onda, -16 LUFS e WAV 16/24 bits', 'Grave tela, janela ou aba até 60fps com microfone sem limite de 5 min', 'Corte de onda visual, fades suaves, -16/-14 LUFS, velocidade e WAV']
  ),
  fr: pack(
    ['Compresser Vidéo (Mo Cible)', 'Convertisseur Vidéo MP4/WebM', 'Couper Vidéo & Capture PNG', 'Convertir Vidéo en GIF Local', 'Extraire l’Audio d’une Vidéo', 'Enregistreur d’Écran Sans Filigrane', 'Studio Audio, Découpe & WAV'],
    ['Atteignez 10 Mo Discord, 16 Mo WhatsApp et 25 Mo e-mail sans envoi', 'Convertissez MOV, MP4, WebM et MKV localement sans quota quotidien', 'Curseur temporel In/Out précis et capture d’image PNG en résolution native', 'Encodeur GIF89a LZW local avec FPS, largeur, palette 256 couleurs', 'Démultiplexez l’audio avec découpe d’onde, -16 LUFS et WAV 16/24 bits', 'Capturez écran, fenêtre ou onglet à 60 ips avec micro sans limite 5 min', 'Découpe de forme d’onde, fondus cosinus, -16/-14 LUFS et vitesse WAV']
  ),
  ja: pack(
    ['動画圧縮 (目標 MB 指定)', '動画変換 (MP4・WebM・MOV)', '動画トリミング＆PNG 切り出し', '動画から GIF アニメ作成', '動画から高音質音声を抽出', '透かしなしローカル画面録画', '音声トリミング＆LUFS 音量正規化'],
    ['Discord 10MB・WhatsApp 16MB などの容量制限にビットレートを自動計算', 'MOV・MP4・WebM・MKV をアップロードなしで高速ローカル変換', 'タイムラインで開始・終了を精密指定し高解像度 PNG 静止画も保存', '純ローカル LZW GIF89a 変換、FPS・幅・色数パレットを自在に調整', '波形トリム・-16 LUFS 音量正規化対応の 16/24-bit WAV 音声抽出', '時間制限・透かしゼロで最大 60fps の画面・ウィンドウ・マイク録画', '波形カット、フェードイン/アウト、-16/-14 LUFS 正規化と再生速度変更']
  ),
  ru: pack(
    ['Сжать Видео до Нужного МБ', 'Конвертер Видео MP4 / WebM', 'Обрезка Видео и Кадр в PNG', 'Конвертер Видео в GIF (LZW)', 'Извлечь Аудио из Видео WAV', 'Запись Экрана Без Водяных Знаков', 'Обрезка Аудио и Нормализация WAV'],
    ['Точный расчёт битрейта под лимиты Discord 10 МБ, WhatsApp 16 МБ и почты', 'Конвертация MOV, MP4, WebM и MKV локально в браузере без лимитов', 'Таймлайн In/Out с точной обрезкой и мгновенным снимком кадра PNG', 'Локальный GIF89a LZW с настройкой FPS, ширины и палитры до 256 цветов', 'Извлечение аудиодорожки с обрезкой волны, -16 LUFS и 16/24-бит WAV', 'Запись экрана, окна или вкладки до 60 к/с с микрофоном без лимита 5 мин', 'Обрезка волны, плавные фейды, громкость -16/-14 LUFS, скорость и WAV']
  ),
  de: pack(
    ['Video Komprimieren (Ziel-MB)', 'Video-Konverter (MP4 / WebM)', 'Video Schneiden & PNG-Frame', 'Video zu GIF Konverter Lokal', 'Audio aus Video Extrahieren', 'Bildschirmrekorder Ohne Wasserzeichen', 'Audio Schneiden & LUFS-Studio'],
    ['Automatische Bitrate für Discord 10 MB, WhatsApp 16 MB und E-Mail 25 MB', 'MOV, MP4, WebM und MKV lokal im Browser ohne Tageslimit umwandeln', 'Visuelle In/Out-Zeitleiste und 1-Klick-PNG-Standbild in Originalauflösung', 'Lokaler GIF89a-LZW-Encoder mit FPS-, Breiten- und Farbpalettenwahl', 'Tonspur mit Wellenformschnitt, -16 LUFS und 16/24-Bit-WAV extrahieren', 'Bildschirm, Fenster & Tab bis 60fps mit Mikrofon ohne 5-Minuten-Limit', 'Wellenform-Schnitt, Cosinus-Fades, -16/-14 LUFS, Tempo & 24-Bit-WAV']
  ),
  hi: pack(
    ['वीडियो कंप्रेस करें (टारगेट MB)', 'वीडियो कन्वर्टर (MP4 / WebM)', 'वीडियो ट्रिम और PNG फ्रेम कैप्चर', 'वीडियो से GIF एनीमेशन बनाएं', 'वीडियो से ऑडियो निकालें (WAV)', 'लोकल स्क्रीन रिकॉर्डर (बिना वॉटरमार्क)', 'ऑडियो ट्रिमर व LUFS नॉर्मलाइज़र'],
    ['Discord 10MB, WhatsApp 16MB और ईमेल के लिए ऑटो बिटरेट लोकल कंप्रेशन', 'MOV, MP4, WebM और MKV को बिना अपलोड और बिना डेली लिमिट के बदलें', 'टाइमलाइन से सटीक कटिंग करें और 1 क्लिक में HD PNG फ्रेम सेव करें', 'FPS, चौड़ाई और 256-रंग पैलेट के साथ लोकल GIF89a LZW एनीमेशन', 'वेवफॉर्म ट्रिम, -16 LUFS नॉर्मलाइज़ेशन और 16/24-बिट WAV ऑडियो एक्सट्रैक्ट', 'बिना 5-मिनट लिमिट और वॉटरमार्क के 60fps स्क्रीन व माइक रिकॉर्डिंग', 'वेवफॉर्म कट, स्मूथ फेड, -16/-14 LUFS लाउडनेस, स्पीड और WAV एक्सपोर्ट']
  ),
  ko: pack(
    ['동영상 용량 압축 (목표 MB)', '동영상 변환기 (MP4 / WebM)', '동영상 자르기 및 PNG 프레임', '동영상 GIF 변환 스튜디오', '동영상에서 오디오 추출 (WAV)', '워터마크 없는 로컬 화면 녹화', '오디오 자르기 및 LUFS 정규화'],
    ['Discord 10MB·WhatsApp 16MB·이메일 한도에 맞춘 자동 비트레이트 로컬 압축', 'MOV·MP4·WebM·MKV를 업로드와 일일 제한 없이 브라우저에서 즉시 변환', '시각적 타임라인 구간 자르기와 원본 해상도 PNG 프레임 즉시 캡처', 'FPS·가로 크기·256색 팔레트를 조절하는 순수 로컬 GIF89a LZW 인코더', '파형 자르기·-16 LUFS 음량 정규화·16/24비트 WAV 스튜디오 추출', '5분 제한·워터마크 없이 최대 60fps 화면·창·탭 및 마이크 녹화', '파형 트리밍, 코사인 페이드, -16/-14 LUFS 정규화, 배속 및 WAV 저장']
  ),
  it: pack(
    ['Comprimi Video a MB Esatto', 'Convertitore Video MP4 / WebM', 'Taglia Video e Cattura PNG', 'Converti Video in GIF Locale', 'Estrai Audio da Video (WAV)', 'Registratore Schermo Senza Logo', 'Taglia Audio e Studio WAV LUFS'],
    ['Calcolo bitrate automatico per limiti Discord 10MB, WhatsApp 16MB e Mail', 'Converti MOV, MP4, WebM e MKV nel browser senza quote giornaliere', 'Timeline In/Out interattiva e istantanea PNG in risoluzione nativa', 'Encoder GIF89a LZW locale con controllo FPS, larghezza e palette colori', 'Estrai tracce audio con taglio forma d’onda, -16 LUFS e WAV 16/24-bit', 'Registra schermo, finestra o scheda fino a 60fps con microfono gratis', 'Taglio forma d’onda, dissolvenze coseno, -16/-14 LUFS, velocità e WAV']
  ),
  tr: pack(
    ['Video Sıkıştır (Hedef MB)', 'Video Dönüştürücü MP4 / WebM', 'Video Kırp ve PNG Kare Yakala', 'Videodan GIF Oluşturucu (LZW)', 'Videodan Ses Ayır (WAV PCM)', 'Filigransız Ekran Kaydedici', 'Ses Kırpma ve LUFS Stüdyosu'],
    ['Discord 10MB, WhatsApp 16MB ve E-posta için otomatik yerel bit hızı', 'MOV, MP4, WebM ve MKV dosyalarını günlük limit olmadan tarayıcıda çevir', 'Görsel zaman çizelgesi ile kırp ve tek tıkla doğal çözünürlükte PNG al', 'FPS, genişlik ve 64–256 renk paleti ile filigransız yerel GIF89a', 'Dalga formu kırpma, -16 LUFS ses dengeleme ve 16/24-bit WAV ayırma', '5 dakika sınırı olmadan 60fps ekran, pencere ve mikrofon kaydı yap', 'Dalga formu kırpma, yumuşak geçiş, -16/-14 LUFS normalizasyon ve hız']
  ),
  vi: pack(
    ['Nén Video Theo Dung Lượng MB', 'Chuyển Đổi Video MP4 / WebM', 'Cắt Video & Chụp Ảnh Khung PNG', 'Chuyển Video Sang GIF Cục Bộ', 'Tách Âm Thanh Từ Video (WAV)', 'Quay Màn Hình Không Logo', 'Cắt Ghép & Chuẩn Hóa Âm Thanh'],
    ['Tự động tính bitrate chuẩn giới hạn Discord 10MB, WhatsApp 16MB cục bộ', 'Chuyển đổi MOV, MP4, WebM, MKV ngay trên trình duyệt không giới hạn ngày', 'Thanh thời gian In/Out trực quan và chụp khung hình PNG gốc 1 chạm', 'Mã hóa GIF89a LZW cục bộ tùy chỉnh FPS, chiều rộng và bảng 256 màu', 'Tách âm thanh kèm cắt sóng âm, chuẩn hóa -16 LUFS và xuất WAV 16/24-bit', 'Quay màn hình, cửa sổ, tab tới 60fps kèm micro không giới hạn 5 phút', 'Cắt sóng âm, fade mượt, chuẩn hóa -16/-14 LUFS, chỉnh tốc độ và xuất WAV']
  ),
  bn: pack(
    ['ভিডিও কম্প্রেস (লক্ষ্য MB)', 'ভিডিও কনভার্টার MP4 / WebM', 'ভিডিও ট্রিম ও PNG ফ্রেম ক্যাপচার', 'ভিডিও থেকে GIF অ্যানিমেশন', 'ভিডিও থেকে অডিও এক্সট্র্যাক্ট WAV', 'ওয়াটারমার্কহীন স্ক্রিন রেকর্ডার', 'অডিও ট্রিমার ও LUFS স্টুডিও'],
    ['Discord 10MB ও WhatsApp 16MB সীমার জন্য অটো বিটরেট লোকাল কম্প্রেশন', 'MOV, MP4, WebM ও MKV ব্রাউজারে দ্রুত রূপান্তর করুন কোনো দৈনিক সীমা ছাড়াই', 'ভিজ্যুয়াল টাইমলাইন দিয়ে ভিডিও কাটুন এবং মূল রেজোলিউশনে PNG সেভ করুন', 'FPS, প্রস্থ ও ২৫৬-রঙের প্যালেটসহ লোকাল GIF89a LZW এনকোডার', 'ওয়েভফর্ম ট্রিম, -16 LUFS নরমালাইজেশন ও ১৬/২৪-বিট WAV অডিও আলাদা করুন', '৫ মিনিটের সীমা ছাড়াই ৬০fps স্ক্রিন ও মাইক্রোফোন লোকাল রেকর্ডিং', 'ওয়েভফর্ম কাটিং, স্মুথ ফেড, -16/-14 LUFS লাউডনেস, গতি ও WAV এক্সপোর্ট']
  ),
  th: pack(
    ['บีบอัดวิดีโอตามขนาด MB', 'แปลงไฟล์วิดีโอ MP4 / WebM', 'ตัดต่อวิดีโอและจับภาพ PNG', 'แปลงวิดีโอเป็นภาพเคลื่อนไหว GIF', 'แยกเสียงจากวิดีโอเป็น WAV', 'บันทึกหน้าจอไร้ลายน้ำในเครื่อง', 'ตัดต่อเสียงและปรับความดัง LUFS'],
    ['คำนวณบิตเรตอัตโนมัติสำหรับ Discord 10MB, WhatsApp 16MB และอีเมลในเครื่อง', 'แปลงไฟล์ MOV, MP4, WebM และ MKV บนเบราว์เซอร์โดยไม่จำกัดจำนวนต่อวัน', 'ไทม์ไลน์กำหนดจุดเข้า-ออกแม่นยำพร้อมบันทึกภาพนิ่ง PNG ความละเอียดต้นฉบับ', 'เข้ารหัส GIF89a LZW ในเครื่อง ปรับ FPS ความกว้าง และพาเลตสีได้อิสระ', 'แยกแทร็กเสียงพร้อมตัดคลื่นเสียง ปรับ -16 LUFS และส่งออก WAV 16/24 บิต', 'อัดหน้าจอ หน้าต่าง หรือแท็บสูงสุด 60fps พร้อมไมค์ ไม่มีขีดจำกัด 5 นาที', 'ตัดคลื่นเสียง ใส่เฟดนุ่มนวล ปรับ -16/-14 LUFS เปลี่ยนความเร็วและส่งออก WAV']
  ),
  pl: pack(
    ['Kompresja Wideo do Celu MB', 'Konwerter Wideo MP4 / WebM', 'Przycinanie Wideo i Klatki PNG', 'Konwerter Wideo na GIF (LZW)', 'Wyodrębnij Audio z Wideo WAV', 'Nagrywanie Ekranu Bez Znaków', 'Przycinanie Audio i Studio WAV'],
    ['Automatyczny bitrate dla limitów Discord 10 MB, WhatsApp 16 MB i e-mail', 'Konwertuj MOV, MP4, WebM i MKV lokalnie w przeglądarce bez dziennych limitów', 'Interaktywna oś In/Out oraz szybki zrzut klatki PNG w natywnej jakości', 'Lokalny koder GIF89a LZW z kontrolą FPS, szerokości i palety 256 kolorów', 'Wyodrębniaj ścieżki dźwiękowe z cięciem fali, -16 LUFS i WAV 16/24-bit', 'Nagrywaj ekran, okno lub kartę w 60 kl./s z mikrofonem bez limitu 5 min', 'Cięcie fali audio, płynne zanikanie, -16/-14 LUFS, tempo i eksport WAV']
  ),
  nl: pack(
    ['Video Comprimeren (Doel-MB)', 'Video Converter MP4 / WebM', 'Video Knippen & PNG Frame', 'Video naar GIF Studio Lokaal', 'Audio uit Video Halen (WAV)', 'Schermrecorder Zonder Watermerk', 'Audio Knippen & LUFS Studio'],
    ['Automatische bitrate voor Discord 10MB, WhatsApp 16MB en e-mail lokaal', 'Zet MOV, MP4, WebM en MKV lokaal om in je browser zonder daglimiet', 'Visuele In/Out-tijdlijn en met 1 klik PNG-frames in originele resolutie', 'Lokale GIF89a LZW-encoder met FPS, breedte en 64–256 kleurenpalet', 'Haal geluid uit video met golfvormknip, -16 LUFS en 16/24-bit WAV', 'Neem scherm, venster of tabblad op tot 60fps met microfoon zonder limiet', 'Golfvorm knippen, cosinus-fades, -16/-14 LUFS normalisatie en snelheid']
  ),
  'zh-tw': pack(
    ['本機影片壓縮 (精準 MB)', '影片格式轉換 (MP4/WebM)', '影片剪輯與高畫質截圖 PNG', '影片轉 GIF 動圖工作室', '從影片擷取無損音訊 WAV', '本機無浮水印螢幕錄影', '音訊剪輯、淡入淡出與 WAV'],
    ['自動計算位元率，精準符合 Discord 10MB、WhatsApp 16MB 與信件上限', '免上傳硬體加速轉換 MOV、MP4、WebM 與 MKV，無每日額度限制', '互動時間軸精確裁剪起迄點，一鍵擷取原始解析度 PNG 靜態影格', '純本機 GIF89a LZW 編碼，自訂幀率、寬度與 64/128/256 色盤', '本機分離影片音軌，支援波形剪輯、-16 LUFS 響度標準化與 24 位元 WAV', '無 5 分鐘上限與浮水印，最高 60fps 錄製螢幕、視窗與麥克風旁白', '波形修剪、平滑淡入淡出、-16/-14 LUFS 標準化、變速與 WAV 匯出']
  ),
  ms: pack(
    ['Mampat Video Sasaran MB Lokal', 'Penukar Video MP4 & WebM', 'Potong Video & Tangkap PNG', 'Video ke GIF89a Tanpa Logo', 'Ekstrak Audio daripada Video', 'Perakam Skrin Tanpa Tera Air', 'Pemotong Audio & Studio WAV'],
    ['Kira kadar bit automatik untuk had Discord 10MB, WhatsApp 16MB & E-mel', 'Tukar MOV, MP4, WebM & MKV terus dalam pelayar tanpa kuota harian', 'Garis masa In/Out visual dan tangkapan bingkai PNG resolusi penuh', 'Pengekod GIF89a LZW tempatan dengan kawalan FPS, lebar & palet warna', 'Asingkan audio video dengan potongan gelombang, -16 LUFS & WAV 24-bit', 'Rakam skrin, tetingkap atau tab hingga 60fps dengan mikrofon percuma', 'Potong gelombang bunyi, pudar halus, -16/-14 LUFS, kelajuan & WAV']
  ),
  uk: pack(
    ['Стиснути Відео до Цільових МБ', 'Конвертер Відео MP4 / WebM', 'Обрізка Відео та Кадр PNG', 'Конвертер Відео у GIF (LZW)', 'Витягти Аудіо з Відео WAV', 'Запис Екрана Без Водяних Знаків', 'Обрізка Аудіо та Студія WAV'],
    ['Авторозрахунок бітрейту під ліміти Discord 10 МБ, WhatsApp 16 МБ і пошти', 'Локальна конвертація MOV, MP4, WebM і MKV у браузері без денних квот', 'Візуальний таймлайн In/Out і миттєвий знімок кадру PNG у повній якості', 'Локальний GIF89a LZW із налаштуванням FPS, ширини та палітри кольорів', 'Вилучення звукової доріжки з обрізкою хвилі, -16 LUFS і 16/24-біт WAV', 'Запис екрана, вікна чи вкладки до 60 к/с із мікрофоном без ліміту 5 хв', 'Обрізка аудіохвилі, плавні фейди, -16/-14 LUFS, швидкість і WAV']
  ),
  fa: pack(
    ['فشرده‌سازی ویدیو به حجم MB', 'تبدیل فرمت ویدیو MP4 و WebM', 'برش ویدیو و عکس‌برداری PNG', 'تبدیل ویدیو به GIF متحرک', 'استخراج صدا از ویدیو (WAV)', 'ضبط صفحه بدون واترمارک', 'برش صدا و مسترینگ WAV LUFS'],
    ['محاسبه خودکار بیت‌ریت برای محدودیت Discord 10MB و WhatsApp 16MB محلی', 'تبدیل MOV، MP4، WebM و MKV در مرورگر بدون محدودیت روزانه و آپلود', 'خط زمانی تعاملی برای برش دقیق و ذخیره فریم PNG با کیفیت اصلی', 'رمزگذاری محلی GIF89a LZW با تنظیم FPS، عرض و پالت رنگ ۲۵۶ تایی', 'جداسازی صدای ویدیو با برش موج، نرمال‌سازی -16 LUFS و خروجی WAV', 'ضبط صفحه، پنجره یا تب تا ۶۰ فریم همراه با میکروفون بدون محدودیت زمان', 'برش موج صدا، محو شدن نرم، تنظیم بلندی -16/-14 LUFS، سرعت و WAV']
  ),
  ur: pack(
    ['ویڈیو کمپریس کریں (ہدف MB)', 'ویڈیو کنورٹر MP4 اور WebM', 'ویڈیو کٹنگ اور PNG فریم', 'ویڈیو سے GIF اینیمیشن بنائیں', 'ویڈیو سے آڈیو نکالیں (WAV)', 'بغیر واٹر مارک اسکرین ریکارڈر', 'آڈیو ٹرمر اور LUFS اسٹوڈیو'],
    ['Discord 10MB اور WhatsApp 16MB حد کے لیے مقامی آٹو بٹ ریٹ کمپریشن', 'MOV، MP4، WebM اور MKV کو بغیر اپ لوڈ اور روزانہ حد کے تبدیل کریں', 'ٹائم لائن سے درست کٹنگ اور ایک کلک میں اصل ریزولوشن PNG فریم محفوظ کریں', 'FPS، چوڑائی اور 256 رنگ پیلیٹ کے ساتھ مقامی GIF89a LZW انکوڈر', 'ویو فارم ٹرم، -16 LUFS نارملائزیشن اور 16/24 بٹ WAV آڈیو نکالیں', '5 منٹ کی پابندی اور واٹر مارک کے بغیر 60fps اسکرین اور مائیک ریکارڈنگ', 'ویو فارم کٹ، ہموار فیڈز، -16/-14 LUFS لاؤڈنس، رفتار اور WAV ایکسپورٹ']
  ),
  ta: pack(
    ['வீடியோ சுருக்கம் (இலக்கு MB)', 'வீடியோ மாற்றி MP4 / WebM', 'வீடியோ வெட்டு & PNG படம்', 'வீடியோ முதல் GIF உருவாக்கி', 'வீடியோவிலிருந்து ஒலி பிரிப்பு', 'வாட்டர்மார்க் இல்லா திரைப்பதிவு', 'ஒலி வெட்டு & LUFS ஸ்டுடியோ'],
    ['Discord 10MB, WhatsApp 16MB வரம்புகளுக்கு தானியங்கி பிட்ரேட் சுருக்கம்', 'MOV, MP4, WebM, MKV ஆகியவற்றை உலாவியில் தினசரி வரம்பின்றி மாற்றுக', 'காலவரிசை வெட்டுதல் மற்றும் ஒரு கிளிக்கில் மூலத் தெளிவு PNG படம்', 'FPS, அகலம் மற்றும் 256 நிறங்களுடன் உள்ளூர் GIF89a LZW அனிமேஷன்', 'அலைவடிவ வெட்டு, -16 LUFS சமநிலை மற்றும் 16/24-பிட் WAV பிரித்தெடுத்தல்', '5 நிமிட வரம்பின்றி 60fps திரை, சாளரம் மற்றும் மைக் உள்ளூர் பதிவு', 'அலைவடிவ வெட்டு, மென்மையான ஃபேட், -16/-14 LUFS, வேகம் & WAV ஏற்றுமதி']
  ),
  te: pack(
    ['వీడియో కంప్రెస్ (లక్ష్య MB)', 'వీడియో కన్వర్టర్ MP4 / WebM', 'వీడియో ట్రిమ్ & PNG ఫ్రేమ్', 'వీడియో నుండి GIF స్టూడియో', 'వీడియో నుండి ఆడియో తీయండి', 'వాటర్‌మార్క్ లేని స్క్రీన్ రికార్డర్', 'ఆడియో ట్రిమ్మర్ & LUFS WAV'],
    ['Discord 10MB, WhatsApp 16MB పరిమితులకు ఆటో బిట్‌రేట్ లోకల్ కంప్రెషన్', 'MOV, MP4, WebM, MKV లను రోజువారీ పరిమితి లేకుండా బ్రౌజర్‌లో మార్చండి', 'టైమ్‌లైన్ కటింగ్ మరియు 1-క్లిక్‌లో అసలు రిజల్యూషన్ PNG ఫ్రేమ్ సేవ్', 'FPS, వెడల్పు & 256 రంగుల పాలెట్‌తో లోకల్ GIF89a LZW యానిమేషన్', 'వేవ్‌ఫారమ్ ట్రిమ్, -16 LUFS నార్మలైజ్ & 16/24-బిట్ WAV ఆడియో వేరుచేత', '5 నిమిషాల పరిమితి లేకుండా 60fps స్క్రీన్ & మైక్ లోకల్ రికార్డింగ్', 'వేవ్‌ఫారమ్ కట్, మృదువైన ఫేడ్, -16/-14 LUFS, వేగం & WAV ఎగుమతి']
  ),
  mr: pack(
    ['व्हिडिओ कॉम्प्रेस (लक्ष्य MB)', 'व्हिडिओ कन्व्हर्टर MP4 / WebM', 'व्हिडिओ ट्रिम व PNG फ्रेम', 'व्हिडिओ ते GIF स्टुडिओ लोकल', 'व्हिडिओमधून ऑडिओ काढा WAV', 'वॉटरमार्कशिवाय स्क्रीन रेकॉर्डर', 'ऑडिओ ट्रिमर व LUFS स्टुडिओ'],
    ['Discord 10MB, WhatsApp 16MB मर्यादेसाठी ऑटो बिटरेट लोकल कॉम्प्रेशन', 'MOV, MP4, WebM व MKV दररोजच्या मर्यादेशिवाय ब्राउझरमध्ये रूपांतरित करा', 'टाइमलाइनने अचूक कटिंग करा व 1 क्लिकमध्ये मूळ रिझोल्यूशन PNG फ्रेम घ्या', 'FPS, रुंदी व 256 रंग पॅलेटसह स्थानिक GIF89a LZW अ‍ॅनिमेशन', 'वेव्हफॉर्म ट्रिम, -16 LUFS नॉर्मलायझेशन व 16/24-बिट WAV ऑडिओ काढा', '5 मिनिटांच्या मर्यादेशिवाय 60fps स्क्रीन, विंडो व माइक रेकॉर्डिंग', 'वेव्हफॉर्म कट, स्मूथ फेड, -16/-14 LUFS लाऊडनेस, वेग व WAV निर्यात']
  ),
  gu: pack(
    ['વિડિયો કોમ્પ્રેસ (લક્ષ્ય MB)', 'વિડિયો કન્વર્ટર MP4 / WebM', 'વિડિયો ટ્રિમ અને PNG ફ્રેમ', 'વિડિયો થી GIF સ્ટુડિયો લોકલ', 'વિડિયોમાંથી ઓડિયો કાઢો WAV', 'વોટરમાર્ક વગર સ્ક્રીન રેકોર્ડર', 'ઓડિયો ટ્રિમર અને LUFS WAV'],
    ['Discord 10MB અને WhatsApp 16MB મર્યાદા માટે ઓટો બિટરેટ લોકલ કોમ્પ્રેશન', 'MOV, MP4, WebM અને MKV દૈનિક મર્યાદા વગર બ્રાઉઝરમાં જ રૂપાંતરિત કરો', 'ટાઇમલાઇન કટિંગ અને 1-ક્લિકમાં મૂળ રિઝોલ્યુશન PNG ફ્રેમ કેપ્ચર', 'FPS, પહોળાઈ અને 256 રંગ પેલેટ સાથે સ્થાનિક GIF89a LZW એનિમેશન', 'વેવફોર્મ ટ્રિમ, -16 LUFS નોર્મલાઇઝેશન અને 16/24-બિટ WAV એક્સટ્રેક્ટ', '5 મિનિટની મર્યાદા વગર 60fps સ્ક્રીન, વિન્ડો અને માઇક રેકોર્ડિંગ', 'વેવફોર્મ કટ, સ્મૂથ ફેડ, -16/-14 LUFS લાઉડનેસ, સ્પીડ અને WAV નિકાસ']
  ),
  fil: pack(
    ['I-compress ang Video sa Target MB', 'Video Converter MP4 at WebM', 'Gupitin Video at Kunin PNG', 'Video patungong GIF89a Lokal', 'Kunin ang Audio sa Video WAV', 'Screen Recorder Walang Watermark', 'Audio Trimmer at LUFS Studio'],
    ['Awtomatikong bitrate para sa Discord 10MB, WhatsApp 16MB at Email lokal', 'I-convert ang MOV, MP4, WebM at MKV sa browser nang walang limitasyon', 'Visual na timeline In/Out at 1-click na pagkuha ng HD PNG frame', 'Lokal na GIF89a LZW encoder na may kontrol sa FPS, lapad at kulay', 'Ihiwalay ang audio gamit ang waveform trim, -16 LUFS at 16/24-bit WAV', 'Mag-record ng screen, window o tab hanggang 60fps na may mikropono', 'Waveform cutting, smooth fade, -16/-14 LUFS loudness, bilis at WAV']
  ),
  he: pack(
    ['דחיסת וידאו לנפח MB מדויק', 'ממיר וידאו MP4 ו-WebM מקומי', 'חיתוך וידאו ולכידת פריים PNG', 'המרת וידאו ל-GIF89a מקומית', 'חילוץ אודיו מווידאו ל-WAV', 'מקליט מסך ללא סימן מים', 'עריכת אודיו, חיתוך ו-LUFS WAV'],
    ['חישוב ביטרייט אוטומטי למגבלות Discord 10MB, WhatsApp 16MB ומייל', 'המרת MOV, MP4, WebM ו-MKV ישירות בדפדפן ללא מכסה יומית', 'ציר זמן ויזואלי לחיתוך מדויק ולכידת תמונת PNG ברזולוציה מלאה', 'מקודד GIF89a LZW מקומי עם שליטה ב-FPS, רוחב ופלטת 256 צבעים', 'הפרדת פס קול עם חיתוך גל, נרמול -16 LUFS וייצוא WAV 16/24 ביט', 'הקלטת מסך, חלון או לשונית עד 60fps עם מיקרופון ללא הגבלת זמן', 'חיתוך גל קול, דעיכה חלקה, נרמול -16/-14 LUFS, מהירות וייצוא WAV']
  ),
  cs: pack(
    ['Komprese Videa na Cílové MB', 'Převodník Videa MP4 / WebM', 'Oříznutí Videa a Snímek PNG', 'Převod Videa na GIF (LZW)', 'Extrakce Zvuku z Videa WAV', 'Nahrávání Obrazovky Bez Vodoznaku', 'Střih Audia a Studio WAV LUFS'],
    ['Automatický datový tok pro limity Discord 10 MB, WhatsApp 16 MB a e-mail', 'Převádějte MOV, MP4, WebM a MKV lokálně v prohlížeči bez denních limitů', 'Vizuální časová osa In/Out a okamžité uložení snímku PNG v plném rozlišení', 'Lokální GIF89a LZW kodér s volbou FPS, šířky a palety až 256 barev', 'Oddělení zvukové stopy se střihem vlny, -16 LUFS a 16/24bitovým WAV', 'Nahrávejte obrazovku, okno či kartu až v 60fps s mikrofonem bez limitu', 'Střih vlny, plynulé přechody, normalizace -16/-14 LUFS, rychlost a WAV']
  ),
  ro: pack(
    ['Comprimare Video la MB Exact', 'Convertor Video MP4 și WebM', 'Decupare Video și Cadru PNG', 'Convertor Video în GIF Local', 'Extrage Audio din Video WAV', 'Înregistrare Ecran Fără Filigran', 'Decupare Audio și Studio WAV'],
    ['Calculează automat bitrate pentru limitele Discord 10MB și WhatsApp 16MB', 'Convertește MOV, MP4, WebM și MKV în browser fără cote zilnice', 'Cronologie vizuală In/Out și captură instantanee de cadre PNG native', 'Codificator local GIF89a LZW cu control FPS, lățime și paletă 256 culori', 'Separă pista audio cu tăiere undă, normalizare -16 LUFS și WAV 24-bit', 'Înregistrează ecran, fereastră sau filă până la 60fps cu microfon gratis', 'Decupare formă de undă, fade lin, -16/-14 LUFS, viteză și export WAV']
  ),
  sv: pack(
    ['Komprimera Video till Mål-MB', 'Videokonverterare MP4 / WebM', 'Klipp Video & Fånga PNG-Bild', 'Video till GIF-Studio Lokalt', 'Extrahera Ljud från Video WAV', 'Skärminspelare Utan Vattenstämpel', 'Ljudklippare & LUFS WAV-Studio'],
    ['Automatisk bithastighet för Discord 10 MB, WhatsApp 16 MB och e-post', 'Konvertera MOV, MP4, WebM och MKV lokalt i webbläsaren utan dagsgräns', 'Visuell tidslinje med In/Out och 1-klicks PNG-stillbild i full upplösning', 'Lokal GIF89a LZW-kodare med FPS, bredd och 64–256 färgpalett', 'Plocka ut ljudspår med vågformsklipp, -16 LUFS och 16/24-bitars WAV', 'Spela in skärm, fönster eller flik i upp till 60fps med mikrofon fritt', 'Vågformsklipp, mjuka toningar, -16/-14 LUFS, hastighet och 24-bit WAV']
  ),
  hu: pack(
    ['Videó Tömörítés Cél MB-ra', 'Videó Konvertáló MP4 / WebM', 'Videó Vágás és PNG Képkocka', 'Videóból GIF Készítő (LZW)', 'Hang Kinyerése Videóból WAV', 'Képernyőfelvevő Vízjel Nélkül', 'Hangvágó és LUFS WAV Stúdió'],
    ['Automatikus bitráta Discord 10 MB, WhatsApp 16 MB és e-mail limitekhez', 'MOV, MP4, WebM és MKV helyi konvertálása napi korlát nélkül', 'Vizuális In/Out idővonal és azonnali natív felbontású PNG képmentés', 'Helyi GIF89a LZW kódoló FPS, szélesség és 256 színű paletta vezérléssel', 'Hangsáv leválasztása hullámforma-vágással, -16 LUFS és 16/24-bit WAV', 'Képernyő, ablak vagy lap felvétele akár 60fps-sel mikrofonnal ingyen', 'Hullámforma-vágás, lágy lekeverés, -16/-14 LUFS, sebesség és WAV']
  ),
  el: pack(
    ['Συμπίεση Βίντεο σε Στόχο MB', 'Μετατροπέας Βίντεο MP4 / WebM', 'Περικοπή Βίντεο & Καρέ PNG', 'Μετατροπή Βίντεο σε GIF (LZW)', 'Εξαγωγή Ήχου από Βίντεο WAV', 'Εγγραφή Οθόνης Χωρίς Υδατογράφημα', 'Περικοπή Ήχου & Στούντιο LUFS'],
    ['Αυτόματος υπολογισμός bitrate για όρια Discord 10MB, WhatsApp 16MB & Email', 'Μετατροπή MOV, MP4, WebM & MKV τοπικά στον browser χωρίς ημερήσια όρια', 'Οπτική γραμμή χρόνου In/Out και άμεση λήψη καρέ PNG πλήρους ανάλυσης', 'Τοπικός κωδικοποιητής GIF89a LZW με επιλογή FPS, πλάτους και παλέτας', 'Απομόνωση ήχου με κοπή κυματομορφής, -16 LUFS και 16/24-bit WAV', 'Καταγραφή οθόνης, παραθύρου ή καρτέλας έως 60fps με μικρόφωνο δωρεάν', 'Κοπή κυματομορφής, ομαλά fade, -16/-14 LUFS, ταχύτητα και εξαγωγή WAV']
  ),
  ml: pack(
    ['വീഡിയോ കംപ്രസ് (ടാർഗെറ്റ് MB)', 'വീഡിയോ കൺവെർട്ടർ MP4 / WebM', 'വീഡിയോ ട്രിം & PNG ഫ്രെയിം', 'വീഡിയോയിൽ നിന്ന് GIF നിർമ്മിക്കുക', 'വീഡിയോയിൽ നിന്ന് ഓഡിയോ WAV', 'വാട്ടർമാർക്ക് ഇല്ലാത്ത സ്ക്രീൻ റെക്കോർഡർ', 'ഓഡിയോ ട്രിമ്മർ & LUFS WAV'],
    ['Discord 10MB, WhatsApp 16MB പരിധികൾക്ക് ഓട്ടോ ബിറ്റ്‌റേറ്റ് ലോക്കൽ കംപ്രഷൻ', 'MOV, MP4, WebM, MKV എന്നിവ പരിധിയില്ലാതെ ബ്രൗസറിൽ വേഗം മാറ്റുക', 'ടൈംലൈൻ കട്ടിംഗും 1 ക്ലിക്കിൽ ഒറിജിനൽ PNG ഫ്രെയിം സേവിംഗും', 'FPS, വീതി, 256 നിറങ്ങൾ ക്രമീകരിക്കാവുന്ന ലോക്കൽ GIF89a LZW എൻകോഡർ', 'വേവ്ഫോം ട്രിം, -16 LUFS നോർമലൈസേഷൻ, 16/24-ബിറ്റ് WAV ഓഡിയോ', '5 മിനിറ്റ് പരിധിയില്ലാതെ 60fps സ്ക്രീൻ, വിൻഡോ, മൈക്ക് റെക്കോർഡിംഗ്', 'വേവ്ഫോം കട്ട്, ഫേഡ്, -16/-14 LUFS ലൗഡ്നസ്, വേഗത, WAV എക്സ്പോർട്ട്']
  ),
  kn: pack(
    ['ವೀಡಿಯೊ ಸಂಕುಚಿತ (ಗುರಿ MB)', 'ವೀಡಿಯೊ ಪರಿವರ್ತಕ MP4 / WebM', 'ವೀಡಿಯೊ ಕತ್ತರಿಸಿ & PNG ಫ್ರೇಮ್', 'ವೀಡಿಯೊದಿಂದ GIF ಸ್ಟುಡಿಯೋ', 'ವೀಡಿಯೊದಿಂದ ಧ್ವನಿ ಪಡೆಯಿರಿ WAV', 'ವಾಟರ್‌ಮಾರ್ಕ್ ರಹಿತ ಪರದೆ ರೆಕಾರ್ಡರ್', 'ಧ್ವನಿ ಕತ್ತರಿಸುವ & LUFS ಸ್ಟುಡಿಯೋ'],
    ['Discord 10MB, WhatsApp 16MB ಮಿತಿಗೆ ಸ್ವಯಂಚಾಲಿತ ಬಿಟ್‌ರೇಟ್ ಸ್ಥಳೀಯ ಸಂಕುಚನ', 'MOV, MP4, WebM ಮತ್ತು MKV ದೈನಂದಿನ ಮಿತಿಯಿಲ್ಲದೆ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಪರಿವರ್ತಿಸಿ', 'ಟೈಮ್‌ಲೈನ್ ಕತ್ತರಿಸುವಿಕೆ ಮತ್ತು 1-ಕ್ಲಿಕ್ ಮೂಲ ರೆಸಲ್ಯೂಶನ್ PNG ಚಿತ್ರ', 'FPS, ಅಗಲ ಮತ್ತು 256 ಬಣ್ಣಗಳ ಪ್ಯಾಲೆಟ್ ಹೊಂದಿರುವ ಸ್ಥಳೀಯ GIF89a LZW', 'ವೇವ್‌ಫಾರ್ಮ್ ಟ್ರಿಮ್, -16 LUFS ನಾರ್ಮಲೈಸ್ ಮತ್ತು 16/24-ಬಿಟ್ WAV ಧ್ವನಿ', '5 ನಿಮಿಷ ಮಿತಿಯಿಲ್ಲದೆ 60fps ಪರದೆ, ವಿಂಡೋ ಮತ್ತು ಮೈಕ್ ಸ್ಥಳೀಯ ದಾಖಲೆ', 'ವೇವ್‌ಫಾರ್ಮ್ ಕಟ್, ಸ್ಮೂತ್ ಫೇಡ್, -16/-14 LUFS, ವೇಗ ಮತ್ತು WAV ರಫ್ತು']
  ),
  pa: pack(
    ['ਵੀਡੀਓ ਕੰਪਰੈੱਸ (ਟਾਰਗੇਟ MB)', 'ਵੀਡੀਓ ਕਨਵਰਟਰ MP4 / WebM', 'ਵੀਡੀਓ ਟ੍ਰਿਮ ਤੇ PNG ਫਰੇਮ', 'ਵੀਡੀਓ ਤੋਂ GIF ਸਟੂਡੀਓ ਲੋਕਲ', 'ਵੀਡੀਓ ਵਿੱਚੋਂ ਆਡੀਓ ਕੱਢੋ WAV', 'ਵਾਟਰਮਾਰਕ-ਰਹਿਤ ਸਕ੍ਰੀਨ ਰਿਕਾਰਡਰ', 'ਆਡੀਓ ਟ੍ਰਿਮਰ ਤੇ LUFS WAV'],
    ['Discord 10MB, WhatsApp 16MB ਹੱਦਾਂ ਲਈ ਆਟੋ ਬਿਟਰੇਟ ਲੋਕਲ ਕੰਪਰੈਸ਼ਨ', 'MOV, MP4, WebM ਤੇ MKV ਬਿਨਾਂ ਰੋਜ਼ਾਨਾ ਹੱਦ ਦੇ ਬ੍ਰਾਊਜ਼ਰ ਵਿੱਚ ਬਦਲੋ', 'ਟਾਈਮਲਾਈਨ ਨਾਲ ਸਹੀ ਕਟਿੰਗ ਅਤੇ 1 ਕਲਿੱਕ ਵਿੱਚ ਅਸਲ PNG ਫਰੇਮ ਸੇਵ ਕਰੋ', 'FPS, ਚੌੜਾਈ ਅਤੇ 256-ਰੰਗ ਪੈਲੇਟ ਵਾਲਾ ਲੋਕਲ GIF89a LZW ਐਨਕੋਡਰ', 'ਵੇਵਫਾਰਮ ਟ੍ਰਿਮ, -16 LUFS ਨਾਰਮਲਾਈਜ਼ੇਸ਼ਨ ਅਤੇ 16/24-ਬਿੱਟ WAV ਆਡੀਓ', '5-ਮਿੰਟ ਹੱਦ ਤੋਂ ਬਿਨਾਂ 60fps ਸਕ੍ਰੀਨ, ਵਿੰਡੋ ਤੇ ਮਾਈਕ ਲੋਕਲ ਰਿਕਾਰਡਿੰਗ', 'ਵੇਵਫਾਰਮ ਕੱਟ, ਸਮੂਥ ਫੇਡ, -16/-14 LUFS ਲਾਊਡਨੈੱਸ, ਸਪੀਡ ਤੇ WAV']
  ),
  da: pack(
    ['Komprimer Video til Mål-MB', 'Videokonverter MP4 & WebM', 'Klip Video & Gem PNG-Billede', 'Video til GIF-Studie Lokalt', 'Udtræk Lyd fra Video (WAV)', 'Skærmoptager Uden Vandmærke', 'Lydklipper & LUFS WAV-Studie'],
    ['Automatisk bitrate til Discord 10 MB, WhatsApp 16 MB og e-mail lokalt', 'Konverter MOV, MP4, WebM og MKV i browseren uden daglige kvoter', 'Visuel In/Out-tidslinje og øjeblikkeligt PNG-frame i fuld opløsning', 'Lokal GIF89a LZW-koder med FPS, bredde og 64–256 farvepalet', 'Udtræk lydspor med bølgeformsklip, -16 LUFS og 16/24-bit WAV', 'Optag skærm, vindue eller fane op til 60fps med mikrofon helt uden grænse', 'Bølgeformsklip, bløde fades, -16/-14 LUFS normalisering og 24-bit WAV']
  ),
  fi: pack(
    ['Pakkaa Video Tavoitekokoon (MB)', 'Videomuunnin MP4 / WebM', 'Leikkaa Video & PNG-Kuvakaappaus', 'Video GIF-Animaatioksi (LZW)', 'Irrota Ääni Videosta (WAV)', 'Näytön Tallennin Ilman Vesileimaa', 'Äänen Leikkaus & LUFS WAV'],
    ['Automaattinen bittinopeus Discord 10 MB-, WhatsApp 16 MB- ja sähköpostirajoihin', 'Muunna MOV, MP4, WebM ja MKV selaimessa paikallisesti ilman päivärajaa', 'Visuaalinen In/Out-aikajana ja alkuperäistarkkuuden PNG-ruutukaappaus', 'Paikallinen GIF89a LZW-enkooderi FPS-, leveys- ja väripalettisäädöillä', 'Irrota ääniraita aaltomuotoleikkauksella, -16 LUFS ja 16/24-bit WAV', 'Tallenna näyttö, ikkuna tai välilehti jopa 60fps mikrofonilla ilman aikarajaa', 'Aaltomuodon leikkaus, pehmeät häivytykset, -16/-14 LUFS ja nopeudensäätö']
  ),
  nb: pack(
    ['Komprimer Video til Valgt MB', 'Videokonverterer i MP4 / WebM', 'Trim Video og Lagre PNG-Ramme', 'Lag GIF fra Video Lokalt', 'Hent Ut Lyd fra Video (WAV)', 'Skjermopptaker Uten Vannmerke', 'Lydklipp og LUFS WAV-Studio'],
    ['Automatisk bitrate for Discord 10 MB, WhatsApp 16 MB og e-post lokalt', 'Konverter MOV, MP4, WebM og MKV direkte i nettleseren uten dagskvoter', 'Visuell In/Out-tidslinje og 1-klikks PNG-bilde i original oppløsning', 'Lokal GIF89a LZW-koder med valg av FPS, bredde og 64–256 farger', 'Hent lydspor med bølgeformklipp, -16 LUFS og 16/24-bit studio WAV', 'Ta opp skjerm, vindu eller fane opptil 60fps med mikrofon uten 5-min grense', 'Bølgeformklipp, myke overganger, -16/-14 LUFS, tempo og 24-bit WAV']
  ),
  sk: pack(
    ['Komprimovať Video na Cieľ MB', 'Prevodník Videa MP4 / WebM', 'Orezať Video a Snímka PNG', 'Prevod Videa na GIF (LZW)', 'Extrahovať Zvuk z Videa WAV', 'Nahrávanie Obrazovky Bez Loga', 'Strih Audia a Štúdio WAV LUFS'],
    ['Automatický dátový tok pre limity Discord 10 MB, WhatsApp 16 MB a e-mail', 'Prevádzajte MOV, MP4, WebM a MKV lokálne v prehliadači bez denných limitov', 'Vizuálna časová os In/Out a okamžité uloženie snímky PNG v plnej kvalite', 'Lokálny GIF89a LZW kodér s voľbou FPS, šírky a palety až 256 farieb', 'Oddelenie zvukovej stopy so strihom vlny, -16 LUFS a 16/24-bitovým WAV', 'Nahrávajte obrazovku, okno či kartu do 60fps s mikrofónom bez limitu', 'Strih zvukovej vlny, plynulé prechody, -16/-14 LUFS, rýchlosť a WAV']
  ),
  bg: pack(
    ['Компресирай Видео до Цел MB', 'Конвертор за Видео MP4 / WebM', 'Изрежи Видео и Снимка PNG', 'Конвертор Видео към GIF (LZW)', 'Извлечи Аудио от Видео WAV', 'Запис на Екран Без Воден Знак', 'Изрязване на Аудио и LUFS WAV'],
    ['Автоматичен битрейт за лимитите на Discord 10 MB, WhatsApp 16 MB и имейл', 'Конвертирай MOV, MP4, WebM и MKV локално в браузъра без дневни квоти', 'Визуална времева линия In/Out и мигновен кадър PNG в пълна резолюция', 'Локален GIF89a LZW енкодер с избор на FPS, ширина и палитра 256 цвята', 'Отделяне на звук с изрязване на вълната, -16 LUFS и 16/24-битов WAV', 'Запис на екран, прозорец или раздел до 60fps с микрофон без 5-мин лимит', 'Изрязване на вълна, плавни преходи, -16/-14 LUFS, скорост и WAV']
  ),
  hr: pack(
    ['Komprimiraj Video na Cilj MB', 'Pretvarač Videa MP4 / WebM', 'Izreži Video i Spremi PNG', 'Video u GIF Studio Lokalno', 'Izdvoji Zvuk iz Videa (WAV)', 'Snimač Zaslona Bez Vodenog Žiga', 'Izrezivanje Zvuka i LUFS WAV'],
    ['Automatski bitrate za ograničenja Discord 10 MB, WhatsApp 16 MB i e-pošte', 'Pretvaraj MOV, MP4, WebM i MKV u pregledniku bez dnevnih ograničenja', 'Vizualna vremenska crta In/Out i 1-klik PNG snimka u izvornoj rezoluciji', 'Lokalni GIF89a LZW koder s kontrolom FPS-a, širine i palete 256 boja', 'Izdvoji audio zapis uz rezanje valnog oblika, -16 LUFS i 16/24-bit WAV', 'Snimaj zaslon, prozor ili karticu do 60fps s mikrofonom bez ograničenja', 'Rezanje valnog oblika, glatki prijelazi, -16/-14 LUFS, brzina i WAV']
  ),
  sr: pack(
    ['Компримуј Видео на Циљ MB', 'Конвертор Видеа MP4 / WebM', 'Исеци Видео и Сачувај PNG', 'Видео у GIF Студио Локално', 'Извуци Звук из Видеа (WAV)', 'Снимач Екрана Без Воденог Жига', 'Исецање Звука и LUFS WAV'],
    ['Аутоматски битрејт за лимите Discord 10 MB, WhatsApp 16 MB и имејла', 'Конвертуј MOV, MP4, WebM и MKV у прегледачу без дневних ограничења', 'Визуелна временска линија In/Out и 1-клик PNG снимак у пуној резолуцији', 'Локални GIF89a LZW кодер са избором FPS-а, ширине и палете 256 боја', 'Издвоји аудио запис уз резање таласа, -16 LUFS и 16/24-битни WAV', 'Снимај екран, прозор или картицу до 60fps са микрофоном без лимита', 'Исецање аудио таласа, благи прелази, -16/-14 LUFS, брзина и WAV']
  ),
  ca: pack(
    ['Comprimir Vídeo a MB Exacte', 'Convertidor de Vídeo MP4/WebM', 'Retallar Vídeo i Capturar PNG', 'Convertir Vídeo a GIF Local', 'Extreure Àudio de Vídeo WAV', 'Gravador de Pantalla Sense Marca', 'Retall d’Àudio i Estudi LUFS'],
    ['Bitrate automàtic per als límits Discord 10MB, WhatsApp 16MB i correu', 'Converteix MOV, MP4, WebM i MKV al navegador sense quotes diàries', 'Línia de temps visual In/Out i captura instantània de fotogrames PNG', 'Codificador local GIF89a LZW amb control d’FPS, amplada i 256 colors', 'Separa pistes d’àudio amb retall d’ona, -16 LUFS i WAV de 16/24 bits', 'Grava pantalla, finestra o pestanya fins a 60fps amb micròfon gratis', 'Retall de forma d’ona, foses suaus, -16/-14 LUFS, velocitat i WAV']
  ),
  sw: pack(
    ['Bana Video Hadi Ukubwa wa MB', 'Kigeuzi cha Video MP4 / WebM', 'Kata Video na Piga Picha PNG', 'Video Hadi GIF89a Ndani', 'Toa Sauti Kwenye Video (WAV)', 'Kirekodi Skrini Bila Alama', 'Kikata Sauti na Studio WAV'],
    ['Kokotoa bitrate kiotomatiki kwa Discord 10MB, WhatsApp 16MB na barua pepe', 'Badilisha MOV, MP4, WebM na MKV moja kwa moja kwenye kivinjari bila kikomo', 'Mstari wa muda wa In/Out na kunasa fremu ya PNG kwa ubora kamili', 'Kisimba GIF89a LZW cha ndani chenye udhibiti wa FPS, upana na rangi 256', 'Tenganisha sauti na video kwa ukataji wa wimbi, -16 LUFS na WAV 24-bit', 'Rekodi skrini, dirisha au kichupo hadi 60fps na maikrofoni bila kikomo', 'Kata wimbi la sauti, fifisha laini, -16/-14 LUFS, kasi na pakua WAV']
  ),
  ne: pack(
    ['भिडियो कम्प्रेस (लक्ष्य MB)', 'भिडियो कन्भर्टर MP4 / WebM', 'भिडियो काट्नुहोस् र PNG फ्रेम', 'भिडियोबाट GIF स्टुडियो लोकल', 'भिडियोबाट अडियो निकाल्नुहोस्', 'वाटरमार्क बिना स्क्रिन रेकर्डर', 'अडियो ट्रिमर र LUFS WAV'],
    ['Discord 10MB र WhatsApp 16MB सीमाका लागि स्वचालित बिटरेट लोकल कम्प्रेसन', 'MOV, MP4, WebM र MKV दैनिक सीमा बिना ब्राउजरमै रूपान्तरण गर्नुहोस्', 'दृश्य टाइमलाइनबाट काट्नुहोस् र 1 क्लिकमा मूल रिजोलुसन PNG सेभ गर्नुहोस्', 'FPS, चौडाइ र 256 रङ प्यालेटसहित लोकल GIF89a LZW एनिमेसन', 'वेभफर्म ट्रिम, -16 LUFS नर्मलाइजेसन र 16/24-बिट WAV अडियो निकाल्नुहोस्', '5 मिनेट सीमा बिना 60fps स्क्रिन, विन्डो र माइक लोकल रेकर्डिङ', 'वेभफर्म कट, स्मूथ फेड, -16/-14 LUFS लाउडनेस, गति र WAV निर्यात']
  ),
  uz: pack(
    ['Videoni Aniq MB gacha Siqish', 'Video Konverter MP4 / WebM', 'Videoni Kesish va PNG Kadr', 'Videodan GIF Yaratish (LZW)', 'Videodan Ovoz Ajratish (WAV)', 'Suv Belgisiz Ekran Yozish', 'Audio Kesish va LUFS WAV'],
    ['Discord 10MB, WhatsApp 16MB va pochta limitlari uchun avtomatik bitreyt', 'MOV, MP4, WebM va MKV fayllarini kunlik cheklovsiz brauzerda o‘zgartiring', 'In/Out vaqt chizig‘i va 1 bosishda asl sifatli PNG kadr olish', 'FPS, kenglik va 256 rang palitrali mahalliy GIF89a LZW kodlovchi', 'To‘lqin kesish, -16 LUFS normallashtirish va 16/24-bit WAV chiqarish', '5 daqiqalik cheklovsiz 60fps ekran, oyna va mikrofonni mahalliy yozish', 'Audio to‘lqinni kesish, yumshoq o‘tish, -16/-14 LUFS, tezlik va WAV']
  ),
  az: pack(
    ['Videonu Hədəf MB-a Sıxma', 'Video Çevirici MP4 / WebM', 'Video Kəsmə və PNG Kadr', 'Videodan GIF Studiyası (LZW)', 'Videodan Səs Çıxarma (WAV)', 'Filigransız Ekran Qeydedici', 'Səs Kəsmə və LUFS WAV'],
    ['Discord 10MB, WhatsApp 16MB və e-poçt üçün avtomatik yerli bitreyt', 'MOV, MP4, WebM və MKV fayllarını gündəlik limit olmadan brauzerdə çevir', 'Vizual In/Out zaman xətti və 1 kliklə orijinal keyfiyyətli PNG kadr', 'FPS, en və 256 rəng palitralı yerli GIF89a LZW kodlayıcı', 'Dalğa forması kəsmə, -16 LUFS səviyyələmə və 16/24-bit WAV ixracı', '5 dəqiqə limiti olmadan 60fps ekran, pəncərə və mikrofon qeydi', 'Dalğa kəsimi, hamar keçid, -16/-14 LUFS, sürət və 24-bit WAV']
  ),
  kk: pack(
    ['Бейнені Нақты МБ-ға Сығу', 'Бейне Түрлендіргіш MP4 / WebM', 'Бейнені Кесу және PNG Кадр', 'Бейнеден GIF Жасау (LZW)', 'Бейнеден Дыбыс Алу (WAV)', 'Белгісіз Экран Жазу Құралы', 'Аудио Кесу және LUFS WAV'],
    ['Discord 10 МБ, WhatsApp 16 МБ шектеуіне автоматты битрейт есептеу', 'MOV, MP4, WebM және MKV файлдарын күндік шектеусіз браузерде өңдеу', 'In/Out уақыт шкаласы және 1 басумен түпнұсқа сападағы PNG кадр сақтау', 'FPS, ені және 256 түсті палитрасы бар жергілікті GIF89a LZW кодері', 'Толқынды кесу, -16 LUFS деңгейлеу және 16/24-бит WAV дыбыс шығару', '5 минуттық шектеусіз 60fps экран, терезе және микрофонды жазу', 'Аудио толқынды кесу, жұмсақ өту, -16/-14 LUFS, жылдамдық және WAV']
  ),
  lt: pack(
    ['Suspausti Vaizdą iki Tikslo MB', 'Vaizdo Keitiklis MP4 / WebM', 'Apkarpyti Vaizdą ir PNG Kadras', 'Vaizdas į GIF Studija (LZW)', 'Ištraukti Garsą iš Vaizdo WAV', 'Ekrano Įrašymas Be Vandens Ženklo', 'Garso Karpymas ir LUFS WAV'],
    ['Automatinis bitreitas Discord 10 MB, WhatsApp 16 MB ir el. pašto riboms', 'Konvertuokite MOV, MP4, WebM ir MKV naršyklėje be dienos limitų', 'Vaizdinė In/Out laiko juosta ir akimirksniu išsaugomas PNG kadras', 'Vietinis GIF89a LZW koduotuvas su FPS, pločio ir 256 spalvų valdymu', 'Atskirkite garso takelį su bangos karpymu, -16 LUFS ir 16/24 bitų WAV', 'Įrašykite ekraną, langą ar kortelę iki 60fps su mikrofonu be 5 min. ribos', 'Garso bangos karpymas, sklandus slopinimas, -16/-14 LUFS, greitis ir WAV']
  ),
  sl: pack(
    ['Stisni Video na Ciljno MB', 'Pretvornik Videa MP4 / WebM', 'Obreži Video in Zajem PNG', 'Video v GIF Studio Lokalno', 'Izvleci Zvok iz Videa (WAV)', 'Snemalnik Zaslona Brez Žiga', 'Obrezovanje Zvoka in LUFS WAV'],
    ['Samodejna bitna hitrost za omejitve Discord 10 MB, WhatsApp 16 MB in e-pošte', 'Pretvarjaj MOV, MP4, WebM in MKV v brskalniku brez dnevnih omejitev', 'Vizualna časovnica In/Out in takojšen zajem PNG slike v polni ločljivosti', 'Lokalni GIF89a LZW kodirnik z izbiro FPS, širine in palete 256 barv', 'Loči zvočno sled z obrezovanjem vala, -16 LUFS in 16/24-bitnim WAV', 'Snemaj zaslon, okno ali zavihek do 60fps z mikrofonom brez omejitve', 'Rezanje valovne oblike, gladki prehodi, -16/-14 LUFS, hitrost in WAV']
  ),
  ka: pack(
    ['ვიდეოს შეკუმშვა მიზნობრივ MB-მდე', 'ვიდეო კონვერტერი MP4 / WebM', 'ვიდეოს მოჭრა და PNG კადრი', 'ვიდეოდან GIF სტუდია (LZW)', 'ვიდეოდან ხმის ამოღება WAV', 'ეკრანის ჩამწერი ჭვირნიშნის გარეშე', 'აუდიოს მოჭრა და LUFS WAV'],
    ['ავტომატური ბიტრეიტი Discord 10MB და WhatsApp 16MB ლიმიტებისთვის ლოკალურად', 'გადაიყვანეთ MOV, MP4, WebM და MKV ბრაუზერში დღიური ლიმიტის გარეშე', 'ვიზუალური დროის ზოლი და 1 დაწკაპუნებით ორიგინალი PNG კადრის შენახვა', 'ლოკალური GIF89a LZW კოდერი FPS, სიგანისა და 256-ფერიანი პალიტრით', 'გამოყავით აუდიო ტალღის მოჭრით, -16 LUFS ნორმალიზებით და 24-ბიტიანი WAV-ით', 'ჩაიწერეთ ეკრანი, ფანჯარა ან ჩანართი 60fps-მდე მიკროფონით დროის შეზღუდვის გარეშე', 'აუდიო ტალღის მოჭრა, რბილი გადასვლა, -16/-14 LUFS, სიჩქარე და WAV']
  ),
  lv: pack(
    ['Saspiest Video līdz Mērķa MB', 'Video Pārveidotājs MP4 / WebM', 'Apgriezt Video un PNG Kadrs', 'Video uz GIF Studija (LZW)', 'Izvilkt Audio no Video (WAV)', 'Ekrāna Ierakstītājs Bez Ūdenszīmes', 'Audio Apgriešana un LUFS WAV'],
    ['Automātisks bitreits Discord 10 MB, WhatsApp 16 MB un e-pasta limitiem', 'Konvertējiet MOV, MP4, WebM un MKV pārlūkā lokāli bez dienas kvotām', 'Vizuāla In/Out laika skala un tūlītējs pilnas izšķirtspējas PNG kadrs', 'Lokāls GIF89a LZW kodētājs ar FPS, platuma un 256 krāsu paletes izvēli', 'Atdaliet skaņas celiņu ar viļņa griešanu, -16 LUFS un 16/24 bitu WAV', 'Ierakstiet ekrānu, logu vai cilni līdz 60fps ar mikrofonu bez 5 min limita', 'Skaņas viļņa griešana, vienmērīga izzušana, -16/-14 LUFS, ātrums un WAV']
  ),
  et: pack(
    ['Paki Video Sihtsuurusesse MB', 'Videoteisendaja MP4 / WebM', 'Lõika Videot ja Salvesta PNG', 'Video GIF-iks Stuudio (LZW)', 'Eralda Heli Videost (WAV)', 'Ekraanisalvesti Vesimärgita', 'Helilõikur ja LUFS WAV-Stuudio'],
    ['Automaatne bitikiirus Discord 10 MB, WhatsApp 16 MB ja e-posti piiridele', 'Teisenda MOV, MP4, WebM ja MKV brauseris lokaalselt ilma päevalimiidita', 'Visuaalne In/Out ajajoon ja ühe klõpsuga täislahutuses PNG-kaader', 'Lokaalne GIF89a LZW-kooder FPS-i, laiuse ja 256 värvi paletiga', 'Eralda helirada lainekuju lõikuse, -16 LUFS-i ja 16/24-bitise WAV-iga', 'Salvesta ekraani, akent või vahelehte kuni 60fps mikrofoniga ajapiiranguta', 'Lainekuju lõikus, sujuv hajutus, -16/-14 LUFS, kiirus ja 24-bitine WAV']
  ),
};
