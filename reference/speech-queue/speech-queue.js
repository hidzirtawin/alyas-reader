/* SpeechQueue — a small, dependency-free streaming narration player.
 *
 * It turns a long article into short text chunks and plays them through ONE
 * native <audio> element. A bounded amount of audio is generated ahead, the
 * current chunk always takes priority, and a hung generator can be reset
 * without blocking the rest of the article.
 *
 * The actual speech engine is pluggable:
 *
 *   const queue = new SpeechQueue({
 *     synthesize: async (text, { signal }) => myTts(text, { signal }), // Blob | ArrayBuffer | URL
 *   });
 *
 *   queue.load(articleText, { autoplay: true });
 *
 * See README.md for Piper and Cloudflare examples.
 */

import { normalizeForSpeech } from './text-normalize.js';

const DEFAULT_MIME = 'audio/mpeg';
const VERSION = 'v1';

/* ── text splitting ─────────────────────────────────────────────── */

let sentenceSegmenter = null;

export function splitSentences(text = '') {
  const clean = String(text).replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  try {
    if (typeof Intl !== 'undefined' && Intl.Segmenter) {
      sentenceSegmenter ||= new Intl.Segmenter(undefined, { granularity: 'sentence' });
      const parts = [...sentenceSegmenter.segment(clean)]
        .map(part => part.segment.trim())
        .filter(Boolean);
      if (parts.length) return parts;
    }
  } catch {}
  const parts = clean.match(/[^.!?…]+[.!?…]+["'”’)]*|[^.!?…]+$/g) || [clean];
  return parts.map(part => part.trim()).filter(Boolean);
}

/* Split one sentence at the latest natural boundary near maxChars. */
export function chunkSentence(sentence = '', maxChars = 320) {
  let rest = String(sentence).replace(/\s+/g, ' ').trim();
  if (!rest) return [];
  if (rest.length <= maxChars) return [rest];
  const out = [];
  while (rest.length > maxChars) {
    const window = rest.slice(0, maxChars + 1);
    let cut = -1;
    for (const pattern of [/[.!?…]["'”’)]?\s/g, /[;:]\s/g, /,\s/g, /\s/g]) {
      let match;
      let last = -1;
      while ((match = pattern.exec(window))) last = match.index + match[0].length;
      if (last > maxChars * 0.45) { cut = last; break; }
    }
    if (cut <= 0) cut = rest.lastIndexOf(' ', maxChars);
    if (cut <= 0) cut = maxChars;
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) out.push(rest);
  return out;
}

export function buildSegments(input, { chunkChars = 320, normalize = true } = {}) {
  let sentences;
  if (Array.isArray(input)) {
    // Sentence array: keep the boundaries 1:1 so callers can map sentence
    // indices back to their own structures (word/range highlighting).
    sentences = input
      .map(item => normalize ? normalizeForSpeech(item) : String(item))
      .map(s => s.trim())
      .filter(Boolean);
  } else {
    sentences = splitSentences(normalize ? normalizeForSpeech(input) : String(input));
  }
  const segments = [];
  sentences.forEach((sentence, sentenceIndex) => {
    for (const text of chunkSentence(sentence, chunkChars)) {
      if (text) segments.push({ text, sentenceIndex });
    }
  });
  return { sentences, segments };
}

/* ── queue ──────────────────────────────────────────────────────── */

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, Number(value) || 0));
}

function isAutoplayBlocked(err) {
  return err?.name === 'NotAllowedError'
    || /not allowed|autoplay|user gesture|user agent/i.test(String(err?.message || ''));
}

function defaultStorage() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const storage = window.localStorage;
    const probe = '__speech_queue_probe__';
    storage.setItem(probe, '1');
    storage.removeItem(probe);
    return storage;
  } catch {
    return null;
  }
}

/* A stable key derived from the article text, so auto-resume works with no
   configuration. Pass an explicit resumeKey if the text is dynamic. */
function deriveResumeKey(input) {
  const text = Array.isArray(input) ? input.join('\n') : String(input || '');
  const sample = text.length > 8000 ? text.slice(0, 4000) + text.slice(-4000) : text;
  let hash = 2166136261;
  for (let i = 0; i < sample.length; i++) {
    hash ^= sample.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `speech-queue:v1:${text.length}:${(hash >>> 0).toString(36)}`;
}


export class SpeechQueue {
  constructor({
    synthesize,
    audio = null,
    chunkChars = 320,
    lookahead = 8,
    normalize = true,
    sentencePauseMs = 150,
    rate = 1,
    volume = 1,
    voice = '',
    mimeType = DEFAULT_MIME,
    cache = null,
    cacheKey = null,
    memoryClips = 18,
    watchdogMs = 2000,
    loadTimeoutMs = 60000,
    maxRetries = 2,
    mediaSession = null,
    resumeKey = '',
    resume = true,
    autoResumeOnGesture = true,
    storage = null,
    saveIntervalMs = 3000,
    onResume = () => {},
    onState = () => {},
    onSegment = () => {},
    onSentence = () => {},
    onProgress = () => {},
    onBlocked = () => {},
    onError = () => {},
  } = {}) {
    if (typeof synthesize !== 'function') throw new TypeError('SpeechQueue needs a synthesize() function.');
    this.synthesize = synthesize;
    this.audio = audio || null;
    this._providedAudio = !!audio;
    this.chunkChars = Math.max(80, Number(chunkChars) || 320);
    this.lookahead = Math.max(1, Number(lookahead) || 8);
    this.normalize = normalize !== false;
    this.sentencePauseMs = Math.max(0, Number(sentencePauseMs) || 0);
    this.rate = clamp(rate, 0.5, 3);
    this.volume = clamp(volume, 0, 1);
    this.voice = voice;
    this.mimeType = mimeType;
    this.cache = cache;
    this.customCacheKey = cacheKey;
    this.memoryClips = Math.max(4, Number(memoryClips) || 18);
    this.loadTimeoutMs = Math.max(5000, Number(loadTimeoutMs) || 60000);
    this.maxRetries = Math.max(0, Number(maxRetries) || 0);
    this.mediaSessionInfo = mediaSession;
    this.resumeKey = resumeKey;
    this._explicitResumeKey = !!resumeKey;
    this.resume = resume !== false;
    this.autoResumeOnGesture = autoResumeOnGesture !== false;
    this.storage = storage || defaultStorage();
    this.saveIntervalMs = Math.max(750, Number(saveIntervalMs) || 3000);
    this._lastSave = 0;
    this._lastSentenceIndex = -1;
    this._resumeFraction = 0;
    this._gestureArmed = false;
    this._gestureHandler = null;

    this.onState = onState;
    this.onResume = onResume;
    this.onSegment = onSegment;
    this.onSentence = onSentence;
    this.onProgress = onProgress;
    this.onBlocked = onBlocked;
    this.onError = onError;

    this.sentences = [];
    this.segments = [];
    this.index = 0;
    this.state = 'idle'; // idle | loading | playing | paused | blocked | ended
    this._wantPlaying = false;
    this._token = 0;
    this._src = '';
    this._currentKey = '';
    this._errorStreak = 0;
    this._retryTimer = null;
    this._gapTimer = null;
    this._loadStartedAt = 0;
    this._lastProgressAt = 0;
    this._fraction = 0;

    this._memory = new Map();
    this._inFlight = new Map();
    this._jobs = [];
    this._jobSeq = 0;
    this._running = false;
    this._runVersion = 0;
    this._currentJob = null;

    this._watchdog = setInterval(() => this._tickWatchdog(), Math.max(500, Number(watchdogMs) || 2000));
    this._onVisibility = () => {
      if (document.visibilityState === 'hidden') this._saveResume(true);
      else if (this._wantPlaying && this.state === 'blocked') this.play();
    };
    this._onPageHide = () => this._saveResume(true);
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', this._onVisibility);
    if (typeof window !== 'undefined') window.addEventListener('pagehide', this._onPageHide);
  }

  get total() { return this.segments.length; }
  get current() { return this.segments[this.index] || null; }

  _setState(state, detail) {
    if (this.state === state) return;
    this.state = state;
    try { this.onState(state, detail); } catch {}
    this._updateMediaSession();
  }

  _bindAudio(audio) {
    if (!audio || audio.__speechQueueBound) return;
    audio.__speechQueueBound = true;
    audio.addEventListener('timeupdate', () => this._emitProgress());
    audio.addEventListener('durationchange', () => this._emitProgress());
  }

  _ensureAudio() {
    if (this.audio) { this._bindAudio(this.audio); return this.audio; }
    const audio = new Audio();
    audio.preload = 'auto';
    try { audio.setAttribute('playsinline', ''); } catch {}
    this._bindAudio(audio);
    this.audio = audio;
    return audio;
  }

  load(input, { start = null, autoplay, resumeKey = null, resume = null } = {}) {
    this.stop({ reset: true, silent: true });
    const explicitKey = resumeKey != null ? String(resumeKey) : '';
    if (resumeKey != null) {
      this.resumeKey = explicitKey;
      this._explicitResumeKey = !!explicitKey;
    }
    if (!this._explicitResumeKey) this.resumeKey = deriveResumeKey(input);
    if (resume === false) this._clearResume();
    const useResume = resume == null ? this.resume : resume !== false;
    const saved = start == null && useResume ? this._readResume() : null;
    const { sentences, segments } = buildSegments(input, { chunkChars: this.chunkChars, normalize: this.normalize });
    this.sentences = sentences;
    this.segments = segments;
    const target = start == null ? (saved?.index ?? 0) : start;
    const fraction = start == null ? clamp(saved?.fraction || 0, 0, 0.999) : 0;
    this.index = clamp(target, 0, Math.max(0, segments.length - 1));
    this._lastSentenceIndex = -1;
    this._resumeFraction = fraction;
    this._fraction = 0;
    this._errorStreak = 0;
    this._setState('idle');
    if (segments.length) {
      const segment = segments[this.index];
      try { this.onSegment({ index: this.index, total: segments.length, text: segment.text, sentenceIndex: segment.sentenceIndex }); } catch {}
    }
    if (saved && start == null) {
      try {
        this.onResume({
          index: this.index,
          total: segments.length,
          fraction,
          time: saved.time || 0,
          updatedAt: saved.updatedAt || 0,
        });
      } catch {}
    }
    // Automatic resume: only a saved position starts playback by itself.
    // First visits stay idle; pass autoplay:true to start anyway.
    const shouldPlay = autoplay === undefined ? !!saved : !!autoplay;
    if (shouldPlay && segments.length) this.play();
    return { resumed: !!saved, index: this.index, total: segments.length };
  }

  play() {
    if (!this.segments.length) return;
    this._disarmGestureResume();
    if (this.state === 'ended') this.index = 0;
    const audio = this.audio;
    const resumable = audio?.src && !audio.ended && this._src === audio.src
      && (this.state === 'paused' || this.state === 'blocked');
    if (resumable) {
      this._wantPlaying = true;
      this._armAudio(this._token);
      this._setState('playing');
      audio.play().catch(err => this._playFailed(err));
      return;
    }
    this._wantPlaying = true;
    const fraction = this._resumeFraction || this._fraction || 0;
    this._resumeFraction = 0;
    this._start(this.index, { fraction });
  }

  pause() {
    if (this.state !== 'loading' && this.state !== 'playing') return;
    this._clearGap();
    this._saveResume(true);
    this._disarmGestureResume();
    this._wantPlaying = false;
    this._token++;
    this._stopRetry();
    if (this.audio) { try { this.audio.pause(); } catch {} }
    this._setState('paused');
  }

  toggle() {
    if (this.state === 'playing' || this.state === 'loading') this.pause();
    else this.play();
  }

  next() {
    if (!this.segments.length) return;
    this._clearGap();
    this._errorStreak = 0;
    this._wantPlaying = true;
    this._start(Math.min(this.index + 1, this.segments.length - 1));
  }

  prev() {
    if (!this.segments.length) return;
    this._clearGap();
    this._errorStreak = 0;
    this._wantPlaying = true;
    this._start(Math.max(this.index - 1, 0));
  }

  seek(index, fraction = 0) {
    if (!this.segments.length) return;
    this._fraction = clamp(fraction, 0, 0.999);
    this._clearGap();
    this._errorStreak = 0;
    this._resetRunner();
    this._inFlight.clear();
    this._wantPlaying = true;
    this._start(clamp(Math.floor(index), 0, this.segments.length - 1), { fraction: this._fraction });
  }

  stop({ reset = true, silent = false } = {}) {
    this._clearGap();
    this._saveResume(true);
    this._disarmGestureResume();
    this._wantPlaying = false;
    this._token++;
    this._stopRetry();
    this._resetRunner();
    this._inFlight.clear();
    if (this.audio) {
      try { this.audio.pause(); } catch {}
      try { this.audio.onended = null; this.audio.onerror = null; } catch {}
      try { this.audio.removeAttribute('src'); this.audio.load(); } catch {}
    }
    this._src = '';
    this._currentKey = '';
    this._loadStartedAt = 0;
    this._fraction = 0;
    this._clearMediaSession();
    if (reset) {
      this.segments = [];
      this.sentences = [];
      this.index = 0;
    }
    if (!silent) this._setState('idle');
  }

  /* Speak a sample with a different voice without touching the article
     queue. If the article is playing, duck its volume to 15% for the sample
     and restore it when the sample ends. */
  async preview(text = 'This is how this voice sounds.', {
    voice = this.voice,
    rate = this.rate,
    volume = this.volume,
    duck = true,
  } = {}) {
    this.stopPreview();
    const token = ++this._previewToken;
    const controller = new AbortController();
    this._previewController = controller;
    const blend = duck && this.audio && !this.audio.paused ? this.audio.volume : null;
    this._previewBlend = blend;
    if (blend != null) {
      try { this.audio.volume = Math.max(0, Math.min(1, this.volume * 0.15)); } catch {}
    }
    try {
      const result = await this.synthesize(text, {
        signal: controller.signal,
        voice,
        key: `preview|${voice}|${text}`,
        index: this.index,
      });
      if (token !== this._previewToken) return null;
      let url = '';
      let owned = false;
      if (typeof result === 'string') url = result;
      else if (result && typeof result === 'object' && result.url) url = result.url;
      else {
        const blob = result instanceof Blob ? result : new Blob([result], { type: this.mimeType });
        url = URL.createObjectURL(blob);
        owned = true;
      }
      const audio = new Audio(url);
      audio.playbackRate = clamp(rate, 0.5, 3);
      audio.volume = clamp(volume, 0, 1);
      audio.onended = () => this.stopPreview();
      audio.onerror = () => this.stopPreview();
      this._previewAudio = audio;
      if (owned) this._previewUrl = url;
      await audio.play();
      return { stop: () => this.stopPreview(), audio };
    } catch (err) {
      this.stopPreview();
      if (err?.name !== 'AbortError') throw err;
      return null;
    }
  }

  stopPreview() {
    this._previewToken = (this._previewToken || 0) + 1;
    try { this._previewController?.abort(); } catch {}
    this._previewController = null;
    if (this._previewAudio) {
      try { this._previewAudio.pause(); } catch {}
      this._previewAudio = null;
    }
    if (this._previewUrl) {
      try { URL.revokeObjectURL(this._previewUrl); } catch {}
      this._previewUrl = null;
    }
    if (this._previewBlend != null && this.audio) {
      try { this.audio.volume = this._previewBlend; } catch {}
      this._previewBlend = null;
    }
  }

  setRate(rate) {
    this.rate = clamp(rate, 0.5, 3);
    if (this.audio) { try { this.audio.playbackRate = this.rate; } catch {} }
  }

  setVolume(volume) {
    this.volume = clamp(volume, 0, 1);
    if (this.audio) { try { this.audio.volume = this.volume; } catch {} }
  }

  setVoice(voice) {
    if (this.voice === voice) return;
    this.voice = voice;
    this._resetRunner();
    this._inFlight.clear();
    if (this.state === 'playing' || this.state === 'loading') this._start(this.index);
  }

  destroy() {
    this.stopPreview();
    this.stop({ reset: true, silent: true });
    clearInterval(this._watchdog);
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', this._onVisibility);
    if (typeof window !== 'undefined') window.removeEventListener('pagehide', this._onPageHide);
    this._disarmGestureResume();
    this._clearGap();
    for (const entry of this._memory.values()) {
      if (entry.owned !== false) { try { URL.revokeObjectURL(entry.url); } catch {} }
    }
    this._memory.clear();
    this._inFlight.clear();
    if (this.audio && !this._providedAudio) {
      try { this.audio.removeAttribute('src'); this.audio.load(); } catch {}
    }
    this.audio = null;
    this._clearMediaSession();
  }

  /* ── playback ─────────────────────────────────────────────── */

  async _start(index, { fraction = 0 } = {}) {
    this._clearGap();
    const segment = this.segments[index];
    if (!segment) return;
    this.index = index;
    this._fraction = fraction;
    this._loadStartedAt = Date.now();
    const token = ++this._token;
    this._setState('loading');
    try {
      this.onSegment({ index, total: this.segments.length, text: segment.text, sentenceIndex: segment.sentenceIndex });
    } catch {}
    if (segment.sentenceIndex !== this._lastSentenceIndex) {
      this._lastSentenceIndex = segment.sentenceIndex;
      try {
        this.onSentence({
          index: segment.sentenceIndex,
          total: this.sentences.length,
          text: this.sentences[segment.sentenceIndex] || '',
        });
      } catch {}
    }

    let clip;
    try {
      clip = await this._clip(index, true);
    } catch (err) {
      if (token === this._token) this._handleError(err);
      return;
    }
    if (token !== this._token) {
      if (clip.owned) { try { URL.revokeObjectURL(clip.url); } catch {} }
      return;
    }

    const audio = this._ensureAudio();
    this._currentKey = this._key(segment.text);
    this._src = clip.url;
    audio.onended = null;
    audio.onerror = null;
    try { audio.pause(); } catch {}
    try { audio.setAttribute('playsinline', ''); } catch {}
    audio.src = clip.url;
    audio.playbackRate = this.rate;
    audio.volume = this.volume;

    if (fraction > 0) {
      const apply = () => {
        if (token !== this._token) return;
        const duration = audio.duration;
        if (!Number.isFinite(duration) || duration <= 0) return;
        try { audio.currentTime = Math.min(duration * fraction, Math.max(0, duration - 0.05)); } catch {}
      };
      if (Number.isFinite(audio.duration) && audio.duration > 0) apply();
      else audio.addEventListener('loadedmetadata', apply, { once: true });
    }

    this._armAudio(token);
    try {
      await audio.play();
      if (token !== this._token) {
        if (this.audio === audio) { try { audio.pause(); } catch {} }
        return;
      }
      this._loadStartedAt = 0;
      this._errorStreak = 0;
      this._setState('playing');
      this._emitProgress();
      this._saveResume(true);
      this._prefetch();
      this._updateMediaSession();
    } catch (err) {
      if (token === this._token) this._playFailed(err);
    }
  }

  _clearGap() {
    if (this._gapTimer) {
      clearTimeout(this._gapTimer);
      this._gapTimer = null;
    }
  }

  _finish() {
    this._wantPlaying = false;
    this._setState('ended');
    this._emitProgress();
    this._clearResume();
  }

  _advanceWithPause() {
    const next = this.index + 1;
    if (next >= this.segments.length) { this._finish(); return; }
    const current = this.segments[this.index];
    const upcoming = this.segments[next];
    const delay = this.sentencePauseMs > 0
      && current?.sentenceIndex !== upcoming?.sentenceIndex
      ? this.sentencePauseMs : 0;
    // Move the position across the gap so a pause during the silence resumes
    // at the next sentence rather than replaying the previous clip.
    this.index = next;
    if (!delay) { this._start(next); return; }
    this._clearGap();
    this._gapTimer = setTimeout(() => {
      this._gapTimer = null;
      if (this._wantPlaying) this._start(next);
    }, delay);
  }

  _armAudio(token) {
    const audio = this.audio;
    if (!audio) return;
    const src = this._src;
    const current = () => token === this._token
      && this.audio === audio
      && this._src === src
      && audio.src === src;
    audio.onended = () => {
      if (!current() || !audio.ended) return;
      if (this._gapTimer) return;
      this._advanceWithPause();
    };
    audio.onerror = () => {
      if (!current()) return;
      this._handleError(new Error('The generated audio could not be played.'));
    };
  }

  _playFailed(err) {
    if (isAutoplayBlocked(err)) {
      // Keep the clip and the element. The next tap resumes this exact audio.
      this._setState('blocked');
      this._wantPlaying = true;
      this._armGestureResume();
      try { this.onBlocked(err); } catch {}
      return;
    }
    this._handleError(err);
  }

  _handleError(err) {
    try { this.onError(err); } catch {}
    this._errorStreak++;
    this._stopRetry();
    if (this._errorStreak > this.maxRetries) {
      this._errorStreak = 0;
      if (this.index + 1 < this.segments.length) {
        this._start(this.index + 1);
      } else {
        this._wantPlaying = false;
        this._setState('ended');
      }
      return;
    }
    // A hung generator must not block every later chunk.
    this._resetRunner();
    this._inFlight.clear();
    const delay = 600 * this._errorStreak;
    this._retryTimer = setTimeout(() => {
      this._retryTimer = null;
    this._gapTimer = null;
      if (this._wantPlaying) this._start(this.index, { fraction: this._fraction });
    }, delay);
  }

  _stopRetry() {
    if (this._retryTimer) {
      clearTimeout(this._retryTimer);
      this._retryTimer = null;
    this._gapTimer = null;
    }
  }

  _tickWatchdog() {
    if (this.state === 'playing' && this.audio) {
      if (this.audio.ended) {
        if (!this._gapTimer) this._advanceWithPause();
      } else if (this.audio.paused) {
        this._armAudio(this._token);
        this.audio.play().catch(err => this._playFailed(err));
      }
    } else if (this.state === 'loading' && this._loadStartedAt
      && document.visibilityState === 'visible'
      && Date.now() - this._loadStartedAt > this.loadTimeoutMs) {
      this._loadStartedAt = 0;
      const err = new Error('Speech generation timed out.');
      err.code = 'stalled';
      this._handleError(err);
    }
  }

  _emitProgress() {
    const audio = this.audio;
    if (!audio) return;
    this._saveResume();
    try {
      const sentence = this._sentenceProgress();
      this.onProgress({
        index: this.index,
        total: this.segments.length,
        position: audio.currentTime || 0,
        duration: Number.isFinite(audio.duration) ? audio.duration : 0,
        state: this.state,
        sentenceIndex: sentence.sentenceIndex,
        sentenceFraction: sentence.fraction,
      });
    } catch {}
  }

  /* ── resume ────────────────────────────────────────────────── */

  _readResume(key = this.resumeKey) {
    if (!key || !this.storage) return null;
    try {
      const raw = JSON.parse(this.storage.getItem(key) || 'null');
      if (!raw || !Number.isInteger(raw.index)) return null;
      if (raw.updatedAt && Date.now() - raw.updatedAt > 30 * 24 * 60 * 60 * 1000) return null;
      return {
        index: Math.max(0, raw.index),
        fraction: clamp(raw.fraction || 0, 0, 0.999),
        time: Math.max(0, Number(raw.time) || 0),
        updatedAt: Number(raw.updatedAt) || 0,
      };
    } catch {
      return null;
    }
  }

  _saveResume(force = false) {
    const key = this.resumeKey;
    if (!this.resume || !key || !this.storage || !this.segments.length) return;
    const now = Date.now();
    if (!force && now - this._lastSave < this.saveIntervalMs) return;
    const audio = this.audio;
    const duration = audio && Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
    const time = duration ? audio.currentTime || 0 : 0;
    const fraction = duration
      ? clamp(time / duration, 0, 0.999)
      : clamp(this._resumeFraction || this._fraction || 0, 0, 0.999);
    this._lastSave = now;
    try {
      this.storage.setItem(key, JSON.stringify({
        index: this.index,
        fraction,
        time,
        total: this.segments.length,
        updatedAt: now,
      }));
    } catch {}
  }

  _clearResume() {
    if (!this.resumeKey || !this.storage) return;
    try { this.storage.removeItem(this.resumeKey); } catch {}
  }

  _armGestureResume() {
    if (!this.autoResumeOnGesture || this._gestureArmed || typeof document === 'undefined') return;
    this._gestureArmed = true;
    const handler = event => {
      const target = event.target;
      if (target?.closest?.('button, a, input, select, textarea, [role="button"], [data-speech-no-autoresume]')) return;
      this._disarmGestureResume();
      this.play();
    };
    this._gestureHandler = handler;
    for (const type of ['pointerdown', 'touchstart', 'keydown']) {
      document.addEventListener(type, handler, { capture: true, passive: true });
    }
  }

  _disarmGestureResume() {
    if (!this._gestureArmed) return;
    this._gestureArmed = false;
    const handler = this._gestureHandler;
    this._gestureHandler = null;
    if (!handler || typeof document === 'undefined') return;
    for (const type of ['pointerdown', 'touchstart', 'keydown']) {
      document.removeEventListener(type, handler, { capture: true });
    }
  }

  _sentenceIndex() {
    return this.segments[this.index]?.sentenceIndex ?? -1;
  }

  _getClipProgress() {
    const audio = this.audio;
    if (audio && Number.isFinite(audio.duration) && audio.duration > 0) {
      return { position: audio.currentTime || 0, duration: audio.duration };
    }
    return null;
  }

  _sentenceProgress() {
    const si = this._sentenceIndex();
    if (si < 0 || !this.segments.length) return { sentenceIndex: si, fraction: 0, total: 0 };
    let total = 0;
    let before = 0;
    let current = 0;
    for (let i = 0; i < this.segments.length; i++) {
      const seg = this.segments[i];
      if (seg.sentenceIndex !== si) continue;
      const units = Math.max(1, String(seg.text || '').length);
      total += units;
      if (i < this.index) before += units;
      if (i === this.index) current = units;
    }
    const clip = this._getClipProgress();
    const chunkFraction = clip && clip.duration > 0 ? clamp(clip.position / clip.duration, 0, 1) : 0;
    const fraction = clamp((before + current * chunkFraction) / (total || 1), 0, 1);
    return { sentenceIndex: si, fraction, total };
  }

  /* ── generation ───────────────────────────────────────────── */

  _key(text) {
    if (this.customCacheKey) return String(this.customCacheKey(text, { voice: this.voice }));
    return `${VERSION}|${this.voice}|${text}`;
  }

  _prefetch() {
    const end = Math.min(this.segments.length - 1, this.index + this.lookahead);
    for (let i = this.index + 1; i <= end; i++) {
      const segment = this.segments[i];
      if (!segment) continue;
      const key = this._key(segment.text);
      if (this._memory.has(key) || this._inFlight.has(key)) continue;
      this._clip(i, false).catch(() => {});
    }
  }

  async _clip(index, urgent) {
    const segment = this.segments[index];
    if (!segment) throw new Error('No speech segment.');
    const key = this._key(segment.text);
    const memory = this._memory.get(key);
    if (memory) {
      memory.at = Date.now();
      return memory;
    }
    if (this._inFlight.has(key)) {
      if (urgent) this._promote(key);
      return this._inFlight.get(key);
    }

    const promise = (async () => {
      if (this.cache) {
        try {
          const stored = await this.cache.get(key);
          if (stored?.blob) return this._remember(key, stored.blob);
        } catch {}
      }
      const result = await this._enqueue(key, segment.text, urgent);
      if (typeof result === 'string' || (result && typeof result === 'object' && result.url)) {
        const entry = {
          url: typeof result === 'string' ? result : result.url,
          blob: result?.blob || null,
          owned: false,
          key,
          at: Date.now(),
        };
        this._memory.set(key, entry);
        this._trimMemory();
        return entry;
      }
      const blob = result instanceof Blob ? result : new Blob([result], { type: this.mimeType });
      if (this.cache) Promise.resolve(this.cache.set(key, blob)).catch(() => {});
      return this._remember(key, blob);
    })().finally(() => this._inFlight.delete(key));

    this._inFlight.set(key, promise);
    return promise;
  }

  _remember(key, blob) {
    const entry = { url: URL.createObjectURL(blob), blob, owned: true, key, at: Date.now() };
    this._memory.set(key, entry);
    this._trimMemory();
    return entry;
  }

  _trimMemory() {
    if (this._memory.size <= this.memoryClips) return;
    const entries = [...this._memory.entries()].sort((a, b) => (a[1].at || 0) - (b[1].at || 0));
    while (this._memory.size > this.memoryClips && entries.length) {
      const [key, entry] = entries.shift();
      if (key === this._currentKey || entry.url === this._src) continue;
      this._memory.delete(key);
      if (entry.owned !== false) { try { URL.revokeObjectURL(entry.url); } catch {} }
    }
  }

  _enqueue(key, text, urgent) {
    return new Promise((resolve, reject) => {
      const controller = new AbortController();
      const job = {
        key, text, priority: urgent ? 0 : 2, seq: ++this._jobSeq,
        resolve, reject, controller,
      };
      this._jobs.push(job);
      this._sortJobs();
      this._pump();
    });
  }

  _promote(key) {
    const job = this._jobs.find(item => item.key === key);
    if (!job || job.priority === 0) return;
    job.priority = 0;
    this._sortJobs();
  }

  _sortJobs() {
    this._jobs.sort((a, b) => a.priority - b.priority || a.seq - b.seq);
  }

  async _pump() {
    if (this._running) return;
    this._running = true;
    const run = this._runVersion;
    try {
      while (this._jobs.length) {
        if (run !== this._runVersion) return;
        this._sortJobs();
        const job = this._jobs.shift();
        this._currentJob = job;
        try {
          const result = await this.synthesize(job.text, {
            signal: job.controller.signal,
            key: job.key,
            voice: this.voice,
            index: this.index,
          });
          job.resolve(result);
        } catch (err) {
          job.reject(err);
        } finally {
          if (this._currentJob === job) this._currentJob = null;
        }
      }
    } finally {
      if (run === this._runVersion) this._running = false;
    }
  }

  _resetRunner() {
    this._runVersion++;
    this._running = false;
    const current = this._currentJob;
    this._currentJob = null;
    const err = new Error('Speech generation was restarted.');
    err.code = 'reset';
    for (const job of this._jobs.splice(0)) {
      try { job.controller.abort(); } catch {}
      try { job.reject(err); } catch {}
    }
    if (current) {
      try { current.controller.abort(); } catch {}
      try { current.reject(err); } catch {}
    }
  }

  /* ── media session (optional) ─────────────────────────────── */

  _updateMediaSession() {
    if (!this.mediaSessionInfo || !('mediaSession' in navigator)) return;
    if (this.state === 'idle' || this.state === 'ended') { this._clearMediaSession(); return; }
    try {
      const info = typeof this.mediaSessionInfo === 'function'
        ? this.mediaSessionInfo({ index: this.index, total: this.segments.length })
        : this.mediaSessionInfo;
      if (this.state === 'playing' || this.state === 'paused') {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: info?.title || 'Narration',
          artist: info?.artist || '',
          album: info?.album || '',
          artwork: info?.artwork || [],
        });
        navigator.mediaSession.playbackState = this.state === 'playing' ? 'playing' : 'paused';
        const set = (action, handler) => { try { navigator.mediaSession.setActionHandler(action, handler); } catch {} };
        set('play', () => this.play());
        set('pause', () => this.pause());
        set('previoustrack', () => this.prev());
        set('nexttrack', () => this.next());
      }
    } catch {}
  }

  _clearMediaSession() {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = null;
      navigator.mediaSession.playbackState = 'none';
      for (const action of ['play', 'pause', 'previoustrack', 'nexttrack']) {
        try { navigator.mediaSession.setActionHandler(action, null); } catch {}
      }
    } catch {}
  }
}
