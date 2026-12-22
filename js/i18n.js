/* Interface languages: English (fallback), Bahasa Melayu, Simplified
   Chinese, and Tamil for the main reading-room chrome. Dynamic deep
   strings not listed here stay in English for now. */

import { getPrefs } from './prefs.js?v=202612220137-e3b4733';

const STRINGS = {
  ms: {
    'nav.library': 'Buku & audio',
    'nav.marks': 'Tanda & nota',
    'nav.settings': 'Tetapan',
    'brand.tagline': 'bilik bacaan peribadi anda',
    'storage.local': 'Storan tempatan',
    'storage.note': 'Fail kekal pada peranti ini melainkan anda membuka alat luar.',
    'action.addFiles': 'Tambah fail',
    'action.freeBooks': 'Buku percuma',
    'search.library': 'Cari pustaka',
    'reader.listen': 'Dengar',
    'toc.eyebrow': 'Kandungan',
    'toc.title': 'Bab',
    'appearance.title': 'Penampilan',
    'library.allBooks': 'Semua buku',
    'library.searchResults': 'Hasil carian',
    'library.unread': 'Belum dibaca',
    'library.inProgress': 'Sedang dibaca',
    'library.finished': 'Selesai',
    'library.select': 'Pilih',
    'library.done': 'Siap',
    'library.link': 'Pautan',
    'library.duplicates': 'Pendua',
    'library.discover': 'Teroka',
    'library.showMore': 'Tunjuk lagi ({count} lagi)',
    'sort.recent': 'Baru dibaca',
    'sort.added': 'Baru ditambah',
    'sort.title': 'Tajuk A–Z',
    'sort.author': 'Pengarang A–Z',
    'sort.progress': 'Kemajuan',
    'sort.size': 'Saiz',
    'sort.format': 'Format',
    'sort.language': 'Bahasa',
    'status.finished': 'Selesai',
    'status.new': 'Baharu',
    'continue.title': 'Teruskan mendengar',
    'hero.addFiles': 'Tambah fail anda',
    'hero.freeBooks': 'Buku percuma',
    'hero.shortcuts': 'Pintasan',
    'drop.title': 'Lepaskan fail untuk menambahkannya ke pustaka anda',
    'drop.sub': 'EPUB, PDF, Word, ODT, RTF, HTML, FB2, TXT atau Markdown',
    'settings.language': 'Bahasa',
    'settings.languageSub': 'Digunakan untuk skrin utama. Teks buku dan suara kekal dalam bahasa mereka sendiri.',
  },
  zh: {
    'nav.library': '书籍与音频',
    'nav.marks': '书签与笔记',
    'nav.settings': '设置',
    'brand.tagline': '您的私人阅读室',
    'storage.local': '本地存储',
    'storage.note': '文件仅保存在此设备，除非您打开外部工具。',
    'action.addFiles': '添加文件',
    'action.freeBooks': '免费书籍',
    'search.library': '搜索图书馆',
    'reader.listen': '收听',
    'toc.eyebrow': '目录',
    'toc.title': '章节',
    'appearance.title': '外观',
    'library.allBooks': '全部书籍',
    'library.searchResults': '搜索结果',
    'library.unread': '未读',
    'library.inProgress': '正在阅读',
    'library.finished': '已读完',
    'library.select': '选择',
    'library.done': '完成',
    'library.link': '链接',
    'library.duplicates': '重复项',
    'library.discover': '探索',
    'library.showMore': '显示更多（还剩 {count} 本）',
    'sort.recent': '最近阅读',
    'sort.added': '最近添加',
    'sort.title': '标题 A–Z',
    'sort.author': '作者 A–Z',
    'sort.progress': '进度',
    'sort.size': '大小',
    'sort.format': '格式',
    'sort.language': '语言',
    'status.finished': '已读完',
    'status.new': '新书',
    'continue.title': '继续收听',
    'hero.addFiles': '添加您的文件',
    'hero.freeBooks': '免费书籍',
    'hero.shortcuts': '快捷键',
    'drop.title': '拖放文件以添加到图书馆',
    'drop.sub': 'EPUB、PDF、Word、ODT、RTF、HTML、FB2、TXT 或 Markdown',
    'settings.language': '语言',
    'settings.languageSub': '应用于主界面。书籍文本和语音保持各自的语言。',
  },
  ta: {
    'nav.library': 'புத்தகங்கள் & ஒலி',
    'nav.marks': 'புக்மார்க்குகள் & குறிப்புகள்',
    'nav.settings': 'அமைப்புகள்',
    'brand.tagline': 'உங்கள் தனிப்பட்ட வாசிப்பு அறை',
    'storage.local': 'உள்ளூர் சேமிப்பு',
    'storage.note': 'கோப்புகள் இந்த சாதனத்தில் இருக்கும், நீங்கள் வெளிப்புற கருவியைத் திறக்கும் வரை.',
    'action.addFiles': 'கோப்புகளைச் சேர்',
    'action.freeBooks': 'இலவச புத்தகங்கள்',
    'search.library': 'நூலகத்தைத் தேடு',
    'reader.listen': 'கேள்',
    'toc.eyebrow': 'உள்ளடக்கம்',
    'toc.title': 'அத்தியாயங்கள்',
    'appearance.title': 'தோற்றம்',
    'library.allBooks': 'எல்லா புத்தகங்களும்',
    'library.searchResults': 'தேடல் முடிவுகள்',
    'library.unread': 'படிக்காதவை',
    'library.inProgress': 'படித்துக்கொண்டிருப்பவை',
    'library.finished': 'முடிக்கப்பட்டவை',
    'library.select': 'தேர்ந்தெடு',
    'library.done': 'முடி',
    'library.link': 'இணைப்பு',
    'library.duplicates': 'நகல்கள்',
    'library.discover': 'கண்டறி',
    'library.showMore': 'மேலும் காட்டு ({count} மீதம்)',
    'sort.recent': 'சமீபத்தில் படித்தவை',
    'sort.added': 'சமீபத்தில் சேர்த்தவை',
    'sort.title': 'தலைப்பு A–Z',
    'sort.author': 'ஆசிரியர் A–Z',
    'sort.progress': 'முன்னேற்றம்',
    'sort.size': 'அளவு',
    'sort.format': 'வடிவம்',
    'sort.language': 'மொழி',
    'status.finished': 'முடிந்தது',
    'status.new': 'புதியது',
    'continue.title': 'கேட்பதைத் தொடர்',
    'hero.addFiles': 'உங்கள் கோப்புகளைச் சேர்',
    'hero.freeBooks': 'இலவச புத்தகங்கள்',
    'hero.shortcuts': 'குறுக்குவழிகள்',
    'drop.title': 'உங்கள் நூலகத்தில் சேர்க்க கோப்புகளை விடுங்கள்',
    'drop.sub': 'EPUB, PDF, Word, ODT, RTF, HTML, FB2, TXT அல்லது Markdown',
    'settings.language': 'மொழி',
    'settings.languageSub': 'முதன்மைத் திரைகளுக்குப் பொருந்தும். புத்தக உரையும் குரல்களும் அவற்றின் சொந்த மொழிகளில் இருக்கும்.',
  },
};

export function detectUiLanguage(value = '') {
  const base = String(value || (typeof navigator !== 'undefined' ? navigator.language : '') || 'en')
    .toLowerCase().split('-')[0];
  if (base === 'ms' || base === 'id') return 'ms';
  if (base === 'zh') return 'zh';
  if (base === 'ta') return 'ta';
  return 'en';
}

export function uiLanguage() {
  try {
    return detectUiLanguage(getPrefs().uiLanguage || '');
  } catch {
    return 'en';
  }
}

export function t(key, fallback = '', vars = {}) {
  const lang = uiLanguage();
  let text = STRINGS[lang]?.[key] ?? fallback ?? key;
  for (const [name, value] of Object.entries(vars)) {
    text = String(text).replaceAll(`{${name}}`, String(value));
  }
  return text;
}

export function applyI18n(root = document) {
  if (!root?.querySelectorAll) return;
  root.querySelectorAll('[data-i18n]').forEach(el => {
    // Remember the authored (English) text so switching language back
    // to English restores it instead of keeping the last translation.
    if (!el.dataset.i18nOriginal) el.dataset.i18nOriginal = el.textContent;
    const value = t(el.dataset.i18n, el.dataset.i18nOriginal);
    if (value) el.textContent = value;
  });
  root.querySelectorAll('[data-i18n-ph]').forEach(el => {
    if (!el.dataset.i18nPhOriginal) el.dataset.i18nPhOriginal = el.getAttribute('placeholder') || '';
    const value = t(el.dataset.i18nPh, el.dataset.i18nPhOriginal);
    if (value) el.setAttribute('placeholder', value);
  });
  root.querySelectorAll('[data-i18n-aria]').forEach(el => {
    if (!el.dataset.i18nAriaOriginal) el.dataset.i18nAriaOriginal = el.getAttribute('aria-label') || '';
    const value = t(el.dataset.i18nAria, el.dataset.i18nAriaOriginal);
    if (value) el.setAttribute('aria-label', value);
  });
}
