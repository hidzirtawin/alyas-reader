/* Library: hero, book grid, import pipeline, drag & drop. */

import { db } from './db.js?v=202612220137-e3b4733';
import { detectFormat, unsupportedMessage, probeFile } from './renderers.js?v=202612220137-e3b4733';
import { getPrefs, savePrefs } from './prefs.js?v=202612220137-e3b4733';
import { openBookDetails } from './details.js?v=202612220137-e3b4733';
import { openLibrivox, getContinueListening, clearContinueListening, resumeLibrivoxRecording } from './librivox.js?v=202612220137-e3b4733';
import { t } from './i18n.js?v=202612220137-e3b4733';
import {
  toast, modal, contextMenu, confirmDialog, coverBox, coverHTML, formatLabel,
} from './ui.js?v=202612220137-e3b4733';
import {
  $, esc, uid, icon, formatRelative, clamp,
} from './util.js?v=202612220137-e3b4733';

export function renderLibrary(app) {
  const view = $('#view');
  if (!view) return;
  const prefs = getPrefs();
  const query = (app.search || '').trim();
  const all = sortBooks(app.books, prefs.librarySort, id => app.progress.get(id));
  const collections = [...new Set(all.flatMap(b => b.collections || []))].sort((a, b) => a.localeCompare(b));
  let activeCollection = app.collectionFilter || '';
  if (activeCollection && !collections.includes(activeCollection)) {
    activeCollection = '';
    app.collectionFilter = '';
  }
  const inCollection = activeCollection
    ? all.filter(b => (b.collections || []).includes(activeCollection))
    : all;
  const filtered = query
    ? inCollection.filter(b => `${b.title} ${b.author} ${b.fileName}`.toLowerCase().includes(query.toLowerCase()))
    : inCollection;

  const recent = pickRecent(app);
  const importQueue = importQueueMarkup(app);

  if (!app.books.length) {
    view.innerHTML = `${importQueue}${continueShelfMarkup()}${insightsMarkup(app)}${emptyStateMarkup()}`;
    view.onclick = e => onLibraryClick(app, e);
    refreshImportQueue(app);
    return;
  }

  const hero = recent ? heroMarkup(app, recent) : '';
  const shelf = query ? '' : continueShelfMarkup();
  const statusFilter = app.libraryFilter || 'all';
  const statusFiltered = filtered.filter(book => {
    if (statusFilter === 'finished') return isFinishedBook(book, app.progress.get(book.id));
    const progress = app.progress.get(book.id);
    if (statusFilter === 'unread') return !isStartedBook(book, progress);
    if (statusFilter === 'progress') return isStartedBook(book, progress) && !isFinishedBook(book, progress);
    return true;
  });
  const renderLimit = app.renderLimit || 120;
  const visibleBooks = statusFiltered.slice(0, renderLimit);
  const listView = prefs.libraryView === 'list';
  const grid = statusFiltered.length
    ? (listView
      ? `<div class="book-list">${visibleBooks.map((b, i) => listRowMarkup(app, b, i)).join('')}</div>`
      : `<div class="book-grid">${visibleBooks.map((b, i) => cardMarkup(app, b, i)).join('')}${query || statusFiltered.length > renderLimit ? '' : addTileMarkup()}</div>`)
      + (statusFiltered.length > renderLimit
        ? `<div class="show-more-row"><button class="btn" type="button" data-show-more>${t('library.showMore', 'Show more ({count} remaining)', { count: statusFiltered.length - renderLimit })}</button></div>`
        : '')
    : `<div class="no-results">${icon('search')}<h3>${statusFilter === 'finished' ? 'Nothing finished here yet' : statusFilter !== 'all' ? 'No books in this view' : activeCollection ? 'This collection is empty' : 'No books match that search'}</h3><p>${statusFilter !== 'all' ? 'Try another filter above.' : activeCollection ? 'Add books to it from the book menu.' : 'Try a different title, author or note.'}</p></div>`;
  const collectionBar = collections.length ? `<div class="collection-bar">
    <button class="collection-chip${!activeCollection ? ' is-active' : ''}" data-collection="">All books <span>${all.length}</span></button>
    ${collections.map(c => {
      const count = all.filter(b => (b.collections || []).includes(c)).length;
      return `<button class="collection-chip${activeCollection === c ? ' is-active' : ''}" data-collection="${esc(c)}">${esc(c)} <span>${count}</span></button>`;
    }).join('')}
  </div>` : '';
  const counts = {
    all: filtered.length,
    unread: filtered.filter(b => !isStartedBook(b, app.progress.get(b.id))).length,
    progress: filtered.filter(b => isStartedBook(b, app.progress.get(b.id)) && !isFinishedBook(b, app.progress.get(b.id))).length,
    finished: filtered.filter(b => isFinishedBook(b, app.progress.get(b.id))).length,
  };
  const statusBar = `<div class="collection-bar status-bar" role="group" aria-label="Reading status filter">
    ${[['all', t('library.allBooks', 'All')], ['unread', t('library.unread', 'Unread')], ['progress', t('library.inProgress', 'In progress')], ['finished', t('library.finished', 'Finished')]].map(([value, label]) => `
      <button type="button" class="collection-chip${statusFilter === value ? ' is-active' : ''}" data-status-filter="${value}" aria-pressed="${statusFilter === value}">${label} <span>${counts[value]}</span></button>`).join('')}
  </div>`;
  const bulkBar = app.selectionMode ? `<div class="bulk-bar" role="region" aria-label="Selected books">
    <strong data-selection-count>${app.selectedBooks.size} selected</strong>
    <button type="button" class="btn btn-sm" data-bulk-collections>${icon('folder')} Collections</button>
    <button type="button" class="btn btn-sm" data-bulk-backup>${icon('download')} Backup</button>
    <button type="button" class="btn btn-sm btn-danger" data-bulk-delete>Delete</button>
    <span class="spacer"></span>
    <button type="button" class="btn btn-sm" data-select-toggle>${t('library.done', 'Done')}</button>
  </div>` : '';
  const marksSection = query ? deepMarksMarkup(app, query) : '';

  view.innerHTML = `
    ${importQueue}
    ${hero}
    ${shelf}
    ${query ? '' : insightsMarkup(app)}
    ${!query && app.books.length && !app.backupNoticeDismissed && (!prefs.lastBackupAt || Date.now() - prefs.lastBackupAt > 30 * 86400000) ? `<div class="backup-notice">${icon('shield')}<span>${prefs.lastBackupAt ? 'It has been a while since your last backup.' : 'Protect your library with a backup.'} Books, marks, voice settings and listening progress pack into one file.</span><button type="button" class="btn btn-sm" data-backup-now>Back up now</button><button type="button" class="icon-btn" data-backup-dismiss aria-label="Dismiss backup reminder">${icon('x')}</button></div>` : ''}
    ${collectionBar}
    ${statusBar}
    <div class="section-head">
      <h2>${query ? t('library.searchResults', 'Search results') : (activeCollection || t('library.allBooks', 'All books'))}</h2>
      <span class="count">${statusFilter === 'all' ? filtered.length : statusFiltered.length}${query ? ` of ${inCollection.length}` : ''}</span>
      <span class="spacer"></span>
      <button class="btn btn-sm" type="button" data-add-link title="Add a book from a web link">${icon('link')} ${t('library.link', 'Link')}</button>
      <button class="btn btn-sm" type="button" data-duplicates title="Find likely duplicate books">${icon('copy')} ${t('library.duplicates', 'Duplicates')}</button>
      ${app.selectionMode ? '' : `<button class="btn btn-sm" type="button" data-select-toggle>${t('library.select', 'Select')}</button>`}
      <button class="btn btn-sm" type="button" data-view-toggle aria-label="${listView ? 'Grid view' : 'List view'}" title="${listView ? 'Grid view' : 'List view'}">${icon(listView ? 'book' : 'list')}</button>
      <button class="btn btn-sm" data-discover>${icon('search')} ${t('library.discover', 'Discover')}</button>
      <button class="btn btn-sm" data-voice-generator>${icon('sparkles')} Voice-Generator</button>
      ${query ? '' : `<label class="sort-wrap">
        <select id="librarySort" aria-label="Sort library">
          <option value="recent"${prefs.librarySort === 'recent' ? ' selected' : ''}>${t('sort.recent', 'Recently read')}</option>
          <option value="added"${prefs.librarySort === 'added' ? ' selected' : ''}>${t('sort.added', 'Recently added')}</option>
          <option value="title"${prefs.librarySort === 'title' ? ' selected' : ''}>${t('sort.title', 'Title A–Z')}</option>
          <option value="author"${prefs.librarySort === 'author' ? ' selected' : ''}>${t('sort.author', 'Author A–Z')}</option>
          <option value="progress"${prefs.librarySort === 'progress' ? ' selected' : ''}>${t('sort.progress', 'Progress')}</option>
          <option value="size"${prefs.librarySort === 'size' ? ' selected' : ''}>${t('sort.size', 'Size')}</option>
          <option value="format"${prefs.librarySort === 'format' ? ' selected' : ''}>${t('sort.format', 'Format')}</option>
          <option value="language"${prefs.librarySort === 'language' ? ' selected' : ''}>${t('sort.language', 'Language')}</option>
        </select>${icon('chevron-down')}
      </label>`}
    </div>
    ${bulkBar}
    ${grid}
    ${marksSection}
  `;

  view.onclick = e => onLibraryClick(app, e);
  view.onkeydown = e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const continueCard = e.target.closest('[data-lv-continue]');
    if (continueCard && !e.target.closest('[data-lv-dismiss]')) {
      e.preventDefault();
      const entry = getContinueListening(12).find(item => item.key === continueCard.dataset.lvContinue);
      if (entry) resumeLibrivoxRecording(entry);
      return;
    }
    if (app.selectionMode) {
      const card = e.target.closest('[data-book-id]');
      if (card && !e.target.closest('[data-menu]')) {
        e.preventDefault();
        card.querySelector('[data-open]')?.click();
        return;
      }
    }
    const openTarget = e.target.closest('[data-open]');
    if (!openTarget || e.target.closest('[data-menu]') || e.target.closest('button:not([data-open])')) return;
    e.preventDefault();
    const card = openTarget.closest('[data-book-id]');
    const book = app.books.find(b => b.id === card?.dataset.bookId);
    if (book) app.openBook(book.id, targetFromProgress(app.progress.get(book.id), false));
  };
  view.onchange = e => {
    if (e.target.id === 'librarySort') {
      savePrefs({ librarySort: e.target.value }, { silent: true });
      renderLibrary(app);
    }
  };
  refreshImportQueue(app);
}

/* ── Sorting / recent ─────────────────────────────────────────────── */
function isFinishedBook(book, progress) {
  if (book?.readingStatus === 'finished') return true;
  if (book?.readingStatus === 'active') return false;
  return (progress?.percent || 0) >= 99.5;
}

function isStartedBook(book, progress) {
  const percent = progress?.percent || 0;
  return percent > 0.5 || (progress?.chapterIndex || 0) > 0 || (progress?.page || 1) > 1;
}

function sortBooks(books, mode = 'recent', progressOf = null) {
  const copy = [...books];
  const byTitle = (a, b) => (a.title || '').localeCompare(b.title || '', undefined, { sensitivity: 'base' });
  switch (mode) {
    case 'title': return copy.sort(byTitle);
    case 'author': return copy.sort((a, b) => (a.author || '').localeCompare(b.author || '', undefined, { sensitivity: 'base' }) || byTitle(a, b));
    case 'added': return copy.sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
    case 'progress': return copy.sort((a, b) => ((progressOf?.(b.id)?.percent || 0) - (progressOf?.(a.id)?.percent || 0)) || byTitle(a, b));
    case 'size': return copy.sort((a, b) => (b.size || 0) - (a.size || 0));
    case 'format': return copy.sort((a, b) => String(a.format || '').localeCompare(String(b.format || '')) || byTitle(a, b));
    case 'language': return copy.sort((a, b) => String(a.language || '').localeCompare(String(b.language || '')) || byTitle(a, b));
    default: return copy.sort((a, b) => (b.lastOpenedAt || b.addedAt || 0) - (a.lastOpenedAt || a.addedAt || 0));
  }
}

function pickRecent(app) {
  const withProgress = app.books
    .map(book => ({ book, progress: app.progress.get(book.id) }))
    .filter(x => x.progress)
    .sort((a, b) => (b.progress.updatedAt || 0) - (a.progress.updatedAt || 0));
  if (withProgress.length) return withProgress[0];
  const newest = [...app.books].sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0))[0];
  return newest ? { book: newest, progress: null } : null;
}

/* ── Markup ───────────────────────────────────────────────────────── */
function shelfDuration(seconds = 0) {
  const total = Math.max(0, Math.round(Number(seconds) || 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
}

function insightsMarkup(app) {
  let all = {};
  try { all = JSON.parse(localStorage.getItem('alya.insights.v1') || '{}'); } catch { return ''; }
  const days = Object.keys(all).sort();
  if (!days.length) return '';
  const dayKey = offset => new Date(Date.now() - offset * 86400000).toISOString().slice(0, 10);
  let read = 0;
  let listen = 0;
  for (let i = 0; i < 7; i++) {
    const entry = all[dayKey(i)];
    read += entry?.read || 0;
    listen += entry?.listen || 0;
  }
  if (!read && !listen) return '';
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const entry = all[dayKey(i)];
    if (entry && (entry.read || entry.listen)) streak++;
    else if (i === 0) continue;
    else break;
  }
  const finished = (app.books || []).filter(book => book.readingStatus === 'finished'
    || ((app.progress.get(book.id)?.percent || 0) >= 99.5 && book.readingStatus !== 'active')).length;
  const bits = [];
  if (read) bits.push(`Reading ${shelfDuration(read)}`);
  if (listen) bits.push(`Listening ${shelfDuration(listen)}`);
  if (finished) bits.push(`${finished} finished`);
  if (streak > 1) bits.push(`${streak}-day streak`);
  if (!bits.length) return '';
  return `<div class="insights-strip">${icon('clock')}<span>Your week · ${esc(bits.join(' · '))}</span></div>`;
}

function continueShelfMarkup() {
  let entries = [];
  try { entries = getContinueListening(6); } catch { return ''; }
  if (!entries.length) return '';
  return `<section class="continue-shelf" aria-label="Continue listening">
    <div class="continue-head"><h3>${icon('headphones')} ${t('continue.title', 'Continue listening')}</h3></div>
    <div class="continue-row">
      ${entries.map(entry => {
        const where = entry.sectionTitle || `Section ${entry.index + 1}`;
        const left = entry.remaining > 60 ? ` · ${shelfDuration(entry.remaining)} left` : '';
        return `<div class="continue-card" data-lv-continue="${esc(entry.key)}" role="button" tabindex="0" title="Resume ${esc(entry.title)}">
          <span class="continue-cover">${entry.cover ? `<img src="${esc(entry.cover)}" alt="" loading="lazy">` : icon('headphones')}</span>
          <span class="continue-text">
            <strong>${esc(entry.title)}</strong>
            <span>${esc(where)}${esc(left)}</span>
            ${entry.creator ? `<span class="continue-by">${esc(entry.creator)}</span>` : ''}
          </span>
          <button type="button" class="icon-btn continue-x" data-lv-dismiss="${esc(entry.key)}" aria-label="Remove from continue listening">${icon('x')}</button>
          <span class="continue-play">${icon('play')}</span>
        </div>`;
      }).join('')}
    </div>
  </section>`;
}

function heroMarkup(app, { book, progress }) {
  const percent = clamp(Math.round(progress?.percent || 0), 0, 100);
  const started = !!progress && percent > 0;
  const narration = getPrefs().tts.enabled && !['cbz', 'cbr'].includes(book.format);
  const wash = book.cover ? ` style="background-image:url('${esc(book.cover)}')"` : '';
  return `
    <section class="hero" aria-label="Book actions">
      ${book.cover ? `<div class="hero-wash"${wash}></div>` : ''}
      <div class="hero-cover">${coverBox(book)}</div>
      <div class="hero-body">
        <div class="hero-kicker">${icon(started ? 'clock' : 'book')} ${started ? 'Continue reading' : 'Ready to read'}</div>
        <h2 class="hero-title">${esc(book.title || 'Untitled')}</h2>
        <p class="hero-author">${esc(book.author || 'Unknown author')}</p>
        ${started ? `<div class="hero-meter"><div class="bar"><i style="width:${percent}%"></i></div><span>${percent}% complete</span></div>` : ''}
        <div class="hero-actions">
          ${narration ? `<button class="btn" data-hero-listen>${icon('loudhailer')} Listen</button>` : ''}
          <button class="btn btn-quiet" data-hero-open>${icon('book')} ${started ? 'Continue reading' : 'Read'}</button>
        </div>
      </div>
      <div class="hero-meta">
        <span>${formatLabel(book.format)}</span>
        <span>${formatRelative(progress?.updatedAt || book.addedAt)}</span>
      </div>
    </section>`;
}

function bookStatusSub(book, progress) {
  const percent = progress ? clamp(progress.percent || 0, 0, 100) : 0;
  const finished = isFinishedBook(book, progress);
  return `${formatLabel(book.format)} <span class="dot"></span> ${finished ? t('status.finished', 'Finished') : percent > 0 ? `${Math.round(percent)}%` : t('status.new', 'New')}`;
}

function cardMarkup(app, book, i) {
  const progress = app.progress.get(book.id);
  const percent = progress ? clamp(progress.percent || 0, 0, 100) : 0;
  const selected = app.selectionMode && app.selectedBooks.has(book.id);
  const sub = bookStatusSub(book, progress);
  return `
    <article class="book-card${selected ? ' is-selected' : ''}" data-book-id="${esc(book.id)}" style="animation-delay:${Math.min(i * 24, 360)}ms">
      <div class="book-cover" data-open tabindex="0" role="button" aria-label="Read ${esc(book.title || 'this book')}" title="Read ${esc(book.title || '')}">
        ${coverHTML(book)}
        ${app.selectionMode ? `<span class="card-check${selected ? ' is-checked' : ''}" aria-hidden="true">${icon('check')}</span>` : ''}
        <span class="book-badge">${formatLabel(book.format)}</span>
        ${percent > 0 ? `<span class="book-progress"><i style="width:${percent}%"></i></span>` : ''}
        <button class="card-menu-btn" data-menu aria-label="Book options">${icon('more')}</button>
      </div>
      <div class="book-info" data-open>
        <div class="book-title">${esc(book.title || 'Untitled')}</div>
        <div class="book-author">${esc(book.author || 'Unknown author')}</div>
        <div class="book-sub">${sub}</div>
      </div>
    </article>`;
}

function listRowMarkup(app, book, i) {
  const progress = app.progress.get(book.id);
  const percent = progress ? clamp(progress.percent || 0, 0, 100) : 0;
  const selected = app.selectionMode && app.selectedBooks.has(book.id);
  return `
    <article class="book-row${selected ? ' is-selected' : ''}" data-book-id="${esc(book.id)}" style="animation-delay:${Math.min(i * 24, 360)}ms">
      ${app.selectionMode ? `<span class="card-check row-check${selected ? ' is-checked' : ''}" aria-hidden="true">${icon('check')}</span>` : ''}
      <div class="book-row-cover" data-open tabindex="0" role="button" aria-label="Read ${esc(book.title || 'this book')}" title="Read ${esc(book.title || '')}">${coverHTML(book, { mini: true })}</div>
      <div class="book-row-info" data-open>
        <div class="book-title">${esc(book.title || 'Untitled')}</div>
        <div class="book-author">${esc(book.author || 'Unknown author')}</div>
        <div class="book-sub">${bookStatusSub(book, progress)}${book.language ? ` · ${esc(book.language)}` : ''}</div>
        ${percent > 0 ? `<span class="row-progress"><i style="width:${percent}%"></i></span>` : ''}
      </div>
      <button class="card-menu-btn row-menu-btn" data-menu aria-label="Book options">${icon('more')}</button>
    </article>`;
}

function deepMarksMarkup(app, query) {
  const needle = query.toLowerCase();
  const byId = new Map((app.books || []).map(book => [book.id, book]));
  const highlights = (app.highlights || []).filter(item =>
    `${item.text || ''} ${item.note || ''}`.toLowerCase().includes(needle));
  const bookmarks = (app.bookmarks || []).filter(item =>
    `${item.snippet || ''} ${item.note || ''} ${item.chapterTitle || ''}`.toLowerCase().includes(needle));
  if (!highlights.length && !bookmarks.length) return '';
  const row = (item, kind) => {
    const book = byId.get(item.bookId);
    if (!book) return '';
    const target = kind === 'highlight'
      ? { chapterIndex: item.chapterIndex ?? 0, highlightId: item.id }
      : { chapterIndex: item.chapterIndex ?? 0, ratio: item.ratio ?? 0, page: item.page ?? undefined };
    const text = kind === 'highlight' ? (item.text || item.note || '') : (item.snippet || item.note || 'Saved spot');
    return `<div class="mark-row" data-deep-mark data-book="${esc(book.id)}" data-target='${esc(JSON.stringify(target))}' role="button" tabindex="0">
      <div class="mark-ico${kind === 'highlight' ? ' hl' : ''}">${icon(kind === 'highlight' ? 'highlighter' : 'bookmark')}</div>
      <div class="mark-body">
        <div class="mark-top"><span class="mark-chapter">${esc(book.title || 'Untitled')}</span><span class="mark-date">${esc(item.chapterTitle || (item.page ? `Page ${item.page}` : ''))}</span></div>
        <div class="mark-text">${esc(text)}</div>
        ${item.note && kind === 'highlight' ? `<div class="mark-text mark-note">${esc(item.note)}</div>` : ''}
      </div>
    </div>`;
  };
  return `<section class="deep-marks" aria-label="Matching bookmarks and highlights">
    <div class="continue-head"><h3>${icon('bookmark')} In your marks</h3></div>
    ${highlights.map(item => row(item, 'highlight')).join('')}
    ${bookmarks.map(item => row(item, 'bookmark')).join('')}
  </section>`;
}

async function removeBookRecord(app, bookId) {
  await db.deleteBook(bookId);
  app.books = (app.books || []).filter(book => book.id !== bookId);
  app.bookmarks = (app.bookmarks || []).filter(item => item.bookId !== bookId);
  app.highlights = (app.highlights || []).filter(item => item.bookId !== bookId);
  app.progress.delete(bookId);
  app.selectedBooks?.delete(bookId);
}

function openBulkCollections(app) {
  const books = (app.books || []).filter(book => app.selectedBooks.has(book.id));
  if (!books.length) return;
  const all = [...new Set(books.flatMap(b => b.collections || []))].sort((a, b) => a.localeCompare(b));
  const every = name => books.every(book => (book.collections || []).includes(name));
  const body = document.createElement('div');
  body.innerHTML = `
    <p class="hint" style="margin-bottom:10px">Choose collections for ${books.length} selected book${books.length === 1 ? '' : 's'}.</p>
    ${all.length ? `<div class="collection-picker">${all.map(name => `
      <label class="collection-check">
        <input type="checkbox" value="${esc(name)}"${every(name) ? ' checked' : ''}>
        <span>${esc(name)}</span>
      </label>`).join('')}</div>` : '<div class="voice-none">No collections yet.</div>'}
    <div class="field" style="margin-top:14px">
      <label for="bulkNewCollection">New collection</label>
      <input class="input" id="bulkNewCollection" placeholder="e.g. Bedtime reading" autocomplete="off">
    </div>`;
  const foot = document.createElement('div');
  foot.innerHTML = '<button class="btn" data-cancel>Cancel</button><button class="btn btn-primary" data-save>Save collections</button>';
  const m = modal({ eyebrow: 'Library', title: 'Collections', body, foot });
  foot.querySelector('[data-cancel]').onclick = () => m.close('cancel');
  foot.querySelector('[data-save]').onclick = async () => {
    const chosen = new Set([...body.querySelectorAll('input[type="checkbox"]:checked')].map(i => i.value));
    const fresh = body.querySelector('#bulkNewCollection')?.value.trim();
    if (fresh) chosen.add(fresh);
    const collections = [...chosen].sort((a, b) => a.localeCompare(b));
    for (const book of books) {
      await db.updateBook(book.id, { collections });
      book.collections = collections;
    }
    m.close('save');
    renderLibrary(app);
    toast(collections.length ? 'Collections updated' : 'Removed from all collections', 'ok');
  };
}

function openDuplicates(app) {
  const normalizePart = value => String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const groups = new Map();
  for (const book of app.books || []) {
    if (!book.size) continue;
    const key = `${book.size}|${normalizePart(book.title)}|${normalizePart(book.author)}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(book);
  }
  const dupes = [...groups.values()].filter(group => group.length > 1);
  const body = document.createElement('div');
  const renderBody = () => {
    if (!dupes.length) {
      body.innerHTML = '<p class="hint">No likely duplicates found. A match needs the same file size plus the same title and author.</p>';
      return;
    }
    body.innerHTML = `<p class="hint" style="margin-bottom:10px">These books have identical size, title and author — they may be the same file added twice.</p>`
      + dupes.map((group, gi) => `<div class="dup-group">
          ${group.map(book => `<div class="dup-row">
            <span class="dup-text"><strong>${esc(book.title || 'Untitled')}</strong><em>${esc(book.author || 'Unknown author')} · ${formatLabel(book.format)} · ${(book.size / 1024 / 1024).toFixed(1)} MB</em></span>
            <button type="button" class="btn btn-sm btn-danger" data-dup-remove="${esc(book.id)}">Remove</button>
          </div>`).join('')}
        </div>`).join('');
    body.querySelectorAll('[data-dup-remove]').forEach(btn => {
      btn.onclick = async () => {
        const book = (app.books || []).find(entry => entry.id === btn.dataset.dupRemove);
        if (!book) return;
        const ok = await confirmDialog({
          title: 'Remove this copy?',
          message: `“${book.title || 'Untitled'}” and its position/marks will be deleted from this device. Other copies stay.`,
          confirmLabel: 'Remove copy',
        });
        if (!ok) return;
        await removeBookRecord(app, book.id);
        const gi = dupes.findIndex(group => group.some(entry => entry.id === book.id));
        if (gi >= 0) {
          dupes[gi] = dupes[gi].filter(entry => entry.id !== book.id);
          if (dupes[gi].length < 2) dupes.splice(gi, 1);
        }
        renderBody();
        renderLibrary(app);
        toast('Duplicate removed', 'ok');
      };
    });
  };
  renderBody();
  modal({ eyebrow: 'Library', title: 'Likely duplicates', body, wide: true });
}

function addTileMarkup() {
  return `
    <article class="book-card add-tile">
      <button class="book-cover" data-add aria-label="Add book files">
        <span class="add-tile-inner">
          <span class="plus-ring">${icon('plus')}</span>
          <strong>Add files</strong>
          <small>EPUB · PDF · DOCX<br>HTML · RTF · ODT · FB2</small>
        </span>
      </button>
      <div class="book-info">
        <div class="book-title" style="color:var(--ink-3);font-weight:500">Add a book</div>
        <div class="book-author">EPUB · PDF · DOCX and more</div>
      </div>
    </article>`;
}

function emptyStateMarkup() {
  return `
    <section class="empty-hero">
      <div class="empty-copy">
        <div class="eyebrow">Your private reading room</div>
        <p>Read any EPUB, PDF, Word, ODT, RTF, HTML, FB2, Markdown or text file in a calm, private place. Listen with free offline Piper voices, or stream a LibriVox human recording. Voice-Generator is available as an optional outside tool.</p>
        <div class="empty-actions">
          <button class="btn btn-primary" data-add>${icon('plus')} ${t('hero.addFiles', 'Add your files')}</button>
          <button class="btn" data-voice-generator>${icon('sparkles')} Use Voice-Generator</button>
          <button class="btn" data-free-books>${icon('book')} ${t('hero.freeBooks', 'Free books')}</button>
          <button class="btn" data-add-link>${icon('link')} ${t('library.link', 'Add from link')}</button>
          <button class="btn btn-quiet" data-demo-shortcuts>${icon('keyboard')} ${t('hero.shortcuts', 'Shortcuts')}</button>
        </div>
        <div class="empty-formats">
          ${['EPUB', 'PDF', 'DOCX', 'ODT', 'RTF', 'HTML', 'FB2', 'TXT', 'MD'].map(f => `<span class="format-pill">${icon('file')}${f}</span>`).join('')}
        </div>
      </div>
      <div class="empty-art" aria-hidden="true">
        <div class="halo"></div>
        <div class="halo"></div>
        <div class="art-book">
          <div class="art-kicker">Alya’s Reader</div>
          <div>
            <div class="art-title">Your next<br>good read.</div>
            <div class="art-author">On this device</div>
          </div>
        </div>
        <div class="art-wave"><i></i><i></i><i></i><i></i><i></i><i></i></div>
      </div>
    </section>
    <div class="feature-strip">
      <div class="feature"><div class="fi">${icon('loudhailer')}</div><div><strong>Listen with Piper</strong><p>Free offline neural narration, with a second voice for dialogue on the LibriVox voices.</p></div></div>
      <div class="feature"><div class="fi">${icon('headphones')}</div><div><strong>LibriVox narration</strong><p>Stream volunteer human recordings for public-domain books.</p></div></div>
      <div class="feature"><div class="fi">${icon('shield')}</div><div><strong>Private by default</strong><p>Your books, notes and narration stay on this device.</p></div></div>
    </div>`;
}

/* ── Events ───────────────────────────────────────────────────────── */
function onLibraryClick(app, e) {
  const dismiss = e.target.closest('[data-lv-dismiss]');
  if (dismiss) {
    clearContinueListening(dismiss.dataset.lvDismiss);
    renderLibrary(app);
    return;
  }
  const continueCard = e.target.closest('[data-lv-continue]');
  if (continueCard) {
    const entry = getContinueListening(12).find(item => item.key === continueCard.dataset.lvContinue);
    if (entry) resumeLibrivoxRecording(entry);
    return;
  }
  if (e.target.closest('[data-bulk-collections]')) {
    openBulkCollections(app);
    return;
  }
  if (e.target.closest('[data-bulk-backup]')) {
    const ids = [...app.selectedBooks];
    if (ids.length) import('./settings.js?v=202612220137-e3b4733').then(module => module.backupLibrary(app, ids));
    return;
  }
  if (e.target.closest('[data-bulk-delete]')) {
    const books = (app.books || []).filter(book => app.selectedBooks.has(book.id));
    if (!books.length) return;
    confirmDialog({
      title: `Remove ${books.length} book${books.length === 1 ? '' : 's'}?`,
      message: 'Their files, reading positions, bookmarks and highlights will be deleted from this device.',
      confirmLabel: 'Remove books',
    }).then(async ok => {
      if (!ok) return;
      for (const book of books) await removeBookRecord(app, book.id);
      app.selectionMode = false;
      app.selectedBooks.clear();
      await app.reload();
      toast(books.length === 1 ? 'Book removed' : `${books.length} books removed`, 'ok');
    });
    return;
  }
  if (e.target.closest('[data-select-toggle]')) {
    app.selectionMode = !app.selectionMode;
    if (!app.selectionMode) app.selectedBooks.clear();
    renderLibrary(app);
    return;
  }
  const statusChip = e.target.closest('[data-status-filter]');
  if (statusChip) {
    app.libraryFilter = statusChip.dataset.statusFilter || 'all';
    app.renderLimit = 120;
    renderLibrary(app);
    return;
  }
  if (e.target.closest('[data-view-toggle]')) {
    savePrefs({ libraryView: getPrefs().libraryView === 'list' ? 'grid' : 'list' }, { silent: true });
    renderLibrary(app);
    return;
  }
  if (e.target.closest('[data-show-more]')) {
    app.renderLimit = (app.renderLimit || 120) + 240;
    renderLibrary(app);
    return;
  }
  if (e.target.closest('[data-add-link]')) {
    openAddLinkModal(app);
    return;
  }
  if (e.target.closest('[data-backup-now]')) {
    import('./settings.js?v=202612220137-e3b4733').then(module => module.backupLibrary(app));
    return;
  }
  if (e.target.closest('[data-backup-dismiss]')) {
    app.backupNoticeDismissed = true;
    renderLibrary(app);
    return;
  }
  const cancelImport = e.target.closest('[data-cancel-import]');
  if (cancelImport) {
    const job = (app.imports || []).find(entry => entry.id === cancelImport.dataset.cancelImport);
    if (job) job.cancelled = true;
    return;
  }
  if (e.target.closest('[data-duplicates]')) {
    openDuplicates(app);
    return;
  }
  if (e.target.closest('[data-voice-generator]')) {
    openVoiceGenerator();
    return;
  }
  const menuBtn = e.target.closest('[data-menu]');
  if (menuBtn) {
    e.preventDefault();
    e.stopPropagation();
    const card = menuBtn.closest('[data-book-id]');
    const book = app.books.find(b => b.id === card?.dataset.bookId);
    if (book) openCardMenu(app, book, menuBtn);
    return;
  }
  if (e.target.closest('[data-add]')) {
    $('#fileInput')?.click();
    return;
  }
  if (e.target.closest('[data-free-books]') || e.target.closest('[data-discover]')) {
    app.openDiscover?.();
    return;
  }
  const collectionChip = e.target.closest('[data-collection]');
  if (collectionChip) {
    app.collectionFilter = collectionChip.dataset.collection || '';
    renderLibrary(app);
    return;
  }
  if (e.target.closest('[data-demo-shortcuts]')) {
    app.showShortcuts?.();
    return;
  }
  if (e.target.closest('[data-hero-open]') || e.target.closest('[data-hero-listen]')) {
    const recent = pickRecent(app);
    if (!recent) return;
    const listen = !!e.target.closest('[data-hero-listen]');
    app.openBook(recent.book.id, targetFromProgress(recent.progress, listen));
    return;
  }
  if (app.selectionMode && !e.target.closest('[data-menu]')) {
    const card = e.target.closest('[data-book-id]');
    if (card) {
      const id = card.dataset.bookId;
      if (app.selectedBooks.has(id)) app.selectedBooks.delete(id);
      else app.selectedBooks.add(id);
      const selected = app.selectedBooks.has(id);
      card.classList.toggle('is-selected', selected);
      card.querySelector('.card-check')?.classList.toggle('is-checked', selected);
      const count = document.querySelector('[data-selection-count]');
      if (count) count.textContent = `${app.selectedBooks.size} selected`;
      return;
    }
  }
  const deepMark = e.target.closest('[data-deep-mark]');
  if (deepMark) {
    let target = {};
    try { target = JSON.parse(deepMark.dataset.target || '{}'); } catch {}
    app.openBook(deepMark.dataset.book, target);
    return;
  }
  const openTarget = e.target.closest('[data-open]');
  if (openTarget) {
    const card = openTarget.closest('[data-book-id]');
    const book = app.books.find(b => b.id === card?.dataset.bookId);
    if (book) app.openBook(book.id, targetFromProgress(app.progress.get(book.id), false));
  }
}

function openVoiceGenerator() {
  const url = 'https://voice-generator.com/epub-to-audio';
  const consent = modal({
    eyebrow: 'Third-party audiobook tool',
    title: 'Voice-Generator.com',
    subtitle: 'Opens inside Alya’s Reader. Close the panel to return to your book.',
    body: `<div class="voice-generator-disclosure">
      <p>Choose an EPUB or PDF using the embedded page’s file picker. Alya’s Reader stays open behind this panel; a book in the Reader library is <strong>not transferred automatically</strong>.</p>
      <p><strong>Privacy:</strong> Voice-Generator extracts EPUB text in your browser, then sends text chunks to its hosted text-to-speech service. Its PDF converter uploads the PDF to a service for text extraction. This is a third-party service, not your device.</p>
      <p>For a very long book, the resulting audiobook can take a while and may be a large download.</p>
    </div>`,
    foot: `<button class="btn" data-vg-cancel>Cancel</button><button class="btn btn-primary" data-vg-continue>${icon('sparkles')} Continue to Voice-Generator</button>`,
    wide: true,
  });
  consent.footEl.querySelector('[data-vg-cancel]')?.addEventListener('click', () => consent.close('cancel'));
  consent.footEl.querySelector('[data-vg-continue]')?.addEventListener('click', () => {
    consent.close('continue');
    const body = document.createElement('div');
    body.className = 'voice-generator-embed';
    body.innerHTML = '<p class="hint">Voice-Generator is a separate service embedded here. Your Reader will still be here when you close this panel.</p>';
    const frame = document.createElement('iframe');
    frame.src = url;
    frame.title = 'Voice-Generator EPUB to Audio';
    frame.referrerPolicy = 'no-referrer';
    frame.loading = 'eager';
    body.append(frame);
    const embedded = modal({
      eyebrow: 'Third-party service',
      title: 'Voice-Generator',
      subtitle: 'Choose an EPUB or PDF below. Alya’s Reader stays open behind this panel.',
      body,
      foot: `<a class="btn" href="${url}" target="_blank" rel="noopener noreferrer">Open separately</a><button class="btn btn-primary" data-vg-done>Return to Alya’s Reader</button>`,
      wide: true,
    });
    embedded.panel.classList.add('voice-generator-modal');
    embedded.footEl.querySelector('[data-vg-done]')?.addEventListener('click', () => embedded.close('done'));
  });
}

function targetFromProgress(progress, autoplay) {
  const meaningful = progress && ((progress.percent || 0) > 0.5 || (progress.chapterIndex || 0) > 0 || (progress.page || 1) > 1);
  if (!meaningful) return autoplay ? { autoplay: true } : undefined;
  return {
    chapterIndex: progress.chapterIndex,
    ratio: progress.ratio,
    page: progress.page,
    autoplay,
  };
}

function openCardMenu(app, book, anchor) {
  const rect = anchor.getBoundingClientRect();
  const narration = getPrefs().tts.enabled && !['cbz', 'cbr'].includes(book.format);
  const progress = app.progress.get(book.id);
  const items = [
    { label: progress ? 'Continue reading' : 'Read', icon: 'book', onSelect: () => app.openBook(book.id, targetFromProgress(progress, false)) },
    ...(narration ? [{ label: 'Listen from here', icon: 'loudhailer', onSelect: () => app.openBook(book.id, targetFromProgress(progress, true)) }] : []),
    ...(!['cbz', 'cbr'].includes(book.format) ? [{ label: 'LibriVox narration…', icon: 'headphones', onSelect: () => openLibrivox({ bookId: book.id, record: book }) }] : []),
    { sep: true },
    { label: 'Book details', icon: 'info', onSelect: () => openBookDetails(app, book) },
    { label: 'Collections…', icon: 'folder', onSelect: () => openCollections(app, book) },
    {
      label: isFinishedBook(book, progress) ? 'Mark as not finished' : 'Mark as finished',
      icon: 'check',
      onSelect: async () => {
        const status = isFinishedBook(book, progress) ? 'active' : 'finished';
        await db.updateBook(book.id, { readingStatus: status });
        book.readingStatus = status;
        renderLibrary(app);
        toast(status === 'finished' ? 'Marked as finished' : 'Marked as not finished', 'ok');
      },
    },
    { sep: true },
    {
      label: 'Remove from library', icon: 'trash', danger: true, onSelect: async () => {
        const ok = await confirmDialog({
          title: 'Remove this book?',
          message: 'The file, reading position, bookmarks and highlights will be deleted from this device.',
          confirmLabel: 'Remove book',
        });
        if (!ok) return;
        await db.deleteBook(book.id);
        app.bookmarks = app.bookmarks.filter(b => b.bookId !== book.id);
        app.highlights = app.highlights.filter(h => h.bookId !== book.id);
        app.progress.delete(book.id);
        await app.reload();
        toast('Book removed', 'ok');
      },
    },
  ];
  contextMenu(rect.right - 8, rect.bottom + 6, items);
}

function openCollections(app, book) {
  const all = [...new Set(app.books.flatMap(b => b.collections || []))].sort((a, b) => a.localeCompare(b));
  const current = new Set(book.collections || []);
  const body = document.createElement('div');
  body.innerHTML = `
    <p class="hint" style="margin-bottom:10px">Choose collections for “${esc(book.title)}”.</p>
    ${all.length ? `<div class="collection-picker">${all.map(name => `
      <label class="collection-check">
        <input type="checkbox" value="${esc(name)}"${current.has(name) ? ' checked' : ''}>
        <span>${esc(name)}</span>
      </label>`).join('')}</div>` : '<div class="voice-none">No collections yet.</div>'}
    <div class="field" style="margin-top:14px">
      <label for="newCollection">New collection</label>
      <input class="input" id="newCollection" placeholder="e.g. Bedtime reading" autocomplete="off">
    </div>`;
  const foot = document.createElement('div');
  foot.innerHTML = '<button class="btn" data-cancel>Cancel</button><button class="btn btn-primary" data-save>Save collections</button>';
  const m = modal({ eyebrow: 'Library', title: 'Collections', body, foot });
  foot.querySelector('[data-cancel]').onclick = () => m.close('cancel');
  foot.querySelector('[data-save]').onclick = async () => {
    const chosen = new Set([...body.querySelectorAll('input[type="checkbox"]:checked')].map(i => i.value));
    const fresh = body.querySelector('#newCollection')?.value.trim();
    if (fresh) chosen.add(fresh);
    const collections = [...chosen].sort((a, b) => a.localeCompare(b));
    await db.updateBook(book.id, { collections });
    book.collections = collections;
    m.close('save');
    renderLibrary(app);
    toast(collections.length ? 'Collections updated' : 'Removed from all collections', 'ok');
  };
}

/* ── Add from a link ───────────────────────────────────────────────── */

function filenameFromUrl(url, disposition) {
  const star = /filename\*=(?:UTF-8'')"?([^";]+)"?/i.exec(disposition || '');
  if (star) { try { return decodeURIComponent(star[1]); } catch {} }
  const plain = /filename="?([^";]+)"?/i.exec(disposition || '');
  if (plain) return plain[1];
  try {
    const base = decodeURIComponent(new URL(url).pathname.split('/').filter(Boolean).pop() || '');
    if (/\.[a-z0-9]+$/i.test(base)) return base;
  } catch {}
  return 'downloaded-book';
}

const MIME_EXTENSIONS = [
  [/epub/i, '.epub'],
  [/pdf/i, '.pdf'],
  [/wordprocessingml|msword/i, '.docx'],
  [/opendocument.*text/i, '.odt'],
  [/rtf/i, '.rtf'],
  [/html/i, '.html'],
  [/fictionbook/i, '.fb2'],
  [/plain/i, '.txt'],
];

export function openAddLinkModal(app, initialUrl = '') {
  const body = document.createElement('div');
  body.innerHTML = `
    <div class="field">
      <label for="addLinkUrl">Book file link (EPUB, PDF, TXT…)</label>
      <input class="input" id="addLinkUrl" type="url" inputmode="url" placeholder="https://example.org/book.epub" value="${esc(initialUrl)}" autocomplete="off" spellcheck="false">
    </div>
    <p class="hint">The site must allow downloading from other websites. If it blocks that, use “Open link” to save the file in your browser, then add it with “Add files”.</p>
    <div class="link-progress" hidden>
      <div class="link-bar"><i></i></div>
      <span class="link-status">Downloading…</span>
    </div>
    <p class="link-error" hidden></p>`;
  const foot = document.createElement('div');
  foot.innerHTML = `
    <a class="btn" data-link-open href="#" target="_blank" rel="noopener noreferrer" hidden>Open link</a>
    <span style="flex:1"></span>
    <button type="button" class="btn" data-link-cancel>Cancel</button>
    <button type="button" class="btn btn-primary" data-link-add>${icon('download')} Add book</button>`;

  let controller = null;
  const input = body.querySelector('#addLinkUrl');
  const progressBox = body.querySelector('.link-progress');
  const bar = body.querySelector('.link-bar i');
  const status = body.querySelector('.link-status');
  const errorBox = body.querySelector('.link-error');
  const addBtn = foot.querySelector('[data-link-add]');
  const cancelBtn = foot.querySelector('[data-link-cancel]');
  const openLink = foot.querySelector('[data-link-open]');

  const panel = modal({ eyebrow: 'Library', title: 'Add from a link', body, foot, onClose: () => controller?.abort() });

  function showError(message, url) {
    errorBox.hidden = false;
    errorBox.textContent = message;
    if (url) { openLink.hidden = false; openLink.href = url; }
  }

  async function start() {
    const url = input.value.trim();
    errorBox.hidden = true;
    openLink.hidden = true;
    let parsed;
    try { parsed = new URL(url); } catch { showError('That does not look like a web link. Paste the full https:// address of the book file.'); return; }
    if (!['http:', 'https:'].includes(parsed.protocol)) { showError('Only http(s) links can be added this way.'); return; }
    controller = new AbortController();
    progressBox.hidden = false;
    bar.style.width = '0%';
    status.textContent = 'Downloading…';
    addBtn.disabled = true;
    addBtn.textContent = 'Downloading…';
    cancelBtn.textContent = 'Cancel download';
    try {
      const response = await fetch(parsed.href, { signal: controller.signal });
      if (!response.ok) throw new Error(`The site answered ${response.status}. Check the link and try again.`);
      const total = Number(response.headers.get('content-length')) || 0;
      const type = response.headers.get('content-type') || '';
      let blob;
      if (response.body?.getReader) {
        const reader = response.body.getReader();
        const chunks = [];
        let received = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
          received += value.byteLength;
          bar.style.width = total ? `${Math.min(100, Math.round((received / total) * 100))}%` : '100%';
          status.textContent = total
            ? `Downloading… ${Math.round((received / total) * 100)}% (${(received / 1024 / 1024).toFixed(1)} MB)`
            : `Downloading… ${(received / 1024 / 1024).toFixed(1)} MB`;
        }
        blob = new Blob(chunks, { type });
      } else {
        blob = await response.blob();
      }
      if (!blob.size) throw new Error('That link did not return a file.');
      let filename = filenameFromUrl(parsed.href, response.headers.get('content-disposition') || '');
      if (!/\.[a-z0-9]+$/i.test(filename)) {
        const ext = MIME_EXTENSIONS.find(([pattern]) => pattern.test(type))?.[1];
        if (ext) filename += ext;
      }
      const file = new File([blob], filename, { type: blob.type || type });
      panel.close('added');
      await importFiles(app, [file]);
    } catch (err) {
      progressBox.hidden = true;
      if (err?.name === 'AbortError') {
        showError('Download cancelled.');
      } else if (err instanceof TypeError) {
        showError('This site does not allow downloading from other websites (browser security). Open the link to save the file yourself, then use “Add files”.', parsed.href);
      } else {
        showError(err?.message || 'That link could not be downloaded.', parsed.href);
      }
    } finally {
      controller = null;
      addBtn.disabled = false;
      addBtn.innerHTML = `${icon('download')} Add book`;
      cancelBtn.textContent = 'Cancel';
    }
  }

  addBtn.addEventListener('click', start);
  cancelBtn.addEventListener('click', () => {
    if (controller) controller.abort();
    else panel.close('cancel');
  });
  input.addEventListener('keydown', event => { if (event.key === 'Enter') start(); });
  setTimeout(() => { input.focus(); input.select(); }, 60);
  if (initialUrl) setTimeout(() => start(), 350);
  return panel;
}

/* ── Import ───────────────────────────────────────────────────────── */
export function importQueueMarkup(app) {
  if (!app.imports?.length) return '';
  return `<div class="import-queue" id="importQueue">${app.imports.map(importRowMarkup).join('')}</div>`;
}

function importRowMarkup(job) {
  const iconMarkup = job.status === 'working'
    ? '<span class="spin"></span>'
    : job.status === 'done'
      ? `<span class="ok">${icon('check')}</span>`
      : job.status === 'error'
        ? `<span class="err">${icon('info')}</span>`
        : `<span class="dim">${icon('file')}</span>`;
  const cancellable = job.status === 'pending' || job.status === 'working';
  return `<div class="import-row" data-import="${job.id}">
    ${iconMarkup}
    <span class="name">${esc(job.file.name)}</span>
    <span class="${job.status === 'error' ? 'err' : 'muted'}" style="font-size:11px">${esc(job.message || '')}</span>
    ${cancellable ? `<button type="button" class="icon-btn import-cancel" data-cancel-import="${esc(job.id)}" aria-label="Cancel import">${icon('x')}</button>` : ''}
  </div>`;
}

export function refreshImportQueue(app) {
  const el = document.getElementById('importQueue');
  if (!el) return;
  if (!app.imports?.length) { el.remove(); return; }
  el.innerHTML = app.imports.map(importRowMarkup).join('');
}

export async function importFiles(app, fileList, pendingIds = []) {
  const files = Array.from(fileList || []).filter(Boolean);
  if (!files.length) return;

  if (app.view !== 'library') app.go('library');

  // Persist the incoming files before doing any work, so a refresh while
  // an import is being prepared can resume it instead of losing it.
  const importIds = Array.from({ length: files.length }, (_, i) => pendingIds[i] || null);
  for (let i = 0; i < files.length; i++) {
    if (importIds[i]) continue;
    try { importIds[i] = await db.addPendingImport(files[i]); } catch {}
  }

  const jobs = files.map((file, i) => ({
    id: uid(),
    file,
    pendingId: importIds[i],
    status: 'pending',
    message: 'Waiting…',
  }));
  app.imports = [...(app.imports || []), ...jobs];
  refreshImportQueue(app);
  if (!document.getElementById('importQueue')) {
    // view was empty / not rendered yet
    app.renderCurrent?.();
  }

  const known = new Set(app.books.map(b => `${b.fileName}|${b.size}`));
  let added = 0;
  let failed = 0;

  for (const job of jobs) {
    const file = job.file;
    if (job.cancelled) {
      job.status = 'error';
      job.message = 'Cancelled';
      if (job.pendingId) { try { await db.deletePendingImport(job.pendingId); } catch {} }
      refreshImportQueue(app);
      continue;
    }
    try {
      if (file.size > 400 * 1024 * 1024) throw new Error('File is larger than 400 MB.');
      if (!detectFormat(file)) throw new Error(unsupportedMessage(file));
      if (known.has(`${file.name}|${file.size}`)) {
        job.status = 'done';
        job.message = 'Already in library';
        refreshImportQueue(app);
        continue;
      }
      job.status = 'working';
      job.message = 'Preparing…';
      refreshImportQueue(app);

      const probe = await probeFile(file);
      job.message = 'Saving…';
      refreshImportQueue(app);

      const record = {
        id: uid(),
        title: probe.title,
        author: probe.author,
        cover: probe.cover,
        description: probe.description,
        language: probe.language,
        format: probe.format,
        fileName: file.name,
        size: file.size,
        mime: file.type || '',
        addedAt: Date.now(),
        lastOpenedAt: null,
        meta: probe.meta || {},
      };
      // Metadata and file commit together, so a failed write can't leave a ghost book.
      await db.addBookWithFile(record, file);
      known.add(`${file.name}|${file.size}`);
      added++;
      job.status = 'done';
      job.message = 'Added to library';
      refreshImportQueue(app);
    } catch (err) {
      console.error('Import failed', file?.name, err);
      failed++;
      job.status = 'error';
      job.message = friendlyError(err);
      refreshImportQueue(app);
    } finally {
      if (job.pendingId) {
        try { await db.deletePendingImport(job.pendingId); } catch {}
      }
    }
  }

  if (added) {
    // Ask the browser to keep this origin's storage instead of evicting it.
    navigator.storage?.persist?.().catch?.(() => {});
    await app.reload({ render: false });
    app.renderCurrent?.();
    toast(added === 1 ? 'Book added to your library' : `${added} books added`, 'ok');
  }
  if (failed && !added) toast('That file could not be imported', 'err');

  const settled = new Set(jobs);
  setTimeout(() => {
    app.imports = (app.imports || []).filter(j => !settled.has(j));
    refreshImportQueue(app);
  }, 4500);
}

function friendlyError(err) {
  const msg = String(err?.message || err || 'Unknown error');
  if (/quota|storage|space/i.test(msg)) return 'Not enough browser storage for this file.';
  if (/database|indexeddb/i.test(msg)) return 'Browser storage is unavailable.';
  return msg.length > 90 ? msg.slice(0, 87) + '…' : msg;
}
