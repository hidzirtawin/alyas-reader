/* LibriVox human narration.
   Searches the Internet Archive's LibriVox collection, lists the recorded
   sections of a chosen audiobook and plays them through one native <audio>
   element. Nothing is generated or uploaded; only the book title and author
   are sent to archive.org when the panel is opened, and the audio streams
   from archive.org. */

import { modal, toast, confirmDialog } from './ui.js?v=202612220137-e3b4733';
import { esc, icon, clamp } from './util.js?v=202612220137-e3b4733';
import { getPrefs } from './prefs.js?v=202612220137-e3b4733';
import { getSleepTimer, onSleepTimer, startSleepTimer, cancelSleepTimer, formatSleepRemaining } from './sleep.js?v=202612220137-e3b4733';
import { db } from './db.js?v=202612220137-e3b4733';

const SEARCH_API = 'https://archive.org/advancedsearch.php';
const METADATA_API = 'https://archive.org/metadata/';
const AUDIO_BASE = 'https://archive.org/download/';
const COVER_BASE = 'https://archive.org/services/img/';
const STORE = 'alya.librivox.v1';
const LAST = 'alya.librivox.last.v1';
const STOP_WORDS = new Set([
  'the', 'and', 'of', 'to', 'in', 'a', 'an', 'for', 'on', 'with', 'by',
  'or', 'at', 'from', 'as', 'is', 'be', 'his', 'her', 'their', 'its',
]);

const state = {
  book: { key: 'browse', title: '', author: '' },
  view: 'search',
  results: [],
  searchedKey: '',
  searching: false,
  searchToken: 0,
  error: '',
  loadingItem: false,
  item: null,
  sections: [],
  index: -1,
  speed: 1,
  audio: null,
  audioObjectUrl: null,
  downloaded: new Set(),
  downloading: new Set(),
  downloadingAll: false,
  downloadingAllCancel: false,
  prefetch: null,
  wantPlay: false,
  stallTimer: null,
  resumeTimer: null,
  stallStage: 0,
  retryCount: 0,
  loadToken: 0,
  modal: null,
  refs: null,
  mini: null,
  lastSave: 0,
  seeking: false,
  stopping: false,
  readAlong: null,
};

/* ── Helpers ─────────────────────────────────────────────────────── */

function unique(list) {
  return [...new Set(list.filter(Boolean))];
}

function normalize(value = '') {
  return String(value)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\b(?:the|a|an)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripVersion(title = '') {
  return String(title)
    .replace(/\s*[\(\[]([^\)\]]*)(?:version|dramatic|solo|duet|unabridged|full cast|radio)[^\)\]]*[\)\]]\s*$/i, '')
    .trim();
}

function phrase(value = '') {
  return String(value).replace(/[\\"]/g, '\\$&').replace(/\s+/g, ' ').trim();
}

function lucene(value = '') {
  return String(value).replace(/([+\-&|!(){}[\]^"~*?:\\/])/g, '\\$1');
}

function mainTitle(title = '') {
  return String(title).replace(/[“”]/g, '"').split(/\s*[:;(]\s*/)[0].trim() || String(title).trim();
}

function parseLength(value) {
  if (value == null) return 0;
  const text = String(value).trim();
  if (!text) return 0;
  if (/^\d+(?:\.\d+)?$/.test(text)) return Number(text);
  const parts = text.split(':').map(Number);
  if (parts.length > 1 && parts.every(Number.isFinite)) {
    return parts.reduce((total, part) => total * 60 + part, 0);
  }
  return 0;
}

function formatTime(seconds = 0) {
  const total = Math.max(0, Math.round(Number(seconds) || 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
}

function durationText(seconds = 0) {
  const total = Math.max(0, Math.round(Number(seconds) || 0));
  if (total < 60) return `${total}s`;
  const h = Math.floor(total / 3600);
  const m = Math.round((total % 3600) / 60);
  return h ? `${h} hr ${m} min` : `${m} min`;
}

function textFromHtml(html = '') {
  const cleaned = String(html).replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ');
  try {
    const doc = new DOMParser().parseFromString(cleaned, 'text/html');
    return (doc.body?.textContent || '').replace(/\s+/g, ' ').trim();
  } catch {
    return cleaned.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }
}

async function fetchJson(url, timeout = 20000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) throw new Error(`Archive.org answered ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

/* ── Search ──────────────────────────────────────────────────────── */

function searchAttempts(title, author) {
  const clean = String(title || '').replace(/[“”]/g, '"').replace(/["]/g, ' ').replace(/\s+/g, ' ').trim();
  const main = mainTitle(clean);
  const authorName = String(author || '').trim();
  const last = authorName.split(/[,;]/)[0].trim().split(/\s+/)
    .filter(word => word && !/^(jr|sr|dr|mr|mrs|ms)\.?$/i.test(word))
    .pop() || '';
  const attempts = [];
  for (const candidate of unique([clean, main])) {
    if (!candidate) continue;
    if (last) attempts.push(`collection:librivoxaudio AND title:("${phrase(candidate)}") AND creator:(${lucene(last)})`);
    attempts.push(`collection:librivoxaudio AND title:("${phrase(candidate)}")`);
  }
  if (main) {
    const words = main.split(/\s+/)
      .filter(word => word.length > 2 && !STOP_WORDS.has(word.toLowerCase()))
      .slice(0, 5);
    if (words.length > 1) {
      attempts.push(`collection:librivoxaudio AND title:(${words.map(lucene).join(' AND ')})`);
    }
  }
  // An author-only pass catches recordings whose title spelling differs.
  if (last) attempts.push(`collection:librivoxaudio AND creator:(${lucene(last)})`);
  if (!attempts.length) attempts.push('collection:librivoxaudio');
  return unique(attempts);
}

async function archiveSearch(query) {
  const params = new URLSearchParams();
  params.set('q', query);
  for (const field of ['identifier', 'title', 'creator', 'year', 'downloads']) params.append('fl[]', field);
  params.set('rows', '14');
  params.set('page', '1');
  params.set('output', 'json');
  params.append('sort[]', 'downloads desc');
  const data = await fetchJson(`${SEARCH_API}?${params}`);
  return Array.isArray(data?.response?.docs) ? data.response.docs : [];
}

function rankResults(docs, title, author) {
  const wanted = normalize(stripVersion(title));
  const authorLast = normalize(author).split(' ').pop() || '';
  const wantedTokens = new Set(wanted.split(' ').filter(Boolean));
  return docs.map(doc => {
    const found = normalize(stripVersion(doc.title || ''));
    const foundTokens = new Set(found.split(' ').filter(Boolean));
    let score = 0;
    if (wanted && found === wanted) score += 100;
    else if (wanted && (found.startsWith(wanted) || wanted.startsWith(found))) score += 70;
    else if (wantedTokens.size && foundTokens.size) {
      let shared = 0;
      for (const token of wantedTokens) if (foundTokens.has(token)) shared++;
      score += Math.round((shared / Math.max(wantedTokens.size, foundTokens.size)) * 60);
    }
    if (authorLast) {
      const creators = Array.isArray(doc.creator) ? doc.creator.join(' ') : doc.creator;
      if (normalize(creators).split(' ').includes(authorLast)) score += 30;
    }
    return { ...doc, score };
  }).sort((a, b) => b.score - a.score || (Number(b.downloads) || 0) - (Number(a.downloads) || 0));
}

/* ── Item metadata ───────────────────────────────────────────────── */

function stripFormatTag(value = '') {
  return String(value).replace(/\b64\s*k(?:bps?|b)\b/gi, ' ').replace(/\s+/g, ' ').trim();
}

function prettyName(name = '') {
  return stripFormatTag(String(name)
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[_-]+/g, ' '));
}

function sectionsFromFiles(files = [], identifier = '') {
  const groups = new Map();
  for (const file of files) {
    const name = String(file?.name || '');
    if (!/\.mp3$/i.test(name)) continue;
    const format = String(file?.format || '');
    if (!/mp3/i.test(format)) continue;
    if (/sample|preview/i.test(name)) continue;
    const title = stripFormatTag(String(file?.title || '').trim()) || prettyName(name);
    if (!title) continue;
    // The 64 kbps and VBR copies of a section can carry slightly different
    // labels; group them on the words, not the raw string.
    const key = title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const group = groups.get(key) || { title, low: null, vbr: null, track: 0, name };
    const track = Number(String(file?.track || '').split('/')[0]) || 0;
    if (track && !group.track) group.track = track;
    if (/64kbps/i.test(format)) {
      if (!group.low) group.low = file;
    } else if (!group.vbr) {
      group.vbr = file;
    }
    groups.set(key, group);
  }

  return [...groups.values()]
    .map(group => {
      const file = group.low || group.vbr;
      if (!file) return null;
      const encoded = String(file.name).split('/').map(encodeURIComponent).join('/');
      return {
        title: group.title,
        track: group.track,
        name: file.name,
        url: `${AUDIO_BASE}${encodeURIComponent(identifier)}/${encoded}`,
        seconds: parseLength(file.length),
        size: Number(file.size) || 0,
      };
    })
    .filter(Boolean)
    .sort((a, b) => (a.track || Number.MAX_SAFE_INTEGER) - (b.track || Number.MAX_SAFE_INTEGER)
      || String(a.name).localeCompare(String(b.name), undefined, { numeric: true }));
}

function parseItem(id, meta) {
  const md = meta?.metadata || {};
  const creator = Array.isArray(md.creator) ? md.creator.join(', ') : (md.creator || '');
  const sections = sectionsFromFiles(meta?.files || [], id);
  const total = Math.max(
    sections.reduce((sum, section) => sum + section.seconds, 0),
    parseLength(md.runtime),
  );
  const description = textFromHtml(md.description || '');
  return {
    id,
    title: String(md.title || id).trim(),
    creator: String(creator).trim(),
    year: String(md.year || String(md.date || '').slice(0, 4) || '').slice(0, 4),
    description,
    cover: `${COVER_BASE}${encodeURIComponent(id)}`,
    detailsUrl: `https://archive.org/details/${encodeURIComponent(id)}`,
    total,
    sections,
  };
}

/* ── Progress store ──────────────────────────────────────────────── */

function readLast() {
  try {
    const raw = JSON.parse(localStorage.getItem(LAST) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

function lastFor(bookKeyValue) {
  const entry = readLast()[bookKeyValue];
  const cutoff = Date.now() - 90 * 24 * 60 * 60 * 1000;
  return entry?.id && Number(entry.at) >= cutoff ? entry : null;
}

function rememberLast(item) {
  if (!item?.id) return;
  try {
    const all = readLast();
    all[state.book.key] = {
      id: item.id,
      title: item.title,
      creator: item.creator,
      year: item.year,
      cover: item.cover,
      at: Date.now(),
    };
    localStorage.setItem(LAST, JSON.stringify(all));
  } catch {}
}

function readStore() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE) || '{}');
    if (!raw || typeof raw !== 'object') return {};
    const cutoff = Date.now() - 90 * 24 * 60 * 60 * 1000;
    const out = {};
    for (const [key, value] of Object.entries(raw)) {
      if (value && Number(value.at) >= cutoff) out[key] = value;
    }
    return out;
  } catch {
    return {};
  }
}

function progressKey(itemId = state.item?.id) {
  if (!itemId) return '';
  return `${state.book.key}|${itemId}`;
}

function savedProgress(itemId = state.item?.id) {
  if (!itemId) return null;
  const saved = readStore()[progressKey(itemId)];
  if (!saved || saved.id !== itemId) return null;
  const index = Number(saved.index);
  if (!Number.isInteger(index) || index < 0 || index >= state.sections.length) return null;
  return { index, time: Math.max(0, Number(saved.time) || 0), at: Number(saved.at) || 0 };
}

function saveProgress(force = false) {
  if (!state.item || state.index < 0) return;
  const now = Date.now();
  if (!force && now - state.lastSave < 5000) return;
  state.lastSave = now;
  try {
    const store = readStore();
    const section = state.sections[state.index];
    const current = state.audio?.currentTime || 0;
    const listened = state.sections.slice(0, state.index)
      .reduce((sum, entry) => sum + (entry.seconds || 0), 0) + current;
    store[progressKey()] = {
      id: state.item.id,
      index: state.index,
      time: current,
      at: now,
      title: state.item.title,
      creator: state.item.creator,
      cover: state.item.cover,
      sectionTitle: section?.title || '',
      remaining: Math.max(0, (state.item.total || listened) - listened),
    };
    // Keep only the most recent dozen recordings for the library shelf.
    const pruned = Object.fromEntries(
      Object.entries(store).sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).slice(0, 12));
    localStorage.setItem(STORE, JSON.stringify(pruned));
  } catch {}
}

/* Continue-listening shelf (used by the library view). */
export function getContinueListening(limit = 6) {
  const lasts = readLast();
  return Object.entries(readStore())
    .map(([key, saved]) => {
      if (!saved?.id) return null;
      const cut = key.lastIndexOf('|');
      const bookKey = cut > 0 ? key.slice(0, cut) : '';
      const last = lasts[bookKey]?.id === saved.id ? lasts[bookKey] : {};
      return {
        key,
        bookKey,
        id: saved.id,
        index: Number(saved.index) || 0,
        time: Number(saved.time) || 0,
        at: Number(saved.at) || 0,
        title: saved.title || last.title || saved.id,
        creator: saved.creator || last.creator || '',
        cover: saved.cover || last.cover || `${COVER_BASE}${encodeURIComponent(saved.id)}`,
        sectionTitle: saved.sectionTitle || '',
        remaining: Number(saved.remaining) || 0,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.at - a.at)
    .slice(0, limit);
}

export function clearContinueListening(key) {
  try {
    const store = readStore();
    delete store[key];
    localStorage.setItem(STORE, JSON.stringify(store));
  } catch {}
}

/* Resume a saved recording at its saved section/position. */
export function resumeLibrivoxRecording(entry) {
  if (!entry?.id) return;
  const index = Number(entry.index) || 0;
  const time = Number(entry.time) || 0;
  openLibrivox({ bookId: entry.bookKey || 'discover', record: {} });
  selectItem(String(entry.id)).then(() => {
    if (state.item?.id !== String(entry.id) || !state.sections.length) return;
    playSection(clamp(index, 0, state.sections.length - 1), { time });
  }).catch(() => {});
}

/* ── Read-along: follow the human voice in the ebook text ──────────
   The recording keeps playing while the matching book is open in the
   reader. Each section is matched to a chapter by heading, and the
   audio position maps proportionally through that chapter's text —
   approximate, but it keeps the page moving with the voice. */

function findTextBook() {
  const wanted = normalize(mainTitle(state.item?.title || ''));
  if (!wanted) return null;
  const books = window.lumen?.books || [];
  return books.find(book => normalize(book.title || '') === wanted)
    || books.find(book => {
      const title = normalize(book.title || '');
      return title && (wanted.includes(title) || title.includes(wanted));
    })
    || null;
}

function chapterLabelOf(chapter) {
  return normalize(chapter?.label || chapter?.title || '');
}

function matchChapter(chapters, sectionTitle) {
  const want = normalize(sectionTitle || '');
  if (!want || !Array.isArray(chapters) || !chapters.length) return null;
  let best = null;
  let bestScore = 0;
  chapters.forEach((chapter, index) => {
    const head = chapterLabelOf(chapter);
    if (!head) return;
    let score = 0;
    if (head === want) score = 3;
    else if (head.includes(want) || want.includes(head)) score = 2;
    else {
      const wantWords = new Set(want.split(' ').filter(Boolean));
      const headWords = new Set(head.split(' ').filter(Boolean));
      const shared = [...wantWords].filter(word => headWords.has(word)).length;
      score = shared / Math.max(1, Math.min(wantWords.size, headWords.size));
    }
    if (score > bestScore) { bestScore = score; best = index; }
  });
  return bestScore >= 0.5 ? best : null;
}

function clearAlongHighlight() {
  document.querySelectorAll('.lv-along').forEach(el => el.classList.remove('lv-along'));
}

/* The text the read-along highlight follows: the visible chapter's
   paragraphs and headings, long enough to be worth mapping. */
function readAlongElements() {
  return [...document.querySelectorAll('#readerStage p, #readerStage h1, #readerStage h2, #readerStage h3, #readerStage h4, #readerStage li, #readerStage blockquote')]
    .filter(el => el.textContent.trim().length >= 40);
}

/* How far through the chapter's text a node sits, as a 0..1 fraction.
   Used to jump the recording to a chosen sentence. */
export function librivoxTextFractionFor(node) {
  if (!node) return null;
  const elements = readAlongElements();
  if (!elements.length) return null;
  const total = elements.reduce((sum, el) => sum + el.textContent.length, 0) || 1;
  const el = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
  let cumulative = 0;
  for (const item of elements) {
    if (item === el) {
      let offset = 0;
      if (node.nodeType === Node.TEXT_NODE) {
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let cur;
        while ((cur = walker.nextNode())) {
          if (cur === node) { offset += node.offset || 0; break; }
          offset += cur.textContent.length;
        }
      }
      return clamp((cumulative + offset) / total, 0, 1);
    }
    cumulative += item.textContent.length;
  }
  return null;
}

/* Which ebook the active recording is reading along with. */
export function librivoxReadAlongBookId() {
  return state.readAlong?.bookId || '';
}

/* Jump the playing recording to a point in the ebook text and keep
   playing. The estimate mirrors the read-along mapping, so it lands near
   the chosen sentence rather than exactly on it. */
export function librivoxSeekToTextFraction(fraction) {
  const audio = state.audio;
  const section = currentSection();
  if (!audio || !section || !audio.src) return null;
  const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : (section.seconds || 0);
  if (!duration) return null;
  const f = clamp(Number(fraction) || 0, 0, 1);
  // Long sections carry a short announcement intro and outro.
  const target = duration >= 180
    ? clamp(12 + f * Math.max(1, duration - 24), 0, duration)
    : clamp(f * duration, 0, duration);
  try { audio.currentTime = target; } catch { return null; }
  state.wantPlay = true;
  if (audio.paused) audio.play().catch(() => {});
  syncUi();
  return target;
}

/* "1:23" / "1:02:03" */
export function librivoxTime(seconds = 0) {
  return formatTime(seconds);
}

function stopReadAlong() {
  const active = state.readAlong;
  if (!active) return;
  state.readAlong = null;
  clearInterval(active.timer);
  clearAlongHighlight();
  syncUi();
}

function tickReadAlong() {
  const active = state.readAlong;
  if (!active) return;
  const reader = window.lumen?.reader;
  const audio = state.audio;
  const section = currentSection();
  if (!reader || reader.record?.id !== active.bookId || !state.item || !section || !audio || !audio.src) {
    stopReadAlong();
    return;
  }
  if (reader.mode && reader.mode !== 'reflow') {
    stopReadAlong();
    toast('Read-along works with reflowable text books (EPUB/TXT), not PDFs or comics.', 'info');
    return;
  }
  if (active.sectionIndex !== state.index) {
    active.sectionIndex = state.index;
    active.chapterSynced = false;
    active.chapterTries = 0;
    active.lastEl = null;
    clearAlongHighlight();
  }
  if (!active.chapterSynced) {
    const chapters = reader.book?.chapters;
    if (Array.isArray(chapters) && chapters.length) {
      const matched = matchChapter(chapters, section.title);
      if (matched != null) {
        if (reader.chapterIndex !== matched) {
          const direction = matched > reader.chapterIndex ? 1 : -1;
          document.querySelector(`[data-chapter-nav="${reader.chapterIndex + direction}"]`)?.click();
          return;
        }
        active.chapterSynced = true;
      } else {
        active.chapterTries++;
        if (active.chapterTries > 40) active.chapterSynced = true; // follow the open chapter instead
      }
    }
    if (!active.chapterSynced) return;
  }
  const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : section.seconds;
  if (!duration) return;
  // LibriVox sections carry an announcement intro and outro; on long
  // sections, trim roughly 12s at each end before mapping to the text.
  const current = audio.currentTime || 0;
  const fraction = duration >= 180
    ? clamp((current - 12) / Math.max(1, duration - 24), 0, 1)
    : clamp(current / duration, 0, 1);
  const elements = readAlongElements();
  if (!elements.length) return;
  const total = elements.reduce((sum, el) => sum + el.textContent.length, 0) || 1;
  let target = elements[elements.length - 1];
  let cumulative = 0;
  for (const el of elements) {
    cumulative += el.textContent.length;
    if (fraction * total <= cumulative) { target = el; break; }
  }
  if (target === active.lastEl) return;
  clearAlongHighlight();
  target.classList.add('lv-along');
  active.lastEl = target;
  try { target.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch {}
}

function startReadAlong() {
  const book = findTextBook();
  if (!book) {
    const title = mainTitle(state.item?.title || '');
    toast('Add the ebook text first — opening Discover to find it.', 'info');
    state.modal?.close('text');
    import('./discover.js?v=202612220137-e3b4733').then(module => module.openDiscover({ tab: 'ebooks', query: title }));
    return;
  }
  if (['pdf', 'cbz', 'cbr'].includes(book.format)) {
    toast('Read-along works with reflowable text books (EPUB/TXT), not PDFs or comics.', 'info');
    return;
  }
  stopReadAlong();
  window.lumen?.openBook?.(book.id);
  state.readAlong = {
    bookId: book.id,
    timer: setInterval(tickReadAlong, 800),
    lastEl: null,
    sectionIndex: -1,
    chapterSynced: false,
    chapterTries: 0,
  };
  state.modal?.close('along');
  toast('Read-along on — the page will follow the recording.', 'info');
}

/* ── Sleep timer (shared with the reader's narration timer) ──────── */

const SLEEP_PRESETS = [15, 30, 45, 60];

function refreshSleepButtons() {
  const snap = getSleepTimer();
  const label = snap ? formatSleepRemaining(snap.remainingMs) : '';
  const short = snap ? `${Math.max(1, Math.ceil(snap.remainingMs / 60000))}m` : '';
  const buttons = [state.mini?.querySelector('[data-lv-mini-sleep]'), state.refs?.sleep].filter(Boolean);
  for (const btn of buttons) {
    btn.classList.toggle('is-active', !!snap);
    btn.innerHTML = snap ? `<span>${esc(short)}</span>` : icon('moon');
    btn.title = snap ? `Sleep timer: ${label} left (tap to change)` : 'Sleep timer';
    btn.setAttribute('aria-label', snap ? `Sleep timer ${label} left` : 'Sleep timer');
  }
}

function cycleSleepTimer() {
  const current = getSleepTimer()?.minutes;
  const at = SLEEP_PRESETS.indexOf(current);
  if (at < 0) startSleepTimer(SLEEP_PRESETS[0]);
  else if (at < SLEEP_PRESETS.length - 1) startSleepTimer(SLEEP_PRESETS[at + 1]);
  else cancelSleepTimer();
}

onSleepTimer(() => refreshSleepButtons());
window.addEventListener('lumen:sleepend', () => {
  if (state.wantPlay && state.audio && !state.audio.paused) {
    state.wantPlay = false;
    clearStallTimers();
    try { state.audio.pause(); } catch {}
    saveProgress(true);
  }
  syncUi();
});

/* ── Player ──────────────────────────────────────────────────────── */

function clearStallTimers() {
  clearTimeout(state.stallTimer);
  clearTimeout(state.resumeTimer);
  state.stallTimer = null;
  state.resumeTimer = null;
}

/* Quick auto-resume: if playback was wanted but the element ended up paused
   (a stall, a dropped stream, the OS interrupting), restart it promptly
   instead of sitting silent until the reader taps play again. User pauses
   clear wantPlay first, so they are never overridden. */
function scheduleResume(delay = 500) {
  clearTimeout(state.resumeTimer);
  const token = state.loadToken;
  const index = state.index;
  state.resumeTimer = setTimeout(() => {
    state.resumeTimer = null;
    const audio = state.audio;
    if (!state.wantPlay || state.stopping || token !== state.loadToken
      || index !== state.index || !audio || !audio.src || !audio.paused) return;
    audio.play().catch(() => syncUi());
  }, delay);
}

function reloadStreamAtPosition(token, index) {
  const audio = state.audio;
  const section = state.sections[index];
  state.stallStage = 0;
  if (!state.wantPlay || token !== state.loadToken || index !== state.index
    || !audio || !section?.url) return;
  if (audio.readyState >= 3 && !audio.paused) return; // recovered meanwhile
  const t = audio.currentTime || 0;
  try { audio.src = section.url; } catch { return; }
  const resumeAt = () => {
    if (token !== state.loadToken || index !== state.index) return;
    if (t > 0.5) {
      try {
        const limit = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : section.seconds;
        audio.currentTime = clamp(t, 0, Math.max(0, (limit || t) - 0.25));
      } catch {}
    }
    if (state.wantPlay) audio.play().catch(() => {});
  };
  if (audio.readyState >= 1) resumeAt();
  else audio.addEventListener('loadedmetadata', resumeAt, { once: true });
}

/* Streaming stall ('waiting'/'stalled'): give the buffer a brief chance to
   refill on its own, nudge play at ~1.2s, and if the stream is still starved
   a couple of seconds later, reload it at the current position. */
function onStallStart() {
  if (!state.wantPlay || state.stopping) return;
  clearTimeout(state.stallTimer);
  const token = state.loadToken;
  const index = state.index;
  state.stallTimer = setTimeout(() => {
    state.stallTimer = null;
    const audio = state.audio;
    if (!state.wantPlay || state.stopping || token !== state.loadToken
      || index !== state.index || !audio || !state.item) return;
    if (audio.readyState >= 3) { state.stallStage = 0; return; }
    if (audio.paused) audio.play().catch(() => {});
    state.stallStage++;
    if (state.stallStage === 1) {
      state.stallTimer = setTimeout(() => {
        state.stallTimer = null;
        reloadStreamAtPosition(token, index);
      }, 2500);
    }
  }, 1200);
}

function onStallEnd() {
  clearTimeout(state.stallTimer);
  state.stallTimer = null;
  state.stallStage = 0;
  state.retryCount = 0;
}

/* Warm the next section's opening bytes so the section hand-off (and any
   resume) does not start from a cold stream every time. */
function prefetchNext() {
  if (state.downloaded.has(state.index + 1)) {
    if (state.prefetch) {
      try { state.prefetch.pause(); state.prefetch.removeAttribute('src'); state.prefetch.load(); } catch {}
      state.prefetch = null;
    }
    return;
  }
  const next = state.sections[state.index + 1];
  if (!next?.url) {
    if (state.prefetch) {
      try { state.prefetch.pause(); state.prefetch.removeAttribute('src'); state.prefetch.load(); } catch {}
      state.prefetch = null;
    }
    return;
  }
  if (!state.prefetch) {
    state.prefetch = new Audio();
    state.prefetch.preload = 'auto';
  }
  try {
    if (!state.prefetch.src || state.prefetch.src !== next.url) state.prefetch.src = next.url;
  } catch {}
}

/* ── Offline downloads ───────────────────────────────────────────── */

function audioKey(itemId, index) {
  return `${itemId}|${index}`;
}

function formatMB(bytes = 0) {
  return `${Math.max(1, Math.round(bytes / (1024 * 1024)))} MB`;
}

async function refreshDownloaded() {
  const item = state.item;
  if (!item) return;
  try {
    const records = await db.listLibrivoxAudio(item.id);
    if (state.item?.id !== item.id) return;
    state.downloaded = new Set((records || []).map(record => record.index));
  } catch {
    state.downloaded = new Set();
  }
  updateDownloadButtons();
}

function updateDownloadButtons() {
  const main = state.refs?.main;
  if (!main) return;
  main.querySelectorAll('[data-lv-download]').forEach(btn => {
    const index = Number(btn.dataset.lvDownload);
    const done = state.downloaded.has(index);
    const busy = state.downloading.has(index);
    btn.classList.toggle('is-done', done);
    btn.classList.toggle('is-busy', busy);
    btn.innerHTML = icon(done ? 'check' : 'download');
    btn.setAttribute('aria-label', done ? `Remove offline copy of section ${index + 1}` : `Download section ${index + 1} for offline listening`);
    btn.title = done ? 'Downloaded — tap to remove' : 'Download for offline listening';
  });
  const currentBtn = main.querySelector('[data-lv-dl-current]');
  if (currentBtn) {
    const index = state.index >= 0 ? state.index : 0;
    const done = state.downloaded.has(index);
    currentBtn.innerHTML = `${icon(done ? 'check' : 'download')} ${state.downloading.has(index) ? 'Downloading…' : done ? 'Section downloaded' : 'Download section'}`;
  }
  const autoBtn = main.querySelector('[data-lv-auto-next]');
  if (autoBtn) {
    const on = autoDownloadNextEnabled();
    autoBtn.innerHTML = `${icon(on ? 'check' : 'download')} Auto-download next: ${on ? 'On' : 'Off'}`;
    autoBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    autoBtn.classList.toggle('is-active', on);
  }
  const allBtn = main.querySelector('[data-lv-dl-all]');
  if (allBtn) {
    const total = state.sections.length;
    const have = state.sections.filter((_, i) => state.downloaded.has(i)).length;
    if (state.downloadingAll) {
      allBtn.innerHTML = `${icon('download')} Downloading ${have}/${total} — tap to cancel`;
      allBtn.disabled = false;
    } else {
      allBtn.disabled = false;
      allBtn.innerHTML = total && have === total
        ? `${icon('check')} Remove downloads`
        : `${icon('download')} Download all${total ? ` (${total})` : ''}`;
    }
  }
}

async function downloadSection(index, { silent = false } = {}) {
  const item = state.item;
  const section = state.sections[index];
  if (!item || !section || state.downloading.has(index)) return false;
  state.downloading.add(index);
  updateDownloadButtons();
  try {
    const response = await fetch(section.url);
    if (!response.ok) throw new Error(`download-${response.status}`);
    const blob = await response.blob();
    if (blob.size < 4000) throw new Error('bad-file');
    await db.putLibrivoxAudio({
      id: audioKey(item.id, index),
      itemId: item.id,
      index,
      title: item.title,
      sectionTitle: section.title,
      blob,
      size: blob.size,
      mime: blob.type || 'audio/mpeg',
      at: Date.now(),
    });
    if (state.item?.id === item.id) state.downloaded.add(index);
    return true;
  } catch (err) {
    console.warn('LibriVox download failed', err?.message || err);
    if (!silent && state.item?.id === item.id) toast(`Section ${index + 1} could not be downloaded.`, 'err');
    return false;
  } finally {
    state.downloading.delete(index);
    if (state.item?.id === item.id) updateDownloadButtons();
  }
}

async function toggleDownload(index) {
  const item = state.item;
  if (!item) return;
  if (state.downloaded.has(index)) {
    try { await db.deleteLibrivoxAudio(audioKey(item.id, index)); } catch {}
    state.downloaded.delete(index);
    updateDownloadButtons();
    toast('Offline copy removed.', 'info');
    return;
  }
  if (await downloadSection(index)) toast(`Section ${index + 1} downloaded for offline listening.`, 'ok');
}

function autoDownloadNextEnabled() {
  try { return localStorage.getItem('alya.lv.autoNext') === '1'; } catch { return false; }
}

async function downloadAllSections() {
  const item = state.item;
  if (!item || !state.sections.length) return;
  if (state.downloadingAll) {
    state.downloadingAllCancel = true;
    return;
  }
  const total = state.sections.length;
  if (state.sections.every((_, i) => state.downloaded.has(i))) {
    for (let i = 0; i < total; i++) {
      try { await db.deleteLibrivoxAudio(audioKey(item.id, i)); } catch {}
    }
    state.downloaded.clear();
    updateDownloadButtons();
    toast('Offline downloads removed.', 'info');
    return;
  }
  const bytes = state.sections.reduce((sum, section) => sum + (section.size || 0), 0);
  if (bytes > 300 * 1024 * 1024) {
    const proceed = await confirmDialog({
      title: 'Download the whole audiobook?',
      message: `This recording is about ${formatMB(bytes)} across ${total} sections. Downloaded sections stay on this device so you can listen offline.`,
      confirmLabel: 'Download',
    });
    if (!proceed) return;
  }
  try {
    const estimate = await navigator.storage?.estimate?.();
    if (estimate && bytes > 0 && estimate.quota && (estimate.quota - (estimate.usage || 0)) < bytes * 1.2) {
      toast('Not enough free storage on this device for the whole recording.', 'err');
      return;
    }
  } catch {}
  state.downloadingAll = true;
  state.downloadingAllCancel = false;
  updateDownloadButtons();
  let ok = 0;
  let failed = 0;
  let cancelled = false;
  try {
    for (let i = 0; i < total; i++) {
      if (state.item?.id !== item.id) break;
      if (state.downloadingAllCancel) { cancelled = true; break; }
      if (state.downloaded.has(i)) { ok++; continue; }
      if (await downloadSection(i, { silent: true })) ok++;
      else failed++;
      updateDownloadButtons();
    }
  } finally {
    state.downloadingAll = false;
    state.downloadingAllCancel = false;
    if (state.item?.id === item.id) updateDownloadButtons();
  }
  if (state.item?.id !== item.id) return;
  if (cancelled) {
    toast(`Download cancelled — ${ok} section${ok === 1 ? '' : 's'} saved on this device.`, 'info');
  } else {
    toast(failed
      ? `Downloaded ${ok} of ${total} sections (${failed} failed).`
      : `All ${total} sections downloaded for offline listening.`, failed ? 'err' : 'ok');
  }
}

function ensureAudio() {
  if (state.audio) return state.audio;
  // Attached to the document (invisibly) so iOS/Android keep it playing
  // with lock-screen controls while the phone is locked.
  const audio = document.createElement('audio');
  audio.preload = 'auto';
  audio.setAttribute('playsinline', '');
  audio.setAttribute('aria-hidden', 'true');
  audio.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;left:0;bottom:0';
  document.body.appendChild(audio);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    // The OS may have paused the stream while locked; resume promptly.
    if (state.wantPlay && !state.stopping && audio.paused && !audio.ended && audio.src) {
      audio.play().catch(() => scheduleResume(300));
    }
    syncUi();
  });
  audio.addEventListener('timeupdate', onTimeUpdate);
  audio.addEventListener('durationchange', syncUi);
  audio.addEventListener('play', syncUi);
  audio.addEventListener('playing', onStallEnd);
  audio.addEventListener('canplay', onStallEnd);
  audio.addEventListener('waiting', onStallStart);
  audio.addEventListener('stalled', onStallStart);
  audio.addEventListener('pause', () => {
    syncUi();
    // An unexpected pause while the reader wants playback: resume quickly.
    // Deliberate pauses clear wantPlay in togglePlay/stopLibrivox first.
    if (state.wantPlay && !state.stopping && !audio.ended) scheduleResume(500);
  });
  audio.addEventListener('ended', () => {
    clearStallTimers();
    if (!state.sections.length) return;
    if (state.index < state.sections.length - 1) playSection(state.index + 1);
    else {
      state.wantPlay = false;
      saveProgress(true);
      syncUi();
    }
  });
  audio.addEventListener('error', () => {
    if (!state.item || state.stopping || !audio.src) return;
    // Transient stream failures get a couple of quick reloads at the saved
    // position before giving up with a message.
    if (state.wantPlay && state.retryCount < 2) {
      state.retryCount++;
      const token = state.loadToken;
      const index = state.index;
      clearTimeout(state.stallTimer);
      state.stallTimer = setTimeout(() => {
        state.stallTimer = null;
        reloadStreamAtPosition(token, index);
      }, 800);
      return;
    }
    toast('That LibriVox section could not be played.', 'err');
    syncUi();
  });
  state.audio = audio;
  return audio;
}

function currentSection() {
  return state.sections[state.index] || null;
}

function playSection(index, { time = 0, autoplay = true } = {}) {
  if (!state.sections.length) return;
  const i = clamp(Number(index) || 0, 0, state.sections.length - 1);
  const section = state.sections[i];
  if (!section) return;

  // Human narration and synthesized narration must never play together.
  window.lumen?.stopTTS?.();

  const audio = ensureAudio();
  state.index = i;
  state.view = 'detail';
  const token = ++state.loadToken;
  state.wantPlay = autoplay;
  state.retryCount = 0;
  state.stallStage = 0;
  clearStallTimers();
  try { audio.pause(); } catch {}
  if (state.audioObjectUrl) {
    try { URL.revokeObjectURL(state.audioObjectUrl); } catch {}
    state.audioObjectUrl = null;
  }
  prefetchNext();
  if (autoDownloadNextEnabled() && !navigator.connection?.saveData) {
    const nextIndex = i + 1;
    if (state.sections[nextIndex] && !state.downloaded.has(nextIndex) && !state.downloading.has(nextIndex)) {
      downloadSection(nextIndex, { silent: true });
    }
  }
  audio.playbackRate = state.speed;
  const prefVolume = Number(getPrefs().tts.volume);
  audio.volume = clamp(Number.isFinite(prefVolume) ? prefVolume : 0.9, 0, 1);

  const begin = () => {
    if (token !== state.loadToken) return;
    if (time > 0) {
      const limit = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : section.seconds;
      try { audio.currentTime = clamp(time, 0, Math.max(0, limit - 0.25)); } catch {}
    }
    if (autoplay) {
      audio.play().catch(() => {
        // Playback needs a gesture (e.g. after an interruption); wait for the
        // reader's tap instead of retrying against the autoplay policy.
        if (token === state.loadToken) state.wantPlay = false;
        toast('Tap play to start the LibriVox recording.', 'info');
        syncUi();
      });
    }
    syncUi();
  };

  // Prefer the offline copy when this section was downloaded; otherwise
  // stream from archive.org as before.
  (async () => {
    let src = section.url;
    try {
      const cached = await db.getLibrivoxAudio(audioKey(state.item?.id || '', i));
      if (token !== state.loadToken) return;
      if (cached?.blob) {
        state.audioObjectUrl = URL.createObjectURL(cached.blob);
        src = state.audioObjectUrl;
      }
    } catch {}
    if (token !== state.loadToken) return;
    audio.src = src;
    if (audio.readyState >= 1) begin();
    else audio.addEventListener('loadedmetadata', begin, { once: true });
  })();

  updateNowPlaying();
  renderResume();
  syncUi();
  scrollActiveRow();
  saveProgress(true);
  // Whenever a free audiobook is playing, the now-playing bar is there as
  // soon as the full panel is closed (this is a no-op while it is open).
  showMiniIfNeeded();
}

function togglePlay() {
  if (!state.sections.length) return;
  const audio = state.audio;
  if (!audio || !audio.src) {
    playSection(state.index >= 0 ? state.index : 0);
    return;
  }
  if (audio.paused) {
    window.lumen?.stopTTS?.();
    state.wantPlay = true;
    state.retryCount = 0;
    audio.play().catch(() => {
      state.wantPlay = false;
      toast('Tap play to start the LibriVox recording.', 'info');
    });
  } else {
    state.wantPlay = false;
    clearStallTimers();
    audio.pause();
    saveProgress(true);
  }
}

function step(delta) {
  if (!state.sections.length) return;
  const next = clamp((state.index < 0 ? 0 : state.index) + delta, 0, state.sections.length - 1);
  playSection(next);
}

function seekBy(delta) {
  const audio = state.audio;
  if (!audio) return;
  // Streamed MP3s often report an infinite duration; fall back to the
  // section length from the catalogue metadata so +/-15s still works.
  const limit = Number.isFinite(audio.duration) && audio.duration > 0
    ? audio.duration
    : (currentSection()?.seconds || 0);
  if (!limit) return;
  try { audio.currentTime = clamp((audio.currentTime || 0) + delta, 0, limit); } catch {}
}

function setSpeed() {
  const speeds = [1, 1.25, 1.5, 1.75, 2, 0.75];
  const at = speeds.indexOf(state.speed);
  state.speed = speeds[(at + 1) % speeds.length];
  if (state.audio) state.audio.playbackRate = state.speed;
  syncUi();
}

function onTimeUpdate() {
  if (state.seeking) return;
  const audio = state.audio;
  const section = currentSection();
  if (!audio || !section) return;
  if (state.refs) {
    state.refs.cur.textContent = formatTime(audio.currentTime);
    const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : section.seconds;
    state.refs.dur.textContent = formatTime(duration);
    if (!state.seeking && duration > 0) state.refs.seek.value = String(Math.round((audio.currentTime / duration) * 1000));
  }
  updateMiniProgress();
  saveProgress();
}

/* ── Now playing / media session ─────────────────────────────────── */

function updateNowPlaying() {
  const section = currentSection();
  if (state.refs && section) {
    state.refs.now.textContent = `${section.title} · ${state.index + 1} / ${state.sections.length}`;
  }
  if (!('mediaSession' in navigator) || !section || !state.item) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: section.title,
      artist: state.item.creator || 'LibriVox',
      album: state.item.title,
      artwork: [{ src: state.item.cover, sizes: '512x512', type: 'image/jpeg' }],
    });
    const set = (action, handler) => {
      try { navigator.mediaSession.setActionHandler(action, handler); } catch {}
    };
    set('play', () => togglePlay());
    set('pause', () => { state.wantPlay = false; clearStallTimers(); state.audio?.pause(); saveProgress(true); });
    set('previoustrack', () => step(-1));
    set('nexttrack', () => step(1));
    set('seekbackward', () => seekBy(-15));
    set('seekforward', () => seekBy(15));
    set('seekto', details => {
      if (state.audio && details?.seekTime != null) state.audio.currentTime = details.seekTime;
    });
  } catch {}
}

function clearMediaSession() {
  if (!('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.metadata = null;
    for (const action of ['play', 'pause', 'previoustrack', 'nexttrack', 'seekbackward', 'seekforward', 'seekto']) {
      try { navigator.mediaSession.setActionHandler(action, null); } catch {}
    }
    navigator.mediaSession.playbackState = 'none';
  } catch {}
}

/* ── Rendering ───────────────────────────────────────────────────── */

function renderSearchResults() {
  const main = state.refs?.main;
  if (!main) return;
  if (state.searching) {
    main.innerHTML = `<div class="lv-empty"><span class="busy-dot"></span> Searching LibriVox…</div>`;
    return;
  }
  if (state.error) {
    main.innerHTML = `<div class="lv-empty">${esc(state.error)} <button class="btn btn-sm" data-lv-retry>Try again</button></div>`;
    main.querySelector('[data-lv-retry]')?.addEventListener('click', () => runSearch());
    return;
  }
  if (!state.results.length) {
    main.innerHTML = `<div class="lv-empty">${state.searchedKey
      ? 'No LibriVox recording found for that title. Try a shorter title or just the author.'
      : 'Search the free LibriVox catalogue for a human-read recording of this book.'}</div>`;
    return;
  }
  main.innerHTML = `<div class="lv-results">${state.results.map(work => {
    const creators = Array.isArray(work.creator) ? work.creator.join(', ') : (work.creator || '');
    return `<button class="lv-result" data-lv-item="${esc(work.identifier)}">
      <img class="lv-thumb" src="${esc(`${COVER_BASE}${encodeURIComponent(work.identifier)}`)}" alt="" loading="lazy">
      <span class="lv-result-text">
        <strong>${esc(work.title || work.identifier)}</strong>
        <span>${esc(creators || 'LibriVox volunteers')}${work.year ? ` · ${esc(work.year)}` : ''}</span>
        <span class="lv-result-meta">Human-read audiobook · ${Number(work.downloads || 0).toLocaleString()} downloads</span>
      </span>
      ${icon('chevron-right')}
    </button>`;
  }).join('')}</div>`;
  main.querySelectorAll('img.lv-thumb').forEach(img => {
    img.addEventListener('error', () => { img.style.visibility = 'hidden'; }, { once: true });
  });
  main.onclick = event => {
    const button = event.target.closest('[data-lv-item]');
    if (!button) return;
    selectItem(button.dataset.lvItem);
  };
}

function sectionRows() {
  return state.sections.map((section, index) => `
    <div class="lv-section-wrap">
      <button class="lv-section${index === state.index ? ' is-active' : ''}" data-lv-section="${index}" title="${esc(section.title)}">
        <span class="n">${index + 1}</span>
        <span class="t">${esc(section.title)}</span>
        <span class="d">${section.seconds ? formatTime(section.seconds) : ''}</span>
      </button>
      <button type="button" class="lv-dl${state.downloaded.has(index) ? ' is-done' : ''}" data-lv-download="${index}" aria-label="Download section ${index + 1} for offline listening" title="Download for offline listening">${icon(state.downloaded.has(index) ? 'check' : 'download')}</button>
    </div>`).join('');
}

function renderDetail() {
  const main = state.refs?.main;
  const item = state.item;
  if (!main || !item) return;
  const description = item.description.length > 420 ? `${item.description.slice(0, 417)}…` : item.description;
  main.innerHTML = `
    <button class="lv-back" data-lv-back>${icon('chevron-left')} All recordings</button>
    <div class="lv-work">
      <img class="lv-cover" src="${esc(item.cover)}" alt="">
      <div class="lv-work-text">
        <h3 class="lv-title">${esc(item.title)}</h3>
        <p class="lv-by">${item.creator ? `By ${esc(item.creator)}` : 'LibriVox recording'}${item.year ? ` · ${esc(item.year)}` : ''}</p>
        <p class="lv-stat">${icon('headphones')} Read by LibriVox volunteers · ${item.sections.length} section${item.sections.length === 1 ? '' : 's'} · ${durationText(item.total)}</p>
        ${description ? `<p class="lv-desc">${esc(description)}</p>` : ''}
        <div class="lv-actions">
          <button class="btn btn-sm" type="button" data-lv-along>${icon('book')} Read along</button>
          <button class="btn btn-sm" type="button" data-lv-dl-current>${icon('download')} Download section</button>
          <button class="btn btn-sm" type="button" data-lv-dl-all>${icon('download')} Download all</button>
          <button class="btn btn-sm" type="button" data-lv-auto-next aria-pressed="false">${icon('download')} Auto-download next</button>
          <button class="btn btn-sm" type="button" data-lv-text>${icon('book')} Read the text</button>
          <a class="lv-link" href="${esc(item.detailsUrl)}" target="_blank" rel="noopener noreferrer">Catalogue page ↗</a>
        </div>
      </div>
    </div>
    <div class="lv-player">
      <div class="lv-now" id="lvNow">${state.index >= 0 && state.sections[state.index] ? esc(`${state.sections[state.index].title} · ${state.index + 1} / ${state.sections.length}`) : 'Choose a section to begin'}</div>
      <div class="lv-player-row">
        <button class="icon-btn" data-lv-prev title="Previous section" aria-label="Previous section">${icon('prev')}</button>
        <button class="lv-play" data-lv-toggle title="Play or pause" aria-label="Play or pause">${icon(state.audio && !state.audio.paused ? 'pause' : 'play')}</button>
        <button class="icon-btn" data-lv-next title="Next section" aria-label="Next section">${icon('next')}</button>
        <span class="lv-time" id="lvCur">0:00</span>
        <input class="lv-seek" id="lvSeek" type="range" min="0" max="1000" step="1" value="0" aria-label="Seek within this section">
        <span class="lv-time" id="lvDur">0:00</span>
        <button class="lv-speed" data-lv-speed id="lvSpeed">${state.speed}×</button>
        <button class="lv-speed lv-sleepbtn" data-lv-sleep id="lvSleep" aria-label="Sleep timer" title="Sleep timer">${icon('moon')}</button>
      </div>
    </div>
    <div class="lv-resume" id="lvResume"></div>
    <div class="lv-sections">${sectionRows()}</div>`;

  const cover = main.querySelector('.lv-cover');
  cover?.addEventListener('error', () => { cover.style.visibility = 'hidden'; }, { once: true });

  state.refs.now = main.querySelector('#lvNow');
  state.refs.cur = main.querySelector('#lvCur');
  state.refs.dur = main.querySelector('#lvDur');
  state.refs.seek = main.querySelector('#lvSeek');
  state.refs.play = main.querySelector('[data-lv-toggle]');
  state.refs.speed = main.querySelector('#lvSpeed');
  state.refs.sleep = main.querySelector('#lvSleep');
  refreshSleepButtons();
  state.refs.sections = main.querySelector('.lv-sections');
  state.refs.resume = main.querySelector('#lvResume');
  refreshDownloaded();

  main.onclick = event => {
    if (event.target.closest('[data-lv-along]')) {
      startReadAlong();
      return;
    }
    if (event.target.closest('[data-lv-text]')) {
      const title = mainTitle(state.item?.title || '');
      const creator = Array.isArray(state.item?.creator) ? state.item.creator[0] : (state.item?.creator || '');
      state.modal?.close('text');
      import('./discover.js?v=202612220137-e3b4733').then(module => module.openDiscover({ tab: 'ebooks', query: title, author: creator }));
      return;
    }
    const dl = event.target.closest('[data-lv-download]');
    if (dl) {
      toggleDownload(Number(dl.dataset.lvDownload));
      return;
    }
    if (event.target.closest('[data-lv-dl-current]')) {
      toggleDownload(state.index >= 0 ? state.index : 0);
      return;
    }
    if (event.target.closest('[data-lv-dl-all]')) {
      downloadAllSections();
      return;
    }
    if (event.target.closest('[data-lv-auto-next]')) {
      const next = !autoDownloadNextEnabled();
      try { localStorage.setItem('alya.lv.autoNext', next ? '1' : '0'); } catch {}
      updateDownloadButtons();
      toast(next ? 'The next section will download automatically while you listen.' : 'Auto-download of the next section is off.', 'info');
      return;
    }
    if (event.target.closest('[data-lv-back]')) {
      state.view = 'search';
      renderMain();
      return;
    }
    const section = event.target.closest('[data-lv-section]');
    if (section) {
      playSection(Number(section.dataset.lvSection));
      return;
    }
    if (event.target.closest('[data-lv-prev]')) { step(-1); return; }
    if (event.target.closest('[data-lv-next]')) { step(1); return; }
    if (event.target.closest('[data-lv-toggle]')) { togglePlay(); return; }
    if (event.target.closest('[data-lv-speed]')) { setSpeed(); return; }
    if (event.target.closest('[data-lv-sleep]')) { cycleSleepTimer(); return; }
    const resume = event.target.closest('[data-lv-resume]');
    if (resume && state.item) {
      const saved = savedProgress();
      if (saved) playSection(saved.index, { time: saved.time });
    }
  };

  const seek = main.querySelector('#lvSeek');
  seek.addEventListener('pointerdown', () => { state.seeking = true; });
  seek.addEventListener('input', () => {
    state.seeking = true;
    const audio = state.audio;
    const section = currentSection();
    const duration = Number.isFinite(audio?.duration) && audio.duration > 0 ? audio.duration : section?.seconds || 0;
    if (state.refs) state.refs.cur.textContent = formatTime(duration * Number(seek.value) / 1000);
  });
  const commitSeek = () => {
    const audio = state.audio;
    const section = currentSection();
    const duration = Number.isFinite(audio?.duration) && audio.duration > 0 ? audio.duration : section?.seconds || 0;
    if (audio && duration > 0) {
      try { audio.currentTime = duration * Number(seek.value) / 1000; } catch {}
    }
    state.seeking = false;
    onTimeUpdate();
  };
  seek.addEventListener('change', commitSeek);
  seek.addEventListener('pointerup', commitSeek);
  seek.addEventListener('pointercancel', () => { state.seeking = false; });

  renderResume();
  if (state.index < 0) {
    const saved = savedProgress();
    if (saved) renderResume(saved);
  }
  syncUi();
  scrollActiveRow();
}

function scrollActiveRow() {
  const container = state.refs?.sections;
  const row = container?.querySelector('.lv-section.is-active');
  if (!container || !row) return;
  const box = container.getBoundingClientRect();
  const rect = row.getBoundingClientRect();
  if (rect.top < box.top || rect.bottom > box.bottom) {
    container.scrollTop += rect.top - box.top - container.clientHeight / 2;
  }
}

function renderResume(saved = null) {
  const box = state.refs?.resume;
  if (!box) return;
  if (state.index >= 0) { box.innerHTML = ''; return; }
  const progress = saved || savedProgress();
  if (!progress) { box.innerHTML = ''; return; }
  const section = state.sections[progress.index];
  if (!section) { box.innerHTML = ''; return; }
  box.innerHTML = `<div class="lv-resume-card">
    <span>Continue at ${esc(section.title)} · ${formatTime(progress.time)}</span>
    <button class="btn btn-sm btn-primary" data-lv-resume>Resume</button>
  </div>`;
}

function renderMain() {
  if (!state.refs) return;
  if (state.loadingItem) {
    state.refs.main.innerHTML = `<div class="lv-empty"><span class="busy-dot"></span> Loading the recording…</div>`;
    return;
  }
  if (state.view === 'detail' && state.item) renderDetail();
  else renderSearchResults();
}

function syncUi() {
  const audio = state.audio;
  const playing = !!audio && !audio.paused && !audio.ended;
  if (state.refs) {
    if (state.refs.play) state.refs.play.innerHTML = icon(playing ? 'pause' : 'play');
    if (state.refs.speed) state.refs.speed.textContent = `${state.speed}×`;
    if (state.refs.now) {
      const section = currentSection();
      state.refs.now.textContent = section
        ? `${section.title} · ${state.index + 1} / ${state.sections.length}`
        : 'Choose a section to begin';
    }
    if (state.refs.sections) {
      state.refs.sections.querySelectorAll('[data-lv-section]').forEach(row => {
        row.classList.toggle('is-active', Number(row.dataset.lvSection) === state.index);
      });
    }
    const duration = audio && Number.isFinite(audio.duration) && audio.duration > 0
      ? audio.duration
      : currentSection()?.seconds || 0;
    if (state.refs.cur && audio) state.refs.cur.textContent = formatTime(audio.currentTime || 0);
    if (state.refs.dur && duration) state.refs.dur.textContent = formatTime(duration);
    if (state.refs.seek && duration > 0 && !state.seeking) {
      state.refs.seek.value = String(Math.round(((audio?.currentTime || 0) / duration) * 1000));
    }
  }
  if ('mediaSession' in navigator) {
    try { navigator.mediaSession.playbackState = playing ? 'playing' : 'paused'; } catch {}
  }
  syncMini();
}

/* ── Mini player ─────────────────────────────────────────────────── */

function buildMini() {
  if (state.mini) return state.mini;
  const node = document.createElement('div');
  node.className = 'lv-mini';
  node.innerHTML = `
    <button class="lv-mini-open" data-lv-mini-open>
      <span class="lv-mini-art">${icon('headphones')}</span>
      <span class="lv-mini-text"><strong data-lv-mini-title></strong><span data-lv-mini-sub></span><span class="lv-mini-time" data-lv-mini-time>0:00 / 0:00</span></span>
    </button>
    <div class="lv-mini-controls">
      <button class="lv-mini-seek" data-lv-mini-back aria-label="Back 15 seconds" title="Back 15 seconds">${icon('reset')}<span>15s</span></button>
      <button class="lv-mini-play" data-lv-mini-play aria-label="Play or pause" title="Play or pause"></button>
      <button class="lv-mini-seek" data-lv-mini-fwd aria-label="Forward 15 seconds" title="Forward 15 seconds">${icon('refresh')}<span>15s</span></button>
      <button class="lv-mini-speed" data-lv-mini-speed aria-label="Playback speed" title="Playback speed">1×</button>
      <button class="lv-mini-speed lv-mini-sleepbtn" data-lv-mini-sleep aria-label="Sleep timer" title="Sleep timer">${icon('moon')}</button>
    </div>
    <button class="icon-btn lv-mini-close" data-lv-mini-close aria-label="Stop LibriVox narration">${icon('x')}</button>
    <span class="lv-mini-progress"><i data-lv-mini-progress></i></span>`;
  node.addEventListener('click', event => {
    if (event.target.closest('[data-lv-mini-open]')) {
      openLibrivox({
        bookId: state.book.key,
        record: { title: state.book.title, author: state.book.author },
      });
      return;
    }
    if (event.target.closest('[data-lv-mini-play]')) {
      togglePlay();
      return;
    }
    if (event.target.closest('[data-lv-mini-back]')) {
      seekBy(-15);
      return;
    }
    if (event.target.closest('[data-lv-mini-fwd]')) {
      seekBy(15);
      return;
    }
    if (event.target.closest('[data-lv-mini-speed]')) {
      setSpeed();
      return;
    }
    if (event.target.closest('[data-lv-mini-sleep]')) {
      cycleSleepTimer();
      return;
    }
    if (event.target.closest('[data-lv-mini-close]')) stopLibrivox();
  });
  document.body.appendChild(node);
  document.body.classList.add('has-lv-mini');
  state.mini = node;
  return node;
}

function showMiniIfNeeded() {
  if (state.stopping || state.modal || !state.item || state.index < 0) {
    removeMini();
    return;
  }
  buildMini();
  syncMini();
}

function removeMini() {
  state.mini?.remove();
  state.mini = null;
  document.body.classList.remove('has-lv-mini');
}

function syncMini() {
  const node = state.mini;
  if (!node) return;
  const section = currentSection();
  const audio = state.audio;
  const playing = !!audio && !audio.paused && !audio.ended;
  const title = node.querySelector('[data-lv-mini-title]');
  const sub = node.querySelector('[data-lv-mini-sub]');
  const play = node.querySelector('[data-lv-mini-play]');
  if (title) title.textContent = state.item?.title || 'LibriVox';
  if (sub) sub.textContent = section
    ? `${state.readAlong ? 'Read-along · ' : ''}${section.title} · ${state.index + 1} / ${state.sections.length}`
    : 'LibriVox narration';
  if (play) play.innerHTML = icon(playing ? 'pause' : 'play');
  const speed = node.querySelector('[data-lv-mini-speed]');
  if (speed) speed.textContent = `${state.speed}×`;
  refreshSleepButtons();
  updateMiniProgress();
}

function updateMiniProgress() {
  const bar = state.mini?.querySelector('[data-lv-mini-progress]');
  if (!bar) return;
  const audio = state.audio;
  const duration = audio && Number.isFinite(audio.duration) && audio.duration > 0
    ? audio.duration
    : currentSection()?.seconds || 0;
  const fraction = duration > 0 ? clamp((audio?.currentTime || 0) / duration, 0, 1) : 0;
  bar.style.width = `${fraction * 100}%`;
  const time = state.mini.querySelector('[data-lv-mini-time]');
  if (time) time.textContent = `${formatTime(audio?.currentTime || 0)} / ${formatTime(duration)}`;
}

/* ── Panel ────────────────────────────────────────────────────────── */

function runSearch(title = null, author = null) {
  const titleInput = state.refs?.title;
  const authorInput = state.refs?.author;
  const wantedTitle = title ?? titleInput?.value ?? state.book.title;
  const wantedAuthor = author ?? authorInput?.value ?? state.book.author;
  const key = `${wantedTitle}|${wantedAuthor}`;
  const token = ++state.searchToken;
  state.searching = true;
  state.loadingItem = false;
  state.error = '';
  state.searchedKey = key;
  renderMain();

  (async () => {
    try {
      let docs = [];
      for (const query of searchAttempts(wantedTitle, wantedAuthor)) {
        docs = await archiveSearch(query);
        if (token !== state.searchToken) return;
        if (docs.length) break;
      }
      if (token !== state.searchToken) return;
      state.results = rankResults(docs, wantedTitle, wantedAuthor);
      state.view = 'search';
    } catch (err) {
      if (token !== state.searchToken) return;
      state.error = err?.name === 'AbortError'
        ? 'Archive.org took too long to answer. Check your connection and try again.'
        : 'Could not reach the LibriVox catalogue on archive.org.';
      state.results = [];
    } finally {
      if (token === state.searchToken) {
        state.searching = false;
        renderMain();
      }
    }
  })();
}

async function selectItem(id) {
  if (!id) return;
  const token = ++state.searchToken;
  state.searching = false;
  state.loadingItem = true;
  state.error = '';
  renderMain();
  try {
    const meta = await fetchJson(`${METADATA_API}${encodeURIComponent(id)}`);
    if (token !== state.searchToken) return;
    const item = parseItem(id, meta);
    if (!item.sections.length) throw new Error('No MP3 sections were listed for this recording.');
    const sameItem = state.item?.id === item.id;
    const stillPlaying = sameItem && state.audio && !state.audio.paused;
    if (!sameItem && state.audio) {
      // Do not leave one recording playing under another recording's UI.
      state.loadToken++;
      state.wantPlay = false;
      clearStallTimers();
      try { state.audio.pause(); } catch {}
      try { state.audio.removeAttribute('src'); state.audio.load(); } catch {}
      state.index = -1;
    }
    if (state.readAlong) stopReadAlong();
    state.item = item;
    state.sections = item.sections;
    if (stillPlaying) {
      // Keep the current source; only the DOM changed.
      state.index = clamp(state.index, 0, item.sections.length - 1);
    }
    state.view = 'detail';
    state.loadingItem = false;
    rememberLast(item);
    renderDetail();
    if (state.refs?.panel) state.refs.panel.scrollTop = 0;
  } catch (err) {
    if (token !== state.searchToken) return;
    state.loadingItem = false;
    state.error = err?.message || 'Could not load that recording.';
    state.view = 'search';
    renderMain();
  }
}

function bookKey(reader) {
  return reader?.bookId || 'browse';
}

export function openLibrivox(reader = window.lumen?.reader) {
  const record = reader?.record || {};
  const nextBook = {
    key: bookKey(reader),
    title: String(record.title || '').trim(),
    author: String(record.author || '').trim(),
  };

  if (state.book.key !== nextBook.key) {
    if (state.audio) stopLibrivox();
    state.book = nextBook;
    state.results = [];
    state.searchedKey = '';
    state.view = 'search';
    state.item = null;
    state.sections = [];
    state.index = -1;
  } else if (nextBook.title) {
    state.book = { ...state.book, title: state.book.title || nextBook.title, author: state.book.author || nextBook.author };
  }

  window.lumen?.stopTTS?.();
  removeMini();
  if (state.modal) {
    state.view = state.item ? 'detail' : 'search';
    renderMain();
    return;
  }

  const body = document.createElement('div');
  body.className = 'lv';
  body.innerHTML = `
    <form class="lv-search" id="lvSearch">
      <div class="lv-fields">
        <label class="lv-field">Book title
          <input class="input" id="lvTitle" value="${esc(state.book.title || (state.item?.title || ''))}" placeholder="e.g. Pride and Prejudice" autocomplete="off" autofocus>
        </label>
        <label class="lv-field">Author
          <input class="input" id="lvAuthor" value="${esc(state.book.author || '')}" placeholder="Optional" autocomplete="off">
        </label>
        <button class="btn btn-primary lv-search-btn" type="submit">${icon('search')} Search</button>
      </div>
    </form>
    <p class="lv-privacy">${icon('shield')} The book title and author go to archive.org when this panel searches or you press Search. LibriVox recordings are free, volunteer-read and public domain; audio streams from archive.org.</p>
    <div id="lvMain"></div>`;

  const foot = document.createElement('div');
  foot.style.cssText = 'display:flex;align-items:center;gap:10px;width:100%';
  foot.innerHTML = `<span class="lv-foot-note">LibriVox · free human narration</span><span style="flex:1"></span><button class="btn" data-lv-close>Close</button>`;

  const m = modal({
    eyebrow: 'Human narration',
    title: 'LibriVox audiobooks',
    subtitle: 'Listen to a volunteer-read recording instead of the synthesized voice.',
    body,
    foot,
    wide: true,
    onClose: () => {
      state.modal = null;
      state.refs = null;
      saveProgress(true);
      showMiniIfNeeded();
    },
  });

  state.modal = m;
  state.refs = {
    body,
    panel: body.closest('.modal-body') || body,
    main: body.querySelector('#lvMain'),
    title: body.querySelector('#lvTitle'),
    author: body.querySelector('#lvAuthor'),
    now: null,
    cur: null,
    dur: null,
    seek: null,
    play: null,
    speed: null,
    sleep: null,
    sections: null,
    resume: null,
  };

  body.querySelector('#lvSearch').addEventListener('submit', event => {
    event.preventDefault();
    runSearch();
  });
  foot.querySelector('[data-lv-close]').addEventListener('click', () => m.close('close'));

  if (state.item && state.sections.length) {
    state.view = 'detail';
    renderDetail();
  } else {
    const last = lastFor(state.book.key);
    if (last) {
      // Returning to the same book should land on the recording that was used
      // last time, with its saved position ready to resume.
      state.view = 'search';
      renderMain();
      selectItem(last.id);
    } else {
      state.view = 'search';
      renderMain();
      if (state.results.length && state.searchedKey) renderSearchResults();
      else if (state.book.title) setTimeout(() => { if (state.modal === m) runSearch(); }, 0);
    }
  }
  syncUi();
}

/* Open the LibriVox panel on a specific recording (used by the Discover
   catalogue). Nothing is searched; the chosen item loads straight away. */
export function openLibrivoxRecording(id, seed = {}) {
  if (!id) return;
  openLibrivox({ bookId: seed.bookId || 'discover', record: {} });
  selectItem(String(id));
}

/* True while a LibriVox recording owns the media session, so the reader's TTS
   cleanup does not wipe its lock-screen metadata. */
export function librivoxActive() {
  return !state.stopping && !!state.item && state.sections.length > 0 && !!state.audio;
}

export function librivoxPlaying() {
  return librivoxActive() && !state.audio.paused && !state.audio.ended;
}

export function stopLibrivox() {
  if (state.stopping) return;
  // Nothing loaded (for example, a voice preview while the LibriVox panel was
  // never used) should not disturb an open search or its cached results.
  const hasAudio = !!state.audio && !!state.audio.getAttribute('src');
  if (!state.item && !hasAudio) return;
  state.stopping = true;
  stopReadAlong();
  state.wantPlay = false;
  state.retryCount = 0;
  clearStallTimers();
  if (state.audioObjectUrl) {
    try { URL.revokeObjectURL(state.audioObjectUrl); } catch {}
    state.audioObjectUrl = null;
  }
  saveProgress(true);
  state.loadToken++;
  if (state.prefetch) {
    try { state.prefetch.pause(); state.prefetch.removeAttribute('src'); state.prefetch.load(); } catch {}
    state.prefetch = null;
  }
  if (state.audio) {
    try { state.audio.pause(); } catch {}
    try { state.audio.removeAttribute('src'); state.audio.load(); } catch {}
  }
  removeMini();
  clearMediaSession();
  const m = state.modal;
  state.modal = null;
  state.refs = null;
  state.item = null;
  state.sections = [];
  state.index = -1;
  state.view = 'search';
  state.results = [];
  state.searchedKey = '';
  if (m) { try { m.close('stop'); } catch {} }
  setTimeout(() => { state.stopping = false; }, 350);
}
