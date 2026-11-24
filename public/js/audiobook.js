/* Local audiobook export. Renders with the selected Piper voice and
   downloads either one MP3 file or MP3 chapters in a zip with a playlist. */

import { piperGenerate, piperVoiceById, piperSpeakerName, cleanForSpeech } from './tts.js';
import { getPrefs } from './prefs.js';
import { detectSentenceSegments, splitLongText, isNarrationJunk, splitNarrationBlocks } from './util.js';

function stripHtml(html = '') {
  const holder = document.createElement('div');
  holder.innerHTML = html;
  // Keep block boundaries as line breaks: a page number or running head on its
  // own line must not be glued onto the paragraph that follows it.
  holder.querySelectorAll('p,div,li,h1,h2,h3,h4,h5,h6,blockquote,tr,figcaption,section,header,footer')
    .forEach(el => el.append(document.createTextNode('\n')));
  return holder.textContent
    .replace(/\r/g, '')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

function sentenceList(text) {
  const out = [];
  for (const block of splitNarrationBlocks(text)) {
    for (const seg of detectSentenceSegments(block.text)) {
      // Check the raw sentence: cleaning turns a bare URL into "a link".
      const raw = seg.text.trim();
      if (!raw || isNarrationJunk(raw)) continue;
      const line = cleanForSpeech(raw);
      if (line.length > 1) out.push(line);
    }
  }
  return out;
}

function sentenceBatches(sentences, maxChars = 800) {
  const batches = [];
  let text = '';
  let sentencesInBatch = 0;
  const flush = () => {
    if (!text) return;
    batches.push({ text, sentences: sentencesInBatch });
    text = '';
    sentencesInBatch = 0;
  };
  for (const sentence of sentences) {
    const chunks = splitLongText(sentence, maxChars);
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      if (text && text.length + chunk.length + 1 > maxChars) flush();
      text += `${text ? ' ' : ''}${chunk}`;
      if (i === chunks.length - 1) sentencesInBatch++;
      if (text.length >= maxChars) flush();
    }
  }
  flush();
  return batches;
}

export function safeName(name, fallback = 'chapter') {
  return (name || fallback).replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 70) || fallback;
}

async function readWav(blob) {
  const buffer = await blob.arrayBuffer();
  const view = new DataView(buffer);
  let offset = 12;
  let fmt = null;
  let data = null;
  while (offset + 8 <= buffer.byteLength) {
    const id = String.fromCharCode(
      view.getUint8(offset), view.getUint8(offset + 1), view.getUint8(offset + 2), view.getUint8(offset + 3),
    );
    const size = view.getUint32(offset + 4, true);
    if (id === 'fmt ') {
      fmt = {
        channels: view.getUint16(offset + 10, true),
        sampleRate: view.getUint32(offset + 12, true),
        bits: view.getUint16(offset + 22, true),
      };
    } else if (id === 'data') {
      data = new Uint8Array(buffer, offset + 8, Math.min(size, buffer.byteLength - offset - 8));
      break;
    }
    offset += 8 + size + (size % 2);
  }
  if (!fmt || !data) throw new Error('A generated chapter was not valid WAV audio.');
  return { fmt, data };
}

export class Mp3StreamEncoder {
  constructor(fmt, bitrate = 128) {
    const lame = window.lamejs;
    if (!lame?.Mp3Encoder) throw new Error('The MP3 encoder did not load. Reload the page and try again.');
    this.channels = Math.max(1, Math.min(2, fmt.channels || 1));
    this.encoder = new lame.Mp3Encoder(this.channels, fmt.sampleRate, bitrate);
    this.chunks = [];
    this.block = 1152;
  }

  push(bytes) {
    const copy = new Uint8Array(bytes.length);
    copy.set(bytes);
    const samples = new Int16Array(copy.buffer, 0, Math.floor(copy.length / 2));
    for (let i = 0; i < samples.length; i += this.block) {
      const encoded = this.encoder.encodeBuffer(samples.subarray(i, Math.min(i + this.block, samples.length)));
      if (encoded.length) this.chunks.push(new Uint8Array(encoded));
    }
  }

  finish() {
    const end = this.encoder.flush();
    if (end.length) this.chunks.push(new Uint8Array(end));
    return new Blob(this.chunks, { type: 'audio/mpeg' });
  }
}

/* MP3 encoding in a worker. push() returns a promise so the caller can let the
   next batch render while this one is compressed; keep an eye on `backlog` and
   await it when it grows, so memory stays bounded. */
export class Mp3WorkerEncoder {
  static async create(fmt, bitrate = 128) {
    const encoder = new Mp3WorkerEncoder(fmt, bitrate);
    await encoder.ready;
    return encoder;
  }

  constructor(fmt, bitrate = 128) {
    this.channels = Math.max(1, Math.min(2, fmt.channels || 1));
    this.chunks = [];
    this.backlog = 0;
    this._pending = new Map();
    this._nextId = 1;
    this._closed = false;
    this._readyResolve = null;
    this._readyReject = null;
    this.ready = new Promise((resolve, reject) => {
      this._readyResolve = resolve;
      this._readyReject = reject;
    });
    this.ready.catch(() => {});

    const url = new URL('./lame-worker.js', import.meta.url);
    const version = new URL(import.meta.url).searchParams.get('v');
    if (version) url.searchParams.set('v', version);
    this._worker = new Worker(url);
    this._worker.onmessage = event => this._onMessage(event.data);
    this._worker.onerror = event => {
      const err = new Error(event.message || 'The MP3 encoder failed to start.');
      this._settleReady(err);
      this._rejectAll(err);
    };
    this._worker.postMessage({
      type: 'init',
      channels: this.channels,
      sampleRate: fmt.sampleRate,
      bitrate,
      lameUrl: new URL('../vendor/lame/lame.min.js', import.meta.url).href,
    });
  }

  _settleReady(err) {
    const resolve = this._readyResolve;
    const reject = this._readyReject;
    this._readyResolve = null;
    this._readyReject = null;
    if (err) reject?.(err); else resolve?.();
  }

  _rejectAll(err) {
    for (const record of this._pending.values()) record.reject(err);
    this._pending.clear();
    this.backlog = 0;
  }

  _onMessage(msg) {
    if (!msg) return;
    if (msg.type === 'ready') { this._settleReady(null); return; }
    if (msg.type === 'error') {
      const err = new Error(msg.message || 'MP3 encoding failed.');
      if (!msg.id) { this._settleReady(err); this._rejectAll(err); return; }
      const record = this._pending.get(msg.id);
      if (record) { this._pending.delete(msg.id); this.backlog = Math.max(0, this.backlog - 1); record.reject(err); }
      return;
    }
    if (msg.type === 'chunk' || msg.type === 'done') {
      const record = this._pending.get(msg.id);
      if (!record) return;
      this._pending.delete(msg.id);
      this.backlog = Math.max(0, this.backlog - 1);
      for (const part of msg.parts || []) this.chunks.push(new Uint8Array(part));
      record.resolve();
    }
  }

  push(bytes) {
    if (this._closed) return Promise.resolve();
    const copy = new Uint8Array(bytes.length);
    copy.set(bytes);
    const id = this._nextId++;
    let resolve;
    let reject;
    const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
    this._pending.set(id, { resolve, reject, promise });
    this.backlog++;
    this._worker.postMessage({ type: 'push', id, buffer: copy.buffer }, [copy.buffer]);
    return promise;
  }

  async finish() {
    await this.ready;
    while (this._pending.size) {
      await Promise.allSettled([...this._pending.values()].map(record => record.promise));
    }
    const id = this._nextId++;
    let resolve;
    let reject;
    const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
    this._pending.set(id, { resolve, reject, promise });
    this.backlog++;
    this._worker.postMessage({ type: 'finish', id });
    await promise;
    const blob = new Blob(this.chunks, { type: 'audio/mpeg' });
    this.chunks = [];
    this.dispose();
    return blob;
  }

  dispose() {
    if (this._closed) return;
    this._closed = true;
    this._worker.terminate();
    this._rejectAll(new Error('The MP3 encoder was closed.'));
    this._settleReady(new Error('The MP3 encoder was closed.'));
  }
}

function joinWav(parts, fmt) {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const bytes = new Uint8Array(44 + total);
  const view = new DataView(bytes.buffer);
  const write = (offset, text) => { for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i)); };
  const blockAlign = Math.max(1, Math.round(fmt.channels * fmt.bits / 8));
  const byteRate = fmt.sampleRate * blockAlign;
  write(0, 'RIFF'); view.setUint32(4, 36 + total, true); write(8, 'WAVE'); write(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, fmt.channels, true);
  view.setUint32(24, fmt.sampleRate, true); view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true); view.setUint16(34, fmt.bits, true);
  write(36, 'data'); view.setUint32(40, total, true);
  let at = 44;
  for (const part of parts) { bytes.set(part, at); at += part.length; }
  return {
    blob: new Blob([bytes], { type: 'audio/wav' }),
    duration: total / Math.max(1, byteRate),
  };
}

export function audiobookChapters(state, scope = 'book') {
  if (state.mode === 'pdf') {
    const pages = scope === 'chapter' ? [state.page || 1] : Array.from({ length: state.numPages || 0 }, (_, i) => i + 1);
    return pages.map(page => ({ title: `Page ${page}`, pdfPage: page, text: '' }));
  }
  if (!state.book?.chapters?.length) return [];
  const indexes = scope === 'chapter' ? [state.chapterIndex] : state.book.chapters.map((_, i) => i);
  return indexes.map(i => ({
    title: state.book.chapters[i].label || `Chapter ${i + 1}`,
    chapterIndex: i,
    text: stripHtml(state.book.chapters[i].html || ''),
  }));
}

export async function prepareAudiobook(state, scope = 'book') {
  const chapters = audiobookChapters(state, scope);
  if (!chapters.length) throw new Error('This book has no readable chapters.');
  if (state.mode === 'pdf') {
    for (const chapter of chapters) {
      const sentences = await state.pdfView.getPageSentences(chapter.pdfPage);
      chapter.text = sentences.map(s => s.text).join(' ');
    }
  }
  const prepared = chapters
    .map(chapter => ({ ...chapter, sentences: sentenceList(chapter.text) }))
    .filter(chapter => chapter.sentences.length);
  if (!prepared.length) throw new Error('No readable text was found for the audiobook.');
  return prepared;
}

/* Encode one generated WAV sentence as an independent MP3 stream. Keeping
   each sentence separate lets a long export resume without holding the whole
   book in memory. */
export async function sentenceMp3(wavBlob, bitrate = 128) {
  const wav = await readWav(wavBlob);
  const blockAlign = Math.max(1, Math.round(wav.fmt.channels * wav.fmt.bits / 8));
  const seconds = wav.data.length / Math.max(1, wav.fmt.sampleRate * blockAlign);
  if (!window.lamejs?.Mp3Encoder) throw new Error('The MP3 encoder did not load. Reload the page and try again.');
  const encoder = new Mp3StreamEncoder(wav.fmt, bitrate);
  encoder.push(wav.data);
  return { blob: encoder.finish(), seconds };
}

export async function renderSentenceMp3(text, voiceId, speaker, bitrate = 128) {
  const wav = await piperGenerate(text, voiceId, speaker);
  return sentenceMp3(wav, bitrate);
}

export async function renderSentenceWav(text, voiceId, speaker) {
  const wavBlob = await piperGenerate(text, voiceId, speaker);
  const wav = await readWav(wavBlob);
  const blockAlign = Math.max(1, Math.round(wav.fmt.channels * wav.fmt.bits / 8));
  return {
    data: wav.data,
    fmt: wav.fmt,
    seconds: wav.data.length / Math.max(1, wav.fmt.sampleRate * blockAlign),
  };
}

export async function createAudiobook(state, {
  scope = 'book', format = 'mp3', voiceId = null, speaker = null, onProgress = () => {}, token = { cancelled: false },
} = {}) {
  const tts = getPrefs().tts;
  if (tts.provider !== 'piper') throw new Error('Choose a fast Piper voice before creating an audiobook.');
  const voice = piperVoiceById(voiceId || tts.piperVoice);
  if (!voice) throw new Error('Choose an available Piper voice before creating an audiobook.');
  const speakerId = Number.isFinite(Number(speaker))
    ? Math.max(0, Math.min(Number(speaker), Math.max(0, voice.num_speakers - 1)))
    : (Number(tts.piperSpeaker) || 0);
  const prepared = await prepareAudiobook(state, scope);
  const totalSentences = prepared.reduce((sum, chapter) => sum + chapter.sentences.length, 0);
  const single = format === 'mp3';
  const mp3Available = Boolean(window.lamejs?.Mp3Encoder);
  const JSZipCtor = window.JSZip;
  if (!single && !JSZipCtor) throw new Error('The zip library did not load. Reload the page and try again.');
  const zip = single ? null : new JSZipCtor();
  const entries = [];
  const singleParts = [];
  let singleEncoder = null;
  let singleFmt = null;
  let singlePcmBytes = 0;
  let done = 0;

  for (let ci = 0; ci < prepared.length; ci++) {
    const chapter = prepared[ci];
    const batches = sentenceBatches(chapter.sentences);
    let fmt = null;
    let chapterEncoder = null;
    const chapterParts = [];
    let chapterSeconds = 0;
    for (const batch of batches) {
      if (token.cancelled) {
        singleEncoder?.dispose?.();
        chapterEncoder?.dispose?.();
        throw new Error('Audiobook creation cancelled.');
      }
      const wav = await readWav(await piperGenerate(batch.text, voice.id, speakerId));
      fmt ||= wav.fmt;
      chapterSeconds += wav.data.length / Math.max(1, fmt.sampleRate * Math.max(1, Math.round(fmt.channels * fmt.bits / 8)));
      if (single) {
        singleFmt ||= fmt;
        singlePcmBytes += wav.data.length;
        if (mp3Available) {
          singleEncoder ||= await Mp3WorkerEncoder.create(fmt);
          const pending = singleEncoder.push(wav.data);
          if (singleEncoder.backlog > 6) await pending;
        } else singleParts.push(wav.data);
      } else if (mp3Available) {
        chapterEncoder ||= await Mp3WorkerEncoder.create(fmt);
        const pending = chapterEncoder.push(wav.data);
        if (chapterEncoder.backlog > 6) await pending;
      } else chapterParts.push(wav.data);

      done += batch.sentences;
      onProgress({
        phase: 'generating',
        percent: Math.round((done / totalSentences) * 90),
        chapter: ci + 1,
        chapters: prepared.length,
        sentence: done,
        sentences: totalSentences,
      });
    }

    if (!single) {
      const blockAlign = Math.max(1, Math.round(fmt.channels * fmt.bits / 8));
      const file = `${String(ci + 1).padStart(2, '0')} - ${safeName(chapter.title)}.${mp3Available ? 'mp3' : 'wav'}`;
      const chapterBlob = mp3Available
        ? await chapterEncoder.finish()
        : joinWav(chapterParts, fmt).blob;
      zip.file(file, chapterBlob);
      entries.push({ title: chapter.title, file, seconds: Math.round(chapterSeconds) });
    }
    onProgress({ phase: 'chapter', percent: Math.round(((ci + 1) / prepared.length) * 92), chapter: ci + 1, chapters: prepared.length });
  }

  const bookTitle = state.record?.title || state.book?.title || 'Audiobook';
  const voiceLabel = `${voice.name}${voice.num_speakers > 1 ? ` · ${piperSpeakerName(voice, speakerId)}` : ''}`;
  const chapterSuffix = scope === 'chapter' && prepared[0]?.title ? ` - ${safeName(prepared[0].title)}` : '';

  if (single) {
    onProgress({ phase: 'encoding', percent: 94 });
    const outFmt = singleFmt;
    const blockAlign = Math.max(1, Math.round(outFmt.channels * outFmt.bits / 8));
    const duration = singlePcmBytes / Math.max(1, outFmt.sampleRate * blockAlign);
    const blob = mp3Available ? await singleEncoder.finish() : joinWav(singleParts, outFmt).blob;
    const ext = mp3Available ? 'mp3' : 'wav';
    onProgress({ phase: 'done', percent: 100 });
    return {
      blob,
      filename: `${safeName(bookTitle, 'audiobook')}${chapterSuffix}.${ext}`,
      chapters: prepared.length,
      sentences: totalSentences,
      voice: voiceLabel,
      format: ext,
      duration,
    };
  }

  zip.file('chapters.json', JSON.stringify({
    app: 'Alya’s Reader',
    title: bookTitle,
    author: state.record?.author || '',
    voice: voiceLabel,
    createdAt: new Date().toISOString(),
    chapters: entries,
  }, null, 2));
  zip.file('playlist.m3u', ['#EXTM3U', ...entries.map(e => `#EXTINF:${e.seconds},${e.title}\n${e.file}`)].join('\n'));
  zip.file('README.txt', `Audiobook export from Alya’s Reader\nVoice: ${voice.name}\nCreated: ${new Date().toISOString()}\n\n${mp3Available ? 'MP3 chapter files with an M3U playlist.' : 'WAV chapter files with an M3U playlist.'}\n`);

  onProgress({ phase: 'packing', percent: 92 });
  const out = await zip.generateAsync({ type: 'blob', compression: 'STORE' }, meta => {
    onProgress({ phase: 'packing', percent: 92 + Math.round(meta.percent * 0.08) });
  });
  onProgress({ phase: 'done', percent: 100 });
  return {
    blob: out,
    filename: `${safeName(bookTitle, 'audiobook')}.zip`,
    chapters: entries.length,
    sentences: totalSentences,
    voice: voiceLabel,
    format: 'zip',
  };
}
