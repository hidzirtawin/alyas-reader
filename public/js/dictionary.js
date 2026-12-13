/* Built-in dictionary: Princeton WordNet 3.1 definitions (free with
   attribution) in a compact bundled dataset, so the common words work
   offline with short modern meanings. Words the built-in set does not
   cover fall back to the simple online dictionary at dictionaryapi.dev,
   then to spelling suggestions and Wiktionary. */

import { modal } from './ui.js';
import { esc, icon } from './util.js';
import { baseLanguage, languageName } from './language.js';

const SOURCE = new URL('../vendor/dictionary/wordnet.json.gz', import.meta.url);
const DB_NAME = 'alya-dictionary';
const DB_VERSION = 1;
const KEY = 'wordnet3-gz';
const ONLINE_API = 'https://api.dictionaryapi.dev/api/v2/entries/en/';

let memory = null;
let loadPromise = null;
let currentModal = null;

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains('files')) {
        req.result.createObjectStore('files', { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function readCached() {
  try {
    const db = await openDb();
    return await new Promise(resolve => {
      const req = db.transaction('files').objectStore('files').get(KEY);
      req.onsuccess = () => resolve(req.result?.blob || null);
      req.onerror = () => resolve(null);
    });
  } catch { return null; }
}

async function deleteCached(key) {
  try {
    const db = await openDb();
    await new Promise(resolve => {
      const tx = db.transaction('files', 'readwrite');
      tx.objectStore('files').delete(key);
      tx.oncomplete = resolve;
      tx.onerror = resolve;
    });
  } catch {}
}

async function writeCached(blob) {
  try {
    const db = await openDb();
    await new Promise(resolve => {
      const tx = db.transaction('files', 'readwrite');
      tx.objectStore('files').put({ id: KEY, blob, savedAt: Date.now() });
      tx.oncomplete = resolve;
      tx.onerror = resolve;
    });
  } catch {}
}

async function fetchSource(onProgress) {
  const res = await fetch(SOURCE, { cache: 'force-cache' });
  if (!res.ok) throw new Error('dictionary-missing');
  const total = Number(res.headers.get('content-length')) || 0;
  if (!res.body?.getReader) {
    const blob = await res.blob();
    onProgress?.(blob.size, blob.size);
    return blob;
  }
  const reader = res.body.getReader();
  const chunks = [];
  let loaded = 0;
  let tick = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.length;
    const now = performance.now();
    if (now - tick > 120) {
      tick = now;
      onProgress?.(loaded, total);
    }
  }
  onProgress?.(loaded, total || loaded);
  return new Blob(chunks, { type: 'application/gzip' });
}

async function loadDictionary(onProgress) {
  if (memory) return memory;
  if (loadPromise) return loadPromise;
  loadPromise = (async () => {
    let blob = await readCached();
    if (!blob) {
      blob = await fetchSource(onProgress);
      writeCached(blob).catch(() => {});
    }
    if (typeof DecompressionStream === 'undefined') throw new Error('no-decompression');
    const stream = blob.stream().pipeThrough(new DecompressionStream('gzip'));
    const text = await new Response(stream).text();
    memory = JSON.parse(text);
    deleteCached('webster-gz').catch(() => {}); // retire the old 1913 dataset cache
    return memory;
  })().catch(err => {
    loadPromise = null;
    throw err;
  });
  return loadPromise;
}

function cleanWord(input) {
  const match = String(input || '').match(/[A-Za-z][A-Za-z'’-]*/);
  return match ? match[0].replace(/’/g, "'").toLowerCase() : '';
}

const IRREGULAR = {
  children: 'child', men: 'man', women: 'woman', feet: 'foot', teeth: 'tooth',
  geese: 'goose', mice: 'mouse', people: 'person', went: 'go', ran: 'run',
  better: 'good', best: 'good', lives: 'life',
};

function variants(word) {
  const out = [word];
  if (IRREGULAR[word]) out.push(IRREGULAR[word]);
  const rules = [
    [/’s$|'s$/, ''],
    [/ies$/, 'y'],
    [/ves$/, 'f'],
    [/ied$/, 'y'],
    [/ing$/, ''],
    [/ing$/, 'e'],
    [/ed$/, ''],
    [/ed$/, 'e'],
    [/es$/, ''],
    [/s$/, ''],
    [/ly$/, ''],
    [/er$/, ''],
    [/est$/, ''],
  ];
  for (const [re, replacement] of rules) {
    if (re.test(word)) out.push(word.replace(re, replacement));
  }
  return [...new Set(out.filter(Boolean))];
}

function findEntry(dict, word) {
  for (const candidate of variants(word)) {
    const senses = dict[candidate];
    if (Array.isArray(senses) && senses.length) return { key: candidate, senses };
  }
  return null;
}

function sensesHtml(senses, phonetic = '') {
  const groups = [];
  for (const [pos, gloss] of senses) {
    const group = groups.find(g => g.pos === pos);
    if (group) group.items.push(gloss);
    else groups.push({ pos, items: [gloss] });
  }
  return `${phonetic ? `<p class="dict-phonetic">${esc(phonetic)}</p>` : ''}`
    + groups.map(group => `
      <div class="dict-pos">${esc(group.pos)}</div>
      <ol class="dict-defs">${group.items.map(gloss => `<li>${esc(gloss)}</li>`).join('')}</ol>`).join('');
}

async function lookupOnline(word) {
  const candidates = [...new Set([word, ...variants(word)])].slice(0, 3);
  for (const candidate of candidates) {
    try {
      const response = await fetch(`${ONLINE_API}${encodeURIComponent(candidate)}`, { signal: AbortSignal.timeout?.(8000) });
      if (!response.ok) continue;
      const data = await response.json();
      const entry = Array.isArray(data) ? data[0] : null;
      if (!entry) continue;
      const senses = [];
      for (const meaning of entry.meanings || []) {
        for (const def of (meaning.definitions || []).slice(0, 3)) {
          if (def.definition) senses.push([meaning.partOfSpeech || '', def.definition]);
        }
      }
      if (!senses.length) continue;
      const phonetic = entry.phonetic || entry.phonetics?.find(p => p.text)?.text || '';
      return { key: candidate, senses, phonetic };
    } catch {
      return null;
    }
  }
  return null;
}

function suggestions(dict, word) {
  const out = [];
  for (const key of Object.keys(dict)) {
    if (key.startsWith(word)) out.push(key);
    if (out.length >= 8) break;
  }
  return out;
}

export function openDictionary(rawWord, language = 'en') {
  const word = cleanWord(rawWord);
  if (!word) return;
  const lang = baseLanguage(language) || 'en';
  const wiktionary = `https://${lang}.wiktionary.org/wiki/${encodeURIComponent(word)}`;
  const webster = `https://www.merriam-webster.com/dictionary/${encodeURIComponent(word)}`;
  currentModal?.close?.('replace');

  const body = document.createElement('div');
  body.className = 'dict';
  body.innerHTML = `
    <div class="dict-loading">
      <div class="spinner" style="border-color:var(--line);border-top-color:var(--accent)"></div>
      <div id="dictStatus">Looking up “${esc(word)}”…</div>
      <div class="dict-track" id="dictTrack" hidden><i id="dictFill"></i></div>
      <div class="dict-hint">Simple modern meanings, stored on your device — no network needed.</div>
    </div>`;

  const m = modal({
    eyebrow: 'Dictionary',
    title: word,
    subtitle: 'WordNet · Princeton University',
    body,
    foot: `<div style="display:flex;gap:8px;flex-wrap:wrap;width:100%">
      <a class="btn btn-sm" href="${wiktionary}" target="_blank" rel="noopener noreferrer">${icon('arrow-right')} Wiktionary${lang === 'en' ? '' : ` (${esc(languageName(lang))})`}</a>
      ${lang === 'en' ? '' : `<a class="btn btn-sm" href="${webster}" target="_blank" rel="noopener noreferrer">Merriam-Webster</a>`}
    </div>`,
    onClose: () => { if (currentModal === m) currentModal = null; },
  });
  currentModal = m;

  const status = body.querySelector('#dictStatus');
  const track = body.querySelector('#dictTrack');
  const fill = body.querySelector('#dictFill');

  loadDictionary((loaded, total) => {
    if (currentModal !== m) return;
    const pct = total ? Math.min(99, Math.round((loaded / total) * 100)) : 0;
    if (status) status.textContent = pct ? `Loading dictionary · ${pct}%` : 'Loading dictionary…';
    if (track) track.hidden = false;
    if (fill) fill.style.width = `${pct}%`;
  }).then(async dict => {
    if (currentModal !== m) return;
    const hit = findEntry(dict, word);
    if (hit) {
      body.innerHTML = `<div class="dict-entry">${sensesHtml(hit.senses)}</div>
        <div class="dict-source">WordNet 3.1 · Princeton University · headword “${esc(hit.key)}”${lang === 'en' ? '' : ` · English meaning for a ${esc(languageName(lang))} book`}</div>`;
      return;
    }
    if (status) status.textContent = `Looking up “${word}” online…`;
    const online = lang === 'en' ? await lookupOnline(word).catch(() => null) : null;
    if (currentModal !== m) return;
    if (online) {
      body.innerHTML = `<div class="dict-entry">${sensesHtml(online.senses, online.phonetic)}</div>
        <div class="dict-source">Shared online dictionary · headword “${esc(online.key)}”</div>`;
      return;
    }
    const near = suggestions(dict, word);
    body.innerHTML = `
      <p class="dict-none">No entry for <strong>${esc(word)}</strong> in the built-in dictionary${lang === 'en' ? ' or online' : ''}.</p>
      ${near.length ? `<div class="dict-suggest-label">Did you mean</div>
        <div class="dict-suggest">${near.map(s => `<button type="button" data-dict-word="${esc(s)}">${esc(s)}</button>`).join('')}</div>` : ''}
      <p class="dict-hint">Try Wiktionary below for this word.</p>`;
    body.querySelectorAll('[data-dict-word]').forEach(btn => {
      btn.addEventListener('click', () => openDictionary(btn.dataset.dictWord, lang));
    });
  }).catch(async err => {
    console.warn('Dictionary load failed', err);
    const online = lang === 'en' ? await lookupOnline(word).catch(() => null) : null;
    if (currentModal !== m) return;
    if (online) {
      body.innerHTML = `<div class="dict-entry">${sensesHtml(online.senses, online.phonetic)}</div>
        <div class="dict-source">Shared online dictionary · headword “${esc(online.key)}”</div>`;
      return;
    }
    body.innerHTML = `<p class="dict-none">The dictionary could not be opened.</p>
      <p class="dict-hint">Use the Wiktionary link below to look up “${esc(word)}”.</p>`;
  });
}
