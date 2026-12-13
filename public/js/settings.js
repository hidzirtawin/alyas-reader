/* Settings: appearance, reading comfort, narration, data. */

const BUILD = document.querySelector('meta[name="app-build"]')?.content || '1.0';

import { db } from './db.js';
import { clearNarrationCache, narrationCacheStats } from './audiocache.js';
import {
  getPrefs, savePrefs, setReaderPrefs, setTtsPrefs, FONTS, THEMES, DEFAULT_READER, DYSLEXIA_READER, normalizeEq,
} from './prefs.js';
import {
  previewSpeech, stopPreview, describeVoice,
  getPiperVoices, loadPiperCatalog, piperVoiceById, piperSpeakerName,
  LIBRIVOX_VOICE_ID, LIBRIVOX_STUDIO_VOICE_ID, extractDialogueSpeakers,
  constrainedDevice, onPiperProgress, piperProgressLabel,
  listCachedVoices, deleteCachedVoice, clearCachedVoices,
  importCustomVoice, removeCustomVoice,
} from './tts.js';
import {
  modal, toast, confirmDialog,
} from './ui.js';
import {
  $, esc, icon, clamp, formatBytes, downloadBlob,
} from './util.js';
import { getSleepTimer, startSleepTimer, cancelSleepTimer, formatSleepRemaining } from './sleep.js';
import { t, uiLanguage, applyI18n } from './i18n.js';
import { openLibrivox, stopLibrivox } from './librivox.js';

export function renderSettings(app) {
  const view = $('#view');
  if (!view) return;
  const prefs = getPrefs();
  const r = prefs.reader;
  const tts = prefs.tts;
  const counts = app.counts || { books: app.books.length, bookmarks: 0, highlights: 0 };
  const storage = app.storage || { used: 0, quota: 0 };
  const usedPct = storage.quota ? clamp((storage.used / storage.quota) * 100, 0.5, 100) : 0;
  const voiceName = describeVoice();
  const voiceSub = tts.enabled
    ? 'Piper · free · offline neural voice'
    : 'Text only · no narration';

  view.innerHTML = `
    <div class="page-head">
      <div>
        <h2>Make Alya’s Reader yours</h2>
        <p>Small choices that make a long read feel effortless. Everything is saved automatically.</p>
      </div>
    </div>
    <div class="settings-grid">
      <div class="settings-col">

        <section class="panel set-card">
          <h3>${icon('type')} ${t('settings.language', 'Language')}</h3>
          <p class="set-desc">${t('settings.languageSub', 'Applies to the main screens. Book text and voices keep their own languages.')}</p>
          <div class="set-body">
            <div class="set-row">
              <span class="set-label">Interface</span>
              <select class="select" id="setUiLanguage" aria-label="Interface language" style="width:190px">
                ${[['en', 'English'], ['ms', 'Bahasa Melayu'], ['zh', '简体中文'], ['ta', 'தமிழ்']].map(([value, label]) => `<option value="${value}"${uiLanguage() === value ? ' selected' : ''}>${label}</option>`).join('')}
              </select>
            </div>
          </div>
        </section>

        <section class="panel set-card">
          <h3>Appearance</h3>
          <p class="set-desc">The mood of the page — and the shape of the words.</p>
          <div class="set-body">
            <div>
              <div class="field-label" style="margin-bottom:9px">Theme</div>
              <div class="theme-options">
                ${THEMES.map(t => `
                  <button class="theme-card${prefs.theme === t.id ? ' is-active' : ''}" data-set-theme="${t.id}" aria-pressed="${prefs.theme === t.id}">
                    <span class="swatch ${t.sw}"></span>
                    <span>${t.name}</span>
                    <span class="tp-check" aria-hidden="true">${icon('check')}</span>
                  </button>`).join('')}
              </div>
            </div>
            <div>
              <div class="field-label" style="margin-bottom:9px">Typeface</div>
              <div class="font-picker">
                <span class="font-aa" style="font-family:${(FONTS.find(f => f.id === r.font) || FONTS[0]).stack}">Aa</span>
                <select class="select" id="setFont" aria-label="Typeface">
                  ${FONTS.map(f => `<option value="${f.id}"${r.font === f.id ? ' selected' : ''}>${esc(f.name)} — ${esc(f.note)}</option>`).join('')}
                </select>
              </div>
            </div>
            <div>
              <div class="set-row"><span class="set-label">Text size</span><output id="sizeOut">${r.size} px</output></div>
              <input class="range" id="setSize" type="range" min="14" max="28" step="1" value="${r.size}" aria-label="Text size">
            </div>
            <div class="sample-card" aria-hidden="true">
              <div class="sample-cap"><span>Preview</span><span id="sampleMeta">${fontName(r.font)} · ${r.size}px</span></div>
              <p>There is a particular quiet that arrives when a story takes hold — the room recedes, and the page becomes the whole world.</p>
              <p>Alya’s Reader keeps that quiet. Set the type, soften the light, and stay a while.</p>
            </div>
          </div>
        </section>

        <section class="panel set-card">
          <h3>Voice &amp; narration</h3>
          <p class="set-desc">Listen with a free offline audiobook-style voice, or read silently.</p>
          <div class="set-body">
            <div class="set-row">
              <div>
                <div class="set-label">Read aloud</div>
                <div class="set-sub">${tts.enabled ? 'Narration controls appear in the reader.' : 'Silent reading — the reader stays text-only.'}</div>
              </div>
              <label class="switch">
                <input type="checkbox" id="setNarration" ${tts.enabled ? 'checked' : ''}>
                <span class="track"></span>
              </label>
            </div>
            <div class="voice-summary">
              <div class="vico">${icon(tts.enabled ? 'headphones' : 'eye-off')}</div>
              <div class="vtxt"><strong>${esc(voiceName)}</strong><span>${esc(voiceSub)}</span></div>
              <button class="btn btn-sm" data-open-voice>Configure</button>
            </div>
            <div id="voiceDetails"${tts.enabled ? '' : ' style="display:none"'} >
              <div class="set-row" style="margin-bottom:6px"><span class="set-label">Default speed</span><output id="ttsSpeedOut">${tts.rate.toFixed(2)}×</output></div>
              <input class="range" id="setTtsSpeed" type="range" min="0.5" max="2" step="0.05" value="${tts.rate}" aria-label="Default narration speed">
              <div class="set-row" style="margin-top:12px;margin-bottom:6px"><span class="set-label">Pause between sentences</span><output id="ttsPauseOut">${tts.sentencePause.toFixed(2)}s</output></div>
              <input class="range" id="setTtsPause" type="range" min="0" max="1" step="0.05" value="${tts.sentencePause}" aria-label="Pause between sentences">
              <label class="switch" style="margin-top:10px">
                <input type="checkbox" id="setHighlight" ${tts.highlight ? 'checked' : ''}>
                <span class="track"></span><span class="switch-label">Highlight the sentence being read</span>
              </label>
              <label class="switch" style="margin-top:10px">
                <input type="checkbox" id="setAutoLanguage" ${tts.autoLanguageVoice !== false ? 'checked' : ''}>
                <span class="track"></span><span class="switch-label">Use a matching voice for non-English books</span>
              </label>
              <div class="divider"></div>
              <div class="set-label">Pronunciation fixes</div>
              <div class="set-sub" style="margin-bottom:4px">Respell names the voice gets wrong, e.g. Alya → AH-lee-ah. Applies to Piper and system voices.</div>
              <div id="pronList">
                ${(tts.pronunciations || []).map(entry => pronRowHtml(entry)).join('')}
              </div>
              <button type="button" class="btn btn-sm" id="addPronunciation" style="margin-top:10px">${icon('plus')} Add a word</button>
              <div style="margin-top:14px"><button class="btn btn-sm" data-preview-voice>${icon('loudhailer')} Hear a sample</button></div>
            </div>
            <p class="hint"><strong>Piper</strong> voices are free and run entirely in this browser. The first use downloads an open voice model (20–115 MB) from Hugging Face, then works offline. No accounts or API keys.</p>
          </div>
        </section>
      </div>

      <div class="settings-col">
        <section class="panel set-card">
          <h3>Reading comfort</h3>
          <p class="set-desc">Fine-tune the rhythm of the page.</p>
          <div class="set-body">
            <div class="dyslexia-card">
              <div class="dc-copy">
                <strong>Dyslexia-friendly reading</strong>
                <span>OpenDyslexic, roomy lines, wider spacing and left-aligned text.</span>
              </div>
              <button class="btn btn-sm" id="dyslexiaPreset">Apply</button>
            </div>
            <div>
              <div class="set-row"><span class="set-label">Line height</span><output id="lhOut">${r.lineHeight.toFixed(2)}</output></div>
              <input class="range" id="setLineHeight" type="range" min="1.3" max="2.1" step="0.02" value="${r.lineHeight}" aria-label="Line height">
            </div>
            <div>
              <div class="set-row"><span class="set-label">Text width</span><output id="measureOut">${r.measure} px</output></div>
              <input class="range" id="setMeasure" type="range" min="480" max="900" step="20" value="${r.measure}" aria-label="Text width">
            </div>
            <div>
              <div class="set-row"><span class="set-label">Paragraph spacing</span><output id="paraOut">${r.para.toFixed(2)} em</output></div>
              <input class="range" id="setPara" type="range" min="0.4" max="1.6" step="0.05" value="${r.para}" aria-label="Paragraph spacing">
            </div>
            <div>
              <div class="set-row"><span class="set-label">Letter spacing</span><output id="letterOut">${(r.letterSpacing || 0).toFixed(3)} em</output></div>
              <input class="range" id="setLetter" type="range" min="0" max="0.12" step="0.005" value="${r.letterSpacing || 0}" aria-label="Letter spacing">
            </div>
            <div>
              <div class="set-row"><span class="set-label">Word spacing</span><output id="wordOut">${(r.wordSpacing || 0).toFixed(2)} em</output></div>
              <input class="range" id="setWord" type="range" min="0" max="0.5" step="0.01" value="${r.wordSpacing || 0}" aria-label="Word spacing">
            </div>
            <div class="divider"></div>
            <div class="set-row" style="margin-bottom:8px">
              <div>
                <div class="set-label">Sleep timer</div>
                <div class="set-sub" id="sleepSub">${(() => { const t = getSleepTimer(); return t ? `Stops in ${formatSleepRemaining(t.remainingMs)} · screen dims` : 'Stop narration after a set time and dim the screen.'; })()}</div>
              </div>
              <select class="select" id="setSleep" aria-label="Sleep timer" style="width:118px">
                <option value="off"${!getSleepTimer() ? ' selected' : ''}>Off</option>
                ${[5, 10, 15, 20, 30, 45, 60, 90].map(m => `<option value="${m}"${getSleepTimer()?.minutes === m ? ' selected' : ''}>${m} minutes</option>`).join('')}
              </select>
            </div>
            <label class="switch">
              <input type="checkbox" id="setJustify" ${r.justify ? 'checked' : ''}>
              <span class="track"></span><span class="switch-label">Justify text</span>
            </label>
            <label class="switch" style="margin-top:10px">
              <input type="checkbox" id="setContinuous" ${r.continuous ? 'checked' : ''}>
              <span class="track"></span><span class="switch-label">Continuous chapter scroll</span>
            </label>
            <p class="hint" style="margin-top:6px">Flow chapters into one long page instead of opening them one at a time.</p>
            <label class="switch">
              <input type="checkbox" id="setHyphens" ${r.hyphens ? 'checked' : ''}>
              <span class="track"></span><span class="switch-label">Hyphenate long lines</span>
            </label>
            <div class="divider"></div>
            <button class="btn btn-sm" id="resetReader">${icon('reset')} Reset reading appearance</button>
          </div>
        </section>

        <section class="panel set-card">
          <h3>Your data</h3>
          <p class="set-desc">Local, private, and yours to keep.</p>
          <div class="set-body">
            <div class="storage-card">
              <div class="storage-ring">
                <svg viewBox="0 0 64 64" aria-hidden="true">
                  <circle class="bg" cx="32" cy="32" r="26"></circle>
                  <circle class="fg" cx="32" cy="32" r="26" stroke-dasharray="163.36" stroke-dashoffset="${163.36 * (1 - usedPct / 100)}"></circle>
                </svg>
                <span>${formatBytes(storage.used)}</span>
              </div>
              <div>
                <div class="set-label">${storage.quota ? `${Math.round(usedPct)}% of available browser storage` : 'Local browser storage'}</div>
                <div class="set-sub">${counts.books} ${counts.books === 1 ? 'book' : 'books'} · ${counts.bookmarks} bookmarks · ${counts.highlights} highlights</div>
              </div>
            </div>
            <div class="callout" style="display:flex;gap:9px;padding:10px 12px;border-radius:9px;background:var(--surface-2);font-size:11px;line-height:1.5;color:var(--ink-2)">
              ${icon('shield')}
              <span>Alya’s Reader keeps files and narration clips in this browser. Only an outside tool you open yourself, such as Voice-Generator, receives a book or its text.</span>
            </div>
            <div class="set-row" style="margin-top:12px">
              <div>
                <div class="set-label">Downloaded voices</div>
                <div class="set-sub" id="voiceStoreSub">Checking…</div>
              </div>
              <button class="btn btn-sm" id="manageVoices">Manage</button>
            </div>
            <div class="set-row" style="margin-top:12px">
              <div>
                <div class="set-label">Narration cache</div>
                <div class="set-sub" id="narrationCacheSub">Checking…</div>
              </div>
              <button class="btn btn-sm" id="clearNarrationCache">Clear</button>
            </div>
            <div class="divider"></div>
            <div class="set-label">Storage breakdown</div>
            <div id="storageBreakdown" class="storage-breakdown">Checking…</div>
            <div class="set-row" style="margin-top:10px">
              <div>
                <div class="set-label">Keep data when storage is tight</div>
                <div class="set-sub" id="persistSub">Checking…</div>
              </div>
              <button class="btn btn-sm" id="requestPersist">Keep mine</button>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
              <button class="btn btn-sm btn-primary" id="backupLibrary">${icon('download')} Backup library</button>
              <button class="btn btn-sm" id="restoreLibrary">${icon('upload')} Restore backup</button>
              <input type="file" id="restoreBackup" accept=".zip,application/zip" hidden>
            </div>
            <p class="hint" id="lastBackupSub">${prefs.lastBackupAt ? `Last backup ${new Date(prefs.lastBackupAt).toLocaleDateString()}.` : 'No backup yet — backups include books, marks, voice and pronunciation settings, and listening progress.'}</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
              <button class="btn btn-sm" id="exportData">${icon('download')} Export notes only</button>
            </div>
            <div class="divider"></div>
            <button class="btn btn-sm btn-danger" id="clearLibrary">${icon('trash')} Delete all books &amp; marks</button>
          </div>
        </section>

        <section class="panel set-card">
          <h3>About Alya’s Reader</h3>
          <p class="set-desc">A calm, local-first reading room.</p>
          <div class="set-body">
            <div class="set-row">
              <div><div class="set-label">Keyboard shortcuts</div><div class="set-sub">Move through a book without leaving the page.</div></div>
              <button class="btn btn-sm" id="showShortcuts">${icon('keyboard')} View</button>
            </div>
            <div class="divider"></div>
            <p class="hint" style="line-height:1.65">EPUB rendering, PDF.js, Mammoth and JSZip run entirely on your device. Natural narration uses <strong>Piper</strong> (MIT, from rhasspy/piper) running locally in your browser. No accounts or API keys.</p>
            <p class="hint">Alya’s Reader · build ${BUILD}</p>
          </div>
        </section>
      </div>
    </div>
  `;

  view.onclick = e => onSettingsClick(app, e);
  view.oninput = e => onSettingsInput(app, e);
  view.onchange = e => onSettingsChange(app, e);
  refreshVoiceStore();
  refreshNarrationCache();
  refreshStorageBreakdown(app);
}

async function refreshStorageBreakdown(app) {
  const box = $('#storageBreakdown');
  if (!box) return;
  const row = (label, detail) => `<div class="storage-row"><span>${esc(label)}</span><span class="storage-amt">${esc(detail)}</span></div>`;
  try {
    const [voices, narration, estimate, lvRecords] = await Promise.all([
      listCachedVoices().catch(() => []),
      narrationCacheStats().catch(() => ({ clips: 0, bytes: 0 })),
      db.estimate().catch(() => ({ used: 0, quota: 0 })),
      db.listAllLibrivoxAudio().catch(() => []),
    ]);
    if (!box.isConnected) return;
    const bookBytes = (app.books || []).reduce((sum, book) => sum + (book.size || 0), 0);
    const voiceBytes = (voices || []).reduce((sum, voice) => sum + (voice.size || 0), 0);
    const byItem = new Map();
    for (const rec of lvRecords || []) {
      const group = byItem.get(rec.itemId) || { title: rec.title || rec.itemId, count: 0, bytes: 0 };
      group.count++;
      group.bytes += rec.size || rec.blob?.size || 0;
      byItem.set(rec.itemId, group);
    }
    const lvBytes = [...byItem.values()].reduce((sum, group) => sum + group.bytes, 0);
    const pct = estimate.quota ? Math.round((estimate.used / estimate.quota) * 100) : 0;
    const warn = estimate.quota && pct >= 85
      ? `<p class="storage-warn">${icon('info')} Storage is ${pct}% full. Removing downloads or old voices helps imports and narration keep working.</p>`
      : '';
    box.innerHTML = `
      ${row('Books & files', `${app.books.length} · ${formatBytes(bookBytes)}`)}
      ${row('Downloaded voices', voices.length ? `${voices.length} · ${formatBytes(voiceBytes)}` : 'None')}
      ${row('Narration cache', narration.clips ? `${narration.clips} clips · ${formatBytes(narration.bytes)}` : 'Empty')}
      ${row('LibriVox downloads', byItem.size ? `${[...byItem.values()].reduce((s, g) => s + g.count, 0)} sections · ${formatBytes(lvBytes)}` : 'None')}
      ${[...byItem.entries()].map(([itemId, group]) => `
        <div class="storage-row storage-row-sub">
          <span>${esc(group.title)} <em>${group.count} sec · ${formatBytes(group.bytes)}</em></span>
          <button type="button" class="btn btn-sm" data-storage-lv="${esc(itemId)}">Remove</button>
        </div>`).join('')}
      ${row('Browser storage used', estimate.quota ? `${formatBytes(estimate.used)} of ${formatBytes(estimate.quota)} (${pct}%)` : formatBytes(estimate.used))}
      ${warn}`;
    const persistSub = $('#persistSub');
    if (persistSub) {
      const persisted = await navigator.storage?.persisted?.().catch(() => false);
      if (persistSub.isConnected) {
        persistSub.textContent = persisted
          ? 'This browser is keeping your data protected from automatic clearing.'
          : 'Not yet granted — ask the browser to protect local books and downloads.';
      }
    }
  } catch {
    if (box.isConnected) box.innerHTML = '<p class="hint">Could not read storage details.</p>';
  }
}

function refreshNarrationCache() {
  const sub = $('#narrationCacheSub');
  if (!sub) return;
  narrationCacheStats().then(stats => {
    if (!sub.isConnected) return;
    sub.textContent = stats.clips
      ? `${stats.clips} clip${stats.clips === 1 ? '' : 's'} · ${formatBytes(stats.bytes)} · replays start instantly`
      : 'Empty · generated sentences are kept here for instant replay';
  }).catch(() => { sub.textContent = 'Unavailable'; });
}

function refreshVoiceStore() {
  const sub = $('#voiceStoreSub');
  if (!sub) return;
  listCachedVoices().then(list => {
    if (!sub.isConnected) return;
    const bytes = list.reduce((sum, v) => sum + v.size, 0);
    sub.textContent = list.length
      ? `${list.length} model${list.length === 1 ? '' : 's'} · ${formatBytes(bytes)}`
      : 'None downloaded yet';
  }).catch(() => { sub.textContent = 'Could not read voice storage'; });
}

async function openVoiceManager(app) {
  const body = document.createElement('div');
  body.innerHTML = '<div class="voice-none">Reading downloaded voices…</div>';
  const foot = document.createElement('div');
  const m = modal({
    eyebrow: 'Storage',
    title: 'Downloaded voices',
    body,
    foot,
    onClose: () => renderSettings(app),
  });

  const render = async () => {
    const list = await listCachedVoices();
    if (!list.length) {
      body.innerHTML = '<div class="voice-none">No voice models are stored yet. A model downloads the first time you use that voice.</div>';
      foot.innerHTML = '';
      return;
    }
    const bytes = list.reduce((sum, v) => sum + v.size, 0);
    body.innerHTML = `<p class="hint" style="margin-bottom:10px">${list.length} model${list.length === 1 ? '' : 's'} · ${formatBytes(bytes)}. Removing one frees space; it downloads again if you use it.</p>
      <div class="voice-list">${list.map(v => `
        <div class="voice-opt" style="cursor:default">
          <span class="vname">${esc(v.name)}</span>
          <span class="vlang">${esc(v.lang || v.country || 'Voice')} · ${formatBytes(v.size)}</span>
          <button class="icon-btn" data-delete-voice="${esc(v.key)}" aria-label="Remove ${esc(v.name)}" title="Remove download">${icon('trash')}</button>
        </div>`).join('')}</div>`;
    body.querySelectorAll('[data-delete-voice]').forEach(btn => {
      btn.addEventListener('click', async () => {
        await deleteCachedVoice(btn.dataset.deleteVoice);
        render();
      });
    });
    foot.innerHTML = `<button class="btn btn-sm btn-danger" data-clear-voices>${icon('trash')} Clear all voice downloads</button>`;
    foot.querySelector('[data-clear-voices]')?.addEventListener('click', async () => {
      const ok = await confirmDialog({
        title: 'Clear all voice downloads?',
        message: 'Frees the space used by voice models. Voices download again the next time you use them.',
        confirmLabel: 'Clear downloads',
      });
      if (!ok) return;
      await clearCachedVoices();
      render();
    });
  };
  render();
  return m;
}

function fontName(id) {
  return FONTS.find(f => f.id === id)?.name || 'Literata';
}

function onSettingsClick(app, e) {
  const theme = e.target.closest('[data-set-theme]');
  if (theme) { savePrefs({ theme: theme.dataset.setTheme }); renderSettings(app); return; }

  if (e.target.closest('[data-open-voice]')) {
    openVoiceModal({ onSaved: () => renderSettings(app) });
    return;
  }
  if (e.target.closest('[data-preview-voice]')) {
    const btn = e.target.closest('[data-preview-voice]');
    btn.disabled = true;
    const old = btn.innerHTML;
    btn.innerHTML = `<span class="busy-dot"></span> Playing…`;
    window.lumen?.pauseTTS?.();
    stopLibrivox();
    const stopProgress = onPiperProgress(p => {
      if (['downloading', 'checking', 'preparing', 'generating'].includes(p.phase)) {
        btn.innerHTML = `<span class="busy-dot"></span> ${piperProgressLabel(p)}`;
      }
    });
    previewSpeech(getPrefs().tts)
      .catch(err => toast(err.message || 'Could not play the sample.', 'err'))
      .finally(() => { stopProgress(); btn.disabled = false; btn.innerHTML = old; });
    return;
  }
  if (e.target.closest('#addPronunciation')) {
    const list = $('#pronList');
    if (list) {
      list.insertAdjacentHTML('beforeend', pronRowHtml({}));
      list.querySelector('.pron-row:last-child .pron-from')?.focus();
    }
    return;
  }
  const pronRemove = e.target.closest('[data-pron-remove]');
  if (pronRemove) {
    pronRemove.closest('.pron-row')?.remove();
    savePronunciationsFromDom();
    return;
  }
  if (e.target.closest('#dyslexiaPreset')) {
    setReaderPrefs(DYSLEXIA_READER);
    renderSettings(app);
    toast('Dyslexia-friendly reading on', 'ok');
    return;
  }
  if (e.target.closest('#resetReader')) {
    setReaderPrefs({ ...DEFAULT_READER });
    savePrefs({ theme: 'paper' });
    renderSettings(app);
    toast('Reading appearance reset', 'ok');
    return;
  }
  if (e.target.closest('#clearNarrationCache')) {
    clearNarrationCache().then(() => {
      refreshNarrationCache();
      refreshStorageBreakdown(app);
      toast('Narration cache cleared', 'ok');
    }).catch(() => toast('Could not clear the narration cache.', 'err'));
    return;
  }
  const storageLv = e.target.closest('[data-storage-lv]');
  if (storageLv) {
    const itemId = storageLv.dataset.storageLv;
    db.listLibrivoxAudio(itemId).then(async records => {
      for (const rec of records || []) await db.deleteLibrivoxAudio(rec.id).catch(() => {});
      refreshStorageBreakdown(app);
      toast('Offline downloads removed', 'ok');
    }).catch(() => toast('Could not remove those downloads.', 'err'));
    return;
  }
  if (e.target.closest('#requestPersist')) {
    navigator.storage?.persist?.().then(granted => {
      toast(granted ? 'This browser will protect your local data.' : 'Storage protection was not granted by the browser.', granted ? 'ok' : 'info');
      refreshStorageBreakdown(app);
    }).catch(() => toast('Storage protection is unavailable here.', 'info'));
    return;
  }
  if (e.target.closest('#showShortcuts')) { app.showShortcuts?.(); return; }
  if (e.target.closest('#manageVoices')) { openVoiceManager(app); return; }
  if (e.target.closest('#backupLibrary')) { backupLibrary(app); return; }
  if (e.target.closest('#restoreLibrary')) { $('#restoreBackup')?.click(); return; }
  if (e.target.closest('#exportData')) { exportData(app); return; }
  if (e.target.closest('#clearLibrary')) {
    confirmDialog({
      title: 'Delete all books and marks?',
      message: 'Every uploaded file, reading position, bookmark and highlight will be erased from this browser. Your settings are kept.',
      confirmLabel: 'Delete everything',
    }).then(async ok => {
      if (!ok) return;
      await clearNarrationCache();
      await db.clearAll();
      app.bookmarks = [];
      app.highlights = [];
      app.progress.clear();
      await app.reload();
      toast('Library cleared', 'ok');
    });
  }
}

function onSettingsInput(app, e) {
  const id = e.target.id;
  if (!id) return;
  if (id === 'setSize') {
    const v = Number(e.target.value);
    setReaderPrefs({ size: v });
    $('#sizeOut').textContent = `${v} px`;
    $('#sampleMeta').textContent = `${fontName(getPrefs().reader.font)} · ${v}px`;
    return;
  }
  if (id === 'setLineHeight') {
    const v = Number(e.target.value);
    setReaderPrefs({ lineHeight: v });
    $('#lhOut').textContent = v.toFixed(2);
    return;
  }
  if (id === 'setMeasure') {
    const v = Number(e.target.value);
    setReaderPrefs({ measure: v });
    $('#measureOut').textContent = `${v} px`;
    return;
  }
  if (id === 'setPara') {
    const v = Number(e.target.value);
    setReaderPrefs({ para: v });
    $('#paraOut').textContent = `${v.toFixed(2)} em`;
    return;
  }
  if (id === 'setLetter') {
    const v = Number(e.target.value);
    setReaderPrefs({ letterSpacing: v });
    $('#letterOut').textContent = `${v.toFixed(3)} em`;
    return;
  }
  if (id === 'setWord') {
    const v = Number(e.target.value);
    setReaderPrefs({ wordSpacing: v });
    $('#wordOut').textContent = `${v.toFixed(2)} em`;
    return;
  }
  if (id === 'setTtsSpeed') {
    const v = Number(e.target.value);
    savePrefs({ tts: { rate: v } }, { silent: true });
    $('#ttsSpeedOut').textContent = `${v.toFixed(2)}×`;
    return;
  }
  if (id === 'setTtsPause') {
    const v = Number(e.target.value);
    savePrefs({ tts: { sentencePause: v } }, { silent: true });
    $('#ttsPauseOut').textContent = `${v.toFixed(2)}s`;
  }
}

function pronRowHtml(entry = {}) {
  return `<div class="pron-row">
    <input class="input pron-from" value="${esc(entry.from || '')}" placeholder="Word as written" aria-label="Word as written" autocomplete="off">
    <span aria-hidden="true">→</span>
    <input class="input pron-to" value="${esc(entry.to || '')}" placeholder="How it should sound" aria-label="How it should sound" autocomplete="off">
    <button type="button" class="icon-btn" data-pron-remove aria-label="Remove pronunciation">${icon('x')}</button>
  </div>`;
}

function savePronunciationsFromDom() {
  const list = [...document.querySelectorAll('#pronList .pron-row')].map(row => ({
    from: row.querySelector('.pron-from')?.value.trim() || '',
    to: row.querySelector('.pron-to')?.value.trim() || '',
  })).filter(entry => entry.from || entry.to);
  setTtsPrefs({ pronunciations: list });
}

function onSettingsChange(app, e) {
  if (e.target.classList?.contains('pron-from') || e.target.classList?.contains('pron-to')) {
    savePronunciationsFromDom();
    return;
  }
  const id = e.target.id;
  if (!id) return;
  if (id === 'setUiLanguage') {
    savePrefs({ uiLanguage: e.target.value }, { silent: true });
    applyI18n();
    renderSettings(app);
    app.renderCurrent?.();
    toast('Language updated', 'ok');
    return;
  }
  if (id === 'setNarration') {
    savePrefs({ tts: { enabled: e.target.checked } });
    renderSettings(app);
    toast(e.target.checked ? 'Narration on' : 'Silent reading on', 'ok');
    return;
  }
  if (id === 'setSleep') {
    const value = e.target.value;
    if (value === 'off') {
      cancelSleepTimer();
      const sub = $('#sleepSub');
      if (sub) sub.textContent = 'Stop narration after a set time and dim the screen.';
      toast('Sleep timer cancelled', 'ok');
    } else {
      const minutes = Number(value);
      startSleepTimer(minutes);
      const sub = $('#sleepSub');
      const t = getSleepTimer();
      if (sub && t) sub.textContent = `Stops in ${formatSleepRemaining(t.remainingMs)} · screen dims`;
      toast(`Sleep timer set for ${minutes} minutes`, 'ok');
    }
    return;
  }
  if (id === 'setFont') { setReaderPrefs({ font: e.target.value }); renderSettings(app); return; }
  if (id === 'restoreBackup') {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) restoreLibrary(app, file);
    return;
  }
  if (id === 'setContinuous') { setReaderPrefs({ continuous: e.target.checked }); toast(e.target.checked ? 'Continuous layout on — reopen the book to apply.' : 'Continuous layout off — reopen the book to apply.', 'info'); return; }
  if (id === 'setJustify') { setReaderPrefs({ justify: e.target.checked }); return; }
  if (id === 'setHyphens') { setReaderPrefs({ hyphens: e.target.checked }); return; }
  if (id === 'setAutoLanguage') { savePrefs({ tts: { autoLanguageVoice: e.target.checked } }, { silent: true }); return; }
  if (id === 'setHighlight') { savePrefs({ tts: { highlight: e.target.checked } }, { silent: true }); return; }
}

function readLocalJson(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '{}');
    return value && typeof value === 'object' ? value : {};
  } catch {
    return {};
  }
}

/* ── Export ───────────────────────────────────────────────────────── */
export async function backupLibrary(app, bookIds = null) {
  if (!window.JSZip) { toast('The backup library did not load. Reload and try again.', 'err'); return; }
  const m = modal({
    eyebrow: 'Backup',
    title: 'Backing up your library',
    body: '<div class="backup-status"><div class="backup-pct" id="backupPct">0%</div><p>Packing books, covers, positions, bookmarks and notes into one file.</p></div>',
    dismissible: false,
  });
  const pct = m.bodyEl.querySelector('#backupPct');
  try {
    const zip = new window.JSZip();
    const selected = bookIds ? new Set(bookIds) : null;
    const books = app.books.filter(b => !selected || selected.has(b.id)).map(b => ({ ...b }));
    zip.file('manifest.json', JSON.stringify({
      app: 'Alya’s Reader',
      version: 2,
      exportedAt: new Date().toISOString(),
      books,
      progress: [...app.progress.values()].filter(rec => !selected || selected.has(rec.bookId)),
      bookmarks: (app.bookmarks || []).filter(rec => !selected || selected.has(rec.bookId)),
      highlights: (app.highlights || []).filter(rec => !selected || selected.has(rec.bookId)),
      settings: { theme: getPrefs().theme, reader: getPrefs().reader, tts: getPrefs().tts },
      librivox: {
        progress: readLocalJson('alya.librivox.v1'),
        last: readLocalJson('alya.librivox.last.v1'),
      },
      insights: readLocalJson('alya.insights.v1'),
    }, null, 2));
    const folder = zip.folder('files');
    for (let i = 0; i < books.length; i++) {
      const blob = await db.getBlob(books[i].id).catch(() => null);
      if (blob) folder.file(books[i].id, blob);
      if (pct) pct.textContent = `${Math.round(((i + 1) / Math.max(1, books.length)) * 35)}%`;
    }
    const out = await zip.generateAsync({ type: 'blob', compression: 'STORE' }, meta => {
      if (pct) pct.textContent = `${Math.round(meta.percent)}%`;
    });
    m.close();
    downloadBlob(out, `alyas-reader-backup-${new Date().toISOString().slice(0, 10)}.zip`);
    savePrefs({ lastBackupAt: Date.now() }, { silent: true });
    toast('Library backup downloaded', 'ok');
  } catch (err) {
    m.close();
    toast(err.message || 'Could not create the backup.', 'err');
  }
}

async function restoreLibrary(app, file) {
  if (!window.JSZip) { toast('The restore library did not load. Reload and try again.', 'err'); return; }
  let zip;
  try { zip = await window.JSZip.loadAsync(file); }
  catch { toast('That file is not a valid backup.', 'err'); return; }
  const manifestFile = zip.file('manifest.json');
  if (!manifestFile) { toast('That backup is missing its manifest.', 'err'); return; }
  let manifest;
  try { manifest = JSON.parse(await manifestFile.async('string')); }
  catch { toast('The backup manifest is damaged.', 'err'); return; }
  if (manifest.app !== 'Alya’s Reader') { toast('That is not an Alya’s Reader backup.', 'err'); return; }
  const incoming = Array.isArray(manifest.books) ? manifest.books : [];
  if (!incoming.length) { toast('This backup contains no books.', 'info'); return; }
  const ok = await confirmDialog({
    title: 'Restore this backup?',
    message: `This will add ${incoming.length} book${incoming.length === 1 ? '' : 's'} and their marks. Books already in your library are skipped.`,
    confirmLabel: 'Restore backup',
  });
  if (!ok) return;

  const m = modal({
    eyebrow: 'Restore',
    title: 'Restoring your library',
    body: '<div class="backup-status"><div class="backup-pct" id="restorePct">0%</div><p>Adding books, positions and marks.</p></div>',
    dismissible: false,
  });
  const pct = m.bodyEl.querySelector('#restorePct');
  const existing = new Set(app.books.map(b => b.id));
  const available = new Set(existing);
  let added = 0;
  let skipped = 0;
  try {
    for (let i = 0; i < incoming.length; i++) {
      const book = incoming[i];
      if (existing.has(book.id)) { skipped++; available.add(book.id); }
      else {
        const entry = zip.file(`files/${book.id}`);
        if (!entry) { skipped++; continue; }
        const blob = await entry.async('blob');
        await db.putBook(book);
        await db.addFile(book.id, blob, book.fileName || `${book.title}.${book.format}`, blob.type || book.mime || 'application/octet-stream');
        available.add(book.id);
        added++;
      }
      if (pct) pct.textContent = `${Math.round(((i + 1) / Math.max(1, incoming.length)) * 80)}%`;
    }
    for (const rec of manifest.progress || []) if (available.has(rec.bookId)) await db.putProgress(rec);
    for (const rec of manifest.bookmarks || []) if (available.has(rec.bookId)) await db.putBookmark(rec);
    for (const rec of manifest.highlights || []) if (available.has(rec.bookId)) await db.putHighlight(rec);
    const backupTts = manifest.settings?.tts || manifest.tts;
    if (backupTts && typeof backupTts === 'object') {
      try { setTtsPrefs(backupTts); } catch {}
    }
    const mergeLocal = (key, incoming) => {
      if (!incoming || typeof incoming !== 'object') return;
      try {
        const current = JSON.parse(localStorage.getItem(key) || '{}');
        localStorage.setItem(key, JSON.stringify({ ...current, ...incoming }));
      } catch {}
    };
    mergeLocal('alya.librivox.v1', manifest.librivox?.progress);
    mergeLocal('alya.librivox.last.v1', manifest.librivox?.last);
    mergeLocal('alya.insights.v1', manifest.insights);
    if (pct) pct.textContent = '100%';
    m.close();
    await app.reload();
    renderSettings(app);
    toast(`Restored ${added} book${added === 1 ? '' : 's'}${skipped ? ` · ${skipped} skipped` : ''}`, 'ok');
  } catch (err) {
    m.close();
    toast(err.message || 'The backup could not be restored.', 'err');
  }
}

function exportData(app) {
  try {
    const prefs = getPrefs();
    const safeTts = { ...prefs.tts };
    const payload = {
      app: 'Alya’s Reader',
      version: 1,
      exportedAt: new Date().toISOString(),
      note: 'This backup contains metadata, reading positions, bookmarks and notes. Original book files are not included.',
      books: app.books.map(b => ({
        id: b.id, title: b.title, author: b.author, format: b.format,
        fileName: b.fileName, size: b.size, addedAt: b.addedAt, lastOpenedAt: b.lastOpenedAt,
        collections: b.collections || [],
      })),
      progress: [...app.progress.values()],
      bookmarks: app.bookmarks,
      highlights: app.highlights,
      settings: { theme: prefs.theme, reader: prefs.reader, tts: safeTts },
    };
    downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }), `alyas-reader-notes-${new Date().toISOString().slice(0, 10)}.json`);
    toast('Notes and data exported', 'ok');
  } catch (err) {
    toast(err.message || 'Could not export.', 'err');
  }
}

/* ═══════════════════════════════════════════════════════════════════
   Voice picker
   ═══════════════════════════════════════════════════════════════════ */

/* Build a cast from an open book's dialogue tags: each detected speaker gets a
   distinct LibriTTS speaker. Returns the number of characters assigned. */
export function autoCastCharacters(reader) {
  if (!reader) return 0;
  const entries = reader.bookTimeline?.entries || [];
  if (!entries.length) return 0;
  const tts = getPrefs().tts;
  const voice = piperVoiceById(tts.piperVoice);
  if (!voice || voice.num_speakers <= 1) return 0;
  const names = extractDialogueSpeakers(entries).slice(0, 12);
  if (!names.length) return 0;
  const speakers = Object.values(voice.speaker_id_map || {}).map(Number).sort((a, b) => a - b);
  const used = new Set([Number(tts.piperSpeaker) || 0, Number(tts.cast?.dialogueSpeaker) || 1]);
  let fallbackIndex = 0;
  const pick = () => {
    for (const id of speakers) if (!used.has(id)) { used.add(id); return id; }
    return speakers[fallbackIndex++ % Math.max(1, speakers.length)] ?? 0;
  };
  const characters = names.map(name => ({ name, speaker: pick() }));
  const currentDialogue = Number(tts.cast?.dialogueSpeaker);
  const dialogue = Number.isFinite(currentDialogue)
    ? currentDialogue
    : (speakers.find(id => id !== Number(tts.piperSpeaker)) ?? 1);
  setTtsPrefs({
    piperSpeaker: Number(tts.piperSpeaker) || 0,
    cast: {
      enabled: true,
      auto: tts.cast?.auto !== false,
      voiceId: voice.id,
      narratorSpeaker: Number(tts.piperSpeaker) || 0,
      dialogueSpeaker: dialogue,
      autoBookId: reader?.bookId || '',
      characters,
    },
  });
  return characters.length;
}

/* Auto-cast when Listen starts: if the book has tagged dialogue and no cast is
   set for it yet, switch to a multi-speaker LibriVox voice, give the narrator,
   dialogue and detected characters distinct speakers, and enable the cast. */
export function autoCastForBook(reader) {
  if (!reader || reader.mode !== 'reflow') return 0;
  const bookId = reader.bookId;
  const tts = getPrefs().tts;
  const cast = tts.cast || {};
  if (cast.auto === false) return 0;
  if (cast.autoBookId === bookId) return 0;
  const entries = reader.bookTimeline?.entries || [];
  const names = extractDialogueSpeakers(entries).slice(0, 12);
  if (!names.length) return 0;
  const current = piperVoiceById(tts.piperVoice);
  const voice = current?.num_speakers > 1 ? current : piperVoiceById(LIBRIVOX_VOICE_ID);
  if (!voice || voice.num_speakers <= 1) return 0;
  const speakers = Object.values(voice.speaker_id_map || {}).map(Number).sort((a, b) => a - b);
  const used = new Set();
  const pick = () => {
    for (const id of speakers) if (!used.has(id)) { used.add(id); return id; }
    return speakers[0] ?? 0;
  };
  const narrator = pick();
  const dialogue = pick();
  const characters = names.map(name => ({ name, speaker: pick() }));
  setTtsPrefs({
    piperVoice: voice.id,
    piperSpeaker: narrator,
    cast: {
      enabled: true,
      auto: true,
      voiceId: voice.id,
      narratorSpeaker: narrator,
      dialogueSpeaker: dialogue,
      characters,
      autoBookId: bookId,
    },
  });
  return characters.length;
}

/* ── Voice EQ editor (shared between narrator, dialogue and characters) ── */

const EQ_PRESETS = [
  { name: 'Neutral', eq: { pitch: 1, depth: 1, tone: 1, semitones: 0, bass: 0, mid: 0, treble: 0, preset: 'Neutral' } },
  { name: 'Deep',    eq: { pitch: 0.86, depth: 1.15, tone: 0.9,  semitones: -3, bass: 3,  mid: -1, treble: -2, preset: 'Deep' } },
  { name: 'Warm',    eq: { pitch: 1,    depth: 1.12, tone: 0.96, semitones: 1,  bass: 2,  mid: 0,  treble: -1, preset: 'Warm' } },
  { name: 'Bright',  eq: { pitch: 1.08, depth: 0.92, tone: 1.04, semitones: 2,  bass: -2, mid: 1,  treble: 3,  preset: 'Bright' } },
  { name: 'Crisp',   eq: { pitch: 1.14, depth: 0.84, tone: 1.1,  semitones: 3,  bass: -3, mid: 2,  treble: 4,  preset: 'Crisp' } },
];

const EQ_FIELDS = [
  { key: 'pitch', label: 'Pitch', sub: 'pace', min: 0.6, max: 1.8, step: 0.02, def: 1, fmt: v => v.toFixed(2) },
  { key: 'depth', label: 'Depth', sub: 'breath', min: 0.3, max: 1.6, step: 0.02, def: 1, fmt: v => v.toFixed(2) },
  { key: 'tone', label: 'Tone', sub: 'voicing', min: 0.3, max: 1.6, step: 0.02, def: 1, fmt: v => v.toFixed(2) },
  { key: 'semitones', label: 'Shift', sub: 'pitch', min: -8, max: 8, step: 0.5, def: 0, fmt: v => `${v > 0 ? '+' : ''}${v.toFixed(1)} st` },
  { key: 'bass', label: 'Bass', sub: 'low', min: -12, max: 12, step: 1, def: 0, fmt: v => `${v > 0 ? '+' : ''}${v} dB` },
  { key: 'mid', label: 'Mid', sub: 'presence', min: -12, max: 12, step: 1, def: 0, fmt: v => `${v > 0 ? '+' : ''}${v} dB` },
  { key: 'treble', label: 'Treble', sub: 'high', min: -12, max: 12, step: 1, def: 0, fmt: v => `${v > 0 ? '+' : ''}${v} dB` },
];

function eqEditorMarkup(eq, prefix) {
  const presets = EQ_PRESETS.map((p, i) =>
    `<button type="button" class="eq-preset${eq?.preset === p.name ? ' is-active' : ''}" data-preset-i="${i}">${esc(p.name)}</button>`).join('');
  const sliders = EQ_FIELDS.map(f => {
    const value = eq?.[f.key] ?? f.def;
    return `<div class="slider-line"><span class="eq-label" title="${esc(f.sub)}">${esc(f.label)}</span>
      <input class="range eq-field eq-field-${f.key}" data-key="${f.key}" type="range" min="${f.min}" max="${f.max}" step="${f.step}" value="${value}">
      <output class="eq-out eq-out-${f.key}">${f.fmt(value)}</output></div>`;
  }).join('');
  return `<div class="eq-editor">
    <div class="eq-presets">${presets}</div>
    <div class="eq-sliders">${sliders}</div>
  </div>`;
}

function bindEqEditor(container, eq, { onChange = () => {} } = {}) {
  if (!container) return;
  const syncPresets = () => {
    container.querySelectorAll('.eq-preset').forEach((btn, i) => {
      btn.classList.toggle('is-active', EQ_PRESETS[i]?.name === eq.preset);
    });
  };
  container.addEventListener('input', e => {
    const input = e.target.closest?.('.eq-field');
    if (!input) return;
    const field = EQ_FIELDS.find(f => f.key === input.dataset.key);
    if (!field) return;
    eq[field.key] = Number(input.value);
    eq.preset = '';
    const out = container.querySelector(`.eq-out-${field.key}`);
    if (out) out.textContent = field.fmt(eq[field.key]);
    syncPresets();
    onChange(eq);
  });
  container.addEventListener('click', e => {
    const btn = e.target.closest?.('.eq-preset');
    if (!btn) return;
    const preset = EQ_PRESETS[Number(btn.dataset.presetI)];
    if (!preset) return;
    Object.assign(eq, normalizeEq(preset.eq));
    for (const f of EQ_FIELDS) {
      const input = container.querySelector(`.eq-field-${f.key}`);
      const out = container.querySelector(`.eq-out-${f.key}`);
      if (input) input.value = String(eq[f.key]);
      if (out) out.textContent = f.fmt(eq[f.key]);
    }
    syncPresets();
    onChange(eq);
  });
}

function previewEqVoice({ voiceId, speaker, eq, text } = {}) {
  const base = getPrefs().tts;
  const probe = {
    ...base,
    enabled: true,
    provider: 'piper',
    piperVoice: voiceId || base.piperVoice,
    piperSpeaker: Number.isFinite(Number(speaker)) ? Number(speaker) : 0,
    eq: normalizeEq(eq),
    cast: { ...(base.cast || {}), enabled: false },
  };
  previewSpeech(probe, text).catch(err => toast(err.message || 'Could not play the sample.', 'err'));
}

function openEqEditor({ title = 'Voice tone', label = '', voiceId, speaker, eq, onApply }) {
  stopPreview();
  const working = normalizeEq(eq);
  const m = modal({
    eyebrow: label,
    title,
    subtitle: 'Pitch, intonation and tone for this voice.',
    body: '',
    foot: `<button class="btn" data-cancel>Cancel</button><button class="btn btn-sm" data-preview>${icon('loudhailer')} Preview</button><button class="btn btn-primary" data-save>Save</button>`,
    wide: true,
    onClose: () => stopPreview(),
  });
  m.bodyEl.innerHTML = eqEditorMarkup(working, 'eqv');
  bindEqEditor(m.bodyEl, working);
  m.footEl.querySelector('[data-cancel]').onclick = () => { stopPreview(); m.close('cancel'); };
  m.footEl.querySelector('[data-save]').onclick = () => { stopPreview(); onApply?.(working); m.close('save'); };
  m.footEl.querySelector('[data-preview]').onclick = () => previewEqVoice({ voiceId, speaker, eq: working });
}

export async function openVoiceModal({ onSaved } = {}) {
  window.lumen?.pauseTTS?.();
  stopPreview();
  await loadPiperCatalog().catch(() => {});

  const original = getPrefs().tts;
  const draft = { ...original, eq: normalizeEq(original.eq), cast: { ...(original.cast || {}) } };
  let tab = draft.enabled ? draft.provider : 'silent';
  if (tab !== 'silent') tab = 'piper';

  const body = document.createElement('div');
  body.innerHTML = `
    <div class="provider-tabs" role="tablist" aria-label="Narration mode">
      <button class="provider-tab" data-tab="silent" role="tab">${icon('mute')} Silent</button>
      <button class="provider-tab" data-tab="piper" role="tab">${icon('waveform')} Fast Piper <span class="tag">Free</span></button>
    </div>
    <div class="callout" style="margin:0 0 16px">
      ${icon('headphones')}
      <span><strong>Prefer a human narrator?</strong> LibriVox has free volunteer recordings of public-domain books.
      <button class="btn btn-sm" type="button" data-librivox style="margin-left:6px">Search LibriVox</button></span>
    </div>
    <div id="voiceTabBody"></div>
    <div class="divider" style="margin:18px 0 14px"></div>
    <div class="slider-line" style="margin-bottom:10px">
      <span style="font-size:11px;width:128px;color:var(--ink-3)">Pause between sentences</span>
      <input class="range" id="vmPause" type="range" min="0" max="1" step="0.05" value="${draft.sentencePause ?? 0.15}">
      <output id="vmPauseOut">${(draft.sentencePause ?? 0.15).toFixed(2)}s</output>
    </div>
    <div style="display:flex;flex-direction:column;gap:11px">
      <label class="switch">
        <input type="checkbox" id="vmHighlight" ${draft.highlight ? 'checked' : ''}>
        <span class="track"></span><span class="switch-label">Highlight the sentence being read</span>
      </label>
    </div>
    <div class="callout" style="margin-top:16px">${icon('shield')}<span>Piper runs entirely in this browser. Voice models download once and are cached in your browser; your book text never leaves this device. Voices are original open voices, not celebrity impersonations.</span></div>
  `;

  const foot = document.createElement('div');
  foot.style.cssText = 'display:flex;gap:9px;width:100%;justify-content:flex-end';
  foot.innerHTML = `<button class="btn" data-cancel>Cancel</button><button class="btn btn-primary" data-save>Save voice</button>`;

  const m = modal({
    eyebrow: 'Narration',
    title: 'Choose how Alya’s Reader speaks',
    subtitle: 'Fast, offline Piper voices, plus a LibriVox-trained audiobook voice for long listening.',
    body,
    foot,
    wide: true,
    onClose: () => {
      stopPreview();
    },
  });

  body.querySelector('[data-librivox]')?.addEventListener('click', () => {
    m.close('librivox');
    setTimeout(() => openLibrivox(window.lumen?.reader || null), 60);
  });

  const tabBody = body.querySelector('#voiceTabBody');
  const tabs = Array.from(body.querySelectorAll('[data-tab]'));

  function renderTabs() {
    tabs.forEach(t => t.classList.toggle('is-active', t.dataset.tab === tab));
    tabBody.innerHTML = tabMarkup(tab);
    const previewBtn = tabBody.querySelector('[data-preview]');
    previewBtn?.addEventListener('click', () => testVoice(previewBtn));
    if (tab === 'piper') {
      renderPiperList();
      bindEqEditor(tabBody.querySelector('#eqPanel'), draft.eq);
    }
    tabBody.querySelectorAll('[data-fast]').forEach(btn => {
      btn.addEventListener('click', () => {
        draft.piperVoice = btn.dataset.fast;
        draft.piperSpeaker = 0;
        renderTabs();
        updatePiperNote();
      });
    });
    const importBtn = tabBody.querySelector('#importVoice');
    const importInput = tabBody.querySelector('#importVoiceFile');
    importBtn?.addEventListener('click', () => importInput?.click());
    importInput?.addEventListener('change', async event => {
      const files = Array.from(event.target.files || []);
      event.target.value = '';
      if (!files.length) return;
      const old = importBtn.innerHTML;
      importBtn.disabled = true;
      importBtn.innerHTML = '<span class="busy-dot"></span> Importing…';
      try {
        const voice = await importCustomVoice(files);
        draft.piperVoice = voice.id;
        draft.piperSpeaker = 0;
        renderTabs();
        toast(`Imported ${voice.name}`, 'ok');
      } catch (err) {
        toast(err.message || 'Could not import that voice', 'err');
      } finally {
        importBtn.disabled = false;
        importBtn.innerHTML = old;
      }
    });
  }

  function tabMarkup(which) {
    if (which === 'silent') {
      return `
        <div class="voice-none" style="text-align:left;padding:8px 2px 4px">
          <div class="callout" style="margin-bottom:14px">${icon('eye-off')}<span><strong>No narration.</strong> Alya’s Reader becomes a quiet, text-only place. The Listen button and voice dock are hidden. Your saved voice choice is remembered for whenever you turn narration back on.</span></div>
          <div class="feature" style="background:var(--surface-2);border:0">
            <div class="fi">${icon('book')}</div>
            <div><strong>Silent reading</strong><p>Bookmarks, highlights, notes, progress and every appearance control still work exactly the same.</p></div>
          </div>
        </div>`;
    }

    // Piper — full catalog
    const all = getPiperVoices();
    const selected = piperVoiceById(draft.piperVoice);
    const languages = [...new Set(all.map(v => v.language).filter(Boolean))].sort((a, b) => (a === 'English' ? -1 : b === 'English' ? 1 : a.localeCompare(b)));
    const fastVoices = [
      { id: 'en_US-amy-low', name: 'Amy', tag: 'US · fast' },
      { id: 'en_US-ryan-low', name: 'Ryan', tag: 'US · fast' },
      { id: 'en_GB-alan-low', name: 'Alan', tag: 'UK · fast' },
    ];
    const audiobookVoices = [
      all.find(v => v.id === LIBRIVOX_VOICE_ID),
      all.find(v => v.id === LIBRIVOX_STUDIO_VOICE_ID),
    ].filter(Boolean);
    return `
      <div class="presets">
        <div class="presets-head"><span>Fast voices</span><span class="dim">synthesize quicker on phones</span></div>
        <div class="preset-grid">
          ${fastVoices.map(p => `<button class="preset${p.id === draft.piperVoice ? ' is-active' : ''}" data-fast="${esc(p.id)}">
            <span class="preset-name">${esc(p.name)}<em>${esc(p.tag)}</em></span>
            <span class="preset-desc">Low-latency single-speaker voice.</span>
          </button>`).join('')}
        </div>
        <p class="preset-note">These lower-quality models generate faster and often stay ahead of playback on slower phones. Pick a regional voice below for the best quality.</p>
      </div>
      ${audiobookVoices.length ? `<div class="presets" style="margin-top:12px">
        <div class="presets-head"><span>Audiobook voices</span><span class="dim">LibriTTS · medium &amp; studio</span></div>
        <div class="preset-grid">
          ${audiobookVoices.map(v => {
            const studio = v.id === LIBRIVOX_STUDIO_VOICE_ID;
            return `<button class="preset${draft.piperVoice === v.id ? ' is-active' : ''}" data-fast="${esc(v.id)}">
              <span class="preset-name">${studio ? 'LibriVox Studio' : 'LibriVox'}<em>${studio ? 'High' : 'Medium'}</em></span>
              <span class="preset-desc">Trained on LibriVox recordings · ${v.num_speakers.toLocaleString()} speakers.</span>
            </button>`;
          }).join('')}
        </div>
        <p class="preset-note">Medium stays ahead of playback on phones. Studio high is for desktop listening and needs about ${audiobookVoices.find(v => v.id === LIBRIVOX_STUDIO_VOICE_ID)?.sizeMB || 130} MB. Choose a narrator below.</p>
      </div>` : ''}
      <div class="field" style="margin-bottom:10px;margin-top:12px">
        <label>Piper voices <span class="dim" style="font-weight:400">· ${all.length} voices · free · offline</span></label>
        <div style="display:flex;gap:8px;margin-top:2px">
          <input class="input" id="vmPiperSearch" placeholder="Search voices" style="flex:1;height:34px" autocomplete="off">
          <select class="select" id="vmPiperLang" style="width:150px;height:34px" aria-label="Language">
            <option value="all" selected>All languages</option>
            ${languages.map(l => `<option value="${esc(l)}">${esc(l)}</option>`).join('')}
          </select>
        </div>
        <div class="piper-note" id="piperNote" style="margin-top:8px">${selected.custom ? `Imported voice · ${selected.sizeMB} MB · stored on this device.` : `First use downloads about ${selected.sizeMB} MB for ${esc(selected.name)}. After that it is cached offline.`}</div>
        <div id="customVoiceBar"></div>
        <div class="voice-list" id="piperList" style="max-height:270px;margin-top:8px"></div>
      </div>
      <div id="piperSpeakerWrap"></div>
      <div id="castPanel"></div>
      <div class="slider-line"><span style="font-size:11px;width:84px;color:var(--ink-3)">Speed</span><input class="range" id="vmRate" type="range" min="0.5" max="2" step="0.05" value="${draft.rate}"><output id="vmRateOut">${draft.rate.toFixed(2)}×</output></div>
      <div class="voice-eq">
        <div class="voice-eq-head"><span>Voice tone <span class="dim">· this reading voice</span></span></div>
        <div id="eqPanel">${eqEditorMarkup(draft.eq, 'narr')}</div>
        <p class="hint" style="margin:2px 0 8px">Pitch, depth and tone tune the neural scalars; Shift, Bass, Mid and Treble shape the rendered audio. Presets are one-tap starting points.</p>
      </div>
      <div style="margin-top:14px"><button class="btn btn-sm" data-preview>${icon('loudhailer')} Download &amp; preview</button></div>
      <div class="voice-progress" id="voiceProgress" hidden>
        <span class="voice-progress-pct" id="voiceProgressPct">0%</span>
        <span class="voice-progress-text" id="voiceProgressText">Downloading voice…</span>
      </div>
      <p class="hint" style="margin-top:10px">Fast low-latency Piper voices plus the LibriVox (LibriTTS) medium and Studio high audiobook voices. Models download once and stay cached offline; later sentences are generated while the previous one plays. Sources: <a href="https://github.com/rhasspy/piper" target="_blank" rel="noopener noreferrer" style="color:var(--accent)">rhasspy/piper</a> · <a href="https://huggingface.co/rhasspy/piper-voices" target="_blank" rel="noopener noreferrer" style="color:var(--accent)">voice models</a>.</p>`;
  }

  function renderPiperList() {
    const list = tabBody.querySelector('#piperList');
    if (!list) return;
    const search = (tabBody.querySelector('#vmPiperSearch')?.value || '').trim().toLowerCase();
    const lang = tabBody.querySelector('#vmPiperLang')?.value || 'all';
    const selected = piperVoiceById(draft.piperVoice);
    let voices = getPiperVoices();
    if (lang !== 'all') voices = voices.filter(v => v.language === lang);
    if (search) {
      voices = voices.filter(v => `${v.name} ${v.language} ${v.country} ${v.accent}`.toLowerCase().includes(search));
    }
    const groups = new Map();
    for (const v of voices) {
      const key = v.language || 'Other';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(v);
    }
    if (!voices.length) {
      list.innerHTML = '<div class="voice-none">No voices match that search.</div>';
      return;
    }
    list.innerHTML = [...groups.entries()].map(([language, items]) => `
      <div class="voice-group-label">${esc(language)}</div>
      ${items.map(v => `<button class="voice-opt${v.id === selected.id ? ' is-active' : ''}" data-piper-voice="${esc(v.id)}">
        <span class="playing-dot"></span>
        <span class="vname">${esc(v.name)}</span>
        <span class="vlang">${esc(v.country || v.accent)}${v.num_speakers > 1 ? ` · ${v.num_speakers} speakers` : ''}</span>
        ${v.custom ? '<span class="vtag">Custom</span>' : v.community ? '<span class="vtag">Community</span>' : v.id === LIBRIVOX_STUDIO_VOICE_ID ? '<span class="vtag">Studio</span>' : v.id === LIBRIVOX_VOICE_ID ? '<span class="vtag">Audiobook</span>' : (v.quality ? `<span class="vtag">${v.quality === 'low' ? 'Fast' : esc(v.quality)}</span>` : '')}
      </button>`).join('')}
    `).join('');
    renderPiperSpeaker();
    renderCastPanel();
    updatePiperNote();
  }

  function renderCastPanel() {
    const wrap = tabBody.querySelector('#castPanel');
    if (!wrap) return;
    const v = piperVoiceById(draft.piperVoice);
    if (!v || v.num_speakers <= 1) {
      wrap.innerHTML = `<div class="cast-hint">${icon('headphones')} Choose <strong>LibriVox Medium</strong> or <strong>Studio</strong> to use separate voices for narration, dialogue and characters.</div>`;
      return;
    }
    const entries = Object.entries(v.speaker_id_map || {}).sort((a, b) => Number(a[1]) - Number(b[1]));
    const list = entries.length ? entries : Array.from({ length: v.num_speakers }, (_, i) => [`Speaker ${i}`, i]);
    const label = raw => {
      const text = String(raw);
      return /^p?\d+$/i.test(text)
        ? `Voice ${text.replace(/^p/i, '')}`
        : text.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    };
    if (!Array.isArray(draft.cast.characters)) draft.cast.characters = [];
    const narrator = Number(draft.piperSpeaker) || 0;
    let dialogue = Number(draft.cast?.dialogueSpeaker);
    if (!Number.isFinite(dialogue)) dialogue = list.find(([, id]) => Number(id) !== narrator)?.[1] ?? narrator;
    const enabled = draft.cast?.enabled === true && draft.cast.voiceId === draft.piperVoice;
    if (draft.cast) draft.cast.enabled = enabled;
    const speakerOptions = selected => list.map(([name, id]) =>
      `<option value="${Number(id)}" ${Number(id) === Number(selected) ? 'selected' : ''}>${esc(label(name))}</option>`).join('');
    wrap.innerHTML = `<div class="cast-panel">
      <label class="switch">
        <input type="checkbox" id="vmCast" ${enabled ? 'checked' : ''}>
        <span class="track"></span><span class="switch-label">Use separate voices for dialogue</span>
      </label>
      <label class="switch">
        <input type="checkbox" id="vmCastAuto" ${draft.cast?.auto !== false ? 'checked' : ''}>
        <span class="track"></span><span class="switch-label">Auto-cast each new book</span>
      </label>
      <div id="castControls" ${enabled ? '' : 'hidden'}>
        <label class="cast-label">Dialogue speaker
          <select class="select" id="vmCastSpeaker">${speakerOptions(dialogue)}</select>
        </label>
        <button type="button" class="btn btn-sm" data-preview-dialogue>${icon('loudhailer')} Preview dialogue</button>
        <button type="button" class="btn btn-sm" data-dialogue-tone>${icon('sliders')} Dialogue tone</button>
        <p class="hint" style="margin:6px 0 0">Narration uses the selected speaker and its voice tone. Quoted, untagged speech uses this one.</p>
        <div class="cast-characters">
          <div class="cast-char-head"><span>Character voices</span>
            <button type="button" class="btn btn-sm" data-add-character>${icon('plus')} Add character</button>
            <button type="button" class="btn btn-sm" data-auto-cast>${icon('sparkles')} Auto-cast</button>
          </div>
          <div id="castCharList"></div>
        </div>
      </div>
    </div>`;
    const toggle = wrap.querySelector('#vmCast');
    const controls = wrap.querySelector('#castControls');
    const select = wrap.querySelector('#vmCastSpeaker');
    const charList = wrap.querySelector('#castCharList');
    const remember = () => {
      draft.cast = {
        ...(draft.cast || {}),
        enabled: !!toggle.checked,
        voiceId: draft.piperVoice,
        narratorSpeaker: Number(draft.piperSpeaker) || 0,
        dialogueSpeaker: Number(select.value),
      };
    };
    const autoSwitch = wrap.querySelector('#vmCastAuto');
    autoSwitch.onchange = () => {
      draft.cast = { ...(draft.cast || {}), auto: autoSwitch.checked };
    };
    const renderChars = () => {
      const chars = draft.cast.characters || [];
      charList.innerHTML = chars.length
        ? chars.map((ch, i) => `<div class="cast-char-row">
            <input class="input cast-char-name" data-char-name="${i}" value="${esc(ch.name || '')}" placeholder="Character name">
            <select class="select cast-char-speaker" data-char-speaker="${i}">${speakerOptions(ch.speaker)}</select>
            <button type="button" class="icon-btn" data-char-tone="${i}" title="Character tone" aria-label="Character tone">${icon('sliders')}</button>
            <button type="button" class="icon-btn" data-char-remove="${i}" aria-label="Remove character">${icon('x')}</button>
          </div>`).join('')
        : '<p class="hint" style="margin:0">No characters yet — add one, or tap Auto-cast on an open book.</p>';
      charList.querySelectorAll('[data-char-name]').forEach(input => {
        input.oninput = () => { const i = Number(input.dataset.charName); draft.cast.characters[i] = { ...draft.cast.characters[i], name: input.value }; };
      });
      charList.querySelectorAll('[data-char-speaker]').forEach(sel => {
        sel.onchange = () => { const i = Number(sel.dataset.charSpeaker); draft.cast.characters[i] = { ...draft.cast.characters[i], speaker: Number(sel.value) }; };
      });
      charList.querySelectorAll('[data-char-remove]').forEach(btn => {
        btn.onclick = () => { draft.cast.characters.splice(Number(btn.dataset.charRemove), 1); renderChars(); };
      });
      charList.querySelectorAll('[data-char-tone]').forEach(btn => {
        btn.onclick = () => {
          const i = Number(btn.dataset.charTone);
          const ch = draft.cast.characters[i];
          if (!ch) return;
          openEqEditor({
            title: 'Character tone',
            label: ch.name?.trim() || 'Character',
            voiceId: draft.piperVoice,
            speaker: Number(ch.speaker) || 0,
            eq: ch.eq,
            onApply: eq => { draft.cast.characters[i] = { ...draft.cast.characters[i], eq }; },
          });
        };
      });
    };
    renderChars();
    wrap.querySelector('[data-add-character]').onclick = () => {
      const used = new Set((draft.cast.characters || []).map(ch => Number(ch.speaker)));
      used.add(Number(draft.piperSpeaker) || 0);
      used.add(Number(draft.cast.dialogueSpeaker) || 1);
      const available = list.find(([, id]) => !used.has(Number(id)));
      const speaker = available ? Number(available[1]) : (list[0] ? Number(list[0][1]) : 0);
      draft.cast.characters = [...(draft.cast.characters || []), { name: '', speaker }];
      renderChars();
    };
    wrap.querySelector('[data-auto-cast]').onclick = () => {
      const reader = window.lumen?.reader;
      if (!reader || reader.mode !== 'reflow') { toast('Open a book first to auto-cast its characters.', 'info'); return; }
      const count = autoCastCharacters(reader);
      if (!count) { toast('That book has no tagged dialogue to cast. Choose a LibriVox voice first.', 'info'); return; }
      draft.cast = { ...getPrefs().tts.cast, characters: [...(getPrefs().tts.cast.characters || [])] };
      toggle.checked = true;
      controls.hidden = false;
      select.value = String(draft.cast.dialogueSpeaker);
      renderChars();
      toast(`Cast ready for ${count} character${count === 1 ? '' : 's'}.`, 'ok');
    };
    toggle.onchange = () => {
      remember();
      controls.hidden = !toggle.checked;
    };
    select.onchange = remember;
    wrap.querySelector('[data-preview-dialogue]').onclick = event => {
      const button = event.currentTarget;
      testVoice(button, {
        ...draft,
        enabled: true,
        provider: 'piper',
        piperVoice: draft.piperVoice,
        piperSpeaker: Number(select.value),
        eq: draft.cast?.eq || draft.eq,
        cast: { ...(draft.cast || {}), enabled: false },
      });
    };
    wrap.querySelector('[data-dialogue-tone]').onclick = () => {
      openEqEditor({
        title: 'Dialogue tone',
        label: 'Dialogue voice',
        voiceId: draft.piperVoice,
        speaker: Number(select.value),
        eq: draft.cast?.eq,
        onApply: eq => { draft.cast = { ...(draft.cast || {}), eq }; },
      });
    };
  }

  function renderPiperSpeaker() {
    const wrap = tabBody.querySelector('#piperSpeakerWrap');
    if (!wrap) return;
    const v = piperVoiceById(draft.piperVoice);
    if (!v || v.num_speakers <= 1) { wrap.innerHTML = ''; return; }
    const entries = Object.entries(v.speaker_id_map || {}).sort((a, b) => Number(a[1]) - Number(b[1]));
    const list = entries.length ? entries : Array.from({ length: v.num_speakers }, (_, i) => [`Speaker ${i}`, i]);
    const label = raw => {
      const text = String(raw);
      return /^p?\d+$/i.test(text)
        ? `Voice ${text.replace(/^p/i, '')}`
        : text.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    };
    let selectedId = Number(draft.piperSpeaker) || 0;
    const many = list.length > 12;
    let query = '';
    let limit = list.length > 120 ? 60 : list.length;

    wrap.innerHTML = `<div class="speaker-panel">
      <div class="speaker-panel-head">
        <span>Speaker <span class="dim">· ${list.length.toLocaleString()} available</span></span>
        <span class="speaker-chosen" id="speakerChosen"></span>
      </div>
      ${many ? `<input class="input" id="vmPiperSpeakerSearch" placeholder="Search ${list.length.toLocaleString()} speakers" autocomplete="off" spellcheck="false">` : ''}
      <div class="speaker-grid" id="speakerGrid"></div>
      <button class="btn btn-sm speaker-more" id="speakerMore" type="button" hidden></button>
    </div>`;

    const grid = wrap.querySelector('#speakerGrid');
    const search = wrap.querySelector('#vmPiperSpeakerSearch');
    const more = wrap.querySelector('#speakerMore');
    const chosen = wrap.querySelector('#speakerChosen');

    const render = () => {
      const q = query.trim().toLowerCase();
      const matches = q
        ? list.filter(([name, id]) => `${label(name)} ${id}`.toLowerCase().includes(q))
        : list;
      const current = list.find(([, id]) => Number(id) === selectedId);
      const shown = matches.slice(0, limit);
      if (current && !shown.some(([, id]) => Number(id) === selectedId)) shown.unshift(current);
      grid.innerHTML = shown.length
        ? shown.map(([name, id]) => `<button type="button" class="speaker-chip${Number(id) === selectedId ? ' is-active' : ''}" data-speaker-id="${Number(id)}">${esc(label(name))}</button>`).join('')
        : '<div class="voice-none">No speakers match that search.</div>';
      more.hidden = matches.length <= limit;
      more.textContent = `Show more · ${Math.min(limit, matches.length)} of ${matches.length}`;
      chosen.textContent = `Selected: ${label(current?.[0] || `Speaker ${selectedId}`)}`;
    };

    grid.addEventListener('click', event => {
      const btn = event.target.closest('[data-speaker-id]');
      if (!btn) return;
      selectedId = Number(btn.dataset.speakerId);
      draft.piperSpeaker = selectedId;
      render();
      updatePiperNote();
    });
    search?.addEventListener('input', () => {
      query = search.value;
      limit = query ? 60 : (list.length > 120 ? 60 : list.length);
      render();
    });
    more.addEventListener('click', () => {
      limit += 120;
      render();
    });
    render();
  }

  function updatePiperNote() {
    const note = tabBody.querySelector('#piperNote');
    if (!note) return;
    const v = piperVoiceById(draft.piperVoice);
    const sp = piperSpeakerName(v, draft.piperSpeaker);
    note.textContent = v.custom
      ? `Imported voice${sp ? ` · ${sp}` : ''} · ${v.sizeMB} MB · stored on this device.`
      : `First use downloads about ${v.sizeMB} MB for ${v.name}${sp ? ` · ${sp}` : ''}. After that it is cached offline.`;
    renderCustomVoiceBar();
  }

  function renderCustomVoiceBar() {
    const bar = tabBody.querySelector('#customVoiceBar');
    if (!bar) return;
    const v = piperVoiceById(draft.piperVoice);
    if (!v?.custom) { bar.innerHTML = ''; return; }
    bar.innerHTML = `<button class="btn btn-sm btn-danger" id="removeCustomVoice" style="margin-top:8px">${icon('trash')} Remove imported voice</button>`;
    bar.querySelector('#removeCustomVoice').addEventListener('click', async () => {
      const ok = await confirmDialog({
        title: 'Remove this imported voice?',
        message: 'Its model files will be deleted from this device. You can import them again later.',
        confirmLabel: 'Remove voice',
      });
      if (!ok) return;
      await removeCustomVoice(v.id);
      draft.piperVoice = LIBRIVOX_VOICE_ID;
      draft.piperSpeaker = 0;
      renderTabs();
      toast('Imported voice removed', 'ok');
    });
  }

  async function testVoice(btn, override = null) {
    const probe = override || { ...draft, enabled: true, provider: tab === 'silent' ? original.provider || 'piper' : tab };
    if (probe.provider === 'piper' && !probe.piperVoice) probe.piperVoice = 'en_US-amy-low';
    if (probe.provider === 'piper' && !override) probe.piperSpeaker = draft.piperSpeaker || 0;
    btn.disabled = true;
    const old = btn.innerHTML;
    btn.innerHTML = tab === 'piper' ? '<span class="busy-dot"></span> Loading voice…' : '<span class="busy-dot"></span> Generating voice…';
    const progress = tabBody.querySelector('#voiceProgress');
    const pctOut = tabBody.querySelector('#voiceProgressPct');
    const label = tabBody.querySelector('#voiceProgressText');
    const stopProgress = onPiperProgress(p => {
      if (probe.provider !== 'piper' || p.voiceId !== probe.piperVoice) return;
      const active = p.phase === 'downloading' || p.phase === 'checking' || p.phase === 'preparing' || p.phase === 'generating';
      if (progress) progress.hidden = !active;
      if (!active) return;
      const pct = p.phase === 'downloading' ? p.percent : 100;
      if (pctOut) pctOut.textContent = `${pct}%`;
      const text = p.phase === 'downloading'
        ? `${Math.round((p.loaded || 0) / 1048576)} / ${Math.round((p.total || 0) / 1048576)} MB`
        : (p.phase === 'generating' ? 'Generating speech…' : piperProgressLabel(p));
      if (label) label.textContent = text;
      btn.innerHTML = `<span class="busy-dot"></span> ${text}`;
    });
    try {
      stopLibrivox();
      await previewSpeech(probe);
    } catch (err) {
      toast(err.message || 'Could not play the sample.', 'err');
    } finally {
      stopProgress();
      if (progress) progress.hidden = true;
      btn.disabled = false;
      btn.innerHTML = old;
    }
  }

  body.addEventListener('click', e => {
    const tabBtn = e.target.closest('[data-tab]');
    if (tabBtn) {
      tab = tabBtn.dataset.tab;
      renderTabs();
      return;
    }
    const voiceBtn = e.target.closest('[data-voice-uri]');
    if (voiceBtn) {
      draft.voiceURI = voiceBtn.dataset.voiceUri;
      tabBody.querySelectorAll('[data-voice-uri]').forEach(b => b.classList.toggle('is-active', b === voiceBtn));
      return;
    }
    const piperBtn = e.target.closest('[data-piper-voice]');
    if (piperBtn) {
      draft.piperVoice = piperBtn.dataset.piperVoice;
      draft.piperSpeaker = 0;
      renderPiperList();
      return;
    }
  });

  body.addEventListener('input', e => {
    const id = e.target.id;
    if (id === 'vmRate') {
      draft.rate = Number(e.target.value);
      const out = tabBody.querySelector('#vmRateOut');
      if (out) out.textContent = `${draft.rate.toFixed(2)}×`;
    } else if (id === 'vmPitch') {
      draft.pitch = Number(e.target.value);
      const out = tabBody.querySelector('#vmPitchOut');
      if (out) out.textContent = draft.pitch.toFixed(2);
    } else if (id === 'vmPause') {
      draft.sentencePause = Number(e.target.value);
      body.querySelector('#vmPauseOut').textContent = `${draft.sentencePause.toFixed(2)}s`;
    } else if (id === 'vmPiperSearch') {
      renderPiperList();
    }
  });

  body.addEventListener('change', e => {
    if (e.target.id === 'vmHighlight') draft.highlight = e.target.checked;
    else if (e.target.id === 'vmPiperLang') renderPiperList();
  });


  foot.querySelector('[data-cancel]').onclick = () => m.close('cancel');
  foot.querySelector('[data-save]').onclick = () => {
    draft.enabled = tab !== 'silent';
    draft.provider = tab === 'silent' ? (original.provider || 'piper') : tab;
    if (tab === 'piper') {
      draft.piperSpeaker = draft.piperSpeaker || 0;
      const voice = piperVoiceById(draft.piperVoice);
      const castOn = draft.cast?.enabled === true
        && draft.cast.voiceId === draft.piperVoice
        && voice?.num_speakers > 1;
      let dialogue = Number(draft.cast?.dialogueSpeaker);
      if (!Number.isFinite(dialogue) || dialogue === Number(draft.piperSpeaker)) {
        const other = Object.values(voice?.speaker_id_map || {})
          .find(id => Number(id) !== Number(draft.piperSpeaker));
        dialogue = other != null ? Number(other) : 0;
      }
      draft.cast = {
        enabled: castOn,
        auto: draft.cast?.auto !== false,
        voiceId: draft.piperVoice,
        narratorSpeaker: Number(draft.piperSpeaker) || 0,
        dialogueSpeaker: dialogue,
        autoBookId: typeof draft.cast?.autoBookId === 'string' ? draft.cast.autoBookId : '',
        eq: normalizeEq(draft.cast?.eq),
        characters: (draft.cast?.characters || [])
          .filter(ch => ch?.name && String(ch.name).trim())
          .map(ch => ({ name: String(ch.name).trim(), speaker: Number(ch.speaker) || 0, eq: normalizeEq(ch.eq) })),
      };
    } else {
      draft.cast = {
        ...(draft.cast || {}),
        enabled: false,
        auto: draft.cast?.auto !== false,
        autoBookId: typeof draft.cast?.autoBookId === 'string' ? draft.cast.autoBookId : '',
      };
    }
    savePrefs({ tts: draft });
    stopPreview();
    m.close('save');
    toast(tab === 'silent' ? 'Silent reading on' : 'Voice saved', 'ok');
    onSaved?.();
  };

  renderTabs();
  return m;
}
