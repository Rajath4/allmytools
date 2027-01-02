/**
 * Wave 2C native i18n slugs and tool copy across all 56 supported locales
 * for 4 AI Audio, Denoise, Vocal Removal & Speech studios:
 *   audio-enhance, vocal-remover, ai-transcribe, ai-tts
 */

export const WAVE2C_EN_SLUGS = [
  'remove-background-noise',
  'vocal-remover',
  'transcribe-audio',
  'text-to-speech',
];

export const WAVE2C_TOOL_IDS = [
  'audio-enhance',
  'vocal-remover',
  'ai-transcribe',
  'ai-tts',
];

// [remove-background-noise, vocal-remover, transcribe-audio, text-to-speech]
const SLUG_ROWS = {
  zh: ['yinpin-jiangzao', 'ren-sheng-fenli', 'yinpin-zhuan-wenzi', 'wenzi-zhuan-yuyin'],
  es: ['quitar-ruido-audio', 'eliminar-voz-cancion', 'transcribir-audio', 'texto-a-voz'],
  ar: ['izalat-dawda-sawt', 'azl-sawt-mughanni', 'tafrigh-sawt', 'nass-ila-sawt'],
  id: ['hapus-noise-audio', 'pemisah-vokal', 'transkrip-audio', 'teks-ke-suara'],
  pt: ['remover-ruido-audio', 'remover-vocal', 'transcrever-audio', 'texto-para-voz'],
  fr: ['reduire-bruit-audio', 'supprimer-voix-chanson', 'transcrire-audio', 'texte-en-voix'],
  ja: ['onsei-noizu-jokyo', 'bokaru-jokyo', 'onsei-mojiokoshi', 'tekisuto-yomiage'],
  ru: ['ubrat-shum-audio', 'udalit-vokal', 'transkribatsiya-audio', 'tekst-v-rech'],
  de: ['audio-entrauschen', 'gesang-entfernen', 'audio-transkribieren', 'text-zu-sprache'],
  hi: ['audio-shor-hataye', 'vocal-hataye', 'audio-se-text', 'text-se-awaz'],
  ko: ['odio-soeum-jegeo', 'bokeol-jegeo', 'eumseong-tekseuteu', 'tekseuteu-eumseong'],
  it: ['rimuovi-rumore-audio', 'rimuovi-voce-canzone', 'trascrivi-audio', 'testo-in-voce'],
  tr: ['ses-gurultu-temizle', 'vokal-ayirici', 'ses-metne-cevir', 'metinden-sese'],
  vi: ['loc-tieng-on-am-thanh', 'tach-giong-hat', 'chuyen-giong-noi-van-ban', 'van-ban-thanh-giong-noi'],
  bn: ['odio-nayej-dur', 'bhokal-rimubhar', 'odio-theke-tekst', 'tekst-theke-bhyes'],
  th: ['lot-siang-ropkuan', 'yaek-siang-rong', 'thot-siang-pen-khokhwam', 'plang-khokhwam-pen-siang'],
  pl: ['odszumianie-audio', 'usuwanie-wokalu', 'transkrypcja-audio', 'tekst-na-mowe'],
  nl: ['ruis-verwijderen-audio', 'zang-verwijderen', 'audio-transcriberen', 'tekst-naar-spraak'],
  'zh-tw': ['yinxun-jiangzao', 'rensheng-quchu', 'yinxun-zhuan-wenzi', 'wenzi-zhuan-yuyin-tw'],
  ms: ['buang-hingar-audio', 'pengasing-vokal', 'transkripsi-audio', 'teks-ke-suara-ms'],
  uk: ['prybraty-shum-audio', 'vydalyty-vokal', 'transkrybatsiya-audio', 'tekst-u-movlennya'],
  fa: ['hazf-noyz-seda', 'jodasazi-seda-khanande', 'tabdil-seda-be-matn', 'tabdil-matn-be-seda'],
  ur: ['audio-shor-khatam', 'vocal-remover-ur', 'audio-to-text-ur', 'text-to-speech-ur'],
  ta: ['oli-iraichal-neekku', 'kural-pirippu', 'oli-urai-maatram', 'urai-kural-maatram'],
  te: ['adiyo-nayis-tolaginchu', 'vokal-rimuvar', 'adiyo-nundi-tekst', 'tekst-nundi-matalu'],
  mr: ['audio-gongat-kadha', 'vocal-kadha', 'audio-te-majkur', 'majkur-te-awaj'],
  gu: ['audio-shor-dur', 'vocal-remover-gu', 'audio-thi-tekst', 'tekst-thi-awaj'],
  fil: ['alisin-ingay-audio', 'alisin-boses-kanta', 'isalin-audio-teksto', 'teksto-sa-boses'],
  he: ['hasarat-raash-audio', 'hafradat-shira', 'timlul-audio', 'tekst-le-dibbur'],
  cs: ['odstranit-sum-audio', 'odstranit-zpev', 'prepis-audia', 'text-na-rec'],
  ro: ['elimina-zgomot-audio', 'eliminare-voce', 'transcriere-audio', 'text-in-voce'],
  sv: ['ta-bort-brus-ljud', 'ta-bort-sang', 'transkribera-ljud', 'text-till-tal'],
  hu: ['hang-zajszures', 'enek-eltavolitas', 'hang-atiras', 'szoveg-felolvasas'],
  el: ['afairesi-thoryvou', 'afairesi-fonis', 'apomagnetofonisi', 'keimeno-se-omilia'],
  ml: ['audio-noise-neekkam', 'vocal-remover-ml', 'audio-to-text-ml', 'text-to-speech-ml'],
  kn: ['dhvani-shabda-tege', 'gayana-pratyekisu', 'dhvani-pathya', 'pathya-dhvani'],
  pa: ['audio-shor-hatao', 'vocal-remover-pa', 'audio-to-text-pa', 'text-to-speech-pa'],
  da: ['fjern-stoej-lyd', 'fjern-vokal', 'transskriber-lyd', 'tekst-til-tale'],
  fi: ['poista-kohina-aani', 'poista-laulu', 'litteroi-aani', 'teksti-puheeksi'],
  nb: ['fjern-stoy-lyd', 'fjern-vokal-nb', 'transkriber-lyd-nb', 'tekst-til-tale-nb'],
  sk: ['odstranit-sum-sk', 'odstranit-spev', 'prepis-audia-sk', 'text-na-rec-sk'],
  bg: ['premahni-shum-audio', 'premahni-vokal', 'transkribirane-audio', 'tekst-kam-rech'],
  hr: ['ukloni-sum-zvuka', 'ukloni-vokal', 'transkribiraj-zvuk', 'tekst-u-govor'],
  sr: ['ukloni-sum-zvuka-sr', 'ukloni-vokal-sr', 'transkribuj-zvuk', 'tekst-u-govor-sr'],
  ca: ['treure-soroll-audio', 'eliminar-veu', 'transcriure-audio', 'text-a-veu'],
  sw: ['ondoa-kelele-sauti', 'tenganisha-sauti-wimbo', 'andika-sauti', 'maandishi-kuwa-sauti'],
  ne: ['audio-shor-hataunuhos', 'vocal-remover-ne', 'audio-bata-path', 'path-bata-awaj'],
  uz: ['audio-shovqin-olish', 'vokal-ajratish', 'audioni-matnga', 'matndan-nutqqa'],
  az: ['ses-kuy-temizle', 'vokal-ayirma', 'sesi-metne-cevir', 'metnden-nitqe'],
  kk: ['audio-shu-ketiru', 'vokal-bolu', 'audiony-matin', 'matindi-dybystau'],
  lt: ['pasalinti-triuksma', 'pasalinti-vokala', 'transkribuoti-garsa', 'tekstas-i-kalba'],
  sl: ['odstrani-sum-zvoka', 'odstrani-vokal', 'prepisi-zvok', 'besedilo-v-govor'],
  ka: ['khmauris-moshoreba', 'vokalis-gamoyofa', 'audio-transkripcia', 'tekstis-gakhmovaneba'],
  lv: ['nonemt-troksni-audio', 'nonemt-vokalu', 'transkribet-audio', 'teksts-uz-runu'],
  et: ['eemalda-mura-heli', 'eemalda-vokaal', 'transkribeeri-heli', 'tekst-koneks'],
};

export const WAVE2C_LOCALIZED_SLUGS = Object.fromEntries(
  Object.entries(SLUG_ROWS).map(([locale, vals]) => [
    locale,
    Object.fromEntries(WAVE2C_EN_SLUGS.map((enSlug, i) => [enSlug, vals[i]])),
  ])
);

function pack(names, taglines) {
  return Object.fromEntries(
    WAVE2C_TOOL_IDS.map((id, i) => [
      id,
      { name: names[i], tagline: taglines[i], h1: names[i] },
    ])
  );
}

// [audio-enhance, vocal-remover, ai-transcribe, ai-tts]
export const WAVE2C_TOOL_COPY = {
  en: pack(
    ['Remove Background Noise & Enhance Voice', 'Vocal Remover & Karaoke Stem Mixer', 'Audio Transcription & SRT Subtitle Studio', 'Local Text-to-Speech & Voiceover Studio'],
    ['STFT Wiener spectral denoise, 50/60Hz hum notch, HPF & -16 LUFS A/B', '3-band Mid/Side vocal isolation & bass-preserving karaoke backing tracks', 'Auto-VAD speech timing, live mic dictation & 42-char wrapped SRT/VTT', 'Unlimited script neural OS playback, pacing timeline, .WAV & .SRT export']
  ),
  zh: pack(
    ['音频降噪与人声增强工作室', '人声消除与伴奏分轨混音', '本地音频转字幕 SRT / VTT', '本地文字转语音与配音工作室'],
    ['STFT 维纳谱降噪、50/60Hz 电流声陷波、高通滤波与 -16 LUFS 对比', '三频段 Mid/Side 人声分离，保留低音冲击力的卡拉 OK 伴奏与清唱导出', '自动 VAD 语音分段、麦克风实时听写与 42 字符标准 SRT/VTT 字幕导出', '无字数限制调用本地系统神经语音朗读，支持语速音调、WAV 与 SRT 导出']
  ),
  es: pack(
    ['Quitar Ruido de Fondo y Mejorar Voz', 'Separador de Voz y Karaoke Local', 'Transcribir Audio y Subtítulos SRT', 'Texto a Voz y Estudio de Locución'],
    ['Supresión espectral STFT Wiener, filtro 50/60Hz, paso alto y -16 LUFS', 'Separación Mid/Side en 3 bandas conservando graves para karaoke y acapella', 'Detección VAD automática, dictado por micrófono y exportación SRT/VTT', 'Lectura neuronal local sin límite de caracteres, línea de tiempo, WAV y SRT']
  ),
  ar: pack(
    ['إزالة الضوضاء وتحسين الصوت محليًا', 'عزل صوت المغني وصنع كاريوكي', 'تفريغ الصوت وإنشاء ترجمة SRT/VTT', 'تحويل النص إلى كلام وتعليق صوتي'],
    ['تنظيف التشويش الطيفي STFT وإزالة همهمة 50/60 هرتز وتطبيع -16 LUFS', 'فصل الصوت والموسيقى بثلاث نطاقات مع الحفاظ على الباس القوي للكاريوكي', 'تقطيع صوتي تلقائي VAD وإملاء مباشر بالميكروفون وتصدير SRT و VTT', 'قراءة نصوص غير محدودة بأصوات النظام المحلية مع تصدير WAV وترجمة SRT']
  ),
  id: pack(
    ['Hapus Noise & Tingkatkan Suara Lokal', 'Pemisah Vokal & Karaoke 3-Band', 'Transkrip Audio & Editor SRT/VTT', 'Teks ke Suara & Studio Voiceover'],
    ['Reduksi noise spektral STFT Wiener, filter dengung 50/60Hz & -16 LUFS', 'Pemisahan Mid/Side 3-band menjaga bass tetap kuat untuk karaoke & akapela', 'Deteksi ucapan VAD otomatis, dikte mikrofon langsung & ekspor SRT/VTT', 'Pemutaran suara sistem lokal tanpa batas karakter, linimasa, WAV & SRT']
  ),
  pt: pack(
    ['Remover Ruído de Fundo e Melhorar Voz', 'Removedor de Vocal e Mixer Karaoke', 'Transcrever Áudio e Legendas SRT', 'Texto para Voz e Estúdio Locução'],
    ['Redução espectral STFT Wiener, filtro 50/60Hz, passa-alta e -16 LUFS A/B', 'Separação Mid/Side em 3 bandas preservando graves para karaokê e acapella', 'Segmentação VAD automática, ditado ao vivo e exportação SRT/VTT limpa', 'Leitura neural local sem limite de caracteres, ritmo, guia WAV e SRT']
  ),
  fr: pack(
    ['Supprimer Bruit de Fond & Voix Studio', 'Séparateur Voix & Karaoké Local', 'Transcrire Audio & Sous-Titres SRT', 'Synthèse Vocale & Studio Voix Off'],
    ['Débruitage spectral STFT Wiener, filtre 50/60Hz, passe-haut et -16 LUFS', 'Séparation Mid/Side 3 bandes préservant les basses pour karaoké et acapella', 'Détection VAD automatique, dictée micro en direct et export SRT/VTT 42c', 'Lecture vocale locale illimitée, rythme par phrase et export WAV & SRT']
  ),
  ja: pack(
    ['音声ノイズ除去＆ポッドキャスト補正', 'ボーカル除去＆カラオケ音源分離', '音声文字起こし＆SRT/VTT 字幕作成', 'ローカル音声読み上げ＆ナレーション'],
    ['STFT ウィーナーノイズ除去、50/60Hz ハム除去、-16 LUFS A/B 比較', '低音を残す 3 バンド Mid/Side 分離でカラオケ伴奏とアカペラ WAV 出力', '自動 VAD 発話区間検出、マイク音声入力、42 文字折り返し SRT/VTT 出力', '文字数制限ゼロでローカル音声再生、所要時間タイムライン・WAV・SRT 出力']
  ),
  ru: pack(
    ['Удаление Шума и Улучшение Голоса', 'Удаление Вокала и Караоке Микшер', 'Транскрибация Аудио и Субтитры SRT', 'Озвучка Текста и Студия Диктора'],
    ['Спектральное шумоподавление STFT, режектор 50/60 Гц и -16 LUFS A/B', '3-полосное Mid/Side разделение вокала с сохранением баса для караоке', 'Автосегментация речи VAD, живая диктовка с микрофона и экспорт SRT/VTT', 'Озвучка без лимита символов голосами системы, тайминг, WAV и SRT']
  ),
  de: pack(
    ['Hintergrundgeräusche Entfernen (DSP)', 'Gesang Entfernen & Karaoke-Mixer', 'Audio Transkribieren & SRT/VTT', 'Text-zu-Sprache & Voiceover-Studio'],
    ['STFT-Wiener-Entrauschung, 50/60-Hz-Brummfilter, Hochpass & -16 LUFS A/B', '3-Band-Mid/Side-Trennung mit Bass-Erhalt für Karaoke & Acapella-WAV', 'Automatische VAD-Segmentierung, Live-Mikrofondiktat & 42-Zeichen-SRT/VTT', 'Unbegrenzte lokale Systemstimmen, Satz-Timing, Offline-WAV & SRT-Export']
  ),
  hi: pack(
    ['ऑडियो से बैकग्राउंड शोर हटाएं', 'वोकल रिमूवर और कराओके स्टैम मिक्सर', 'ऑडियो ट्रांसक्रिप्शन और SRT सबटाइटल', 'लोकल टेक्स्ट-टू-स्पीच व वॉयसओवर'],
    ['STFT वीनर स्पेक्ट्रल डीनॉइज़, 50/60Hz हम नॉच और -16 LUFS A/B प्रीव्यू', 'बास सुरक्षित रखने वाला 3-बैंड Mid/Side वोकल व कराओके WAV सेपरेटर', 'ऑटो VAD स्पीच टाइमिंग, लाइव माइक डिक्टेशन और SRT/VTT एक्सपोर्ट', 'बिना अक्षर सीमा के लोकल वॉयस प्लेबैक, स्क्रिप्ट टाइमलाइन, WAV व SRT']
  ),
  ko: pack(
    ['오디오 배경 소음 제거 및 음성 보정', '보컬 제거 및 노래방 MR 스템 믹서', '오디오 자막 생성 및 SRT/VTT 편집', '로컬 텍스트 음성 변환 보이스오버'],
    ['STFT 위너 스펙트럼 노이즈 제거, 50/60Hz 험 노치 및 -16 LUFS A/B 비교', '저음 베이스를 살리는 3밴드 Mid/Side 보컬·반주 분리 및 WAV 저장', '자동 VAD 발화 구간 감지, 실시간 마이크 받아쓰기 및 SRT/VTT 내보내기', '글자 수 제한 없는 시스템 음성 읽기, 문장별 타이밍, WAV 및 SRT 저장']
  ),
  it: pack(
    ['Rimuovi Rumore di Fondo e Voce HD', 'Rimozione Voce e Mixer Karaoke', 'Trascrizione Audio e Sottotitoli SRT', 'Sintesi Vocale e Studio Voiceover'],
    ['Riduzione spettrale STFT Wiener, filtro 50/60Hz, passa-alto e -16 LUFS', 'Separazione Mid/Side a 3 bande con bassi integri per karaoke e acapella', 'Segmentazione VAD locale, dettatura microfono live ed export SRT/VTT', 'Voci locali senza limiti di caratteri, timeline ritmo, WAV e SRT']
  ),
  tr: pack(
    ['Ses Arka Plan Gürültüsü Temizleme', 'Vokal Ayırıcı ve Karaoke Mikseri', 'Ses Deşifre ve SRT/VTT Altyazı', 'Yerel Metinden Sese ve Seslendirme'],
    ['STFT Wiener gürültü azaltma, 50/60Hz uğultu filtresi ve -16 LUFS A/B', 'Bası koruyan 3 bantlı Mid/Side vokal ayırma ve karaoke WAV dışa aktarım', 'Otomatik VAD konuşma zamanlama, canlı mikrofon dikte ve SRT/VTT çıktı', 'Karakter sınırı olmadan yerel seslendirme, zamanlama, WAV ve SRT indir']
  ),
  vi: pack(
    ['Khử Tiếng Ồn & Nâng Cao Giọng Nói', 'Tách Giọng Hát & Beat Karaoke 3 Dải', 'Tạo Phụ Đề SRT / VTT Từ Âm Thanh', 'Chuyển Văn Bản Thành Giọng Nói Cục Bộ'],
    ['Lọc nhiễu phổ STFT Wiener, cắt ù 50/60Hz, lọc trầm và chuẩn -16 LUFS', 'Tách Mid/Side 3 băng tần giữ trọn âm trầm cho beat karaoke và acapella', 'Tự động phát hiện giọng nói VAD, đọc chính tả micro và xuất SRT/VTT', 'Đọc văn bản không giới hạn ký tự bằng giọng hệ thống, xuất WAV & SRT']
  ),
  bn: pack(
    ['অডিও ব্যাকগ্রাউন্ড নয়েজ দূর করুন', 'ভোকাল রিমুভার ও কারাওকে মিক্সার', 'অডিও ট্রান্সক্রিপশন ও SRT সাবটাইটেল', 'লোকাল টেক্সট-টু-স্পিচ ভয়েসওভার'],
    ['STFT উইনার স্পেকট্রাল ডিনয়েজ, ৫০/৬০Hz হাম নচ এবং -16 LUFS A/B শুনুন', 'বেস অক্ষুণ্ণ রেখে ৩-ব্যান্ড Mid/Side ভোকাল ও কারাওকে WAV আলাদা করুন', 'স্বয়ংক্রিয় VAD টাইমিং, লাইভ মাইক ডিকটেশন এবং SRT/VTT ডাউনলোড', 'অক্ষর সীমা ছাড়াই লোকাল ভয়েস প্লেব্যাক, টাইমলাইন, WAV ও SRT এক্সপোর্ট']
  ),
  th: pack(
    ['ลดเสียงรบกวนและปรับเสียงพูดชัด', 'แยกเสียงร้องและดนตรีคาราโอเกะ', 'ถอดเสียงและสร้างซับไตเติล SRT/VTT', 'แปลงข้อความเป็นเสียงพูดในเครื่อง'],
    ['ลดเสียงซ่าด้วย STFT Wiener ตัดเสียงจี่ 50/60Hz และปรับ -16 LUFS แบบ A/B', 'แยกเสียง Mid/Side 3 ย่านความถี่ คงเสียงเบสแน่นสำหรับคาราโอเกะและอะแคปเปลลา', 'แบ่งช่วงคำพูด VAD อัตโนมัติ พิมพ์ด้วยเสียงไมค์ และส่งออก SRT/VTT', 'อ่านออกเสียงไม่จำกัดตัวอักษรด้วยเสียงในเครื่อง พร้อมไทม์ไลน์ WAV และ SRT']
  ),
  pl: pack(
    ['Usuń Szum Tła i Wzmocnij Głos', 'Usuwanie Wokalu i Mikser Karaoke', 'Transkrypcja Audio i Napisy SRT', 'Lokalny Syntezator Mowy i Lektor'],
    ['Widmowe odszumianie STFT Wiener, filtr 50/60Hz, górnoprzepust i -16 LUFS', '3-pasmowa separacja Mid/Side zachowująca bas w podkładach karaoke WAV', 'Automatyczna segmentacja VAD, dyktowanie na żywo i eksport SRT/VTT', 'Czytanie tekstu bez limitu znaków głosami systemu, WAV i napisy SRT']
  ),
  nl: pack(
    ['Achtergrondruis Verwijderen & Stem', 'Zang Verwijderen & Karaoke Mixer', 'Audio Transcriberen & SRT Studio', 'Lokale Tekst-naar-Spraak & Voiceover'],
    ['STFT Wiener ruisonderdrukking, 50/60Hz bromfilter, HPF & -16 LUFS A/B', '3-bands Mid/Side scheiding met behoud van bas voor karaoke en acapella', 'Automatische VAD-segmentatie, live microfoondictee en SRT/VTT-export', 'Onbeperkte lokale systeemstemmen, zinstiming, offline WAV & SRT']
  ),
  'zh-tw': pack(
    ['音訊降噪與人聲增強工作室', '人聲消除與卡拉 OK 伴奏分離', '本機音訊轉字幕 SRT / VTT', '本機文字轉語音與配音工作室'],
    ['STFT 維納頻譜降噪、50/60Hz 電流聲濾波、高通與 -16 LUFS A/B 比較', '三頻段 Mid/Side 人聲分離，完整保留重低音的卡拉 OK 與清唱 WAV', '自動 VAD 語音區段偵測、麥克風即時聽寫與 42 字標準 SRT/VTT 匯出', '無字數上限呼叫系統神經語音朗讀，支援語速音高、WAV 與 SRT 匯出']
  ),
  ms: pack(
    ['Buang Hingar & Tingkatkan Suara', 'Pemisah Vokal & Pengadun Karaoke', 'Transkripsi Audio & Sarikata SRT', 'Teks ke Suara & Studio Suara Latar'],
    ['Penyahhingar spektrum STFT Wiener, penapis 50/60Hz & -16 LUFS A/B', 'Pemisahan Mid/Side 3-jalur mengekalkan bes untuk karaoke dan akapela', 'Pengesanan suara VAD automatik, imlak mikrofon langsung & eksport SRT', 'Main balik suara sistem tempatan tanpa had aksara, WAV & sarikata SRT']
  ),
  uk: pack(
    ['Видалення Шуму та Покращення Голосу', 'Видалення Вокалу й Караоке Мікшер', 'Транскрибація Аудіо та Субтитри SRT', 'Локальне Озвучення Тексту й Диктор'],
    ['Спектральне шумозаглушення STFT, фільтр 50/60 Гц і -16 LUFS A/B', '3-смугове Mid/Side розділення вокалу зі збереженням баса для караоке', 'Автосегментація VAD, живе диктування з мікрофона та експорт SRT/VTT', 'Озвучення без ліміту символів голосами системи, таймінг, WAV і SRT']
  ),
  fa: pack(
    ['حذف نویز پس‌زمینه و شفاف‌سازی صدا', 'حذف صدای خواننده و میکس کارائوکه', 'پیاده‌سازی صدا و زیرنویس SRT/VTT', 'تبدیل متن به گفتار و گویندگی محلی'],
    ['حذف نویز طیفی STFT، فیلتر هوم ۵۰/۶۰ هرتز و تراز -16 LUFS با مقایسه A/B', 'تفکیک Mid/Side سه بانده با حفظ بیس برای کارائوکه و آکاپلا با خروجی WAV', 'تشخیص خودکار گفتار VAD، دیکته زنده میکروفون و خروجی استاندارد SRT/VTT', 'خوانش نامحدود متن با صداهای سیستم محلی همراه با زمان‌بندی، WAV و SRT']
  ),
  ur: pack(
    ['آڈیو سے پس منظر کا شور ہٹائیں', 'ووکل ریموور اور کراوکی مکسچر', 'آڈیو ٹرانسکرپشن اور SRT سب ٹائٹلز', 'مقامی ٹیکسٹ ٹو اسپیچ وائس اوور'],
    ['STFT اسپیکٹرل ڈینوائز، 50/60Hz ہم ناچ اور -16 LUFS A/B موازنہ', 'بیس محفوظ رکھنے والا 3-بینڈ Mid/Side ووکل اور کراوکی WAV علیحدگی', 'خودکار VAD اسپیچ ٹائمنگ، لائیو مائیک ڈکٹیشن اور SRT/VTT ایکسپورٹ', 'بغیر حروف کی حد کے مقامی آواز، اسکرپٹ ٹائم لائن، WAV اور SRT ڈاؤن لوڈ']
  ),
  ta: pack(
    ['பின்னணி இரைச்சல் நீக்கி & குரல் மெருகு', 'பாடகர் குரல் நீக்கி & கரோக்கி மிக்சர்', 'ஒலி எழுத்துமாற்றம் & SRT துணைத்தலைப்பு', 'உள்ளூர் உரை-முதல்-பேச்சு ஸ்டுடியோ'],
    ['STFT வைனர் இரைச்சல் நீக்கம், 50/60Hz ஹம் வடிகட்டி & -16 LUFS A/B', 'பாஸ் ஒலியைக் காக்கும் 3-பேண்ட் Mid/Side குரல் மற்றும் கரோக்கி WAV பிரிப்பு', 'தானியங்கி VAD பேச்சு நேரம், நேரடி மைக் டிக்டேஷன் & SRT/VTT ஏற்றுமதி', 'எழுத்து வரம்பின்றி உள்ளூர் குரல் வாசிப்பு, நேரக்கோடு, WAV & SRT']
  ),
  te: pack(
    ['ఆడియో బ్యాక్‌గ్రౌండ్ నాయిస్ తొలగింపు', 'వోకల్ రిమూవర్ & కరోకే స్టెమ్ మిక్సర్', 'ఆడియో ట్రాన్స్‌క్రిప్షన్ & SRT సబ్‌టైటిల్', 'లోకల్ టెక్స్ట్-టు-స్పీచ్ వాయిస్‌ఓవర్'],
    ['STFT వీనర్ స్పెక్ట్రల్ డీనాయిస్, 50/60Hz హమ్ నాచ్ & -16 LUFS A/B', 'బాస్‌ను నిలుపుకునే 3-బ్యాండ్ Mid/Side వోకల్ & కరోకే WAV వేరుచేత', 'ఆటో VAD స్పీచ్ టైమింగ్, లైవ్ మైక్ డిక్టేషన్ & SRT/VTT ఎగుమతి', 'అక్షర పరిమితి లేని లోకల్ వాయిస్ ప్లేబ్యాక్, టైమ్‌లైన్, WAV & SRT']
  ),
  mr: pack(
    ['ऑडिओमधील पार्श्वभूमीचा गोंगाट काढा', 'व्होकल रिमूव्हर व कराओके मिक्सर', 'ऑडिओ ट्रान्सक्रिप्शन व SRT सबटायटल', 'लोकल टेक्स्ट-टू-स्पीच व्हॉइसओव्हर'],
    ['STFT स्पेक्ट्रल डीनॉइज, 50/60Hz हम नॉच आणि -16 LUFS A/B तुलना', 'बेस जपणारे 3-बँड Mid/Side व्होकल व कराओके WAV सेपरेशन', 'ऑटो VAD स्पीच टायमिंग, लाइव्ह माइक डिक्टेशन व SRT/VTT निर्यात', 'मर्यादेशिवाय लोकल व्हॉइस प्लेबॅक, स्क्रिप्ट टाइमलाइन, WAV व SRT']
  ),
  gu: pack(
    ['ઓડિયો બેકગ્રાઉન્ડ અવાજ દૂર કરો', 'વોકલ રિમૂવર અને કરાઓકે મિક્સર', 'ઓડિયો ટ્રાન્સક્રિપ્શન અને SRT સબટાઇટલ', 'લોકલ ટેક્સ્ટ-ટુ-સ્પીચ વોઇસઓવર'],
    ['STFT સ્પેક્ટ્રલ ડીનોઇઝ, 50/60Hz હમ નોચ અને -16 LUFS A/B સરખામણી', 'બેઝ જાળવી રાખતું 3-બેન્ડ Mid/Side વોકલ અને કરાઓકે WAV વિભાજન', 'ઓટો VAD સ્પીચ ટાઇમિંગ, લાઇવ માઇક ડિક્ટેશન અને SRT/VTT નિકાસ', 'અક્ષર મર્યાદા વગર લોકલ વોઇસ પ્લેબેક, ટાઇમલાઇન, WAV અને SRT']
  ),
  fil: pack(
    ['Alisin ang Ingay at Linawin ang Boses', 'Tagatanggal ng Boses at Karaoke Mixer', 'Transkripsyon ng Audio at SRT/VTT', 'Lokal na Text-to-Speech Voiceover'],
    ['STFT Wiener spectral denoise, 50/60Hz hum notch, HPF at -16 LUFS A/B', '3-band Mid/Side separation na nagpapanatili ng bass para sa karaoke WAV', 'Awtomatikong VAD timing, live mic dictation at 42-char SRT/VTT export', 'Walang limitasyong lokal na boses, script timeline, WAV at SRT']
  ),
  he: pack(
    ['הסרת רעשי רקע ושיפור קול מקומי', 'הפרדת שירה ומיקסר קריוקי 3-פס', 'תמלול אודיו ועריכת כתוביות SRT', 'המרת טקסט לדיבור וקריינות מקומית'],
    ['סינון רעשים ספקטרלי STFT, מסנן זמזום 50/60Hz ונרמול -16 LUFS A/B', 'הפרדת Mid/Side תלת-פסית השומרת על הבס ליצירת קריוקי ואקפלה WAV', 'זיהוי דיבור VAD אוטומטי, הכתבה חיה במיקרופון וייצוא SRT/VTT', 'הקראה ללא מגבלת תווים בקולות המערכת, ציר זמן, WAV וכתוביות SRT']
  ),
  cs: pack(
    ['Odstranění Šumu a Zlepšení Hlasu', 'Odstranění Zpěvu a Karaoke Mixér', 'Přepis Audia a Titulky SRT / VTT', 'Lokální Převod Textu na Řeč (TTS)'],
    ['Spektrální odšumění STFT Wiener, filtr brumu 50/60Hz a -16 LUFS A/B', '3pásmová separace Mid/Side zachovávající basy pro karaoke a acapellu', 'Automatické VAD časování řeči, diktování mikrofonem a export SRT/VTT', 'Neomezené čtení systémovými hlasy, časová osa vět, offline WAV a SRT']
  ),
  ro: pack(
    ['Elimină Zgomotul și Clarifică Vocea', 'Separare Voce și Mixer Karaoke', 'Transcriere Audio și Subtitrări SRT', 'Text în Voce și Studio Voiceover'],
    ['Reducere spectrală STFT Wiener, filtru 50/60Hz, HPF și -16 LUFS A/B', 'Separare Mid/Side pe 3 benzi păstrând basul pentru karaoke și acapella', 'Segmentare VAD automată, dictare live la microfon și export SRT/VTT', 'Redare vocală locală nelimitată, cronologie frază, ghid WAV și SRT']
  ),
  sv: pack(
    ['Ta Bort Bakgrundsbrus & Röstförbättring', 'Röstborttagning & Karaoke-Mixer', 'Ljudtranskribering & SRT/VTT-Studio', 'Lokal Text-till-Tal & Voiceover'],
    ['Spektral STFT Wiener-brusreducering, 50/60Hz-filter och -16 LUFS A/B', '3-bands Mid/Side-separation som bevarar basen för karaoke och acapella', 'Automatisk VAD-segmentering, live-diktering med mikrofon och SRT/VTT', 'Obegränsad uppläsning med lokala röster, tidslinje, WAV och SRT']
  ),
  hu: pack(
    ['Háttérzaj Eltávolítás és Hangjavítás', 'Ének Eltávolító és Karaoke Keverő', 'Hangátírás és SRT / VTT Feliratok', 'Helyi Szövegfelolvasó és Narráció'],
    ['STFT Wiener spektrális zajszűrés, 50/60Hz búgásszűrő és -16 LUFS A/B', '3 sávos Mid/Side szétválasztás basszusmegőrzéssel karaoke és acapella WAV', 'Automatikus VAD időzítés, élő mikrofondiktálás és 42 kar. SRT/VTT', 'Korlátlan helyi rendszerhangok, mondat-idővonal, offline WAV és SRT']
  ),
  el: pack(
    ['Αφαίρεση Θορύβου & Βελτίωση Φωνής', 'Αφαίρεση Φωνητικών & Μίκτης Καραόκε', 'Απομαγνητοφώνηση & Υπότιτλοι SRT', 'Τοπική Μετατροπή Κειμένου σε Ομιλία'],
    ['Φασματική αποθορυβοποίηση STFT, φίλτρο 50/60Hz και -16 LUFS σύγκριση A/B', 'Διαχωρισμός Mid/Side 3 ζωνών με διατήρηση μπάσων για καραόκε και acapella', 'Αυτόματος εντοπισμός VAD, υπαγόρευση μικροφώνου και εξαγωγή SRT/VTT', 'Απεριόριστη ανάγνωση με τοπικές φωνές συστήματος, χρονοδιάγραμμα, WAV & SRT']
  ),
  ml: pack(
    ['പശ്ചാത്തല ശബ്ദം നീക്കി വോയ്സ് ക്ലീനാക്കുക', 'വോക്കൽ റിമൂവർ & കരോക്കെ മിക്സർ', 'ഓഡിയോ ട്രാൻസ്ക്രിപ്ഷൻ & SRT സബ്‌ടൈറ്റിൽ', 'ലോക്കൽ ടെക്സ്റ്റ്-ടു-സ്പീച്ച് സ്റ്റുഡിയോ'],
    ['STFT വീനർ നോയ്സ് റിഡക്ഷൻ, 50/60Hz ഹം ഫിൽട്ടർ & -16 LUFS A/B താരതമ്യം', 'ബേസ് നഷ്ടപ്പെടാതെ 3-ബാൻഡ് Mid/Side വോക്കൽ & കരോക്കെ WAV വേർതിരിക്കൽ', 'ഓട്ടോ VAD ടൈമിംഗ്, ലൈവ് മൈക്ക് ഡിക്ടേഷൻ & SRT/VTT എക്സ്പോർട്ട്', 'അക്ഷര പരിധിയില്ലാതെ സിസ്റ്റം വോയ്സ് പ്ലേബാക്ക്, ടൈംലൈൻ, WAV & SRT']
  ),
  kn: pack(
    ['ಹಿನ್ನೆಲೆ ಗದ್ದಲ ನಿವಾರಣೆ & ಧ್ವನಿ ಸುಧಾರಣೆ', 'ಗಾಯನ ಬೇರ್ಪಡಿಸುವ & ಕರೋಕೆ ಮಿಕ್ಸರ್', 'ಧ್ವನಿ ಲಿಪ್ಯಂತರಣ & SRT ಉಪಶೀರ್ಷಿಕೆ', 'ಸ್ಥಳೀಯ ಪಠ್ಯದಿಂದ ಧ್ವನಿ ಸ್ಟುಡಿಯೋ'],
    ['STFT ವೀನರ್ ಶಬ್ದ ನಿವಾರಣೆ, 50/60Hz ಹಮ್ ಫಿಲ್ಟರ್ & -16 LUFS A/B ಹೋಲಿಕೆ', 'ಬೇಸ್ ಉಳಿಸುವ 3-ಬ್ಯಾಂಡ್ Mid/Side ಗಾಯನ ಮತ್ತು ಕರೋಕೆ WAV ವಿಭಜನೆ', 'ಸ್ವಯಂಚಾಲಿತ VAD ಸಮಯ, ಲೈವ್ ಮೈಕ್ ಡಿಕ್ಟೇಶನ್ & SRT/VTT ರಫ್ತು', 'ಅಕ್ಷರ ಮಿತಿಯಿಲ್ಲದೆ ಸ್ಥಳೀಯ ಧ್ವನಿ ಓದು, ವಾಕ್ಯ ಸಮಯ, WAV & SRT']
  ),
  pa: pack(
    ['ਬੈਕਗ੍ਰਾਊਂਡ ਸ਼ੋਰ ਹਟਾਓ ਤੇ ਆਵਾਜ਼ ਸਾਫ਼ ਕਰੋ', 'ਵੋਕਲ ਰਿਮੂਵਰ ਤੇ ਕਰਾਓਕੇ ਮਿਕਸਰ', 'ਆਡੀਓ ਟ੍ਰਾਂਸਕ੍ਰਿਪਸ਼ਨ ਤੇ SRT ਸਬਟਾਈਟਲ', 'ਲੋਕਲ ਟੈਕਸਟ-ਟੂ-ਸਪੀਚ ਵਾਇਸਓਵਰ'],
    ['STFT ਸਪੈਕਟ੍ਰਲ ਡੀਨੋਇਜ਼, 50/60Hz ਹਮ ਨੌਚ ਅਤੇ -16 LUFS A/B ਤੁਲਨਾ', 'ਬੇਸ ਬਚਾਉਣ ਵਾਲਾ 3-ਬੈਂਡ Mid/Side ਵੋਕਲ ਤੇ ਕਰਾਓਕੇ WAV ਵੱਖਰਾਕਰਨ', 'ਆਟੋ VAD ਸਪੀਚ ਟਾਈਮਿੰਗ, ਲਾਈਵ ਮਾਈਕ ਡਿਕਟੇਸ਼ਨ ਤੇ SRT/VTT ਐਕਸਪੋਰਟ', 'ਬਿਨਾਂ ਅੱਖਰ ਹੱਦ ਦੇ ਲੋਕਲ ਵਾਇਸ ਪਲੇਬੈਕ, ਟਾਈਮਲਾਈਨ, WAV ਤੇ SRT']
  ),
  da: pack(
    ['Fjern Baggrundsstøj & Forbedr Stemme', 'Fjern Vokal & Karaoke-Mikser', 'Transskriber Lyd & SRT-Undertekster', 'Lokal Tekst-til-Tale & Voiceover'],
    ['STFT Wiener støjreduktion, 50/60Hz brumfilter, HPF og -16 LUFS A/B', '3-bånds Mid/Side-adskillelse der bevarer bassen til karaoke og acapella', 'Automatisk VAD-segmentering, live mikrofondiktering og SRT/VTT-eksport', 'Ubegrænset oplæsning med lokale stemmer, sætningstidslinje, WAV og SRT']
  ),
  fi: pack(
    ['Poista Taustakohina & Paranna Ääntä', 'Laulun Poisto & Karaoke-Mikseri', 'Äänen Litterointi & SRT/VTT-Tekstitys', 'Paikallinen Teksti Puheeksi -Studio'],
    ['Spektrinen STFT Wiener -kohinanpoisto, 50/60Hz-suodin ja -16 LUFS A/B', '3-kaistainen Mid/Side-erotus säilyttää basson karaoke- ja acapella-WAV:ssa', 'Automaattinen VAD-ajastus, mikrofonisanelu ja 42 merkin SRT/VTT-vienti', 'Rajaton paikallinen puhesynteesi, lauseaikajana, offline-WAV ja SRT']
  ),
  nb: pack(
    ['Fjern Bakgrunnsstøy og Forbedre Stemme', 'Vokalfjerner og Karaoke-Mikser', 'Transkriber Lyd og Lag SRT/VTT', 'Lokal Tekst-til-Tale og Voiceover'],
    ['Spektral STFT Wiener-støyfjerning, 50/60Hz brumfilter og -16 LUFS A/B', '3-bånds Mid/Side-separasjon som beholder bassen i karaoke og acapella', 'Automatisk VAD-tidsdeling, direkte mikrofondiktering og SRT/VTT-eksport', 'Ubegrenset lokal opplesning med systemstemmer, tidslinje, WAV og SRT']
  ),
  sk: pack(
    ['Odstránenie Šumu a Vylepšenie Hlasu', 'Odstránenie Spevu a Karaoke Mixér', 'Prepis Audia a Titulky SRT / VTT', 'Lokálny Prevod Textu na Reč (TTS)'],
    ['Spektrálne odšumenie STFT Wiener, filter 50/60Hz a -16 LUFS A/B', '3-pásmová separácia Mid/Side zachovávajúca basy pre karaoke a acapellu', 'Automatické VAD časovanie reči, diktovanie mikrofónom a export SRT/VTT', 'Neobmedzené čítanie systémovými hlasmi, časová os viet, WAV a SRT']
  ),
  bg: pack(
    ['Премахни Фоновия Шум и Подобри Глас', 'Премахване на Вокал и Караоке Миксер', 'Транскрибиране и SRT Субтитри', 'Локален Текст в Реч и Диктор'],
    ['Спектрално шумопотискане STFT, 50/60Hz филтър и -16 LUFS A/B сравнение', '3-лентово Mid/Side разделяне с запазване на баса за караоке и акапела', 'Автоматична VAD сегментация, диктовка на живо и експорт SRT/VTT', 'Озвучаване без лимит символи със системни гласове, тайминг, WAV и SRT']
  ),
  hr: pack(
    ['Ukloni Pozadinsku Buku i Poboljšaj Glas', 'Uklanjanje Vokala i Karaoke Mikser', 'Transkripcija Zvuka i SRT Titlovi', 'Lokalni Tekst u Govor i Voiceover'],
    ['Spektralno uklanjanje šuma STFT, 50/60Hz filtar i -16 LUFS A/B usporedba', '3-pojasno Mid/Side razdvajanje koje čuva bas za karaoke i acapellu', 'Automatska VAD segmentacija, diktiranje uživo i izvoz SRT/VTT datoteka', 'Neograničeno čitanje sustavnim glasovima, vremenska crta, WAV i SRT']
  ),
  sr: pack(
    ['Уклони Позадинску Буку и Побољшај Глас', 'Уклањање Вокала и Караоке Миксер', 'Транскрипција Звука и SRT Титлови', 'Локални Текст у Говор и Спикер'],
    ['Спектрално уклањање шума STFT, 50/60Hz филтер и -16 LUFS A/B поређење', '3-појасно Mid/Side раздвајање које чува бас за караоке и акапелу', 'Аутоматска VAD сегментација, диктирање уживо и извоз SRT/VTT титлова', 'Неограничено читање системским гласовима, временска линија, WAV и SRT']
  ),
  ca: pack(
    ['Treure Soroll de Fons i Millorar Veu', 'Eliminador de Veu i Mesclador Karaoke', 'Transcripció d’Àudio i Subtítols SRT', 'Text a Veu i Estudi de Locució'],
    ['Supressió espectral STFT Wiener, filtre 50/60Hz, passa-alt i -16 LUFS', 'Separació Mid/Side en 3 bandes conservant greus per a karaoke i acapella', 'Detecció VAD automàtica, dictat per micròfon i exportació SRT/VTT', 'Lectura local il·limitada amb veus del sistema, ritme, WAV i SRT']
  ),
  sw: pack(
    ['Ondoa Kelele za Nyuma na Boresha Sauti', 'Kiondoa Sauti ya Mwimbaji na Karaoke', 'Andika Sauti na Manukuu ya SRT/VTT', 'Maandishi Kuwa Sauti (TTS) Ndani'],
    ['Kipunguza kelele STFT Wiener, kichujio 50/60Hz na -16 LUFS A/B', 'Mgawanyo wa Mid/Side wa bendi 3 unaohifadhi besi kwa karaoke na acapella', 'Ugunduzi wa sauti VAD, imla ya maikrofoni na uhamishaji SRT/VTT', 'Usomaji wa sauti bila kikomo cha herufi, ratiba ya sentensi, WAV na SRT']
  ),
  ne: pack(
    ['अडियोको ब्याकग्राउन्ड शोर हटाउनुहोस्', 'भोकल रिमुभर र कराओके मिक्सर', 'अडियो ट्रान्सक्रिप्सन र SRT सबटाइटल', 'लोकल टेक्स्ट-टु-स्पीच भ्वाइसओभर'],
    ['STFT स्पेक्ट्रल डिनोइज, 50/60Hz हम नच र -16 LUFS A/B तुलना', 'बेस जोगाउने 3-ब्यान्ड Mid/Side भोकल र कराओके WAV विभाजन', 'स्वचालित VAD टाइमिङ, लाइभ माइक डिक्टेसन र SRT/VTT निर्यात', 'अक्षर सीमा बिना लोकल भ्वाइस प्लेब्याक, टाइमलाइन, WAV र SRT']
  ),
  uz: pack(
    ['Audio Shovqinini Olish va Ovozni Tozalash', 'Vokal Ajratish va Karaoke Mikser', 'Audio Transkripsiya va SRT Subtitr', 'Mahalliy Matndan Nutqqa (TTS)'],
    ['STFT Wiener shovqin kamaytirish, 50/60Hz filtr va -16 LUFS A/B solishtirish', 'Basni saqlovchi 3-diapazonli Mid/Side karaoke va akapella WAV ajratish', 'Avtomatik VAD vaqt belgilash, jonli mikrofon diktovkasi va SRT/VTT', 'Belgi cheklovisiz tizim ovozlari, vaqt jadvali, oflayn WAV va SRT']
  ),
  az: pack(
    ['Səs Küyünü Təmizlə və Səsi Gücləndir', 'Vokal Ayırıcı və Karaoke Mikseri', 'Səs Transkripsiyası və SRT Altyazı', 'Yerli Mətndən Nitqə (TTS) Studiyası'],
    ['STFT Wiener spektral küy silmə, 50/60Hz süzgəc və -16 LUFS A/B', 'Bası qoruyan 3-zolaqlı Mid/Side karaoke və akapella WAV ayrılması', 'Avtomatik VAD nitq vaxtı, canlı mikrofon diktəsi və SRT/VTT ixracı', 'Simvol limiti olmadan yerli sistem səsləri, vaxt xətti, WAV və SRT']
  ),
  kk: pack(
    ['Аудио Шуын Кетіру және Дауысты Тазарту', 'Вокалды Алу және Караоке Микшер', 'Аудио Транскрипция және SRT Субтитр', 'Жергілікті Мәтінді Дыбыстау (TTS)'],
    ['STFT Wiener шуды басу, 50/60Гц сүзгі және -16 LUFS A/B салыстыру', 'Басты сақтайтын 3-жолақты Mid/Side караоке және акапелла WAV бөлу', 'Автоматты VAD уақыт бөлу, тікелей микрофон диктовкасы және SRT/VTT', 'Таңба шектеуінсіз жүйелік дауыстар, уақыт кестесі, WAV және SRT']
  ),
  lt: pack(
    ['Pašalinti Fono Triukšmą ir Paryškinti Balsą', 'Vokalo Šalinimas ir Karaokė Mikseris', 'Garso Transkripcija ir SRT Subtitrai', 'Vietinis Tekstas į Kalbą (TTS)'],
    ['Spektrinis STFT Wiener triukšmo šalinimas, 50/60Hz filtras ir -16 LUFS', '3 juostų Mid/Side atskyrimas išsaugantis bosą karaokė ir akapela WAV', 'Automatinis VAD segmentavimas, gyvas diktavimas mikrofonu ir SRT/VTT', 'Neribotas skaitymas sistemos balsais, laiko juosta, WAV ir SRT eksportas']
  ),
  sl: pack(
    ['Odstrani Šum v Ozadju in Izboljšaj Glas', 'Odstranjevalec Vokala in Karaoke Mešalnik', 'Prepis Zvoka in Podnapisi SRT / VTT', 'Lokalno Besedilo v Govor (TTS)'],
    ['Spektralno odstranjevanje šuma STFT, filter 50/60Hz in -16 LUFS A/B', '3-pasovno Mid/Side ločevanje z ohranjenim basom za karaoke in akapelo', 'Samodejna VAD segmentacija, narekovanje v živo in izvoz SRT/VTT', 'Neomejeno branje s sistemskimi glasovi, časovnica, WAV in podnapisi SRT']
  ),
  ka: pack(
    ['ფონური ხმაურის მოშორება და ხმის გაწმენდა', 'ვოკალის გამოყოფა და კარაოკე მიქსერი', 'აუდიო ტრანსკრიფცია და SRT სუბტიტრები', 'ლოკალური ტექსტი-ხმაში (TTS) სტუდია'],
    ['STFT Wiener სპექტრული გაწმენდა, 50/60Hz ფილტრი და -16 LUFS A/B შედარება', '3-ზოლიანი Mid/Side განცალკევება ბასის შენარჩუნებით კარაოკესთვის', 'ავტომატური VAD სეგმენტაცია, მიკროფონით კარნახი და SRT/VTT ექსპორტი', 'შეუზღუდავი ტექსტის გახმოვანება სისტემის ხმებით, WAV და SRT']
  ),
  lv: pack(
    ['Noņemt Fona Troksni un Uzlabot Balsi', 'Vokāla Noņemšana un Karaoke Mikseris', 'Audio Transkripcija un SRT Subtitri', 'Lokāls Teksts uz Runu (TTS) Studija'],
    ['Spektrālā STFT Wiener trokšņa mazināšana, 50/60Hz filtrs un -16 LUFS', '3 joslu Mid/Side atdalīšana saglabājot basu karaoke un akapella WAV', 'Automātiska VAD segmentēšana, diktēšana ar mikrofonu un SRT/VTT eksports', 'Neierobežota lasīšana ar sistēmas balsīm, laika skala, WAV un SRT']
  ),
  et: pack(
    ['Eemalda Taustamüra ja Paranda Häält', 'Vokaali Eemaldaja ja Karaoke Mikser', 'Heli Transkriptsioon ja SRT Subtiitrid', 'Lokaalne Tekst Kõneks (TTS) Stuudio'],
    ['Spektraalne STFT Wiener mürasummutus, 50/60Hz filter ja -16 LUFS A/B', '3-ribaline Mid/Side eraldus säilitab bassi karaoke ja acapella WAV-is', 'Automaatne VAD ajastus, mikrofoni dikteerimine ja 42-märgiline SRT/VTT', 'Piiramatu süsteemihäältega lugemine, lauseajajoon, offline WAV ja SRT']
  ),
};
