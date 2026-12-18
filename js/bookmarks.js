/* Bookmarks + highlights, grouped by book. */

import { db } from './db.js?v=202612180947-78b66b5';
import { toast, coverHTML } from './ui.js?v=202612180947-78b66b5';
import { editHighlight, readHighlightFromMarks } from './reader.js?v=202612180947-78b66b5';
import {
  $, esc, icon, formatRelative, downloadBlob, formatDate,
} from './util.js?v=202612180947-78b66b5';

export function renderMarks(app) {
  const view = $('#view');
  if (!view) return;
  const tab = app.marksTab || 'bookmarks';
  const bookmarks = [...(app.bookmarks || [])].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  const highlights = [...(app.highlights || [])].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  const items = tab === 'bookmarks' ? bookmarks : highlights;
  const query = (app.marksQuery || '').trim().toLowerCase();
  const activeTag = app.marksTag || '';
  const visible = tab === 'highlights' && (query || activeTag)
    ? items.filter(h => matchesFilter(h, query, activeTag))
    : items;
  const groups = groupByBook(visible, app);
  const allTags = collectTags(highlights);

  view.innerHTML = `
    <div class="page-head">
      <div>
        <h2>Marks &amp; notes</h2>
        <p>Every bookmark and highlighted passage, kept on this device.</p>
      </div>
      ${tab === 'highlights' && highlights.length ? `
        <div class="page-head-actions">
          <button class="btn btn-sm" data-export-marks="md">${icon('download')} Markdown</button>
          <button class="btn btn-sm" data-export-marks="csv">${icon('download')} CSV</button>
        </div>` : ''}
    </div>
    <div class="tabs" role="tablist">
      <button role="tab" data-marks-tab="bookmarks" class="${tab === 'bookmarks' ? 'is-active' : ''}">
        ${icon('bookmark')} Bookmarks <span class="tcount">${bookmarks.length}</span>
      </button>
      <button role="tab" data-marks-tab="highlights" class="${tab === 'highlights' ? 'is-active' : ''}">
        ${icon('highlighter')} Highlights <span class="tcount">${highlights.length}</span>
      </button>
    </div>
    ${tab === 'highlights' && highlights.length ? `
      <div class="mark-tools">
        <label class="mark-search">
          ${icon('search')}
          <input class="input" id="marksSearch" type="search" placeholder="Search highlight text, notes or chapters…"
            value="${esc(app.marksQuery || '')}" aria-label="Search highlights">
        </label>
        ${allTags.length ? `
          <div class="mark-tagrow" role="group" aria-label="Filter by tag">
            <button class="tag-chip ${!activeTag ? 'is-active' : ''}" data-mark-tag="">All</button>
            ${allTags.map(t => `
              <button class="tag-chip ${activeTag === t.tag ? 'is-active' : ''}" data-mark-tag="${esc(t.tag)}">
                ${esc(t.tag)} <span class="tag-n">${t.count}</span>
              </button>`).join('')}
          </div>` : ''}
      </div>` : ''}
    ${groups.length ? groups.map(g => groupMarkup(app, g, tab)).join('')
      : (tab === 'highlights' && (query || activeTag) ? noResultsMarkup() : emptyMarkup(tab))}
  `;

  view.onclick = e => onMarksClick(app, e, tab);
  view.oninput = e => {
    if (e.target.id !== 'marksSearch') return;
    app.marksQuery = e.target.value;
    const pos = e.target.selectionStart;
    renderMarks(app);
    const input = $('#marksSearch');
    if (input) { input.focus(); try { input.setSelectionRange(pos, pos); } catch {} }
  };
  view.onkeydown = e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (e.target.closest('button')) return;
    const row = e.target.closest('[data-mark-row]');
    if (!row) return;
    e.preventDefault();
    let target = {};
    try { target = JSON.parse(row.dataset.target || '{}'); } catch {}
    app.openBook(row.dataset.book, target);
  };
}

function matchesFilter(h, query, tag) {
  if (tag && !(h.tags || []).includes(tag)) return false;
  if (!query) return true;
  const hay = [h.text, h.note, h.chapterTitle, ...(h.tags || [])].join(' ').toLowerCase();
  return hay.includes(query);
}

function collectTags(highlights) {
  const counts = new Map();
  for (const h of highlights) {
    for (const t of h.tags || []) counts.set(t, (counts.get(t) || 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([tag, count]) => ({ tag, count }));
}

function groupByBook(items, app) {
  const map = new Map();
  for (const item of items) {
    const book = app.books.find(b => b.id === item.bookId);
    if (!book) continue;
    if (!map.has(book.id)) map.set(book.id, { book, items: [] });
    map.get(book.id).items.push(item);
  }
  return [...map.values()].sort((a, b) => {
    const at = Math.max(...a.items.map(i => i.createdAt || 0));
    const bt = Math.max(...b.items.map(i => i.createdAt || 0));
    return bt - at;
  });
}

function groupMarkup(app, { book, items }, tab) {
  const progress = app.progress.get(book.id);
  return `
    <section class="mark-group">
      <div class="mark-group-head">
        <div class="mini-cover">${coverHTML(book, { mini: true })}</div>
        <div style="min-width:0">
          <h3>${esc(book.title || 'Untitled')}</h3>
          <span>${esc(book.author || 'Unknown author')} · ${items.length} ${tab === 'bookmarks' ? (items.length === 1 ? 'bookmark' : 'bookmarks') : (items.length === 1 ? 'highlight' : 'highlights')}</span>
        </div>
        <button class="btn btn-sm" data-open-book="${esc(book.id)}" data-has-progress="${progress ? '1' : '0'}">${icon('book')} Open</button>
      </div>
      ${items.map(item => tab === 'bookmarks' ? bookmarkRow(item, book) : highlightRow(item, book)).join('')}
    </section>`;
}

function bookmarkRow(item, book) {
  return `
    <div class="mark-row" data-mark-row data-book="${esc(book.id)}" data-target='${esc(JSON.stringify({
      chapterIndex: item.chapterIndex ?? 0,
      ratio: item.ratio ?? 0,
      page: item.page ?? undefined,
    }))}' role="button" tabindex="0">
      <div class="mark-ico">${icon('bookmark')}</div>
      <div class="mark-body">
        <div class="mark-top">
          <span class="mark-chapter">${esc(item.chapterTitle || (item.page ? `Page ${item.page}` : 'Bookmark'))}</span>
          <span class="mark-date">${formatRelative(item.createdAt)}</span>
        </div>
        <div class="mark-text">${esc(item.snippet || 'Saved spot')}</div>
      </div>
      <div class="mark-actions">
        <button class="icon-btn" data-delete-bookmark="${esc(item.id)}" aria-label="Delete bookmark" title="Delete bookmark">${icon('trash')}</button>
      </div>
    </div>`;
}

function highlightRow(item, book) {
  const swatch = `<span class="hl-swatch" style="background:${hlColor(item.color)}"></span>`;
  return `
    <div class="mark-row" data-mark-row data-book="${esc(book.id)}" data-highlight="${esc(item.id)}" data-target='${esc(JSON.stringify({
      chapterIndex: item.chapterIndex ?? 0,
      highlightId: item.id,
    }))}' role="button" tabindex="0">
      <div class="mark-ico hl">${icon('highlighter')}</div>
      <div class="mark-body">
        <div class="mark-top">
          ${swatch}
          <span class="mark-chapter">${esc(item.chapterTitle || 'Highlight')}</span>
          <span class="mark-date">${formatRelative(item.createdAt)}</span>
        </div>
        <div class="mark-text">${esc(item.text || '')}</div>
        ${item.note ? `<div class="mark-note">${esc(item.note)}</div>` : ''}
        ${(item.tags || []).length ? `<div class="hl-tags">${item.tags.map(t => `<button class="tag-chip" data-mark-tag="${esc(t)}">${esc(t)}</button>`).join('')}</div>` : ''}
      </div>
      <div class="mark-actions">
        <button class="icon-btn" data-read-highlight="${esc(item.id)}" aria-label="Read from here" title="Read from here">${icon('play')}</button>
        <button class="icon-btn" data-edit-highlight="${esc(item.id)}" aria-label="Edit note and tags" title="Edit note and tags">${icon('edit')}</button>
        <button class="icon-btn" data-delete-highlight="${esc(item.id)}" aria-label="Delete highlight" title="Delete highlight">${icon('trash')}</button>
      </div>
    </div>`;
}

function hlColor(color) {
  return {
    amber: 'color-mix(in srgb, #e9b94c 60%, transparent)',
    sage: 'color-mix(in srgb, #86b48c 60%, transparent)',
    sky: 'color-mix(in srgb, #7fafd4 60%, transparent)',
    rose: 'color-mix(in srgb, #e0909d 60%, transparent)',
  }[color] || 'color-mix(in srgb, #e9b94c 60%, transparent)';
}

function noResultsMarkup() {
  return `
    <div class="empty-list">
      <div class="eico">${icon('search')}</div>
      <h3>No highlights match</h3>
      <p>Try different words, or clear the tag filter to see everything again.</p>
      <button class="btn" style="margin-top:16px" data-clear-filters>${icon('reset')} Clear filters</button>
    </div>`;
}

function emptyMarkup(tab) {
  return `
    <div class="empty-list">
      <div class="eico">${icon(tab === 'bookmarks' ? 'bookmark' : 'highlighter')}</div>
      <h3>${tab === 'bookmarks' ? 'No bookmarks yet' : 'No highlights yet'}</h3>
      <p>${tab === 'bookmarks'
        ? 'While reading, press B or tap the bookmark icon to keep your place. Bookmarks sync to this page automatically.'
        : 'Select a passage while reading to highlight it, add a thought, or listen from that exact sentence.'}</p>
      <button class="btn" style="margin-top:16px" data-go-library>${icon('book')} Go to your library</button>
    </div>`;
}

function onMarksClick(app, e, tab) {
  const tagBtn = e.target.closest('[data-mark-tag]');
  if (tagBtn) {
    e.stopPropagation();
    const tag = tagBtn.dataset.markTag;
    // Clicking an active filter clears it; any other chip selects that tag.
    app.marksTag = (!tag || app.marksTag === tag) ? '' : tag;
    renderMarks(app);
    return;
  }
  if (e.target.closest('[data-clear-filters]')) {
    app.marksQuery = '';
    app.marksTag = '';
    renderMarks(app);
    return;
  }
  const exportBtn = e.target.closest('[data-export-marks]');
  if (exportBtn) {
    e.stopPropagation();
    exportHighlights(app, exportBtn.dataset.exportMarks);
    return;
  }
  const tabBtn = e.target.closest('[data-marks-tab]');
  if (tabBtn) {
    app.marksTab = tabBtn.dataset.marksTab;
    renderMarks(app);
    return;
  }
  if (e.target.closest('[data-go-library]')) {
    app.go('library');
    return;
  }

  const delBm = e.target.closest('[data-delete-bookmark]');
  if (delBm) {
    e.stopPropagation();
    deleteBookmark(app, delBm.dataset.deleteBookmark);
    return;
  }
  const delHl = e.target.closest('[data-delete-highlight]');
  if (delHl) {
    e.stopPropagation();
    deleteHighlight(app, delHl.dataset.deleteHighlight);
    return;
  }

  const editHl = e.target.closest('[data-edit-highlight]');
  if (editHl) {
    e.stopPropagation();
    const rec = (app.highlights || []).find(h => h.id === editHl.dataset.editHighlight);
    if (rec) editHighlight(app, rec, () => renderMarks(app));
    return;
  }

  const readHl = e.target.closest('[data-read-highlight]');
  if (readHl) {
    e.stopPropagation();
    const rec = (app.highlights || []).find(h => h.id === readHl.dataset.readHighlight);
    if (rec) readHighlightFromMarks(app, rec);
    return;
  }

  const openBtn = e.target.closest('[data-open-book]');
  if (openBtn) {
    const progress = app.progress.get(openBtn.dataset.openBook);
    app.openBook(openBtn.dataset.openBook, progress ? {
      chapterIndex: progress.chapterIndex, ratio: progress.ratio, page: progress.page,
    } : undefined);
    return;
  }

  const row = e.target.closest('[data-mark-row]');
  if (row) {
    let target = {};
    try { target = JSON.parse(row.dataset.target || '{}'); } catch {}
    app.openBook(row.dataset.book, target);
  }
}

async function deleteBookmark(app, id) {
  const rec = (app.bookmarks || []).find(b => b.id === id);
  if (!rec) return;
  await db.deleteBookmark(id);
  app.bookmarks = app.bookmarks.filter(b => b.id !== id);
  app.counts.bookmarks = app.bookmarks.length;
  renderMarks(app);
  app.refreshRail?.();
  toast('Bookmark removed', 'ok', {
    actionLabel: 'Undo',
    onAction: async () => {
      await db.putBookmark(rec);
      app.bookmarks.push(rec);
      await app.reload();
      toast('Bookmark restored', 'ok');
    },
  });
}

async function deleteHighlight(app, id) {
  const rec = (app.highlights || []).find(h => h.id === id);
  if (!rec) return;
  await db.deleteHighlight(id);
  app.highlights = app.highlights.filter(h => h.id !== id);
  app.counts.highlights = app.highlights.length;
  renderMarks(app);
  app.refreshRail?.();
  toast('Highlight removed', 'ok', {
    actionLabel: 'Undo',
    onAction: async () => {
      await db.putHighlight(rec);
      app.highlights.push(rec);
      await app.reload();
      toast('Highlight restored', 'ok');
    },
  });
}

/* ── Export ──────────────────────────────────────────────────────── */

function exportRows(app) {
  const query = (app.marksQuery || '').trim().toLowerCase();
  const tag = app.marksTag || '';
  const rows = [...(app.highlights || [])].sort((a, b) => (a.bookId || '').localeCompare(b.bookId || '')
    || (a.chapterIndex ?? 0) - (b.chapterIndex ?? 0) || (a.offset ?? 0) - (b.offset ?? 0));
  return query || tag ? rows.filter(h => matchesFilter(h, query, tag)) : rows;
}

function exportHighlights(app, format) {
  try {
    const rows = exportRows(app);
    if (!rows.length) { toast('Nothing to export', 'info'); return; }
    const stamp = new Date().toISOString().slice(0, 10);
    const bookOf = id => app.books.find(b => b.id === id);

    if (format === 'csv') {
      const cell = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const lines = [['book', 'author', 'chapter', 'colour', 'text', 'note', 'tags', 'highlighted_on']
        .map(cell).join(',')];
      for (const h of rows) {
        const book = bookOf(h.bookId);
        lines.push([
          book?.title || '', book?.author || '', h.chapterTitle || '', h.color || '',
          h.text || '', h.note || '', (h.tags || []).join('; '),
          h.createdAt ? new Date(h.createdAt).toISOString().slice(0, 10) : '',
        ].map(cell).join(','));
      }
      downloadBlob(new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }),
        `alyas-reader-highlights-${stamp}.csv`);
    } else {
      const byBook = new Map();
      for (const h of rows) {
        if (!byBook.has(h.bookId)) byBook.set(h.bookId, []);
        byBook.get(h.bookId).push(h);
      }
      const parts = [`# Highlights — exported ${stamp}`, ''];
      for (const [bookId, items] of byBook) {
        const book = bookOf(bookId);
        parts.push(`## ${book?.title || 'Untitled'}${book?.author ? ` — ${book.author}` : ''}`, '');
        for (const h of items) {
          const where = [h.chapterTitle, h.createdAt ? formatDate(h.createdAt) : '']
            .filter(Boolean).join(' · ');
          parts.push(`> ${h.text.replace(/\n+/g, ' ')}`, '');
          if (h.note) parts.push(`**Note:** ${h.note}`, '');
          const meta = [...(h.tags || []).map(t => `#${t}`), where].filter(Boolean).join(' · ');
          if (meta) parts.push(`*${meta}*`, '');
          parts.push('');
        }
      }
      downloadBlob(new Blob([parts.join('\n')], { type: 'text/markdown;charset=utf-8' }),
        `alyas-reader-highlights-${stamp}.md`);
    }
    const filtered = rows.length !== (app.highlights || []).length;
    toast(`Exported ${rows.length} highlight${rows.length === 1 ? '' : 's'}${filtered ? ' (filtered)' : ''}`, 'ok');
  } catch (err) {
    toast(err.message || 'Could not export.', 'err');
  }
}
