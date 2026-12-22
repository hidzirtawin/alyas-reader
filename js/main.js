/* Alya’s Reader — application shell. */

import { db } from './db.js?v=202612220137-e3b4733';
import { applyPrefs, getPrefs, onPrefs } from './prefs.js?v=202612220137-e3b4733';
import { applyI18n } from './i18n.js?v=202612220137-e3b4733';
import { renderLibrary, importFiles, refreshImportQueue, openAddLinkModal } from './library.js?v=202612220137-e3b4733';
import { renderMarks } from './bookmarks.js?v=202612220137-e3b4733';
import { renderSettings } from './settings.js?v=202612220137-e3b4733';
import { openReader, closeReader, restoreReadingSession, detachedTtsPlaying } from './reader.js?v=202612220137-e3b4733';
import { librivoxPlaying } from './librivox.js?v=202612220137-e3b4733';
import { shortcutsModal, toast } from './ui.js?v=202612220137-e3b4733';
import { openBookSources } from './sources.js?v=202612220137-e3b4733';
import { openDiscover } from './discover.js?v=202612220137-e3b4733';
import { startSleepTimer, cancelSleepTimer, getSleepTimer, formatSleepRemaining } from './sleep.js?v=202612220137-e3b4733';
import { loadPiperCatalog, warmPiperEngine, onPiperProgress, piperProgressLabel, constrainedDevice } from './tts.js?v=202612220137-e3b4733';
import { $, $$, clamp, formatBytes, debounce, icon } from './util.js?v=202612220137-e3b4733';

const app = {
  view: 'library',
  books: [],
  progress: new Map(),
  bookmarks: [],
  highlights: [],
  imports: [],
  counts: { books: 0, bookmarks: 0, highlights: 0 },
  storage: { used: 0, quota: 0 },
  search: '',
  collectionFilter: '',
  libraryFilter: 'all',
  selectionMode: false,
  selectedBooks: new Set(),
  renderLimit: 120,
  marksTab: 'bookmarks',
  pauseTTS: null,

  async reload({ render = true } = {}) {
    const [books, progress, bookmarks, highlights] = await Promise.all([
      db.listBooks(),
      db.listProgress(),
      db.listBookmarks(),
      db.listHighlights(),
    ]);
    app.books = books;
    app.progress = new Map(progress.map(p => [p.bookId, p]));
    app.bookmarks = bookmarks.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    app.highlights = highlights.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    app.counts = { books: books.length, bookmarks: bookmarks.length, highlights: highlights.length };
    app.storage = await db.estimate();
    app.refreshRail();
    if (render) app.renderCurrent();
    return app;
  },

  renderCurrent() {
    try {
      if (app.view === 'bookmarks') renderMarks(app);
      else if (app.view === 'settings') renderSettings(app);
      else renderLibrary(app);
    } catch (err) {
      console.error('View render failed', err);
      toast('Something went wrong while drawing this view.', 'err');
    }
  },

  go(view) {
    if (!['library', 'bookmarks', 'settings'].includes(view)) return;
    if (view !== 'library') {
      app.search = '';
      const s = $('#librarySearch');
      if (s) s.value = '';
    }
    app.view = view;
    const meta = {
      library: ['Your library', 'Read in private, and listen with Piper or LibriVox narration.'],
      bookmarks: ['Marks & notes', 'Bookmarks, highlights and thoughts — kept locally.'],
      settings: ['Settings', 'Make Alya’s Reader yours.'],
    }[view];
    $('#viewTitle').textContent = meta[0];
    $('#viewSubtitle').textContent = meta[1];
    $('#searchWrap').hidden = view !== 'library';
    $('#freeBooksBtn').hidden = view !== 'library';
    $$('.rail-link').forEach(btn => {
      const active = btn.dataset.view === view;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-current', active ? 'page' : 'false');
    });
    document.title = view === 'library' ? 'Alya’s Reader' : `Alya’s Reader — ${meta[0]}`;
    app.renderCurrent();
    closeRail();
    $('#view')?.focus?.({ preventScroll: true });
  },

  refreshRail() {
    const bookCount = $('#railBookCount');
    const markCount = $('#railMarkCount');
    if (bookCount) bookCount.textContent = app.books.length ? String(app.books.length) : '';
    if (markCount) markCount.textContent = (app.bookmarks.length + app.highlights.length) || '';

    const storageLabel = $('#storageLabel');
    const storageFill = $('#storageFill');
    if (storageLabel) storageLabel.textContent = formatBytes(app.storage.used);
    if (storageFill) {
      const pct = app.storage.quota ? clamp((app.storage.used / app.storage.quota) * 100, app.storage.used ? 3 : 0, 100) : 0;
      storageFill.style.width = `${pct}%`;
    }
    const railAdd = $('#railAdd');
    if (railAdd) railAdd.style.display = '';
    refreshImportQueue(app);
  },

  openBook(id, target) { return openReader(app, id, target); },
  closeReader(opts) { return closeReader(opts); },
  showShortcuts: shortcutsModal,
  openBookSources,
  openDiscover,
  sleep: { start: startSleepTimer, cancel: cancelSleepTimer, get: getSleepTimer, format: formatSleepRemaining },
  pickFiles() { $('#fileInput')?.click(); },
};

window.lumen = app;

/* ── Rail / navigation ───────────────────────────────────────────── */
const rail = $('#rail');
const railScrim = document.createElement('div');
railScrim.className = 'rail-scrim';
document.body.appendChild(railScrim);

function openRail() {
  rail.classList.add('open');
  railScrim.classList.add('open');
}
function closeRail() {
  rail.classList.remove('open');
  railScrim.classList.remove('open');
}
railScrim.addEventListener('click', closeRail);
$('#navToggle').addEventListener('click', openRail);
$('.brand')?.addEventListener('click', () => app.go('library'));

$$('[data-view]').forEach(btn => btn.addEventListener('click', () => app.go(btn.dataset.view)));

window.addEventListener('resize', () => {
  if (window.innerWidth > 900) closeRail();
});

/* ── Add books ───────────────────────────────────────────────────── */
$('#addBookBtn').addEventListener('click', () => app.pickFiles());
$('#freeBooksBtn').addEventListener('click', () => openDiscover());
$('#railAdd').addEventListener('click', () => app.pickFiles());
$('#fileInput').addEventListener('change', e => {
  const files = Array.from(e.target.files || []);
  e.target.value = '';
  if (files.length) importFiles(app, files);
});

/* ── Search ──────────────────────────────────────────────────────── */
const searchInput = $('#librarySearch');
const applySearch = debounce(() => {
  app.search = searchInput.value;
  if (app.view === 'library') renderLibrary(app);
}, 70);
searchInput.addEventListener('input', applySearch);
searchInput.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    searchInput.value = '';
    app.search = '';
    renderLibrary(app);
    searchInput.blur();
  }
});

/* ── Drag & drop ─────────────────────────────────────────────────── */
let dragDepth = 0;
const veil = $('#dropVeil');

function hasFiles(e) {
  return Array.from(e.dataTransfer?.types || []).includes('Files');
}
window.addEventListener('dragenter', e => {
  if (!hasFiles(e) || document.body.classList.contains('reader-open')) return;
  e.preventDefault();
  dragDepth++;
  veil.classList.add('is-visible');
});
window.addEventListener('dragover', e => {
  if (hasFiles(e)) e.preventDefault();
});
window.addEventListener('dragleave', e => {
  if (!hasFiles(e)) return;
  dragDepth = Math.max(0, dragDepth - 1);
  if (!dragDepth) veil.classList.remove('is-visible');
});
window.addEventListener('drop', e => {
  if (!hasFiles(e)) return;
  e.preventDefault();
  dragDepth = 0;
  veil.classList.remove('is-visible');
  if (document.body.classList.contains('reader-open')) {
    toast('Close the reader to add a book.', 'info');
    return;
  }
  const files = Array.from(e.dataTransfer.files || []);
  if (files.length) importFiles(app, files);
});

/* ── Global shortcuts ────────────────────────────────────────────── */
document.addEventListener('keydown', e => {
  if (document.body.classList.contains('reader-open')) return;
  if (e.key === 'Escape') { closeRail(); return; }
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'o') {
    e.preventDefault();
    app.pickFiles();
    return;
  }
  if (e.key === '/' && !isEditable(e.target) && app.view === 'library') {
    e.preventDefault();
    searchInput.focus();
  }
});

function isEditable(node) {
  return node && ['INPUT', 'TEXTAREA', 'SELECT'].includes(node.tagName);
}

/* ── Build & updates ─────────────────────────────────────────────── */
const BUILD = document.querySelector('meta[name="app-build"]')?.content || 'dev';
app.build = BUILD;

function showUpdatePill() {
  if (document.getElementById('updatePill')) return;
  const pill = document.createElement('div');
  pill.id = 'updatePill';
  pill.className = 'update-pill';
  pill.innerHTML = '<span>A new version is ready.</span><button type="button">Reload</button>';
  pill.querySelector('button').addEventListener('click', () => location.reload());
  document.body.appendChild(pill);
}

async function checkForUpdate() {
  try {
    const res = await fetch(new URL('version.json', document.baseURI), { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    if (data.build && data.build !== BUILD) showUpdatePill();
  } catch {}
}

let lastUpdateCheck = 0;
function checkForUpdateSoon() {
  const now = Date.now();
  if (now - lastUpdateCheck < 5 * 60 * 1000) return;
  lastUpdateCheck = now;
  checkForUpdate();
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    checkForUpdateSoon();
  }
});
window.addEventListener('focus', checkForUpdateSoon);
onPrefs(() => applyI18n());

/* ── Private reading insights (local daily totals only) ──────────── */
let lastInsightAt = Date.now();
function recordInsightTick() {
  const now = Date.now();
  const delta = Math.min(60, Math.round((now - lastInsightAt) / 1000));
  lastInsightAt = now;
  if (delta < 5 || document.visibilityState !== 'visible') return;
  let read = 0;
  let listen = 0;
  try {
    const engine = window.lumen?.reader?.engine;
    const ttsActive = detachedTtsPlaying()
      || !!(engine && (engine.state === 'playing' || engine.state === 'loading'));
    if (librivoxPlaying() || ttsActive) listen = delta;
    else if (window.lumen?.reader) read = delta;
  } catch {}
  if (!read && !listen) return;
  try {
    const all = JSON.parse(localStorage.getItem('alya.insights.v1') || '{}');
    const day = new Date().toISOString().slice(0, 10);
    all[day] = {
      read: (all[day]?.read || 0) + read,
      listen: (all[day]?.listen || 0) + listen,
    };
    const days = Object.keys(all).sort();
    while (days.length > 120) delete all[days.shift()];
    localStorage.setItem('alya.insights.v1', JSON.stringify(all));
  } catch {}
}
setInterval(recordInsightTick, 20000);

/* ── Default voice warm-up ───────────────────────────────────────── */
let voicePill = null;

function renderVoicePill(p) {
  const active = p.phase === 'downloading' || p.phase === 'checking' || p.phase === 'preparing';
  if (!active || document.querySelector('#reader.is-open') || document.querySelector('.modal-backdrop')) {
    voicePill?.remove();
    voicePill = null;
    return;
  }
  if (!voicePill) {
    voicePill = document.createElement('div');
    voicePill.className = 'voice-pill';
    voicePill.setAttribute('aria-live', 'polite');
    voicePill.innerHTML = '<span class="vp-label"></span>';
    document.body.appendChild(voicePill);
  }
  voicePill.querySelector('.vp-label').textContent = piperProgressLabel(p);
}

function warmDefaultVoice() {
  const tts = getPrefs().tts;
  if (!tts.enabled || tts.provider !== 'piper') return;
  // On phones, leave the model alone until Listen is actually pressed. The
  // wasm session is the heaviest thing this app holds; loading it at boot is
  // what made iOS reload the whole page.
  if (constrainedDevice) return;
  onPiperProgress(renderVoicePill);
  setTimeout(() => {
    warmPiperEngine(tts.piperVoice).catch(err => {
      console.warn('Default voice download deferred', err);
      voicePill?.remove();
      voicePill = null;
    });
  }, 500);
}

/* ── Sleep timer ─────────────────────────────────────────────────── */
function showSleepVeil() {
  const veil = $('#sleepVeil');
  if (!veil) return;
  veil.hidden = false;
  const dismiss = () => {
    veil.hidden = true;
    veil.removeEventListener('click', dismiss);
  };
  veil.addEventListener('click', dismiss);
}

window.addEventListener('lumen:sleeptimer', event => {
  const timer = event.detail;
  const select = $('#setSleep');
  const sub = $('#sleepSub');
  if (!select || !sub) return;
  if (!timer) {
    select.value = 'off';
    sub.textContent = 'Stop narration after a set time and dim the screen.';
    return;
  }
  if ([...select.options].some(o => Number(o.value) === timer.minutes)) select.value = String(timer.minutes);
  sub.textContent = `Stops in ${formatSleepRemaining(timer.remainingMs)} · screen dims`;
});

window.addEventListener('lumen:sleepend', () => {
  window.lumen?.stopTTS?.();
  if (document.querySelector('#reader.is-open')) showSleepVeil();
  else toast('Sleep timer ended', 'info');
});

/* ── Offline shell ───────────────────────────────────────────────── */
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)
  && !['localhost', '127.0.0.1'].includes(location.hostname)) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(new URL('../sw.js', import.meta.url), {
      scope: new URL('../', import.meta.url),
    }).catch(err => console.warn('Offline cache is unavailable', err));
  });
}
window.addEventListener('offline', () => toast('Offline — using your downloaded library and voices.', 'info'));
window.addEventListener('online', () => toast('Back online', 'ok'));

/* Files opened/shared into the installed app (Chromium file handling). */
if ('launchQueue' in window && window.launchQueue?.setConsumer) {
  window.launchQueue.setConsumer(async params => {
    const files = [];
    for (const handle of params?.files || []) {
      try { files.push(await handle.getFile()); } catch {}
    }
    if (files.length) importFiles(app, files);
  });
}

async function resumePendingImports(app) {
  try {
    const pending = await db.listPendingImports();
    if (!pending.length) return;
    const files = pending.map(p => new File([p.blob], p.name, { type: p.type || '' }));
    toast(`Resuming ${pending.length} interrupted import${pending.length === 1 ? '' : 's'}…`, 'info');
    await importFiles(app, files, pending.map(p => p.id));
  } catch (err) {
    console.warn('Could not resume imports', err);
  }
}

/* ── Boot ────────────────────────────────────────────────────────── */
async function boot() {
  applyPrefs();
  try { localStorage.removeItem('alya.pendingDownload'); } catch {}
  loadPiperCatalog().catch(() => {}); // local catalog; never block first paint on it
  app.refreshRail();
  $('#view').innerHTML = `<div class="pdf-loading" style="min-height:44vh;color:var(--ink-3)">
    <div class="spinner" style="border-color:var(--line);border-top-color:var(--accent)"></div>
    <div>Opening your library…</div>
  </div>`;

  try {
    await app.reload({ render: false });
    applyI18n();
    app.go('library');
    // Shared into the app with a link (Web Share Target): offer to import it.
    try {
      const params = new URLSearchParams(location.search);
      const sharedUrl = params.get('url') || (params.get('text') || '').trim();
      if (sharedUrl.startsWith('http://') || sharedUrl.startsWith('https://')) {
        history.replaceState(null, '', location.pathname);
        setTimeout(() => openAddLinkModal(app, sharedUrl), 400);
      }
    } catch {}
    navigator.storage?.persist?.().catch?.(() => {});
    resumePendingImports(app);
    restoreReadingSession(app);
    warmDefaultVoice();
  } catch (err) {
    console.error(err);
    $('#view').innerHTML = `<div class="empty-list" style="margin-top:40px">
      <div class="eico" style="width:52px;height:52px;margin:0 auto 14px;border-radius:50%;display:grid;place-items:center;background:var(--surface-2)">${icon('info')}</div>
      <h3>Your library couldn’t be opened</h3>
      <p>${err.message || 'Browser storage is unavailable.'} Try closing other tabs of Alya’s Reader, or a different browser.</p>
    </div>`;
    toast('Could not open the local library.', 'err');
  }
}

boot();
checkForUpdateSoon();

/* Let the reader/tools reach the shell helpers. */
app.closeRail = closeRail;
