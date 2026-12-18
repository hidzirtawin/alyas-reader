/* Discover: browse and import free public-domain books, and browse LibriVox
   human-narrated audiobooks, without leaving Alya's Reader.

   Ebook metadata comes from Gutendex (https://gutendex.com), the community JSON
   API over Project Gutenberg's catalogue. Book text is fetched from archive.org
   copies of the canonical Project Gutenberg files (pg<id>.txt) — archive.org
   serves text with CORS, while gutenberg.org sends no CORS headers and its
   EPUB copies are not readable from a web page. When no usable text copy is
   found the panel links to the Gutenberg page instead.

   Audiobooks are archive.org's LibriVox collection and play in the existing
   human-narration player. Searches go straight to gutendex.com and archive.org;
   nothing is uploaded and added books are stored only on this device. */

import { modal } from './ui.js?v=202612180947-78b66b5';
import { esc, icon } from './util.js?v=202612180947-78b66b5';
import { db } from './db.js?v=202612180947-78b66b5';
import { importFiles } from './library.js?v=202612180947-78b66b5';
import { openLibrivox, openLibrivoxRecording } from './librivox.js?v=202612180947-78b66b5';

const GUTENDEX = 'https://gutendex.com/books/';
const IA_SEARCH = 'https://archive.org/advancedsearch.php';
const IA_META = 'https://archive.org/metadata/';
const IA_DL = 'https://archive.org/download/';
const IA_IMG = 'https://archive.org/services/img/';
const AUDIO_ROWS = 20;

const TOPICS = [
  ['', 'All'],
  ['fiction', 'Fiction'],
  ['adventure', 'Adventure'],
  ['history', 'History'],
  ['poetry', 'Poetry'],
  ['philosophy', 'Philosophy'],
  ['children', 'Children'],
  ['science', 'Science'],
];

const LANGS = {
  en: 'English', fr: 'French', de: 'German', es: 'Spanish', it: 'Italian',
  pt: 'Portuguese', ru: 'Russian', la: 'Latin', el: 'Greek', nl: 'Dutch',
  sv: 'Swedish', da: 'Danish', fi: 'Finnish', hu: 'Hungarian', zh: 'Chinese',
  ja: 'Japanese', ko: 'Korean', ar: 'Arabic', he: 'Hebrew', pl: 'Polish',
  ms: 'Malay', id: 'Indonesian', ta: 'Tamil', hi: 'Hindi', th: 'Thai',
};

const state = {
  tab: 'ebooks',
  ebook: {
    q: '', mode: 'all', topic: '', lang: 'en', page: 1,
    results: [], count: 0, hasNext: false, hasPrev: false,
    loading: false, error: '', token: 0, searched: false, source: 'gutendex', autoBroadened: false,
    detail: null, busy: false, detailError: '',
  },
  audio: {
    q: '', lang: 'en', page: 1, rows: AUDIO_ROWS,
    results: [], count: 0, pages: 1,
    loading: false, error: '', token: 0, searched: false, autoBroadened: false,
  },
  added: new Set(),
  cache: new Map(),
  gutendex: { downUntil: 0 },
  modal: null,
  refs: null,
};

/* ── Small helpers ───────────────────────────────────────────────── */

async function fetchJson(url, timeout = 20000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`Service answered ${response.status}`);
    const type = String(response.headers.get('content-type') || '');
    if (!/json/i.test(type)) throw new Error('Service answered with a non-JSON page');
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

function lucene(value = '') {
  return String(value).replace(/([+\-&|!(){}[\]^"~*?:\\/])/g, '\\$1');
}

function cleanAuthorName(raw) {
  // archive.org creators look like "Melville, Herman, 1819-1891"; Gutendex
  // sends the name without dates and carries the years in separate fields.
  let name = String(raw || '').trim();
  name = name.replace(/\s*,\s*(?:b|d)\.\s*\d{3,4}.*$/i, '');
  name = name.replace(/\s*,\s*\d{3,4}\s*[-–—]\s*\d{0,4}\s*$/, '');
  name = name.replace(/\s*,\s*(?:approximately|approx)\b.*$/i, '');
  return name.trim();
}

function authorNames(book) {
  const names = (book?.authors || []).map(author => {
    const name = cleanAuthorName(author?.name || '');
    if (!name) return '';
    if (name.includes(',')) {
      const [last, ...rest] = name.split(',');
      const first = rest.join(',').trim();
      return first ? `${first} ${last.trim()}` : last.trim();
    }
    return name;
  }).filter(Boolean);
  return names.join(', ') || '';
}

function authorDisplay(book) {
  return authorNames(book) || 'Unknown author';
}

function lifeSpan(book) {
  const author = book?.authors?.[0];
  if (!author) return '';
  const born = author.birth_year;
  const died = author.death_year;
  if (!born && !died) return '';
  return `${born || '?'}–${died || '?'}`;
}

function languageLabel(book) {
  let code = String(book?.languages?.[0] || '').toLowerCase();
  if (code.length === 3) code = code.slice(0, 2);
  return LANGS[code] || code.toUpperCase() || '';
}

function pgIdFromIdentifier(identifier = '') {
  const gut = /(?:^|[^0-9])0*(\d{1,5})gut$/i.exec(String(identifier));
  if (gut) return Number(gut[1]);
  const pg = /pg0*(\d{1,5})$/i.exec(String(identifier));
  return pg ? Number(pg[1]) : 0;
}

function normalizeArchiveBook(doc) {
  const identifier = String(doc?.identifier || '');
  const creator = Array.isArray(doc?.creator) ? doc.creator[0] : (doc?.creator || '');
  const title = Array.isArray(doc?.title) ? doc.title[0] : (doc?.title || identifier);
  const language = Array.isArray(doc?.language) ? doc.language[0] : (doc?.language || '');
  return {
    key: `ia:${identifier}`,
    source: 'archive',
    identifier,
    id: pgIdFromIdentifier(identifier),
    title: String(title || '').replace(/\s+/g, ' ').trim(),
    authors: creator ? [{ name: String(creator) }] : [],
    formats: identifier ? { 'image/jpeg': `${IA_IMG}${encodeURIComponent(identifier)}` } : {},
    download_count: Number(doc?.downloads) || 0,
    summaries: [],
    subjects: [],
    languages: language ? [String(language)] : [],
  };
}

function coverFor(book) {
  const formats = book?.formats || {};
  if (formats['image/jpeg']) return formats['image/jpeg'];
  const found = Object.entries(formats).find(([mime, url]) => /^image\//.test(mime) && /\.(jpe?g|png)$/i.test(String(url)));
  return found ? found[1] : '';
}

function summaryFor(book) {
  const raw = String((book?.summaries || [])[0] || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return raw.length > 780 ? `${raw.slice(0, 777)}…` : raw;
}

function subjectsFor(book) {
  const list = (book?.subjects?.length ? book.subjects : book?.bookshelves) || [];
  const seen = new Set();
  return list
    .map(subject => String(subject || '').trim())
    .filter(subject => {
      if (!subject) return false;
      const key = subject.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 6);
}

function gutenbergUrl(id) {
  return `https://www.gutenberg.org/ebooks/${id}`;
}

function pgIdFor(book) {
  return Number(book?.id) || pgIdFromIdentifier(book?.identifier || '');
}

function bookKey(book) {
  if (!book) return '';
  return book.key || (book.identifier ? `ia:${book.identifier}` : (book.id ? `gutenberg-${book.id}` : ''));
}

function externalUrl(book) {
  const id = pgIdFor(book);
  if (id) return gutenbergUrl(id);
  if (book?.identifier) return `https://archive.org/details/${encodeURIComponent(book.identifier)}`;
  return '';
}

function normalizeTitle(value = '') {
  return String(value)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\b(?:the|a|an|of|and|or|to|in|on|for|with)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}


function slug(value = '') {
  return String(value || 'book')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || 'book';
}

function inLibrary(book) {
  if (!book?.title) return false;
  return (window.lumen?.books || []).some(entry => titlesMatch(entry.title, book.title));
}

function stripPgBoilerplate(text = '') {
  let body = String(text);
  const start = body.search(/^\*{3}\s*START OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[^\n]*$/im);
  if (start >= 0) {
    const newline = body.indexOf('\n', start);
    body = newline >= 0 ? body.slice(newline + 1) : '';
  }
  const end = body.search(/^\*{3}\s*END OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[^\n]*$/im);
  if (end >= 0) body = body.slice(0, end);
  return body.trim();
}

/* ── Gutendex catalog ────────────────────────────────────────────── */

const EBOOK_ROWS = 32;
const GUTENDEX_COOLDOWN = 5 * 60 * 1000;

const ARCHIVE_LANGS = {
  en: ['eng', 'en'], fr: ['fre', 'fra', 'fr'], de: ['ger', 'deu', 'de'],
  es: ['spa', 'es'], it: ['ita', 'it'], pt: ['por', 'pt'], ru: ['rus', 'ru'],
  la: ['lat', 'la'], el: ['gre', 'ell', 'el'], nl: ['dut', 'nld', 'nl'],
  sv: ['swe', 'sv'], da: ['dan', 'da'], fi: ['fin', 'fi'], hu: ['hun', 'hu'],
  zh: ['chi', 'zho', 'zh'], ja: ['jpn', 'ja'], ko: ['kor', 'ko'],
  ar: ['ara', 'ar'], he: ['heb', 'he'], pl: ['pol', 'pl'],
  ms: ['may', 'ms'], id: ['ind', 'id'], ta: ['tam', 'ta'], hi: ['hin', 'hi'], th: ['tha', 'th'],
};

function archiveEbookQuery(e) {
  const parts = ['collection:gutenberg'];
  if (e.q) {
    const terms = lucene(e.q);
    // Author mode matches the creator field only, so a surname (or full name)
    // finds that writer's books without title/subject noise. The default
    // mode also matches subjects, so place names like "Singapore" find
    // books about the place, not only books with it in the title.
    parts.push(e.mode === 'author'
      ? `(creator:(${terms}))`
      : `(title:(${terms}) OR creator:(${terms}) OR subject:(${terms}))`);
  }
  if (e.topic) parts.push(`subject:(${lucene(e.topic)})`);
  const langs = ARCHIVE_LANGS[e.lang];
  if (langs) parts.push(`language:(${langs.join(' OR ')})`);
  return parts.join(' AND ');
}

async function fetchArchiveEbooks(e) {
  const params = new URLSearchParams();
  params.set('q', archiveEbookQuery(e));
  for (const field of ['identifier', 'title', 'creator', 'year', 'downloads', 'language']) params.append('fl[]', field);
  params.set('rows', String(EBOOK_ROWS));
  params.set('page', String(e.page));
  params.set('output', 'json');
  params.append('sort[]', 'downloads desc');

  const data = await fetchJson(`${IA_SEARCH}?${params}`, 20000);
  const docs = Array.isArray(data?.response?.docs) ? data.response.docs : [];
  const count = Number(data?.response?.numFound) || 0;
  return {
    count,
    results: docs.map(normalizeArchiveBook),
    next: e.page * EBOOK_ROWS < count ? 'archive' : null,
    previous: e.page > 1 ? 'archive' : null,
  };
}

async function searchEbooks({ page = null, force = false, auto = false } = {}) {
  const e = state.ebook;
  const token = ++e.token;
  if (page != null) e.page = page;
  if (!auto) e.autoBroadened = false;
  e.loading = true;
  e.error = '';
  render();

  const params = new URLSearchParams();
  if (e.q) params.set('search', e.q);
  if (e.topic) params.set('topic', e.topic);
  if (e.lang) params.set('languages', e.lang);
  params.set('page', String(e.page));
  const url = `${GUTENDEX}?${params}`;

  try {
    // Author mode searches the creator field directly on archive.org:
    // Gutendex's search matches titles and subjects too, so it cannot
    // restrict results to one writer.
    if (e.mode === 'author') {
      const data = await fetchArchiveEbooks(e);
      if (token !== e.token) return;
      e.source = 'archive';
      e.results = Array.isArray(data?.results) ? data.results : [];
      e.count = Number(data?.count) || 0;
      e.hasNext = !!data?.next;
      e.hasPrev = !!data?.previous;
      if (!auto && e.lang && e.q && e.count === 0) {
        e.lang = '';
        e.autoBroadened = true;
        return searchEbooks({ page: 1, force: true, auto: true });
      }
      return;
    }
    let data = !force ? state.cache.get(url) : null;
    let source = 'gutendex';
    if (!data && state.gutendex.downUntil <= Date.now()) {
      try {
        data = await fetchJson(url, 7000);
        if (Array.isArray(data?.results)) state.cache.set(url, data);
      } catch {
        // Gutendex is a volunteer service; its Cloudflare front can answer 503
        // and omit CORS headers. Fall back to archive.org's Gutenberg mirror.
        state.gutendex.downUntil = Date.now() + GUTENDEX_COOLDOWN;
      }
    }
    if (!data) {
      data = await fetchArchiveEbooks(e);
      source = 'archive';
    }
    if (token !== e.token) return;
    e.source = source;
    e.results = Array.isArray(data?.results) ? data.results : [];
    e.count = Number(data?.count) || 0;
    e.hasNext = !!data?.next;
    e.hasPrev = !!data?.previous;
    // No hits under the language filter: quietly broaden to all languages
    // (e.g. a German travel book about Singapore) and say so in the results.
    if (!auto && e.lang && e.q && e.count === 0) {
      e.lang = '';
      e.autoBroadened = true;
      return searchEbooks({ page: 1, force: true, auto: true });
    }
  } catch (err) {
    if (token !== e.token) return;
    e.results = [];
    e.count = 0;
    e.hasNext = false;
    e.hasPrev = false;
    e.error = err?.name === 'AbortError'
      ? 'The book catalogue took too long to answer. Try again.'
      : 'Could not reach a book catalogue. Check your connection and try again.';
  } finally {
    if (token === e.token) {
      e.loading = false;
      e.searched = true;
      render();
    }
  }
}

/* ── archive.org catalog ─────────────────────────────────────────── */

async function searchAudio({ page = null, auto = false } = {}) {
  const a = state.audio;
  const token = ++a.token;
  if (page != null) a.page = page;
  if (!auto) a.autoBroadened = false;
  a.loading = true;
  a.error = '';
  render();

  const q = a.q.trim();
  const langCodes = ARCHIVE_LANGS[a.lang];
  const langClause = langCodes ? ` AND language:(${langCodes.join(' OR ')})` : '';
  const query = (q
    ? `collection:librivoxaudio AND (title:(${lucene(q)}) OR creator:(${lucene(q)}))`
    : 'collection:librivoxaudio') + langClause;

  const params = new URLSearchParams();
  params.set('q', query);
  for (const field of ['identifier', 'title', 'creator', 'year', 'downloads', 'runtime']) params.append('fl[]', field);
  params.set('rows', String(a.rows));
  params.set('page', String(a.page));
  params.set('output', 'json');
  params.append('sort[]', 'downloads desc');

  try {
    const data = await fetchJson(`${IA_SEARCH}?${params}`);
    if (token !== a.token) return;
    a.results = Array.isArray(data?.response?.docs) ? data.response.docs : [];
    a.count = Number(data?.response?.numFound) || 0;
    a.pages = Math.max(1, Math.ceil(a.count / a.rows));
    if (!auto && a.lang && q && a.count === 0) {
      a.lang = '';
      a.autoBroadened = true;
      return searchAudio({ page: 1, auto: true });
    }
  } catch (err) {
    if (token !== a.token) return;
    a.results = [];
    a.count = 0;
    a.pages = 1;
    a.error = err?.name === 'AbortError'
      ? 'archive.org took too long to answer. Try again.'
      : 'Could not reach the LibriVox catalogue on archive.org.';
  } finally {
    if (token === a.token) {
      a.loading = false;
      a.searched = true;
      render();
    }
  }
}

async function archiveSearch(query, rows = 10) {
  const params = new URLSearchParams();
  params.set('q', query);
  params.append('fl[]', 'identifier');
  params.set('rows', String(rows));
  params.set('page', '1');
  params.set('output', 'json');
  const data = await fetchJson(`${IA_SEARCH}?${params}`);
  return Array.isArray(data?.response?.docs) ? data.response.docs : [];
}

function identifierMatches(identifier, pgId) {
  const canonical = new RegExp(`pg0*${pgId}(?![0-9a-z])`, 'i').test(identifier);
  const mirror = new RegExp(`(^|[^0-9])0*${pgId}gut`, 'i').test(identifier);
  return canonical || mirror;
}

async function findArchiveIdentifiers(pgId, title, author) {
  const numericId = Number(pgId);
  const id = String(numericId);
  const padded = id.padStart(5, '0');
  const wanted = [];
  const add = identifier => {
    if (identifier && !wanted.includes(identifier)) wanted.push(identifier);
  };

  if (numericId > 0) {
    // Scanner mirrors are named <slug><5-digit id>gut and contain the canonical
    // files. Some clean uploads (PrideAndPrejudicePg1342) end in Pg<id>.
    const queries = [
      `identifier:(*pg${id})`,
      `identifier:(*${padded}gut*)`,
      `identifier:pg${id}`,
      `identifier:(*pg${id}-*)`,
    ];
    for (const query of queries) {
      try {
        for (const doc of await archiveSearch(query, 8)) {
          if (doc?.identifier && identifierMatches(doc.identifier, id)) add(doc.identifier);
        }
      } catch {}
      if (wanted.length >= 4) break;
    }
  }

  if (!wanted.length && title) {
    const shortTitle = String(title).split(/\s*[:;(]\s*/)[0].trim();
    const last = String(author || '').split(/[,;]/)[0].trim().split(/\s+/).pop() || '';
    const attempts = [
      `collection:gutenberg AND title:("${lucene(shortTitle)}")${last ? ` AND creator:(${lucene(last)})` : ''}`,
      `collection:gutenberg AND title:("${lucene(shortTitle)}")`,
    ];
    for (const query of attempts) {
      try {
        for (const doc of await archiveSearch(query, 8)) add(doc?.identifier);
      } catch {}
      if (wanted.length) break;
    }
  }

  return wanted.slice(0, 8);
}

function fileScore(file, pgId) {
  const name = String(file?.name || '');
  const low = name.toLowerCase();
  // archive.org serves its text files with CORS headers but its EPUBs without,
  // so a web page can only download the text copies. EPUBs are not attempted.
  if (!low.endsWith('.txt')) return null;
  if (/readme|_meta\.|_reviews|files\.xml|hocr|chocr|scandata|searchtext|_page|torrent|abbyy|\.gz$/.test(low)) return null;

  const hasPgId = Number(pgId) > 0;
  const idInName = hasPgId && new RegExp(`(^|[^0-9])0*${pgId}([^0-9]|$)`).test(name);
  let score = 20;
  if (hasPgId && new RegExp(`^pg0*${pgId}\\.txt$`, 'i').test(name)) score += 15;
  if (idInName) score += 8;
  if (/_djvu\.txt$/i.test(low)) score += 2;
  // Whole-book files sort ahead of per-volume scans (pandp09-12.txt etc.).
  if (/\d+[-_]\d+/.test(low)) score -= 8;
  if (low.startsWith('old/')) score -= 12;
  return score;
}

async function pickArchiveFiles(identifier, pgId) {
  const meta = await fetchJson(`${IA_META}${encodeURIComponent(identifier)}`);
  const files = Array.isArray(meta?.files) ? meta.files : [];
  const txtFiles = files.filter(file => /\.txt$/i.test(String(file?.name || '')));
  // Chapter-at-a-time uploads (100+ small .txt files) hold fragments, not the
  // whole book; downloads from such items get stricter length checks.
  const fragmented = txtFiles.length > 12;
  const scored = [];
  for (const file of files) {
    const score = fileScore(file, pgId);
    if (score == null) continue;
    scored.push({ name: String(file.name), ext: 'txt', score, fragmented });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored;
}

const STOP_WORDS = new Set([
  'the', 'and', 'of', 'a', 'an', 'to', 'in', 'or', 'for', 'with', 'his', 'her',
  'their', 'from', 'by', 'on', 'at', 'as', 'is', 'it', 'its', 'was', 'were',
  'this', 'that', 'these', 'those', 'complete', 'illustrated', 'annotated',
  'volume', 'vol', 'book', 'novel', 'works', 'collection', 'tale', 'tales',
]);

function looksLikeTitle(text, title, author) {
  const sample = String(text).slice(0, 24000).toLowerCase();
  const words = value => String(value || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .split(/\s+/)
    .filter(word => word.length >= 4 && !STOP_WORDS.has(word));
  const titleWords = [...new Set(words(title))];
  const authorWords = words(author);
  // Nothing checkable (e.g. "The Art of War" by Sun Tzu): cannot verify, allow.
  if (!titleWords.length && !authorWords.length) return true;
  if (titleWords.some(word => sample.includes(word))) return true;
  return authorWords.some(word => sample.includes(word));
}

async function downloadPick(identifier, pick, pgId, title, author) {
  const fileUrl = `${IA_DL}${encodeURIComponent(identifier)}/${String(pick.name).split('/').map(encodeURIComponent).join('/')}`;
  const response = await fetch(fileUrl, { signal: AbortSignal.timeout?.(45000) });
  if (!response.ok) throw new Error(`download-${response.status}`);
  const blob = await response.blob();
  if (blob.size < 4000) throw new Error('bad-file');

  const raw = await blob.text();
  if (/^\s*(?:<!doctype html|<html[\s>])/i.test(raw)) throw new Error('bad-file');
  const text = stripPgBoilerplate(raw);
  if (text.length < 800) throw new Error('bad-file');
  // A mirror may hold several books, one volume, or an unrelated scan. Always
  // check the content mentions this title/author before accepting a copy.
  if (!looksLikeTitle(text, title, author)) throw new Error('wrong-book');
  if (pick.fragmented) {
    // Chapter-split uploads: reject short fragments, and truncated copies
    // whose END marker sits far ahead of the file's real end (e.g. an old
    // pg15.txt that ends after a few chapters, followed by the licence).
    if (text.length < 50000) throw new Error('fragment');
    if (text.length < raw.length * 0.5 && text.length < 20000) throw new Error('fragment');
  }
  return new File([text], `${slug(title)}.txt`, { type: 'text/plain' });
}

/* Standard Ebooks produces carefully proofread EPUBs of public-domain
   books and serves them with CORS headers (unlike archive.org's EPUBs).
   Their download pages hand out a tokenised file link; we follow it and
   fall back to the archive.org text copies when anything does not match. */
function seSlug(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function titlesMatch(left, right) {
  const a = normalizeTitle(left);
  const b = normalizeTitle(right);
  if (!a || !b) return true;
  if (a === b) return true;
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  return short.length >= 4 && long.includes(short);
}

async function readEpubTitle(blob) {
  if (!window.JSZip) return '';
  try {
    const zip = await window.JSZip.loadAsync(blob);
    const container = zip.file('META-INF/container.xml');
    if (!container) return '';
    const containerXml = await container.async('string');
    const opfPath = /full-path="([^"]+)"/.exec(containerXml)?.[1];
    if (!opfPath) return '';
    const opf = zip.file(decodeURIComponent(opfPath)) || zip.file(opfPath);
    if (!opf) return '';
    const opfXml = await opf.async('string');
    const title = /<dc:title[^>]*>([\s\S]*?)<\/dc:title>/i.exec(opfXml)?.[1] || '';
    return title.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  } catch {
    return '';
  }
}

async function fetchStandardEbooksFile(book) {
  const author = authorNames(book).split(',')[0].trim().replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  const titleSlug = seSlug(String(book.title || '').split(/\s*[:;]\s*/)[0]);
  if (!author || !titleSlug) throw new Error('no-se-slug');
  // Archive.org creators can be verbose ("Mary Wollstonecraft (Godwin)
  // Shelley"); try the full name first, then first+last name.
  const tokens = author.split(/\s+/).filter(Boolean);
  const authorSlugs = [...new Set([
    seSlug(author),
    tokens.length > 1 ? seSlug(`${tokens[0]} ${tokens[tokens.length - 1]}`) : '',
  ].filter(Boolean))];
  let pageUrl = null;
  for (const authorSlug of authorSlugs) {
    const candidate = `https://standardebooks.org/ebooks/${authorSlug}/${titleSlug}`;
    try {
      const probe = await fetch(candidate, { signal: AbortSignal.timeout?.(20000) });
      if (probe.ok) { pageUrl = candidate; var foundSlug = authorSlug; break; }
    } catch {}
  }
  if (!pageUrl) throw new Error('no-se-page');
  const authorSlug = foundSlug;
  const fileName = `${authorSlug}_${titleSlug}.epub`;
  const downloadUrl = `${pageUrl}/downloads/${fileName}`;
  const landing = await (await fetch(downloadUrl, { signal: AbortSignal.timeout?.(20000) })).text().catch(() => '');
  const tokenMatch = /(?:href="|url=)([^"\s]*download-token=[^"\s]*)/.exec(landing.replace(/&amp;/g, '&'));
  const fileUrl = tokenMatch ? new URL(tokenMatch[1], pageUrl).href : downloadUrl;
  const response = await fetch(fileUrl, { signal: AbortSignal.timeout?.(45000) });
  if (!response.ok) throw new Error('se-download-failed');
  const blob = await response.blob();
  if (blob.size < 20000) throw new Error('se-too-small');
  const head = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
  if (head[0] !== 0x50 || head[1] !== 0x4b) throw new Error('se-not-epub');
  const epubTitle = await readEpubTitle(blob);
  if (epubTitle && !titlesMatch(epubTitle, book.title || '')) throw new Error('se-wrong-book');
  return new File([blob], `${slug(book.title || 'book')}.epub`, { type: 'application/epub+zip' });
}

async function fetchBookFile(book) {
  const id = pgIdFor(book);
  const title = String(book.title || '').trim() || (id ? `Gutenberg ${id}` : 'book');
  const author = authorNames(book);
  // Prefer a Standard Ebooks EPUB where one exists; fall back to the
  // archive.org text copies below.
  try {
    return await fetchStandardEbooksFile(book);
  } catch {
    // No Standard Ebooks edition (or it could not be fetched): continue.
  }
  const identifiers = [];
  if (book?.identifier) identifiers.push(book.identifier);
  for (const identifier of await findArchiveIdentifiers(id, title, author)) {
    if (!identifiers.includes(identifier)) identifiers.push(identifier);
  }
  for (const identifier of identifiers) {
    let picks = [];
    try {
      picks = await pickArchiveFiles(identifier, id);
    } catch {
      continue;
    }
    for (const pick of picks) {
      try {
        return await downloadPick(identifier, pick, id, title, author);
      } catch {
        // Try the next copy/file; the last failure is reported below.
      }
    }
  }
  throw new Error('no-copy');
}

/* ── Rendering ───────────────────────────────────────────────────── */

function coverMarkup(book, className = 'dc-cover') {
  const url = coverFor(book);
  return `<span class="${className}">${url
    ? `<img src="${esc(url)}" alt="" loading="lazy" referrerpolicy="no-referrer">`
    : icon('book')}</span>`;
}

function countLabel(count) {
  return Number(count || 0).toLocaleString();
}

function ebookTools() {
  const e = state.ebook;
  const byAuthor = e.mode === 'author';
  return `
    <form class="dc-search" data-dc-form>
      <label class="dc-search-field">
        ${icon('search')}
        <input class="input" id="dcQuery" type="search" value="${esc(e.q)}"
          placeholder="${byAuthor ? 'Author surname or full name — e.g. lee or austen' : 'Search titles or authors — or leave empty to browse'}" autocomplete="off" spellcheck="false">
      </label>
      <select class="select dc-mode" id="dcMode" aria-label="Search by">
        <option value="all"${byAuthor ? '' : ' selected'}>Title or author</option>
        <option value="author"${byAuthor ? ' selected' : ''}>Author only</option>
      </select>
      <button class="btn btn-primary" type="submit">Search</button>
    </form>
    <div class="dc-chips">
      ${TOPICS.map(([value, label]) => `<button type="button" class="dc-chip${e.topic === value ? ' is-active' : ''}" data-dc-topic="${value}">${label}</button>`).join('')}
      <span class="dc-chip-gap"></span>
      <label class="dc-lang-label"><select class="select dc-lang-select" id="dcLang" aria-label="Book language">
        <option value="en"${e.lang === 'en' ? ' selected' : ''}>English</option>
        <option value=""${e.lang ? '' : ' selected'}>Any language</option>
        ${Object.entries(LANGS).filter(([code]) => code !== 'en').map(([code, label]) => `<option value="${code}"${e.lang === code ? ' selected' : ''}>${esc(label)}</option>`).join('')}
      </select></label>
    </div>
    <p class="dc-note">${icon('shield')} Searches go to the book catalogue. Books you add are downloaded from archive.org and saved only on this device.</p>`;
}

function ebookEmpty(message) {
  return `<div class="dc-empty">${esc(message)} <button class="btn btn-sm" data-dc-retry>Try again</button></div>`;
}

function ebookResultsMarkup() {
  const e = state.ebook;
  const results = e.results;
  if (!results.length) {
    if (e.mode === 'author' && e.q) {
      return ebookEmpty(`No books by an author matching “${e.q}” in this public-domain catalogue. Try a surname only.`);
    }
    return ebookEmpty(e.q ? `No books matched “${e.q}”.` : 'No books found for this filter.');
  }
  return `
    ${e.source === 'archive' ? `<p class="dc-note">${icon('info')} The main catalogue is busy, so these results come from archive.org's Project Gutenberg mirror.</p>` : ''}
    ${e.autoBroadened ? `<p class="dc-note">${icon('info')} No matches in the selected language — showing all languages. Tap “Any language” to change this.</p>` : ''}
    <p class="dc-count">${countLabel(e.count)} book${e.count === 1 ? '' : 's'}${e.q ? ` for “${esc(e.q)}”` : ''}</p>
    <div class="dc-grid">
      ${results.map(book => `
        <button class="dc-card" type="button" data-dc-key="${esc(bookKey(book))}" title="${esc(book.title || '')}">
          ${coverMarkup(book)}
          <span class="dc-card-title">${esc(book.title || 'Untitled')}</span>
          <span class="dc-card-author">${esc(authorDisplay(book))}</span>
        </button>`).join('')}
    </div>
    <nav class="dc-pager" aria-label="Catalogue pages">
      <button class="btn btn-sm" type="button" data-dc-page="prev" ${e.hasPrev && e.page > 1 ? '' : 'disabled'}>${icon('chevron-left')} Previous</button>
      <span>Page ${e.page}</span>
      <button class="btn btn-sm" type="button" data-dc-page="next" ${e.hasNext ? '' : 'disabled'}>Next ${icon('chevron-right')}</button>
    </nav>`;
}

function ebookDetailMarkup() {
  const book = state.ebook.detail;
  if (!book) return '';
  const added = state.added.has(bookKey(book)) || state.added.has(book.id) || inLibrary(book);
  const subjects = subjectsFor(book);
  const summary = summaryFor(book);
  const life = lifeSpan(book);
  const lang = languageLabel(book);
  const busy = state.ebook.busy;
  const failed = state.ebook.detailError;
  const extUrl = externalUrl(book);
  const extLabel = pgIdFor(book) ? 'Project Gutenberg ↗' : 'Archive page ↗';
  const downloadsFrom = book.source === 'archive' ? 'archive.org' : 'Project Gutenberg';
  const errorText = failed === 'no-copy'
    ? 'No ready-made copy was found on archive.org for this book.'
    : failed
      ? 'That copy could not be fetched or looked incomplete.'
      : '';
  return `
    <button class="dc-back" type="button" data-dc-back>${icon('chevron-left')} All books</button>
    <div class="dc-detail">
      ${coverMarkup(book, 'dc-detail-cover')}
      <div class="dc-detail-text">
        <h3>${esc(book.title || 'Untitled')}</h3>
        <p class="dc-by">by ${esc(authorDisplay(book))}${life ? ` · ${esc(life)}` : ''}${lang ? ` · ${esc(lang)}` : ''}</p>
        ${book.download_count ? `<p class="dc-stat">${icon('download')} ${countLabel(book.download_count)} downloads on ${esc(downloadsFrom)}</p>` : ''}
        ${(() => {
          const fmts = book.formats || {};
          const badges = [];
          if (fmts['application/epub+zip']) badges.push('EPUB on Gutenberg');
          if (fmts['text/plain']) badges.push('Text on Gutenberg');
          if (book.source === 'archive') badges.push('Text on archive.org');
          return badges.length ? `<div class="dc-badges">${badges.map(badge => `<span class="dc-badge">${esc(badge)}</span>`).join('')}</div>` : '';
        })()}
        ${summary ? `<p class="dc-desc">${esc(summary)}</p>` : ''}
        ${authorNames(book) ? `<button type="button" class="dc-more" data-dc-more-author>${icon('arrow-right')} More by ${esc(authorNames(book))}</button>` : ''}
        ${subjects.length ? `<div class="dc-subjects">${subjects.map(subject => `<button type="button" class="dc-subject" data-dc-subject="${esc(subject)}" title="Find more like this">${esc(subject)}</button>`).join('')}</div>` : ''}
        <div class="dc-actions">
          <button class="btn btn-primary" type="button" data-dc-add ${busy || added ? 'disabled' : ''}>
            ${busy ? 'Preparing…' : added ? `${icon('check')} In your library` : `${icon('download')} Add to library`}
          </button>
          <button class="btn" type="button" data-dc-audio>${icon('headphones')} Human recording</button>
          ${extUrl ? `<a class="btn btn-quiet" href="${esc(extUrl)}" target="_blank" rel="noopener noreferrer">${esc(extLabel)}</a>` : ''}
        </div>
        ${errorText ? `<p class="dc-error">${esc(errorText)}${extUrl ? ` You can open the catalogue page and import the file you download: <a href="${esc(extUrl)}" target="_blank" rel="noopener noreferrer">Open page ↗</a>` : ''}</p>` : ''}
        <p class="dc-note">${icon('info')} Files come from Standard Ebooks or archive.org's Project Gutenberg mirror, and are stored in your library like any imported book.</p>
      </div>
    </div>`;
}

function ebookMain() {
  const e = state.ebook;
  if (e.loading) return `<div class="dc-loading"><span class="busy-dot"></span> Searching the catalogue…</div>`;
  if (e.error) return ebookEmpty(e.error);
  if (e.detail) return ebookDetailMarkup();
  if (!e.searched) return `<div class="dc-loading"><span class="busy-dot"></span> Loading the catalogue…</div>`;
  return ebookResultsMarkup();
}

function audioTools() {
  const a = state.audio;
  return `
    <form class="dc-search" data-dc-form>
      <label class="dc-search-field">
        ${icon('search')}
        <input class="input" id="dcQuery" type="search" value="${esc(a.q)}"
          placeholder="Search LibriVox titles or authors — or leave empty to browse all" autocomplete="off" spellcheck="false">
      </label>
      <button class="btn btn-primary" type="submit">Search</button>
    </form>
    <div class="dc-chips" role="group" aria-label="Recording language">
      ${[['en', 'English'], ['', 'Any language'], ['es', 'Spanish'], ['fr', 'French'], ['de', 'German'], ['it', 'Italian'], ['pt', 'Portuguese'], ['zh', 'Chinese'], ['ja', 'Japanese']].map(([value, label]) => `<button type="button" class="dc-chip${a.lang === value ? ' is-active' : ''}" data-dc-alang="${value}" aria-pressed="${a.lang === value}">${label}</button>`).join('')}
    </div>
    <p class="dc-note">${icon('shield')} Searches go to archive.org. Recordings are volunteer-read and stream from archive.org.</p>`;
}

function audioMain() {
  const a = state.audio;
  if (a.loading) return `<div class="dc-loading"><span class="busy-dot"></span> Searching LibriVox…</div>`;
  if (a.error) return ebookEmpty(a.error);
  if (!a.searched) return `<div class="dc-loading"><span class="busy-dot"></span> Loading recordings…</div>`;
  if (!a.results.length) {
    return ebookEmpty(a.q ? `No LibriVox recording matched “${a.q}”.` : 'No recordings found.');
  }
  return `
    ${a.autoBroadened ? `<p class="dc-note">${icon('info')} No matches in the selected language — showing all languages.</p>` : ''}
    <p class="dc-count">${countLabel(a.count)} recording${a.count === 1 ? '' : 's'}${a.q ? ` for “${esc(a.q)}”` : ' · most downloaded first'}</p>
    <div class="dc-audio-list">
      ${a.results.map(item => {
        const creators = Array.isArray(item.creator) ? item.creator.join(', ') : (item.creator || '');
        return `<button class="dc-audio" type="button" data-dc-item="${esc(item.identifier)}">
          <img src="${esc(`${IA_IMG}${encodeURIComponent(item.identifier)}`)}" alt="" loading="lazy" referrerpolicy="no-referrer">
          <span class="dc-audio-text">
            <strong>${esc(item.title || item.identifier)}</strong>
            <span>${esc(creators || 'LibriVox volunteers')}${item.year ? ` · ${esc(item.year)}` : ''}</span>
            <span>${Number(item.downloads || 0).toLocaleString()} downloads${item.runtime ? ` · runtime ${esc(item.runtime)}` : ''}</span>
          </span>
          ${icon('chevron-right')}
        </button>`;
      }).join('')}
    </div>
    <nav class="dc-pager" aria-label="Catalogue pages">
      <button class="btn btn-sm" type="button" data-dc-page="prev" ${a.page > 1 ? '' : 'disabled'}>${icon('chevron-left')} Previous</button>
      <span>Page ${a.page} of ${a.pages}</span>
      <button class="btn btn-sm" type="button" data-dc-page="next" ${a.page < a.pages ? '' : 'disabled'}>Next ${icon('chevron-right')}</button>
    </nav>`;
}

function render() {
  const refs = state.refs;
  if (!refs) return;
  refs.body.querySelectorAll('[data-dc-tab]').forEach(tab => {
    const active = tab.dataset.dcTab === state.tab;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', active ? 'true' : 'false');
  });
  refs.tools.innerHTML = state.tab === 'ebooks' ? ebookTools() : audioTools();
  refs.main.innerHTML = state.tab === 'ebooks' ? ebookMain() : audioMain();

  const form = refs.tools.querySelector('[data-dc-form]');
  form?.addEventListener('submit', event => {
    event.preventDefault();
    const value = String(refs.tools.querySelector('#dcQuery')?.value || '').trim();
    if (state.tab === 'ebooks') {
      const mode = refs.tools.querySelector('#dcMode')?.value;
      if (mode) state.ebook.mode = mode;
      state.ebook.q = value;
      state.ebook.page = 1;
      state.ebook.detail = null;
      searchEbooks();
    } else {
      state.audio.q = value;
      searchAudio({ page: 1 });
    }
  });
  refs.tools.querySelector('#dcMode')?.addEventListener('change', event => {
    state.ebook.mode = event.target.value;
    state.ebook.page = 1;
    state.ebook.detail = null;
    state.ebook.q = String(refs.tools.querySelector('#dcQuery')?.value || '').trim();
    searchEbooks();
  });
  refs.tools.querySelectorAll('[data-dc-topic]').forEach(chip => {
    chip.addEventListener('click', () => {
      state.ebook.topic = chip.dataset.dcTopic;
      state.ebook.page = 1;
      state.ebook.detail = null;
      searchEbooks();
    });
  });
  refs.tools.querySelector('#dcLang')?.addEventListener('change', event => {
    state.ebook.lang = event.target.value;
    state.ebook.page = 1;
    state.ebook.detail = null;
    searchEbooks();
  });
  refs.tools.querySelectorAll('[data-dc-alang]').forEach(chip => {
    chip.addEventListener('click', () => {
      state.audio.lang = chip.dataset.dcAlang;
      searchAudio({ page: 1 });
    });
  });
  refs.main.querySelectorAll('img').forEach(img => {
    img.addEventListener('error', () => { img.style.visibility = 'hidden'; }, { once: true });
  });
}

/* ── Interactions ────────────────────────────────────────────────── */

function ensureLoaded() {
  if (state.tab === 'ebooks') {
    if (!state.ebook.results.length && !state.ebook.loading && !state.ebook.error) searchEbooks();
  } else if (!state.audio.results.length && !state.audio.loading && !state.audio.error) {
    searchAudio();
  }
}

function onMainClick(event) {
  const subjectBtn = event.target.closest('[data-dc-subject]');
  if (subjectBtn) {
    state.ebook.q = subjectBtn.dataset.dcSubject;
    state.ebook.mode = 'all';
    state.ebook.topic = '';
    state.ebook.page = 1;
    state.ebook.detail = null;
    searchEbooks({ force: true });
    return;
  }
  if (event.target.closest('[data-dc-more-author]')) {
    const author = authorNames(state.ebook.detail);
    if (!author) return;
    state.ebook.q = author;
    state.ebook.mode = 'author';
    state.ebook.page = 1;
    state.ebook.detail = null;
    searchEbooks({ force: true });
    return;
  }
  const card = event.target.closest('[data-dc-key]');
  if (card) {
    const wanted = card.dataset.dcKey;
    const book = state.ebook.results.find(entry => bookKey(entry) === wanted || String(entry.id) === wanted);
    if (book) {
      state.ebook.detail = book;
      state.ebook.detailError = '';
      render();
      const panel = state.refs?.body?.closest('.modal-body');
      if (panel) panel.scrollTop = 0;
    }
    return;
  }
  if (event.target.closest('[data-dc-back]')) {
    state.ebook.detail = null;
    state.ebook.detailError = '';
    render();
    return;
  }
  if (event.target.closest('[data-dc-add]')) {
    addBook();
    return;
  }
  if (event.target.closest('[data-dc-audio]')) {
    const book = state.ebook.detail;
    if (!book) return;
    const record = { title: book.title || '', author: authorNames(book) };
    state.modal?.close('librivox');
    const pgId = pgIdFor(book);
    openLibrivox({ bookId: pgId ? `gutenberg-${pgId}` : (bookKey(book) || 'discover'), record });
    return;
  }
  if (event.target.closest('[data-dc-retry]')) {
    if (state.tab === 'ebooks') searchEbooks({ force: true });
    else searchAudio({ page: state.audio.page });
    return;
  }
  const item = event.target.closest('[data-dc-item]');
  if (item) {
    state.modal?.close('play');
    openLibrivoxRecording(item.dataset.dcItem);
    return;
  }
  const pager = event.target.closest('[data-dc-page]');
  if (pager) {
    const dir = pager.dataset.dcPage;
    if (state.tab === 'ebooks') {
      const e = state.ebook;
      if (dir === 'next' && e.hasNext) searchEbooks({ page: e.page + 1 });
      if (dir === 'prev' && e.hasPrev && e.page > 1) searchEbooks({ page: e.page - 1 });
    } else {
      const a = state.audio;
      if (dir === 'next' && a.page < a.pages) searchAudio({ page: a.page + 1 });
      if (dir === 'prev' && a.page > 1) searchAudio({ page: a.page - 1 });
    }
  }
}

async function enrichImportedBook(file, book) {
  const match = (window.lumen?.books || []).find(entry => entry.fileName === file.name);
  if (!match) return;
  const patch = {};
  const author = authorNames(book);
  if (author && /^unknown author$/i.test(String(match.author || ''))) patch.author = author;
  const summary = summaryFor(book);
  if (summary && !match.description) patch.description = summary;
  if (!Object.keys(patch).length) return;
  try {
    await db.updateBook(match.id, patch);
    await window.lumen?.reload?.({ render: false });
    window.lumen?.renderCurrent?.();
  } catch {
    // Metadata is a bonus; the book itself is already saved.
  }
}

async function addBook() {
  const book = state.ebook.detail;
  if (!book || state.ebook.busy) return;
  state.ebook.busy = true;
  state.ebook.detailError = '';
  render();
  try {
    const file = await fetchBookFile(book);
    await importFiles(window.lumen, [file]);
    await enrichImportedBook(file, book);
    if (!inLibrary(book)) throw new Error('import-failed');
    state.added.add(bookKey(book));
    if (book.id) state.added.add(book.id);
  } catch (err) {
    console.warn('Discover import failed', err?.message || err);
    state.ebook.detailError = err?.message === 'no-copy' ? 'no-copy' : 'fetch-failed';
  } finally {
    state.ebook.busy = false;
    render();
  }
}

/* ── Panel ───────────────────────────────────────────────────────── */

export function openDiscover({ tab, query, author } = {}) {
  const byTitle = query == null ? '' : String(query).trim();
  const byAuthor = author == null ? '' : String(author).trim();
  const wanted = byTitle || byAuthor;
  if (wanted) {
    state.ebook.q = wanted;
    state.ebook.page = 1;
    state.ebook.results = [];
    state.ebook.detail = null;
    state.ebook.error = '';
  }
  state.tab = tab === 'audio' ? 'audio' : 'ebooks';

  if (state.modal) {
    render();
    if (wanted) searchEbooks({ force: true });
    else ensureLoaded();
    return;
  }

  const body = document.createElement('div');
  body.className = 'dc';
  body.innerHTML = `
    <div class="dc-tabs" role="tablist" aria-label="Catalogue">
      <button class="dc-tab" type="button" role="tab" data-dc-tab="ebooks">Ebooks <span>79,000+</span></button>
      <button class="dc-tab" type="button" role="tab" data-dc-tab="audio">Audiobooks <span>22,000+</span></button>
    </div>
    <div id="dcTools"></div>
    <div id="dcMain" class="dc-main"></div>`;

  const foot = document.createElement('div');
  foot.className = 'dc-foot';
  foot.innerHTML = `
    <span class="dc-foot-note">${icon('book')} Project Gutenberg · LibriVox</span>
    <span style="flex:1"></span>
    <button class="btn btn-sm" type="button" data-dc-sources>More sources</button>
    <button class="btn btn-sm" type="button" data-dc-close>Close</button>`;

  const panel = modal({
    eyebrow: 'Free books',
    title: 'Discover',
    subtitle: 'Browse public-domain classics and add them to your library, or listen to a volunteer LibriVox recording.',
    body,
    foot,
    wide: true,
    onClose: () => {
      state.modal = null;
      state.refs = null;
    },
  });

  state.modal = panel;
  state.refs = {
    body,
    tools: body.querySelector('#dcTools'),
    main: body.querySelector('#dcMain'),
  };

  body.querySelector('.dc-tabs').addEventListener('click', event => {
    const tabEl = event.target.closest('[data-dc-tab]');
    if (!tabEl) return;
    state.tab = tabEl.dataset.dcTab;
    render();
    ensureLoaded();
  });
  state.refs.main.onclick = onMainClick;
  foot.querySelector('[data-dc-close]').addEventListener('click', () => panel.close('close'));
  foot.querySelector('[data-dc-sources]').addEventListener('click', () => {
    panel.close('sources');
    import('./sources.js?v=202612180947-78b66b5').then(module => module.openBookSources());
  });

  render();
  if (wanted) searchEbooks({ force: true });
  else ensureLoaded();
}
