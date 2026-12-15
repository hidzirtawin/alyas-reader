/* Narration engine.
   - piper: free, offline neural voices running in this browser
   - system: the operating system's installed voices
   - narration can be disabled entirely in preferences. */

import { getPrefs, setTtsPrefs } from './prefs.js';
import { splitLongText } from './util.js';
import { getCachedClip, queueClipWrite } from './audiocache.js';
import { normalizeForSpeech, applyPronunciations } from './text-normalize.js';
import { processWav, eqPostActive } from './audio-post.js';

const PREFERRED = [
  'samantha', 'ava', 'serena', 'daniel', 'karen', 'moira', 'tessa', 'alex',
  'google us english', 'google uk english female', 'aria', 'jenny', 'guy', 'sonia',
];

/* ── System voices ───────────────────────────────────────────────── */
export function englishVoices() {
  if (!('speechSynthesis' in window)) return [];
  let voices = [];
  try { voices = speechSynthesis.getVoices() || []; } catch {}
  return voices
    .filter(v => /^en([-_]|$)/i.test(v.lang || ''))
    .map(v => {
      const name = v.name || '';
      let score = 0;
      if (/^en[-_]US/i.test(v.lang)) score += 4;
      else if (/^en[-_]GB/i.test(v.lang)) score += 3;
      else score += 2;
      if (/natural|premium|enhanced|neural/i.test(name)) score += 8;
      if (PREFERRED.some(p => name.toLowerCase().includes(p))) score += 5;
      if (v.localService) score += 1;
      if (/compact|eloquence/i.test(name)) score -= 2;
      return { voice: v, score };
    })
    .sort((a, b) => b.score - a.score || a.voice.name.localeCompare(b.voice.name))
    .map(x => x.voice);
}

export function findVoice(uri) {
  if (!uri) return null;
  const all = (() => { try { return speechSynthesis.getVoices() || []; } catch { return []; } })();
  return all.find(v => v.voiceURI === uri) || null;
}

export function defaultVoiceURI() {
  return englishVoices()[0]?.voiceURI || '';
}

/* ── Piper voices ───────────────────────────────────────────────── */
/* Fast voices plus the LibriVox audiobook voice, from rhasspy/piper-voices.
   Names describe tone and accent; these are not celebrity voices. The catalog
   is served locally; only the selected voice model is fetched from Hugging Face.
   LibriTTS is a medium-quality multi-speaker model trained on LibriVox
   volunteer recordings. It is the deliberate exception to the fast-only
   catalog: slower to generate, but noticeably more natural for long listening. */
export const LIBRIVOX_VOICE_ID = 'en_US-libritts_r-medium';
export const LIBRIVOX_STUDIO_VOICE_ID = 'en_US-libritts-high';

const FALLBACK_PIPER = [{
  id: 'en_US-amy-low', name: 'Amy', lang: 'en_US', language: 'English',
  country: 'United States', quality: 'low', num_speakers: 1, speaker_id_map: {},
  size_bytes: 63104526,
  modelUrl: 'https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/amy/low/en_US-amy-low.onnx',
  configUrl: 'https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/amy/low/en_US-amy-low.onnx.json',
  accent: 'American', sizeMB: 60, community: false,
}];

let piperVoices = [];
let piperCatalogPromise = null;

export function getPiperVoices() {
  return piperVoices.length ? piperVoices : FALLBACK_PIPER;
}

async function pruneNonFastVoices() {
  try {
    const records = await allVoiceRecords();
    const allowed = new Set(piperVoices.map(v => v.modelUrl));
    for (const record of records) {
      if (record.custom) continue;
      if (!allowed.has(record.id)) await deleteCachedVoice(record.id);
    }
  } catch {}
}

export function loadPiperCatalog() {
  if (piperCatalogPromise) return piperCatalogPromise;
  const build = document.querySelector('meta[name="app-build"]')?.content || 'dev';
  piperCatalogPromise = fetch(new URL(`../vendor/piper/voices.json?v=${build}`, import.meta.url), { cache: 'no-cache' })
    .then(r => r.ok ? r.json() : Promise.reject(new Error('catalog missing')))
    .then(async data => {
      const list = (Array.isArray(data) ? data : data.voices || [])
        .filter(v => v.quality === 'low'
          || v.id === LIBRIVOX_VOICE_ID
          || v.id === LIBRIVOX_STUDIO_VOICE_ID);
      piperVoices = list.map(v => ({
        ...v,
        accent: v.accent || (
          v.lang === 'en_US' ? 'American'
            : v.lang === 'en_GB' ? 'British'
              : v.lang === 'en_AU' ? 'Australian'
                : (v.country || v.language || 'World')
        ),
        sizeMB: Math.max(1, Math.round((v.size_bytes || 0) / 1048576)),
      }));
      // Fast voices plus the LibriTTS medium/studio models; imported/custom
      // models are not listed.
      piperVoices = piperVoices.filter(v => !v.custom);
      const tts = getPrefs().tts;
      if (tts.provider === 'piper' && !piperVoices.some(v => v.id === tts.piperVoice)) {
        const fallback = piperVoices.find(v => v.id === 'en_US-amy-low')
          || piperVoices.find(v => v.lang === 'en_US')
          || piperVoices[0];
        if (fallback) setTtsPrefs({ piperVoice: fallback.id, piperSpeaker: 0 });
      }
      pruneNonFastVoices().catch(() => {});
      return piperVoices;
    })
    .catch(async err => {
      console.warn('Piper catalog could not be loaded', err);
      piperVoices = FALLBACK_PIPER;
      return piperVoices;
    });
  return piperCatalogPromise;
}

export function piperVoiceById(id) {
  const list = getPiperVoices();
  return list.find(v => v.id === id) || list[0];
}

async function allVoiceRecords() {
  try {
    const db = await piperDb();
    if (!db) return [];
    return await new Promise(resolve => {
      try {
        const req = db.transaction('voices').objectStore('voices').getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      } catch { resolve([]); }
    });
  } catch { return []; }
}

async function loadCustomVoices() {
  const records = (await allVoiceRecords()).filter(rec => rec.custom);
  const customs = records.map(rec => ({
    id: rec.id,
    name: rec.name || 'Imported voice',
    lang: rec.lang || '',
    language: rec.language || 'Imported',
    country: rec.country || 'Imported',
    quality: 'custom',
    num_speakers: Number(rec.num_speakers) || 1,
    speaker_id_map: rec.speaker_id_map || {},
    size_bytes: rec.blob?.size || 0,
    sizeMB: Math.max(1, Math.round((rec.blob?.size || 0) / 1048576)),
    modelUrl: rec.id,
    configUrl: rec.id,
    custom: true,
    community: false,
  }));
  piperVoices = piperVoices.filter(v => !v.custom).concat(customs);
}

/* Import a Piper-compatible .onnx + .onnx.json (or a zip) from this device. */
export async function importCustomVoice(files = []) {
  const chosen = Array.from(files);
  if (!chosen.length) throw new Error('Choose a .onnx model and its .onnx.json config.');
  let modelFile = chosen.find(f => /\.onnx$/i.test(f.name));
  let configFile = chosen.find(f => /\.onnx\.json$/i.test(f.name) || /\.json$/i.test(f.name));
  const zipFile = chosen.find(f => /\.zip$/i.test(f.name));
  if (zipFile && window.JSZip) {
    const archive = await window.JSZip.loadAsync(await zipFile.arrayBuffer());
    const entries = Object.values(archive.files).filter(entry => !entry.dir);
    const modelEntry = entries.find(entry => /\.onnx$/i.test(entry.name));
    const configEntry = entries.find(entry => /\.onnx\.json$/i.test(entry.name));
    if (modelEntry) {
      const bytes = await modelEntry.async('uint8array');
      modelFile = new File([bytes], modelEntry.name.split('/').pop(), { type: 'application/octet-stream' });
    }
    if (configEntry) {
      configFile = new File([await configEntry.async('string')], configEntry.name.split('/').pop(), { type: 'application/json' });
    }
  }
  if (!modelFile || !configFile) throw new Error('Include both the .onnx model and its .onnx.json config.');
  let config;
  try { config = JSON.parse(await configFile.text()); }
  catch { throw new Error('That voice config is not valid JSON.'); }
  if (!config?.audio?.sample_rate) throw new Error('That config does not look like a Piper voice.');

  const stem = modelFile.name.replace(/\.onnx$/i, '');
  const match = stem.match(/^([a-z]{2,3})[_-]([A-Z]{2})/);
  const lang = match ? `${match[1]}_${match[2]}` : 'und';
  let language = 'Imported';
  try {
    language = new Intl.DisplayNames(['en'], { type: 'language' }).of(match ? match[1] : 'und') || 'Imported';
  } catch {}
  const pretty = stem
    .replace(/^[a-z]{2,3}[_-][A-Z]{2}-/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase())
    .trim();
  const id = `custom:${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const record = {
    id,
    custom: true,
    name: pretty || 'Imported voice',
    lang,
    language,
    country: 'Imported',
    num_speakers: Number(config.num_speakers) || 1,
    speaker_id_map: config.speaker_id_map || {},
    config,
    blob: modelFile,
    savedAt: Date.now(),
  };
  const db = await piperDb();
  if (!db) throw new Error('Browser storage is unavailable.');
  await new Promise((resolve, reject) => {
    const tx = db.transaction('voices', 'readwrite');
    tx.objectStore('voices').put(record);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error || new Error('Could not save the voice.'));
  });
  await loadCustomVoices();
  return piperVoiceById(id);
}

export async function removeCustomVoice(id) {
  await deleteCachedVoice(id);
  piperVoices = piperVoices.filter(v => v.id !== id);
}

/* ── Piper progress ───────────────────────────────────────────────── */
/* Phases: idle | checking | downloading | preparing | generating | ready */
let piperProgress = {
  phase: 'idle', voiceId: '', voiceName: '', loaded: 0, total: 0, percent: 0, cached: false,
};
const piperProgressListeners = new Set();

export function getPiperProgress() {
  return piperProgress;
}

export function onPiperProgress(fn) {
  if (typeof fn !== 'function') return () => {};
  piperProgressListeners.add(fn);
  try { fn(piperProgress); } catch {}
  return () => piperProgressListeners.delete(fn);
}

let piperActivityAt = Date.now();

function notePiperActivity() { piperActivityAt = Date.now(); }

/* iOS freezes timers while the screen is locked. When the page returns,
   the elapsed wall-clock time must not be mistaken for a stalled worker,
   or the engine is restarted and the reader sits in "Preparing voice". */
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    notePiperActivity();
    window.dispatchEvent(new CustomEvent('lumen:narration-resume'));
  });
}

function emitPiperProgress(patch = {}) {
  notePiperActivity();
  piperProgress = { ...piperProgress, ...patch };
  for (const fn of piperProgressListeners) {
    try { fn(piperProgress); } catch {}
  }
  try {
    window.dispatchEvent(new CustomEvent('lumen:piperprogress', { detail: piperProgress }));
  } catch {}
}

export function piperProgressLabel(p = piperProgress) {
  if (p.phase === 'checking') return 'Checking voice model…';
  if (p.phase === 'downloading') {
    const pct = p.total ? Math.min(99, Math.round((p.loaded / p.total) * 100)) : 0;
    if (!pct) return 'Downloading voice…';
    const mb = n => `${Math.round(n / 1048576)} MB`;
    return p.total ? `Downloading voice · ${pct}% (${mb(p.loaded)} / ${mb(p.total)})` : `Downloading voice · ${pct}%`;
  }
  if (p.phase === 'preparing') return p.detail || 'Loading Piper on this device…';
  if (p.phase === 'generating') return 'Generating speech…';
  if (p.phase === 'ready') return 'Voice ready';
  return '';
}

/* Audiobook-style presets built from original Piper voices. These are not
   clones of Audible, Libby or OverDrive narrators — those are human or
   proprietary voices. LibriTTS is an open model trained on LibriVox volunteer
   audiobook recordings; its 2,306 speakers are anonymous voice ids, not the
   volunteers who recorded the training data. */

export function piperVoiceForLanguage(language = '') {
  const base = String(language).toLowerCase().replace('_', '-').split('-')[0];
  if (!base) return null;
  const voices = getPiperVoices();
  const match = voices.filter(v => String(v.lang || '').toLowerCase().replace('-', '_').split('_')[0] === base);
  if (!match.length) return null;
  const rank = v => (v.quality === 'high' ? 0 : v.quality === 'medium' ? 1 : 2);
  return match.slice().sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name))[0];
}

export function piperSpeakerName(voice, speaker = 0) {
  if (!voice || voice.num_speakers <= 1) return '';
  const entry = Object.entries(voice.speaker_id_map || {}).find(([, id]) => Number(id) === Number(speaker));
  if (entry) {
    const raw = String(entry[0]);
    if (/^p?\d+$/i.test(raw)) return `Voice ${raw.replace(/^p/i, '')}`;
    return raw.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  }
  return `Speaker ${speaker}`;
}

export function describeVoice() {
  const tts = getPrefs().tts;
  if (!tts.enabled) return 'Silent reading';
  if (tts.provider === 'piper') {
    const v = piperVoiceById(tts.piperVoice);
    const sp = piperSpeakerName(v, tts.piperSpeaker);
    const cast = tts.cast;
    const casted = cast?.enabled && cast.voiceId === v.id && v.num_speakers > 1;
    if (casted) {
      const distinct = new Set([tts.piperSpeaker, cast.dialogueSpeaker, ...(cast.characters || []).map(ch => ch.speaker)]).size;
      return `Piper · ${v.name}${sp ? ` · ${sp}` : ''} · ${distinct || 2} voices`;
    }
    return `Piper · ${v.name}${sp ? ` · ${sp}` : ''}`;
  }
  const v = findVoice(tts.voiceURI) || englishVoices()[0];
  return v ? `System · ${v.name}` : 'System voice';
}

export function cleanForSpeech(text = '') {
  return applyPronunciations(normalizeForSpeech(text), getPrefs().tts.pronunciations || []);
}

/* A deliberately simple dialogue test for the two-voice cast: a quoted span
   with a real phrase, a quote plus a speech tag, or a dialogue dash. */
export function isDialogueText(text = '') {
  const value = String(text).trim();
  if (!value) return false;
  if (/^[—–-]\s+/.test(value)) return true;
  const match = value.match(/[“"«„]([^”"»“]{1,})[”"»“]/);
  if (!match) return false;
  const words = match[1].trim().split(/\s+/).filter(Boolean).length;
  if (words >= 2) return true;
  return /\b(said|says|asked|replied|answered|whispered|shouted|cried|murmured|muttered|called|added|continued|began|thought|wondered)\b/i.test(value);
}

const SPEECH_VERBS = 'said|says|asked|replied|answered|whispered|shouted|cried|murmured|muttered|called|exclaimed|continued|added|began';

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/* If a sentence attributes its quoted speech to a known character, return that
   character's cast entry (name/speaker/eq), otherwise null. */
export function characterMatch(text = '', characters = []) {
  if (!Array.isArray(characters) || !characters.length) return null;
  const value = String(text);
  for (const character of characters) {
    const name = String(character?.name || '').trim();
    if (!name) continue;
    const speaker = Number(character?.speaker);
    if (!Number.isFinite(speaker)) continue;
    const part = escapeRegExp(name);
    const after = new RegExp(`(?:${SPEECH_VERBS})\\s+(?:to\\s+)?(?:the\\s+)?${part}\\b`, 'i');
    const before = new RegExp(`\\b${part}\\s*(?:${SPEECH_VERBS})\\b`, 'i');
    if (after.test(value) || before.test(value)) return character;
  }
  return null;
}

/* Speaker number for a sentence attributed to a known character. */
export function characterSpeaker(text = '', characters = []) {
  const character = characterMatch(text, characters);
  if (!character) return null;
  const speaker = Number(character.speaker);
  return Number.isFinite(speaker) ? speaker : null;
}

/* Extract likely speaker names from dialogue tags ("hello," said Anna,
   "yes," Anna replied). Used to auto-build a cast. */
export function extractDialogueSpeakers(sentences = []) {
  const counts = new Map();
  const after = new RegExp(`(?:${SPEECH_VERBS})\\s+(?:(?:to|the|our|my|his|her|their)\\s+)?([A-Z][A-Za-z'’]+(?:\\s+[A-Z][A-Za-z'’]+){0,1})`, 'g');
  const before = new RegExp(`(?:the\\s+)?([A-Za-z][A-Za-z'’]+(?:\\s+[A-Za-z][A-Za-z'’]+){0,1})\\s+(?:${SPEECH_VERBS})`, 'g');
  const ignored = new Set(['he', 'she', 'it', 'they', 'we', 'you', 'i', 'the', 'and', 'but', 'then', 'this', 'that', 'there', 'here']);
  const normalize = name => String(name).trim().toLowerCase().replace(/[’']s?$/i, '');
  const title = name => normalize(name).replace(/\b\w/g, c => c.toUpperCase());
  for (const entry of sentences) {
    const text = String(entry?.text || entry || '').replace(/[\u201c\u201d]/g, '"');
    let match;
    after.lastIndex = 0;
    while ((match = after.exec(text))) {
      const name = title(match[1]);
      if (!ignored.has(normalize(match[1]))) counts.set(name, (counts.get(name) || 0) + 1);
    }
    before.lastIndex = 0;
    while ((match = before.exec(text))) {
      const name = title(match[1]);
      if (!ignored.has(normalize(match[1]))) counts.set(name, (counts.get(name) || 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name]) => name)
    .filter(name => name && name.length <= 40);
}
/* ── Piper engine (lazy-loaded) ─────────────────────────────────── */
/* Custom provider: official rhasspy voices + community Australian voices.
   Models are cached in IndexedDB so a downloaded voice works offline. */
let piperDbPromise = null;
function piperDb() {
  if (piperDbPromise) return piperDbPromise;
  piperDbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open('alya-piper', 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains('voices')) req.result.createObjectStore('voices', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }).catch(() => null);
  return piperDbPromise;
}

async function getCachedVoice(id) {
  try {
    const db = await piperDb();
    if (!db) return null;
    return await new Promise(resolve => {
      const req = db.transaction('voices').objectStore('voices').get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

async function putCachedVoice(id, config, blob) {
  try {
    const db = await piperDb();
    if (!db) return;
    await new Promise(resolve => {
      const tx = db.transaction('voices', 'readwrite');
      tx.objectStore('voices').put({ id, config, blob, savedAt: Date.now() });
      tx.oncomplete = resolve;
      tx.onerror = resolve;
    });
  } catch {}
}

export async function listCachedVoices() {
  await loadPiperCatalog();
  const db = await piperDb();
  if (!db) return [];
  const records = await new Promise(resolve => {
    try {
      const req = db.transaction('voices').objectStore('voices').getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    } catch { resolve([]); }
  });
  const voices = getPiperVoices();
  return records.filter(rec => !rec.custom).map(rec => {
    const voice = voices.find(v => v.modelUrl === rec.id);
    return {
      key: rec.id,
      name: voice?.name || 'Voice',
      lang: voice?.language || '',
      country: voice?.country || '',
      size: rec.blob?.size || 0,
      savedAt: rec.savedAt || 0,
    };
  }).sort((a, b) => a.name.localeCompare(b.name) || a.key.localeCompare(b.key));
}

export async function deleteCachedVoice(key) {
  const db = await piperDb();
  if (!db) return;
  await new Promise(resolve => {
    const tx = db.transaction('voices', 'readwrite');
    tx.objectStore('voices').delete(key);
    tx.oncomplete = resolve;
    tx.onerror = resolve;
  });
}

export async function clearCachedVoices() {
  const db = await piperDb();
  if (!db) return;
  await new Promise(resolve => {
    const tx = db.transaction('voices', 'readwrite');
    const store = tx.objectStore('voices');
    const req = store.getAll();
    req.onsuccess = () => {
      for (const rec of req.result || []) {
        if (!rec.custom) store.delete(rec.id);
      }
    };
    tx.oncomplete = resolve;
    tx.onerror = resolve;
  });
}

async function fetchModelWithProgress(url, expectedBytes, onProgress) {
  const res = await fetch(url, { cache: 'force-cache' });
  if (!res.ok) throw new Error('The Piper voice model could not be downloaded. Check your connection and try again.');
  const headerTotal = Number(res.headers.get('content-length')) || 0;
  const total = expectedBytes || headerTotal || 0;
  if (!res.body?.getReader) {
    const blob = await res.blob();
    onProgress(blob.size, blob.size || total);
    return blob;
  }
  const reader = res.body.getReader();
  const chunks = [];
  let loaded = 0;
  let lastTick = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.length;
    const now = performance.now();
    if (now - lastTick > 90) {
      lastTick = now;
      onProgress(loaded, total);
    }
  }
  onProgress(loaded, total || loaded);
  res.body.cancel?.().catch?.(() => {});
  return new Blob(chunks, { type: 'application/octet-stream' });
}

const voiceDownloads = new Map();

async function downloadVoiceData(voice) {
  const key = voice.modelUrl;
  if (voiceDownloads.has(key)) return voiceDownloads.get(key);
  const pending = downloadVoiceDataOnce(voice);
  voiceDownloads.set(key, pending);
  try {
    return await pending;
  } finally {
    if (voiceDownloads.get(key) === pending) voiceDownloads.delete(key);
  }
}

async function downloadVoiceDataOnce(voice) {
  const total = voice.size_bytes || 0;
  emitPiperProgress({
    phase: 'downloading', voiceId: voice.id, voiceName: voice.name,
    loaded: 0, total, percent: 0, cached: false,
  });
  const configRes = await fetch(voice.configUrl, { cache: 'force-cache' });
  if (!configRes.ok) {
    throw new Error('The Piper voice model could not be downloaded. Check your connection and try again.');
  }
  const configData = await configRes.json();
  const blob = await fetchModelWithProgress(voice.modelUrl, total, (loaded, size) => {
    emitPiperProgress({
      loaded,
      total: size || total,
      percent: size ? Math.min(99, Math.round((loaded / size) * 100)) : 0,
    });
  });
  emitPiperProgress({ phase: 'preparing', detail: 'Saving voice for offline use…', percent: 100 });
  await putCachedVoice(voice.modelUrl, configData, blob);
  return { configData, blob };
}

class PiperVoiceProvider {
  constructor() {
    this.memory = new Map();
    this.urls = [];
  }

  async fetch(id) {
    const voice = piperVoiceById(id);
    if (!voice || voice.id !== id) throw new Error('That Piper voice is not available.');
    const cacheKey = voice.modelUrl;
    const total = voice.size_bytes || 0;
    emitPiperProgress({
      phase: 'checking', voiceId: id, voiceName: voice.name, loaded: 0, total, percent: 0, cached: false,
    });
    if (this.memory.has(cacheKey)) {
      emitPiperProgress({ phase: 'preparing', cached: true, percent: 100 });
      return this.memory.get(cacheKey);
    }

    const cached = await getCachedVoice(cacheKey);
    if (cached?.blob && cached?.config) {
      const url = URL.createObjectURL(cached.blob);
      this.urls.push(url);
      const data = [cached.config, url];
      this.memory.set(cacheKey, data);
      emitPiperProgress({ phase: 'preparing', cached: true, percent: 100 });
      return data;
    }

    if (voice.custom) throw new Error('This imported voice is missing its files. Import it again.');
    const { configData, blob } = await downloadVoiceData(voice);
    const url = URL.createObjectURL(blob);
    this.urls.push(url);
    const data = [configData, url];
    this.memory.set(cacheKey, data);
    return data;
  }

  destroy() {
    for (const url of this.urls) URL.revokeObjectURL(url);
    this.urls = [];
    this.memory.clear();
  }
}

let piperPromise = null;
let piperEngine = null;

let piperRunToken = 0;
let piperCurrentJob = null;
let piperSessionVoice = '';

function resetPiperEngine() {
  // A hung worker may never settle its generation promise. Invalidate the
  // run loop, reject the running and queued jobs, and let the next request
  // start a fresh worker instead of sitting behind the dead one forever.
  piperRunToken++;
  piperRunning = false;
  piperSessionVoice = '';
  const current = piperCurrentJob;
  piperCurrentJob = null;
  try { piperEngine?.destroy?.(); } catch {}
  piperEngine = null;
  piperPromise = null;
  const err = new Error('The voice engine was restarted.');
  err.code = 'reset';
  for (const job of piperJobs.splice(0)) {
    try { job.reject(err); } catch {}
  }
  if (current) {
    try { current.reject(err); } catch {}
  }
}

async function getPiper() {
  if (piperPromise) return piperPromise;
  piperPromise = (async () => {
    emitPiperProgress({ phase: 'preparing', detail: 'Loading Piper speech engine…', percent: 100 });
    await loadPiperCatalog();
    const mod = await import('../vendor/piper/piper-tts-web.js');
    const base = new URL('../vendor/piper/', import.meta.url).href;
    const voiceProvider = new PiperVoiceProvider();
    const onnxRuntime = new mod.OnnxWebWorkerRuntime({
      basePath: `${base}onnx/`,
      numThreads: 1,
    });
    const phonemizeRuntime = new mod.PhonemizeWebWorkerRuntime({
      basePath: `${base}piper/`,
    });
    const engine = new mod.PiperWebWorkerEngine({
      onnxRuntime,
      phonemizeRuntime,
      voiceProvider,
      expressionRuntime: { destroy() {} },
    });
    piperEngine = engine;
    return { mod, engine, voiceProvider, onnxRuntime, phonemizeRuntime };
  })().catch(err => {
    piperPromise = null;
    console.error('Piper load failed', err);
    throw new Error('The Piper voice engine could not load. Check your connection and try again.');
  });
  return piperPromise;
}

let piperBusy = 0;

function settlePiperProgress() {
  emitPiperProgress({ phase: 'ready' });
  setTimeout(() => {
    if (!piperBusy && piperProgress.phase === 'ready') {
      emitPiperProgress({ phase: 'idle', loaded: 0, total: 0, percent: 0 });
    }
  }, 1400);
}

/* Download and cache a voice without starting the speech engine. */
export async function preloadPiperVoice(voiceId) {
  await loadPiperCatalog();
  const voice = piperVoiceById(voiceId);
  if (!voice || voice.id !== voiceId) return 'missing';
  const cached = await getCachedVoice(voice.modelUrl);
  if (cached?.blob && cached?.config) {
    emitPiperProgress({ phase: 'ready', voiceId: voice.id, voiceName: voice.name, cached: true, percent: 100 });
    settlePiperProgress();
    return 'cached';
  }
  if (voice.custom) return 'missing';
  await downloadVoiceData(voice);
  emitPiperProgress({ phase: 'ready', voiceId: voice.id, voiceName: voice.name, percent: 100 });
  settlePiperProgress();
  return 'downloaded';
}

/* Piper runs one synthesis at a time, but jobs have priorities. The sentence
   being spoken jumps ahead of look-ahead work, and stale look-ahead jobs are
   dropped when the reader seeks. */
const piperJobs = [];
let piperRunning = false;
let piperJobSeq = 0;

function sortPiperJobs() {
  piperJobs.sort((a, b) => a.priority - b.priority || a.seq - b.seq);
}

function enqueuePiper(task, { priority = 1, key = null } = {}) {
  return new Promise((resolve, reject) => {
    piperJobs.push({ task, priority, key, seq: ++piperJobSeq, resolve, reject });
    sortPiperJobs();
    runPiperJobs();
  });
}

async function runPiperJobs() {
  if (piperRunning) return;
  piperRunning = true;
  const runToken = piperRunToken;
  try {
    while (piperJobs.length) {
      if (runToken !== piperRunToken) return;
      sortPiperJobs();
      const job = piperJobs.shift();
      piperCurrentJob = job;
      try {
        job.resolve(await job.task());
      } catch (err) {
        job.reject(err);
      } finally {
        if (piperCurrentJob === job) piperCurrentJob = null;
      }
    }
  } finally {
    if (runToken === piperRunToken) piperRunning = false;
  }
}

function promotePiperJob(key) {
  if (!key) return;
  const job = piperJobs.find(item => item.key === key);
  if (!job || job.priority === 0) return;
  job.priority = 0;
  sortPiperJobs();
}

/* Drop queued look-ahead work, e.g. after a seek to another chapter. */
function cancelPiperPrefetch() {
  const keys = [];
  for (let i = piperJobs.length - 1; i >= 0; i--) {
    if (piperJobs[i].priority < 2) continue;
    const [job] = piperJobs.splice(i, 1);
    if (job.key) keys.push(job.key);
    const err = new Error('Look-ahead cancelled.');
    err.code = 'cancelled';
    job.reject(err);
  }
  return keys;
}

/* A stalled worker never rejects on its own. Generous limits: a long cold
   start can legitimately take a while, but a single sentence should never
   hang for three minutes. Time spent suspended in the background on iOS is
   ignored. */
function awaitPiperJob(promise, idleLimitMs) {
  const limit = idleLimitMs || 90000;
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setInterval(() => {
      if (settled) return;
      if (document.visibilityState === 'hidden') return;
      if (Date.now() - piperActivityAt > limit) {
        settled = true;
        clearInterval(timer);
        const err = new Error('The voice engine stopped responding.');
        err.code = 'stalled';
        reject(err);
      }
    }, 2000);
    promise.then(
      value => { if (settled) return; settled = true; clearInterval(timer); resolve(value); },
      err => { if (settled) return; settled = true; clearInterval(timer); reject(err); },
    );
  });
}

function eqKey(eq) {
  const e = eq || {};
  return [e.pitch, e.depth, e.tone, e.semitones, e.bass, e.mid, e.treble]
    .map(v => (Number.isFinite(Number(v)) ? Number(v) : 0).toFixed(2))
    .join('|');
}

function applyEqToConfig(config, eq) {
  if (!config?.inference) return;
  const inf = config.inference;
  if (!config.__baseEq) {
    config.__baseEq = {
      length_scale: Number(inf.length_scale) || 1,
      noise_scale: Number.isFinite(Number(inf.noise_scale)) ? Number(inf.noise_scale) : 0.667,
      noise_w: Number.isFinite(Number(inf.noise_w)) ? Number(inf.noise_w) : 0.8,
    };
  }
  const base = config.__baseEq;
  const e = eq || {};
  const pitch = clampNum(Number(e.pitch ?? 1) || 1, 0.6, 1.8);
  const depth = clampNum(Number(e.depth ?? 1) || 1, 0.3, 1.6);
  const tone = clampNum(Number(e.tone ?? 1) || 1, 0.3, 1.6);
  inf.length_scale = clampNum(base.length_scale / pitch, 0.45, 1.9);
  inf.noise_scale = clampNum(base.noise_scale * depth, 0, 1);
  inf.noise_w = clampNum(base.noise_w * tone, 0, 0.9);
}

export async function piperGenerate(text, voiceId, speaker = null, { priority = 1, key = null, eq = null } = {}) {
  await loadPiperCatalog();
  const voice = piperVoiceById(voiceId);
  piperBusy++;
  try {
    return await enqueuePiper(async () => {
      notePiperActivity();
      const { engine, voiceProvider } = await getPiper();
      const sp = speaker == null ? (getPrefs().tts.piperSpeaker || 0) : speaker;
      const eqState = eq || getPrefs().tts.eq;
      emitPiperProgress({ phase: 'generating', voiceId: voice.id, voiceName: voice.name, percent: 100 });
      // Load the voice config once here so its inference scalars can be
      // tuned for pitch/depth/tone before the ONNX session sees them.
      const voiceData = await voiceProvider.fetch(voice.id);
      applyEqToConfig(Array.isArray(voiceData) ? voiceData[0] : null, eqState);
      // Playback jobs are short and must not hang. Audiobook exports use long
      // batches on purpose, so give them a limit scaled to the text instead of
      // killing a slow but healthy render. The first chunk for a voice also
      // includes loading its ONNX session, which is much slower on a phone.
      const playback = priority === 0 || priority === 2;
      const cold = piperSessionVoice !== voice.id;
      const idleLimit = playback
        ? (cold ? 240000 : voice.quality === 'low' ? 90000 : 150000)
        : Math.max(180000, String(text).length * 500);
      const result = await awaitPiperJob(engine.generate(text, voice.id, Number(sp) || 0), idleLimit);
      piperSessionVoice = voice.id;
      // Master every clip (DC removal, high-pass, edge fades, peak
      // levelling) plus any pitch/EQ the user asked for.
      try {
        const raw = await result.file.arrayBuffer();
        const processed = processWav(raw, eqState);
        if (processed) return new Blob([processed], { type: 'audio/wav' });
      } catch (err) {
        console.warn('Voice post-processing failed; using raw audio.', err);
      }
      return result.file; // WAV Blob
    }, { priority, key });
  } catch (err) {
    if (err?.code === 'stalled') {
      console.warn('Piper stopped responding; restarting the engine');
      resetPiperEngine();
    }
    throw err;
  } finally {
    piperBusy = Math.max(0, piperBusy - 1);
    if (!piperBusy) settlePiperProgress();
  }
}

/* Initialize the workers, phonemizer and ONNX session while the app is idle.
   Loading the session directly avoids synthesizing a dummy sentence before the
   user's first real request. */
const warmState = new Map();

export async function warmPiperEngine(voiceId) {
  const state = warmState.get(voiceId);
  if (state === 'ready' || state === 'loading') return state;
  warmState.set(voiceId, 'loading');
  try {
    await loadPiperCatalog();
    const voice = piperVoiceById(voiceId);
    if (!voice || voice.custom) {
      warmState.set(voiceId, 'missing');
      return 'missing';
    }
    await enqueuePiper(async () => {
      notePiperActivity();
      // The web runtime bundle and the selected voice are both large first-run
      // assets. Fetch them together instead of waiting for one before starting
      // the other.
      const [runtime] = await Promise.all([
        getPiper(),
        downloadVoiceData(voice),
      ]);
      const { voiceProvider, phonemizeRuntime, onnxRuntime } = runtime;
      const voiceData = await voiceProvider.fetch(voice.id);
      await Promise.all([
        (async () => {
          emitPiperProgress({
            phase: 'preparing', voiceId: voice.id, voiceName: voice.name,
            detail: 'Loading pronunciation support…', percent: 100,
          });
          await awaitPiperJob(phonemizeRuntime.loadModule(), 180000);
        })(),
        (async () => {
          emitPiperProgress({
            phase: 'preparing', voiceId: voice.id, voiceName: voice.name,
            detail: 'Loading voice model…', percent: 100,
          });
          await awaitPiperJob(onnxRuntime.loadSession(voiceData), 180000);
        })(),
      ]);
    }, { priority: 3, key: `warm|${voice.id}` });
    warmState.set(voiceId, 'ready');
    settlePiperProgress();
    return 'ready';
  } catch (err) {
    if (err?.code === 'stalled') resetPiperEngine();
    console.warn('Voice warm-up deferred', err);
    warmState.set(voiceId, 'failed');
    return 'failed';
  }
}

/* A tiny silent WAV, played on the user's tap to unlock audio on iOS.
   The same <audio> element is reused, so later async playback is allowed. */
let silentWavUrl = null;
function silentAudioSrc() {
  if (silentWavUrl) return silentWavUrl;
  const rate = 8000;
  const samples = 480;
  const buffer = new ArrayBuffer(44 + samples * 2);
  const view = new DataView(buffer);
  const write = (offset, text) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };
  write(0, 'RIFF'); view.setUint32(4, 36 + samples * 2, true); write(8, 'WAVE'); write(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  write(36, 'data'); view.setUint32(40, samples * 2, true);
  silentWavUrl = URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
  return silentWavUrl;
}

/* ── iOS-safe audio ───────────────────────────────────────────────
   Safari blocks media elements that were not started by a tap, which
   made narration stop after a refresh, a phone call or a lock screen.
   Web Audio stays unlocked once it has been resumed inside a gesture,
   so narration and previews keep playing through async generation. */
let sharedAudioCtx = null;
let gestureUnlockBound = false;

function configureAudioSession() {
  try {
    // iOS 17+: play as a media app, ignoring the ring/silent switch and
    // keeping audio alive when the screen locks.
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
  } catch {}
}

try { configureAudioSession(); } catch {}

export function audioContext() {
  if (sharedAudioCtx && sharedAudioCtx.state === 'closed') sharedAudioCtx = null;
  if (sharedAudioCtx) return sharedAudioCtx;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  try { sharedAudioCtx = new Ctx(); } catch { return null; }
  sharedAudioCtx.addEventListener?.('statechange', () => {
    if (sharedAudioCtx.state === 'interrupted') {
      try { sharedAudioCtx.resume(); } catch {}
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && sharedAudioCtx.state !== 'running') {
      try { sharedAudioCtx.resume(); } catch {}
    }
  });
  return sharedAudioCtx;
}

/* Call synchronously from a tap/click. It primes Web Audio and installs
   a page-wide gesture listener, so a suspended session self-heals the
   next time the user touches the screen. */
export function unlockAudio() {
  configureAudioSession();
  const ctx = audioContext();
  if (!ctx) return null;
  const kick = () => {
    try { ctx.resume(); } catch {}
    try {
      const buffer = ctx.createBuffer(1, 1, ctx.sampleRate || 22050);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(ctx.destination);
      src.start(0);
    } catch {}
  };
  kick();
  if (!gestureUnlockBound) {
    gestureUnlockBound = true;
    const resume = () => {
      configureAudioSession();
      try { sharedAudioCtx.resume(); } catch {}
    };
    document.addEventListener('pointerdown', resume, true);
    document.addEventListener('touchstart', resume, true);
    document.addEventListener('keydown', resume, true);
  }
  return ctx;
}

/* Previews keep using Web Audio, so this is unlocked from the preview tap.
   Live narration uses its own <audio> element and never needs an AudioContext. */

function decodeAudioBlob(ctx, blob) {
  return blob.arrayBuffer().then(bytes => new Promise((resolve, reject) => {
    let settled = false;
    let triedCopy = false;
    const done = buffer => { if (!settled) { settled = true; resolve(buffer); } };
    const fail = () => {
      if (settled) return;
      // Safari builds vary: a few need their own copy of the bytes.
      if (!triedCopy) { triedCopy = true; decode(false); return; }
      settled = true;
      reject(new Error('The generated audio could not be decoded.'));
    };
    const decode = copy => {
      let maybe;
      try { maybe = ctx.decodeAudioData(copy ? bytes.slice(0) : bytes, done, fail); }
      catch { fail(); return; }
      if (maybe?.then) maybe.then(done, fail);
    };
    decode(false);
  }));
}

/* ═══════════════════════════════════════════════════════════════════ */

/* Narration buffer tuning.
   Piper jobs cannot be interrupted once they start, so one oversized job
   holds every later sentence hostage. Chunks stay short enough that a single
   synthesis finishes quickly, and look-ahead is counted in chunks (not
   sentences) so a long paragraph is buffered end to end instead of stalling
   at every 800-character boundary. */
const PIPER_CHUNK_CHARS = 420;
/* Medium and high models synthesize more slowly; shorter chunks keep each
   job quick and let playback start while the rest is generated. */
const PIPER_CHUNK_CHARS_MEDIUM = 280;
const PIPER_CHUNK_CHARS_HIGH = 240;
const SYSTEM_CHUNK_CHARS = 240;
/* About 30–45 seconds of speech ahead. More than that only burns battery and
   memory; the reference reader keeps a similarly small window and refills it
   as playback advances. Slower voices keep more, shorter chunks queued. */
const LOOKAHEAD_CHUNKS = { low: 6, medium: 10, high: 12 };
const CLIP_CACHE_MAX = 14;
const CLIP_CACHE_MAX_BYTES = 48 * 1024 * 1024;
/* Phones and very small machines keep a shallower buffer. Safari does not
   expose deviceMemory, so an iPhone/iPad has to be recognised by its user
   agent; without this check the engine kept desktop-sized caches on iOS. */
const IS_IOS = (() => {
  try {
    const ua = navigator.userAgent || '';
    if (/iPhone|iPad|iPod/i.test(ua)) return true;
    return /Macintosh/.test(ua) && (navigator.maxTouchPoints || 0) > 1;
  } catch { return false; }
})();
export const constrainedDevice = (() => {
  if (IS_IOS) return true;
  try {
    const mem = Number(navigator.deviceMemory) || 0;
    return mem > 0 && mem <= 4;
  } catch { return false; }
})();
const LEAN = constrainedDevice;

function clipBytes(blob) {
  return blob?.size || 0;
}

function isAutoplayBlocked(err) {
  return err?.name === 'NotAllowedError'
    || /not allowed|autoplay|user gesture|user agent/i.test(String(err?.message || ''));
}

function notifyNarrationBlocked() {
  try { window.dispatchEvent(new CustomEvent('lumen:narration-blocked')); } catch {}
}

export class SpeechEngine {
  constructor({ onState, onSentence, onEnd, onError } = {}) {
    this.onState = onState || (() => {});
    this.onSentence = onSentence || (() => {});
    this.onEnd = onEnd || (() => {});
    this.onError = onError || (() => {});

    this.sentences = [];
    this.index = 0;
    this.state = 'idle'; // idle | loading | playing | paused
    this._chunks = [];
    this._chunkIndex = 0;
    this._token = 0;
    this._audio = null;
    this.voice = null;
    this._audioEl = null;
    this._keepAlive = null;
    this._primed = false;
    this._seekFraction = null;
    this._chunkSeekFraction = null;
    this._completed = false;
    this._stalledAt = 0;
    this._pendingAdvance = null;
    this._retryTimer = null;
    this._wantPlaying = false;
    this._chunkStartedAt = 0;
    this._audioUrl = null;
    this._playingKey = null;
    this._playingUrl = null;
    this._cache = new Map();
    this._inFlight = new Map();
    this._pauseTimer = null;
    this._wakeLock = null;
    this._errorStreak = 0;

    this._onVoices = () => {
      window.dispatchEvent(new CustomEvent('lumen:voices'));
    };
    try { speechSynthesis.addEventListener?.('voiceschanged', this._onVoices); } catch {}
    this._onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        // Screen locking: top up the ahead-buffer right now, before the
        // OS suspends timers and synthesis workers, so narration can
        // keep playing from generated clips while the phone is locked.
        if (this.state === 'playing' || this.state === 'loading') {
          try { this._prefetch(this.index, this._chunkIndex + 1, this._lookahead() * 3); } catch {}
        }
        return;
      }
      if (this.state === 'loading') this._chunkStartedAt = Date.now();
      this._stalledAt = 0;
      this._requestWakeLock();
      if (sharedAudioCtx && sharedAudioCtx.state !== 'running') {
        try { sharedAudioCtx.resume(); } catch {}
      }
      this._runPendingAdvance();
      // If the OS paused the current clip while locked, resume it at once.
      if (this.state === 'playing' && this._audio && this._audio.paused && !this._audio.ended) {
        this._audio.play().catch(() => {});
      }
      // If the OS killed playback while we were away, pick the book back up.
      if (this._wantPlaying && this.state === 'idle' && this.sentences.length) this.play();
    };
    document.addEventListener('visibilitychange', this._onVisibility);
    this._onAppResume = () => {
      if (this.state === 'loading') this._chunkStartedAt = Date.now();
      this._stalledAt = 0;
    };
    window.addEventListener('lumen:narration-resume', this._onAppResume);

    // If the OS or a headset pauses audio without pausing the session,
    // keep narration alive instead of silently stopping.
    this._watchdog = setInterval(() => {
      if (this.state === 'playing' && this._pendingAdvance) {
        this._runPendingAdvance();
      } else if (this.state === 'playing' && this._audio) {
        this._requestWakeLock();
        if (this._audio.ended) {
          this._audio.onended = null;
          this._audio = null;
          this._playingUrl = null;
          this._advanceChunk();
        } else if (this._audio.paused) {
          this._audio.play().catch(err => {
            if (this.state !== 'playing') return;
            if (isAutoplayBlocked(err)) {
              this._setState('paused');
              this._wantPlaying = true;
              notifyNarrationBlocked();
            }
          });
        }
      } else if (this.state === 'playing' && !this._audio) {
        // Playback state without a source: audio was interrupted before it
        // could start. Give it a moment, then restart the current chunk.
        this._requestWakeLock();
        if (!this._stalledAt) this._stalledAt = Date.now();
        else if (Date.now() - this._stalledAt > 2500) {
          this._stalledAt = 0;
          if (this.provider === 'piper') this._speakChunk();
        }
      } else if (this.state === 'loading') {
        this._requestWakeLock();
        // A worker that never answers would otherwise sit in "Preparing"
        // forever on a locked phone. Model downloads and session loads get a
        // generous window; actual synthesis gets a shorter one.
        const activeId = this.voice?.voiceId || getPrefs().tts.piperVoice;
        const quality = piperVoiceById(activeId)?.quality;
        const loadingAssets = ['downloading', 'checking', 'preparing'].includes(piperProgress.phase);
        const limit = loadingAssets ? 300000 : (quality === 'low' ? 90000 : 180000);
        if (this.provider === 'piper' && this._chunkStartedAt
          && document.visibilityState === 'visible'
          && Date.now() - this._chunkStartedAt > limit) {
          console.warn('Voice generation stalled', {
            voice: activeId, quality, phase: piperProgress.phase,
            waitingMs: Date.now() - this._chunkStartedAt,
          });
          this._chunkStartedAt = 0;
          resetPiperEngine();
          this._skipUnreadable(new Error('Voice generation stalled.'));
        }
      }
    }, 750);
  }

  get total() { return this.sentences.length; }
  get current() { return this.sentences[this.index] || null; }
  get provider() { return getPrefs().tts.provider; }
  get enabled() { return getPrefs().tts.enabled; }

  /* ── loading ─────────────────────────────────────────────────── */
  load(sentences = [], { autoplay = false, start = 0, startFraction = null, paused = false } = {}) {
    this._invalidate();
    this._wantPlaying = false;
    this.sentences = sentences;
    this._seekFraction = startFraction == null ? null : clampNum(startFraction, 0, 0.999);
    this._chunkSeekFraction = null;
    this._completed = false;
    this.index = Math.max(0, Math.min(start, sentences.length - 1));
    this._setState('idle');
    if (autoplay && sentences.length) this.play();
    else if (sentences.length) this.onSentence(sentences[this.index], this.index, { silent: true });
  }

  play() {
    if (!this.enabled) {
      this.onError('Narration is off. Turn it on in Settings → Voice & narration.');
      return;
    }
    if (!this.sentences.length) return;
    unlockAudio();
    if (this.state === 'paused') {
      if (this.provider === 'system') {
        this._setPlaying();
        this._speakSystemChunk();
      } else {
        const audio = this._audio;
        if (audio && !audio.ended && this._playingUrl === audio.src) {
          // Re-arm the events with a fresh token, then continue the same media
          // element exactly where it paused. Keeping one element is what lets
          // iOS carry the unlocked session across a long pause.
          this._armAudioEvents(audio);
          this._startKeepAlive();
          this._setState('playing');
          this._requestWakeLock();
          audio.play().catch(err => {
            if (this.state !== 'playing') return;
            if (isAutoplayBlocked(err)) {
              // Keep the generated clip and the element; the next tap can
              // resume it without regenerating or skipping the sentence.
              this._setState('paused');
              this._wantPlaying = true;
              notifyNarrationBlocked();
              return;
            }
            this._audio = null;
            this._playingUrl = null;
            this._skipUnreadable(err);
          });
        } else {
          // The previous load may have been interrupted, or its worker may
          // have hung while we were paused. Start from a clean queue.
          if (this.provider === 'piper') this._recoverVoice();
          this._startSentence(this.index);
        }
      }
      return;
    }
    if (this.state === 'playing' || this.state === 'loading') return;
    this._primeAudio();
    this._startSentence(this.index);
  }

  // Called synchronously from a tap so iOS allows the later async playback.
  _primeAudio() {
    if (this.provider !== 'piper') return;
    this._startKeepAlive();
    if (!this._audioEl) this._mediaElement();
    if (this._primed) return;
    const audio = this._audioEl;
    this._primed = true;
    try {
      const silent = silentAudioSrc();
      audio.src = silent;
      audio.volume = 0.0001;
      const p = audio.play();
      p?.then?.(() => {
        if (audio.src === silent) {
          try { audio.pause(); audio.currentTime = 0; } catch {}
        }
      }).catch?.(() => { this._primed = false; });
    } catch {
      this._primed = false;
    }
  }

  pause() {
    if (this.state !== 'playing' && this.state !== 'loading') return;
    this._wantPlaying = false;
    this._token++;
    clearTimeout(this._retryTimer);
    this._retryTimer = null;
    clearTimeout(this._resumeTimer);
    this._resumeTimer = null;
    clearTimeout(this._pauseTimer);
    this._pauseTimer = null;
    this._pendingAdvance = null;
    this._stopKeepAlive();
    if (this.provider === 'system') {
      try { speechSynthesis.cancel(); } catch {}
    } else {
      if (this._audio) {
        try { this._audio.pause(); } catch {}
      }
    }
    this._setState('paused');
    this._releaseWakeLock();
  }

  stop({ keepIndex = true } = {}) {
    this._wantPlaying = false;
    this._invalidate();
    this._stopKeepAlive();
    this._setState('idle');
    // A stop at the end of a chapter/book can happen while already idle;
    // notify the UI anyway so it does not keep claiming that it is listening.
    this.onState('idle');
    if (!keepIndex) this.index = 0;
    this._releaseWakeLock();
  }

  next() {
    if (!this.sentences.length) return;
    this._seekFraction = null;
    this._chunkSeekFraction = null;
    const wasPlaying = this.state === 'playing' || this.state === 'loading';
    this._startSentence(Math.min(this.index + 1, this.sentences.length - 1), { autoplay: wasPlaying });
  }

  prev() {
    if (!this.sentences.length) return;
    this._seekFraction = null;
    this._chunkSeekFraction = null;
    const wasPlaying = this.state === 'playing' || this.state === 'loading';
    this._startSentence(Math.max(0, this.index - 1), { autoplay: wasPlaying });
  }

  restart() {
    if (!this.sentences.length) return;
    this._seekFraction = null;
    this._chunkSeekFraction = null;
    const wasActive = this.state === 'playing' || this.state === 'loading' || this.state === 'paused';
    this._invalidate();
    this._startSentence(this.index, { autoplay: wasActive });
  }

  /* A worker that hung can leave the Piper job queue blocked forever. Throw
     away the queue and engine, then retry the current sentence from clean
     state. Used by the dock retry button and by play() after a load that was
     interrupted while paused. */
  _recoverVoice() {
    resetPiperEngine();
    this._inFlight.clear();
    this._errorStreak = 0;
    this._chunkStartedAt = 0;
  }

  recover() {
    if (!this.sentences.length) return;
    if (this.provider !== 'piper') { this.restart(); return; }
    this._invalidate();
    this._recoverVoice();
    this._wantPlaying = true;
    this._startSentence(this.index, { autoplay: true });
  }

  setRate(rate) {
    setTtsPrefs({ rate });
    const r = Math.max(0.5, Math.min(2, Number(rate) || 1));
    if (this.provider !== 'system' && this._audio) {
      try { this._audio.playbackRate = r; } catch {}
    }
  }

  _getClipProgress() {
    if (this._audio && Number.isFinite(this._audio.duration) && this._audio.duration > 0) {
      return { position: this._audio.currentTime || 0, duration: this._audio.duration };
    }
    return null;
  }

  getSentenceProgress() {
    if (this._completed) return 1;
    if (!this._chunks.length) return this._seekFraction ?? 0;
    const units = this._chunks.map(speechUnits);
    const total = units.reduce((sum, value) => sum + value, 0) || 1;
    let local = this._seekFraction ?? this._chunkSeekFraction ?? 0;
    const clip = this._getClipProgress();
    if (clip) local = clip.position / clip.duration;
    if (this.provider === 'system' && Number.isFinite(this._systemChunkFraction)) local = this._systemChunkFraction;
    const before = units.slice(0, this._chunkIndex).reduce((sum, value) => sum + value, 0);
    return Math.max(0, Math.min(1, (before + units[this._chunkIndex] * local) / total));
  }

  seekToSentence(index, fraction = 0) {
    if (!this.sentences.length) return false;
    this.cancelPrefetch();
    const target = Math.max(0, Math.min(this.sentences.length - 1, Math.floor(Number(index) || 0)));
    const wasPlaying = this.state === 'playing' || this.state === 'loading';
    const wasPaused = this.state === 'paused';
    this._seekFraction = clampNum(fraction, 0, 0.999);
    this._completed = false;
    this._startSentence(target, { autoplay: wasPlaying, silent: !wasPlaying });
    if (wasPaused) this._setState('paused');
    return true;
  }

  setVoiceOverride(voice) {
    const next = voice?.voiceId ? voice : null;
    const same = JSON.stringify(next) === JSON.stringify(this.voice);
    this.voice = next;
    if (!same) this._clearCache();
  }

  applyVoiceChange() {
    this.voice = null;
    this._clearCache();
    // A new voice needs a new ONNX session anyway; resetting also clears any
    // jobs left behind by the previous voice.
    if (this.provider === 'piper') resetPiperEngine();
    if (this.state === 'playing' || this.state === 'loading') this.restart();
  }

  destroy() {
    this.stop();
    try { speechSynthesis.removeEventListener?.('voiceschanged', this._onVoices); } catch {}
    document.removeEventListener('visibilitychange', this._onVisibility);
    window.removeEventListener('lumen:narration-resume', this._onAppResume);
    clearInterval(this._watchdog);
    this._clearCache();
    this.sentences = [];
    if (this._audioEl) {
      try { this._audioEl.pause(); } catch {}
      try { this._audioEl.removeAttribute('src'); this._audioEl.load(); } catch {}
      this._audioEl = null;
    }
    this._releaseWakeLock();
  }

  /* ── sentence handling ───────────────────────────────────────── */
  _startSentence(i, { autoplay = true, silent = false } = {}) {
    if (!this.sentences[i]) return;
    this._invalidate();
    this._chunks = [];
    this._chunkIndex = 0;
    this._chunkSeekFraction = null;
    this._systemChunkFraction = null;
    this._completed = false;
    this.index = i;
    const sentence = this.sentences[i];
    this.onSentence(sentence, i, { silent });
    if (!autoplay) { this._setState('idle'); return; }

    const text = cleanForSpeech(sentence.text);
    this._wantPlaying = true;
    if (!text) {
      this._seekFraction = null;
      this._advanceSentence();
      return;
    }

    this._chunks = splitLongText(text, this.provider === 'piper' ? this._piperChunkSize() : SYSTEM_CHUNK_CHARS);
    const seekFraction = this._seekFraction;
    // Fast first audio: when the opening chunk is not cached yet, speak a
    // shorter first piece right away and generate the rest behind it.
    if (this.provider === 'piper' && seekFraction == null && this._chunks.length > 1 && this._chunks[0].length > 200) {
      let cached = false;
      try { cached = this._cache.has(this._cacheKey(this._chunks[0], this._effectiveVoice(sentence.text))); } catch {}
      if (!cached) {
        const cut = this._chunks[0].lastIndexOf(' ', 170);
        if (cut >= 90) {
          const head = this._chunks[0].slice(0, cut).trim();
          const rest = this._chunks[0].slice(cut).trim();
          if (head && rest) {
            this._chunks = [head, ...splitLongText(rest, this._piperChunkSize()), ...this._chunks.slice(1)].filter(Boolean);
          }
        }
      }
    }
    this._seekFraction = null;
    this._chunkIndex = 0;
    this._chunkSeekFraction = null;
    if (seekFraction != null && this.provider !== 'system') {
      const chunkUnits = this._chunks.map(speechUnits);
      const totalUnits = chunkUnits.reduce((sum, units) => sum + units, 0) || 1;
      let targetUnits = seekFraction * totalUnits;
      while (this._chunkIndex < chunkUnits.length - 1 && targetUnits >= chunkUnits[this._chunkIndex]) {
        targetUnits -= chunkUnits[this._chunkIndex];
        this._chunkIndex++;
      }
      this._chunkSeekFraction = clampNum(targetUnits / chunkUnits[this._chunkIndex], 0, 0.999);
    }
    this._setPlaying();
    this._speakChunk();
    this._prefetch(i);
  }

  _speakChunk() {
    if (!this._chunks.length) { this._advanceSentence(); return; }
    const chunk = this._chunks[this._chunkIndex];
    if (this.provider === 'system') this._speakSystemChunk(chunk);
    else {
      this._speakAudioChunk(chunk);
      // Keep the buffer full while this chunk plays: the rest of the current
      // sentence first, then as many following sentences as the budget allows.
      this._prefetch(this.index, this._chunkIndex + 1);
    }
  }

  _speakSystemChunk(chunkOverride) {
    const chunk = chunkOverride || this._chunks[this._chunkIndex];
    if (!chunk) { this._advanceSentence(); return; }
    const prefs = getPrefs().tts;
    if (!('speechSynthesis' in window)) {
      this._fail('This browser does not support speech synthesis. Try Safari, Chrome or Edge.');
      return;
    }
    try { speechSynthesis.cancel(); } catch {}

    const token = ++this._token;
    const utter = new SpeechSynthesisUtterance(chunk);
    this._systemChunkFraction = 0;
    const voice = findVoice(prefs.voiceURI) || englishVoices()[0] || null;
    if (voice) { utter.voice = voice; utter.lang = voice.lang; }
    utter.rate = clampNum(prefs.rate, 0.5, 2);
    utter.pitch = clampNum(prefs.pitch, 0, 2);
    utter.volume = clampNum(prefs.volume ?? 0.9, 0, 1);

    utter.onend = () => {
      if (token !== this._token) return;
      this._systemChunkFraction = 1;
      this._advanceChunk();
    };
    utter.onboundary = event => {
      if (token !== this._token || !Number.isFinite(event.charIndex)) return;
      this._systemChunkFraction = Math.max(0, Math.min(1, event.charIndex / Math.max(1, chunk.length)));
    };
    utter.onerror = e => {
      if (token !== this._token) return;
      if (['canceled', 'interrupted', 'not-allowed'].includes(e.error)) return;
      this._fail(`Speech stopped: ${e.error || 'unknown error'}`);
    };
    setTimeout(() => {
      if (token !== this._token) return;
      try { speechSynthesis.speak(utter); } catch (e) { this._fail(e.message); }
    }, 20);
  }

  /* Narration uses one media element for every clip. Unlike Web Audio, the
     element keeps the unlocked session through a multi-second generation gap,
     a phone call or a locked screen on iOS, and it never holds decoded
     float audio in memory. This is the playback model used by Alexandria /
     PolyVox-style readers: generate a bounded queue of clips, play them in
     order, and hand the same element the next blob. */
  _armAudioEvents(audio) {
    const token = ++this._token;
    const url = this._playingUrl;
    const isCurrent = () => token === this._token
      && this._audio === audio
      && this._playingUrl === url
      && audio.src === url;
    audio.onended = () => {
      // Browsers can deliver a stale ended event after a seek or a source
      // replacement. Only a real end of the active source advances.
      if (!isCurrent() || !audio.ended) return;
      this._audio = null;
      this._playingUrl = null;
      this._advanceChunk();
    };
    audio.onerror = () => {
      if (!isCurrent()) return;
      this._audio = null;
      this._playingUrl = null;
      this._skipUnreadable(new Error('The generated audio could not be played.'));
    };
    return { token, isCurrent };
  }

  async _speakAudioChunk(chunk) {
    const token = ++this._token;
    this._chunkStartedAt = Date.now();
    this._setState('loading');
    const sentenceText = this.sentences[this.index]?.text || chunk;
    const effective = this._effectiveVoice(sentenceText);
    let entry;
    try {
      entry = await this._getAudio(chunk, true, effective);
    } catch (err) {
      if (token !== this._token) return;
      // iOS can drop the first wasm generation after an interruption;
      // retry once before treating the sentence as unreadable.
      try {
        await new Promise(r => setTimeout(r, 250));
        if (token !== this._token) return;
        entry = await this._getAudio(chunk, true, effective);
      } catch (err2) {
        if (token !== this._token) return;
        // A wedged worker needs a restart, not just a retry: reset the
        // engine and try once more before giving up on this sentence.
        try {
          resetPiperEngine();
          await new Promise(r => setTimeout(r, 400));
          if (token !== this._token) return;
          entry = await this._getAudio(chunk, true, effective);
        } catch (err3) {
          if (token !== this._token) return;
          this._skipUnreadable(err3 || err2 || err);
          return;
        }
      }
    }
    if (token !== this._token) return;

    const prefs = getPrefs().tts;
    const audio = this._mediaElement();
    try { audio.pause(); } catch {}
    audio.onended = null;
    audio.onerror = null;
    const seekFraction = this._chunkSeekFraction;
    this._chunkSeekFraction = null;
    try { audio.setAttribute('playsinline', ''); } catch {}
    this._playingKey = entry.key || null;
    this._playingUrl = entry.url;
    this._audioUrl = entry.url;
    this._audio = audio;
    audio.src = entry.url;
    audio.volume = clampNum(prefs.volume ?? 0.9, 0, 1);
    audio.playbackRate = clampNum(prefs.rate, 0.5, 2);
    audio.preservesPitch = true;

    const { isCurrent } = this._armAudioEvents(audio);

    if (seekFraction != null && seekFraction > 0) {
      const seekWhenReady = () => {
        if (!isCurrent()) return;
        const duration = audio.duration;
        if (!Number.isFinite(duration) || duration <= 0) return;
        try { audio.currentTime = Math.min(duration * seekFraction, Math.max(0, duration - 0.05)); } catch {}
      };
      if (Number.isFinite(audio.duration) && audio.duration > 0) seekWhenReady();
      else audio.addEventListener('loadedmetadata', seekWhenReady, { once: true });
    }

    try {
      await audio.play();
      if (!isCurrent()) {
        if (this._audio === audio) { try { audio.pause(); } catch {} }
        return;
      }
      this._errorStreak = 0;
      this._stalledAt = 0;
      this._chunkStartedAt = 0;
      this._startKeepAlive();
      this._setState('playing');
      this._requestWakeLock();
    } catch (err) {
      if (!isCurrent()) return;
      if (isAutoplayBlocked(err)) {
        // iOS can pause the media element after a call or a lock and refuse
        // to start it again without a gesture. Keep the clip so the banner's
        // tap resumes this exact sentence instead of skipping through the book.
        this._chunkStartedAt = 0;
        this._setState('paused');
        this._wantPlaying = true;
        notifyNarrationBlocked();
        return;
      }
      // Keep the element unlocked, but report the stall so the retry logic
      // can restart this chunk; a later touch also resumes the session.
      this._audio = null;
      this._playingUrl = null;
      this._skipUnreadable(err);
    }
  }

  _advanceChunk() {
    if (this._chunkIndex + 1 < this._chunks.length) {
      this._chunkIndex++;
      this._speakChunk();
      return;
    }
    this._advanceSentence();
  }

  _advanceSentence() {
    if (this.index + 1 >= this.sentences.length) {
      this._token++;
      this._completed = true;
      // Keep the audio session and wake lock alive across the chapter
      // hand-off that the reader performs from onEnd(). Releasing them here
      // let iOS drop the session between chapters, so the next chapter never
      // started on its own.
      this._setState('idle');
      this.onEnd();
      return;
    }
    const next = this.index + 1;
    // A timer between sentences can be frozen on a locked phone, which made
    // narration stop at the end of a page. In the background, continue now.
    const background = document.visibilityState === 'hidden' || !document.hasFocus();
    // A short breath between sentences stops narration sounding rushed. In
    // the background the pause is skipped: iOS can freeze the timer and leave
    // the next sentence waiting until the screen wakes.
    const pauseMs = background
      ? 0
      : Math.round(clampNum(getPrefs().tts.sentencePause ?? 0.15, 0, 1.5) * 1000);
    if (pauseMs > 0) {
      const token = this._token;
      clearTimeout(this._pauseTimer);
      this._pendingAdvance = { index: next, token, at: Date.now() + pauseMs + 400 };
      this._pauseTimer = setTimeout(() => {
        if (token !== this._token) return;
        this._pendingAdvance = null;
        this._startSentence(next, { autoplay: true });
      }, pauseMs);
    } else {
      this._pendingAdvance = null;
      this._startSentence(next, { autoplay: true });
    }
  }

  _runPendingAdvance() {
    const pending = this._pendingAdvance;
    if (!pending) return;
    if (Date.now() < pending.at) return;
    this._pendingAdvance = null;
    clearTimeout(this._pauseTimer);
    this._pauseTimer = null;
    if (pending.token !== this._token) return;
    this._startSentence(pending.index, { autoplay: true });
  }

  _setPlaying() {
    this._setState('playing');
    this._requestWakeLock();
  }

  _setState(state) {
    if (this.state === state) return;
    this.state = state;
    this.onState(state);
  }

  _skipUnreadable(err) {
    this._errorStreak = (this._errorStreak || 0) + 1;
    console.warn('Narration problem, retrying', err);
    if (this._errorStreak % 2 === 0) resetPiperEngine();
    const attempt = this._errorStreak;
    const delay = Math.min(4000, 600 * attempt);
    clearTimeout(this._retryTimer);
    this._retryTimer = setTimeout(() => {
      this._retryTimer = null;
      if (this.state === 'paused' || this.state === 'idle' || !this.sentences.length) return;
      if (attempt > 3) {
        // This sentence refuses to render; skip it but keep the book going.
        this._errorStreak = 0;
        this._advanceSentence();
      } else {
        this._speakChunk();
      }
    }, delay);
  }

  _fail(message) {
    this._wantPlaying = false;
    this._invalidate();
    this._stopKeepAlive();
    this._setState('idle');
    this._releaseWakeLock();
    this.onError(message);
  }

  _invalidate() {
    this._token++;
    clearTimeout(this._pauseTimer);
    this._pauseTimer = null;
    clearTimeout(this._retryTimer);
    this._retryTimer = null;
    clearTimeout(this._resumeTimer);
    this._resumeTimer = null;
    this._pendingAdvance = null;
    this._chunkStartedAt = 0;
    this._playingKey = null;
    this._playingUrl = null;
    this._stalledAt = 0;
    try { speechSynthesis.cancel(); } catch {}
    if (this._audio) {
      try { this._audio.pause(); } catch {}
      this._audio.onended = null;
      this._audio.onerror = null;
      this._audio = null;
    }
  }

  /* ── Piper audio fetch / cache ──────────────────────────────── */
  _effectiveVoice(text = '') {
    const tts = getPrefs().tts;
    const narrEq = tts.eq || {};
    if (this.voice?.voiceId) {
      return { voiceId: this.voice.voiceId, speaker: Number(this.voice.speaker) || 0, eq: this.voice.eq || narrEq };
    }
    const voiceId = tts.piperVoice;
    const voice = piperVoiceById(voiceId);
    const cast = tts.cast;
    if (cast?.enabled && cast.voiceId === voiceId && voice?.num_speakers > 1) {
      const character = characterMatch(text, cast.characters);
      if (character) {
        return { voiceId, speaker: Number(character.speaker) || 0, eq: character.eq || cast.eq || narrEq };
      }
      if (isDialogueText(text)) {
        const speaker = Number(cast.dialogueSpeaker);
        if (Number.isFinite(speaker) && speaker >= 0) {
          return { voiceId, speaker, eq: cast.eq || narrEq };
        }
      }
    }
    return { voiceId, speaker: Number(tts.piperSpeaker) || 0, eq: narrEq };
  }

  _cacheKey(text, voice = null) {
    const tts = getPrefs().tts;
    const v = voice || this._effectiveVoice(text);
    const eq = v.eq || tts.eq || {};
    return `${tts.provider}|${v.voiceId}|${v.speaker}|${tts.rate}|${eqKey(eq)}|${text}`;
  }

  /* Generate upcoming text without changing the current sentence.
     The budget is counted in chunks, and every chunk of a long sentence is
     queued — not just its first 800 characters. */
  _lookahead() {
    const voice = piperVoiceById(getPrefs().tts.piperVoice);
    const size = LOOKAHEAD_CHUNKS[voice?.quality] || LOOKAHEAD_CHUNKS.medium;
    return LEAN ? Math.max(3, Math.round(size * 0.6)) : size;
  }

  _piperChunkSize() {
    const tts = getPrefs().tts;
    const id = this.voice?.voiceId || tts.piperVoice;
    const quality = piperVoiceById(id)?.quality;
    return quality === 'medium'
      ? PIPER_CHUNK_CHARS_MEDIUM
      : quality === 'high' ? PIPER_CHUNK_CHARS_HIGH : PIPER_CHUNK_CHARS;
  }

  _chunkText(text) {
    return splitLongText(text, this._piperChunkSize());
  }

  /* The next chunks to speak, starting at sentence `index`, chunk `fromChunk`. */
  _chunkList(index, fromChunk = 0, budget = this._lookahead()) {
    const out = [];
    for (let i = index; i < this.sentences.length && out.length < budget; i++) {
      const raw = this.sentences[i]?.text || '';
      const text = cleanForSpeech(raw);
      if (!text) continue;
      const voice = this._effectiveVoice(raw);
      const chunks = this._chunkText(text);
      for (let c = i === index ? fromChunk : 0; c < chunks.length && out.length < budget; c++) {
        out.push({ text: chunks[c], voice });
      }
    }
    return out;
  }

  prefetchTexts(texts = [], budget = Math.min(4, this._lookahead())) {
    if (this.provider !== 'piper') return;
    // Called when a book opens or the next chapter is near: enough to start
    // instantly, without spending a phone's battery on a whole chapter that
    // may never be heard. Playback fills the rest of the buffer as it goes.
    // The next chapter gets a larger budget so a chapter boundary never has
    // to wait for its first sentence.
    let left = Math.max(1, Number(budget) || 1);
    for (const text of texts) {
      if (left <= 0) break;
      const clean = cleanForSpeech(text);
      if (!clean) continue;
      const voice = this._effectiveVoice(text);
      for (const chunk of this._chunkText(clean)) {
        if (left <= 0) break;
        const key = this._cacheKey(chunk, voice);
        if (this._cache.has(key)) continue;
        if (this._inFlight.has(key)) { left--; continue; }
        this._getAudio(chunk, false, voice).catch(() => {});
        left--;
      }
    }
  }

  async _getAudio(text, urgent = false, voice = null) {
    if (this.provider !== 'piper') throw new Error('No neural voice is selected.');
    const effective = voice || this._effectiveVoice(text);
    const key = this._cacheKey(text, effective);
    const hit = this._cache.get(key);
    if (hit) {
      hit.at = Date.now();
      return hit;
    }
    if (this._inFlight.has(key)) {
      if (urgent) promotePiperJob(key);
      return this._inFlight.get(key);
    }

    const voiceId = effective.voiceId;
    const speaker = effective.speaker;
    const promise = (async () => {
      // A clip generated earlier can be reused even though the voice engine is
      // still cold, so reopening a book no longer waits for Piper to load.
      const stored = await getCachedClip(key).catch(() => null);
      if (stored) {
        const entry = { url: URL.createObjectURL(stored), blob: stored, key, at: Date.now() };
        this._cache.set(key, entry);
        this._trimCache();
        return entry;
      }
      const blob = await piperGenerate(text, voiceId, speaker, { priority: urgent ? 0 : 2, key, eq: effective.eq });
      queueClipWrite(key, blob);
      const entry = { url: URL.createObjectURL(blob), blob, key, at: Date.now() };
      this._cache.set(key, entry);
      this._trimCache();
      return entry;
    })().finally(() => this._inFlight.delete(key));

    this._inFlight.set(key, promise);
    return promise;
  }

  _prefetch(sentenceIndex, fromChunk = 0, budgetOverride = 0) {
    if (this.provider !== 'piper') return;
    // Fill the buffer from the current position forward. Jobs yield to the
    // chunk being spoken, and cached clips are skipped without spending budget.
    const budget = budgetOverride || this._lookahead();
    let pending = 0;
    for (const { text, voice } of this._chunkList(sentenceIndex, fromChunk, budget * 3)) {
      if (pending >= budget) break;
      const key = this._cacheKey(text, voice);
      if (this._cache.has(key)) continue;
      if (this._inFlight.has(key)) { pending++; continue; }
      this._getAudio(text, false, voice).catch(() => {});
      pending++;
    }
  }

  cancelPrefetch() {
    for (const key of cancelPiperPrefetch()) this._inFlight.delete(key);
  }

  _trimCache() {
    const maxBytes = LEAN ? CLIP_CACHE_MAX_BYTES / 2 : CLIP_CACHE_MAX_BYTES;
    let bytes = 0;
    for (const entry of this._cache.values()) bytes += clipBytes(entry.blob);
    if (this._cache.size <= CLIP_CACHE_MAX && bytes <= maxBytes) return;
    const entries = [...this._cache.entries()].sort((a, b) => (a[1].at || 0) - (b[1].at || 0));
    const keep = Math.floor(CLIP_CACHE_MAX * 0.7);
    while ((this._cache.size > keep || bytes > maxBytes * 0.7) && entries.length) {
      const [key, entry] = entries.shift();
      // Never drop the clip that is playing right now.
      if (key === this._playingKey || !this._cache.has(key)) continue;
      this._cache.delete(key);
      URL.revokeObjectURL(entry.url);
      bytes -= clipBytes(entry.blob);
    }
  }

  _clearCache() {
    for (const entry of this._cache.values()) URL.revokeObjectURL(entry.url);
    this._cache.clear();
    this._inFlight.clear();
    this._playingKey = null;
    this._audioUrl = null;
  }

  /* ── wake lock ───────────────────────────────────────────────── */
  /* Media elements must live in the document: iOS/Android only keep
     reliably playing (and show lock-screen controls for) media that is
     attached to the page while the screen is locked. */
  _mediaElement() {
    if (this._audioEl) return this._audioEl;
    const el = document.createElement('audio');
    el.preload = 'auto';
    el.setAttribute('playsinline', '');
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;left:0;bottom:0';
    document.body.appendChild(el);
    this._audioEl = el;
    return el;
  }

  _startKeepAlive() {
    if (this.provider !== 'piper') return;
    if (!this._keepAlive) {
      const audio = new Audio(silentAudioSrc());
      audio.loop = true;
      audio.volume = 0.0001;
      audio.setAttribute('playsinline', '');
      audio.setAttribute('aria-hidden', 'true');
      audio.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;left:0;bottom:0';
      document.body.appendChild(audio);
      this._keepAlive = audio;
    }
    if (this._keepAlive.paused) this._keepAlive.play().catch(() => {});
  }

  _stopKeepAlive() {
    if (!this._keepAlive) return;
    try { this._keepAlive.pause(); } catch {}
    this._keepAlive = null;
  }

  async _requestWakeLock() {
    if (!('wakeLock' in navigator) || this._wakeLock) return;
    try {
      this._wakeLock = await navigator.wakeLock.request('screen');
      this._wakeLock.addEventListener?.('release', () => { this._wakeLock = null; });
    } catch {}
  }

  _releaseWakeLock() {
    try { this._wakeLock?.release?.(); } catch {}
    this._wakeLock = null;
  }
}

function clampNum(n, min, max) {
  const v = Number(n);
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
}

function speechUnits(text) {
  return Math.max(1, (String(text || '').match(/[\p{L}\p{M}\p{N}]/gu) || []).length);
}

/* ── One-off preview used by settings / voice picker ───────────────── */
let previewAudio = null;
let previewUrl = null;
let previewSource = null;
let previewGain = null;
let previewToken = 0;

export function stopPreview() {
  previewToken++;
  try { speechSynthesis.cancel(); } catch {}
  if (previewSource) {
    try { previewSource.onended = null; previewSource.stop(); } catch {}
    try { previewSource.disconnect(); } catch {}
    previewSource = null;
  }
  if (previewGain) {
    try { previewGain.disconnect(); } catch {}
    previewGain = null;
  }
  if (previewAudio) {
    try { previewAudio.pause(); } catch {}
    previewAudio = null;
  }
  if (previewUrl) {
    URL.revokeObjectURL(previewUrl);
    previewUrl = null;
  }
}

export async function previewSpeech(tts, text = 'This is how I’ll read your book — warm, clear, and unhurried.') {
  stopPreview();
  const token = previewToken;
  if (!tts.enabled) return;
  configureAudioSession();

  if (tts.provider === 'system') {
    unlockAudio();
    if (!('speechSynthesis' in window)) throw new Error('Speech synthesis is not available in this browser.');
    const utter = new SpeechSynthesisUtterance(text);
    const voice = findVoice(tts.voiceURI) || englishVoices()[0] || null;
    if (voice) { utter.voice = voice; utter.lang = voice.lang; }
    utter.rate = clampNum(tts.rate, 0.5, 2);
    utter.pitch = clampNum(tts.pitch, 0, 2);
    utter.volume = clampNum(tts.volume ?? 0.9, 0, 1);
    speechSynthesis.speak(utter);
    return;
  }

  // Unlock audio inside the tap, before the long generation. Web Audio
  // survives the async gap; the media element is only a fallback.
  const ctx = unlockAudio();
  let audio = null;
  if (!ctx) {
    audio = new Audio(silentAudioSrc());
    previewAudio = audio;
    audio.volume = 0.0001;
    audio.play().catch(() => {});
  }

  const blob = await piperGenerate(text, tts.piperVoice, tts.piperSpeaker, {
    priority: 0,
    key: `preview|${tts.piperVoice}|${tts.piperSpeaker || 0}|${text}`,
    eq: tts.eq,
  });
  if (token !== previewToken) return; // cancelled while generating

  if (ctx) {
    try {
      const buffer = await decodeAudioBlob(ctx, blob);
      if (token !== previewToken) return;
      if (ctx.state !== 'running') {
        try { await ctx.resume(); } catch {}
      }
      previewGain = ctx.createGain();
      previewGain.gain.value = clampNum(tts.volume ?? 0.9, 0, 1);
      previewGain.connect(ctx.destination);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.playbackRate.value = clampNum(tts.rate, 0.5, 2);
      src.connect(previewGain);
      src.onended = () => { clearPreviewAudio(); };
      previewSource = src;
      src.start(0);
      return;
    } catch {
      // fall through to the media element path
    }
  }

  const fallback = audio || new Audio(silentAudioSrc());
  previewAudio = fallback;
  try { fallback.pause(); fallback.currentTime = 0; } catch {}
  previewUrl = URL.createObjectURL(blob);
  try { fallback.setAttribute('playsinline', ''); } catch {}
  fallback.src = previewUrl;
  fallback.volume = clampNum(tts.volume ?? 0.9, 0, 1);
  fallback.playbackRate = clampNum(tts.rate, 0.5, 2);
  fallback.preservesPitch = true;
  fallback.onended = () => { clearPreviewAudio(); };
  await fallback.play();
}

function clearPreviewAudio() {
  if (previewSource) {
    try { previewSource.onended = null; previewSource.stop(); } catch {}
    try { previewSource.disconnect(); } catch {}
    previewSource = null;
  }
  if (previewGain) {
    try { previewGain.disconnect(); } catch {}
    previewGain = null;
  }
  if (previewAudio) {
    try { previewAudio.pause(); } catch {}
    previewAudio = null;
  }
  if (previewUrl) {
    URL.revokeObjectURL(previewUrl);
    previewUrl = null;
  }
}
