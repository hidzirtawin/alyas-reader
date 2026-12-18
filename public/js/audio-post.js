/* audio-post.js — mastering for synthesized speech.
 *
 * Voices are rendered exactly as their model produces them: no pitch
 * shifting and no tone shaping. This small, dependency-free pass only
 * tidies the audio so sentences sit at a consistent loudness:
 *
 *   - DC removal and a 60 Hz high-pass to clear rumble
 *   - 15 ms edge fades so chunks never click
 *   - RMS levelling to a consistent loudness under a -1 dBFS ceiling
 *
 * Everything is deterministic and runs on Float32Arrays, so mastered clips
 * stay cacheable by voice, speaker, speed and text. Returns null only for
 * audio it cannot parse; the caller then keeps the original untouched.
 */

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/* ── WAV ───────────────────────────────────────────────────────────── */

function ascii(view, offset, length) {
  let s = '';
  for (let i = 0; i < length; i++) s += String.fromCharCode(view.getUint8(offset + i));
  return s;
}

function parseWav(arrayBuffer) {
  const view = new DataView(arrayBuffer);
  if (ascii(view, 0, 4) !== 'RIFF' || ascii(view, 8, 4) !== 'WAVE') return null;
  const bytes = arrayBuffer.byteLength;
  let off = 12;
  let sampleRate = 0;
  let channels = 1;
  let bits = 16;
  let format = 1;
  let dataOffset = -1;
  let dataSize = 0;
  while (off + 8 <= bytes) {
    const id = ascii(view, off, 4);
    const size = view.getUint32(off + 4, true);
    const body = off + 8;
    if (id === 'fmt ') {
      format = view.getUint16(body, true);
      channels = view.getUint16(body + 2, true) || 1;
      sampleRate = view.getUint32(body + 4, true);
      bits = view.getUint16(body + 14, true) || 16;
    } else if (id === 'data') {
      dataOffset = body;
      dataSize = size;
    }
    off = body + size + (size & 1);
  }
  if (dataOffset < 0 || sampleRate <= 0) return null;
  const out = [];
  let frames;
  if (format === 3 && bits === 32) {
    // 32-bit IEEE float
    frames = Math.floor(dataSize / (channels * 4));
    for (let c = 0; c < channels; c++) out.push(new Float32Array(frames));
    for (let i = 0; i < frames; i++) {
      for (let c = 0; c < channels; c++) {
        out[c][i] = clamp(view.getFloat32(dataOffset + (i * channels + c) * 4, true), -1, 1);
      }
    }
  } else if (bits === 16) {
    frames = Math.floor(dataSize / (channels * 2));
    for (let c = 0; c < channels; c++) out.push(new Float32Array(frames));
    for (let i = 0; i < frames; i++) {
      for (let c = 0; c < channels; c++) {
        out[c][i] = view.getInt16(dataOffset + (i * channels + c) * 2, true) / 32768;
      }
    }
  } else if (bits === 8) {
    frames = Math.floor(dataSize / channels);
    for (let c = 0; c < channels; c++) out.push(new Float32Array(frames));
    for (let i = 0; i < frames; i++) {
      for (let c = 0; c < channels; c++) {
        out[c][i] = (view.getUint8(dataOffset + i * channels + c) - 128) / 128;
      }
    }
  } else {
    return null; // unsupported depth (e.g. 24-bit unseen in Piper output)
  }
  return { sampleRate, channels, data: out, frames };
}

function encodeWavPcm16(sampleRate, channels) {
  const nCh = channels.length;
  const frames = channels[0].length;
  const dataSize = frames * nCh * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const write = (offset, text) => { for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i)); };
  write(0, 'RIFF'); view.setUint32(4, 36 + dataSize, true); write(8, 'WAVE');
  write(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, nCh, true);
  view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * nCh * 2, true);
  view.setUint16(32, nCh * 2, true); view.setUint16(34, 16, true);
  write(36, 'data'); view.setUint32(40, dataSize, true);
  let off = 44;
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < nCh; c++) {
      const s = clamp(channels[c][i], -1, 1);
      view.setInt16(off, Math.round(s * 32767), true);
      off += 2;
    }
  }
  return buffer;
}

function removeDc(x) {
  if (!x.length) return;
  let mean = 0;
  for (let i = 0; i < x.length; i++) mean += x[i];
  mean /= x.length;
  if (mean === 0) return;
  for (let i = 0; i < x.length; i++) x[i] -= mean;
}

function highPass(x, sr, cutoff = 60) {
  if (x.length < 2 || !(sr > 0)) return;
  const rc = 1 / (2 * Math.PI * cutoff);
  const alpha = rc / (rc + 1 / sr);
  let prevIn = 0;
  let prevOut = 0;
  for (let i = 0; i < x.length; i++) {
    const inp = x[i];
    const out = alpha * (prevOut + inp - prevIn);
    x[i] = out;
    prevIn = inp;
    prevOut = out;
  }
}

function applyFades(x, sr) {
  const len = x.length;
  const fade = Math.min(Math.round(sr * 0.015), Math.floor(len / 4));
  if (fade <= 0) return;
  for (let i = 0; i < fade; i++) {
    const gain = 0.5 * (1 - Math.cos((Math.PI * i) / fade));
    x[i] *= gain;
    x[len - 1 - i] *= gain;
  }
}

/* ── public API ──────────────────────────────────────────────────── */

/* Master a rendered clip: remove DC, cut rumble, fade the edges and level
   the result. Voices are never pitch-shifted or filtered — they sound the
   way they were trained. */
export function processWav(arrayBuffer) {
  const wav = parseWav(arrayBuffer);
  if (!wav) return null;
  const sr = wav.sampleRate;
  const data = wav.data.map(ch => {
    let s = new Float32Array(ch);
    removeDc(s);
    highPass(s, sr, 60);
    applyFades(s, sr);
    return s;
  });
  // Level by RMS (target about -19 dBFS, boosting quiet clips by at
  // most +12 dB) so sentences sit at a consistent loudness even when
  // their peaks differ, then respect a -1 dBFS ceiling.
  let sumSquares = 0;
  let samples = 0;
  let peak = 0;
  for (const ch of data) {
    for (let i = 0; i < ch.length; i++) {
      const v = ch[i];
      sumSquares += v * v;
      samples++;
      peak = Math.max(peak, Math.abs(v));
    }
  }
  const rms = samples ? Math.sqrt(sumSquares / samples) : 0;
  if (rms > 0.001 && peak > 0) {
    let gain = Math.min(0.112 / rms, 3.981);
    if (peak * gain > 0.89) gain = 0.89 / peak;
    if (Math.abs(gain - 1) > 0.001) {
      for (const ch of data) for (let i = 0; i < ch.length; i++) ch[i] *= gain;
    }
  }
  return encodeWavPcm16(sr, data);
}
