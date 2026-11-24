/* MP3 encoding, off the main thread.
   Audiobook exports generate speech in a worker already; encoding the PCM here
   lets the next batch render while the previous one is compressed, instead of
   freezing the reader for every batch. */

let encoder = null;
let channels = 1;
const BLOCK = 1152;

function partsOf(view) {
  if (!view || !view.length) return [];
  const out = view.buffer.slice(view.byteOffset, view.byteOffset + view.byteLength);
  return [out];
}

self.onmessage = event => {
  const msg = event.data;
  if (!msg) return;

  if (msg.type === 'init') {
    try {
      if (!self.lamejs) self.importScripts(msg.lameUrl);
      channels = Math.max(1, Math.min(2, msg.channels || 1));
      encoder = new self.lamejs.Mp3Encoder(channels, msg.sampleRate, msg.bitrate || 128);
      self.postMessage({ type: 'ready' });
    } catch (err) {
      self.postMessage({ type: 'error', message: String(err?.message || err) });
    }
    return;
  }

  if (!encoder) {
    self.postMessage({ type: 'error', id: msg.id, message: 'The MP3 encoder is not ready.' });
    return;
  }

  if (msg.type === 'push') {
    try {
      const samples = new Int16Array(msg.buffer);
      const parts = [];
      for (let i = 0; i < samples.length; i += BLOCK) {
        const encoded = encoder.encodeBuffer(samples.subarray(i, Math.min(i + BLOCK, samples.length)));
        if (encoded.length) parts.push(...partsOf(encoded));
      }
      self.postMessage({ type: 'chunk', id: msg.id, parts }, parts);
    } catch (err) {
      self.postMessage({ type: 'error', id: msg.id, message: String(err?.message || err) });
    }
    return;
  }

  if (msg.type === 'finish') {
    try {
      const parts = partsOf(encoder.flush());
      encoder = null;
      self.postMessage({ type: 'done', id: msg.id, parts }, parts);
    } catch (err) {
      self.postMessage({ type: 'error', id: msg.id, message: String(err?.message || err) });
    }
  }
};
