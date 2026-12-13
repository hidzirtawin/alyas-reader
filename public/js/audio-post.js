/* audio-post.js — offline voice "EQ" post-processing for synthesized speech.
 *
 * Piper exposes only three neural scalars (length_scale, noise_scale,
 * noise_w). To give real pitch/tone control, this module runs a small,
 * dependency-free DSP pass over the generated WAV:
 *
 *   - pitch shift in semitones (phase-vocoder time-stretch + resample, so
 *     duration is preserved and pitch is decoupled from speed)
 *   - 3-band EQ: bass (low shelf), mid (peaking), treble (high shelf)
 *   - mastering on every clip: DC removal, 60 Hz high-pass, 15 ms
 *     edge fades (no clicks between chunks) and RMS levelling to a
 *     consistent loudness under a -1 dBFS ceiling
 *
 * Everything is deterministic and runs on Float32Arrays, so processed clips
 * can be cached by an eq-aware key. Returns null only for audio it
 * cannot parse; the caller then keeps the original untouched.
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

/* ── FFT (iterative radix-2, in place) ─────────────────────────────── */

function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      let tmp = re[i]; re[i] = re[j]; re[j] = tmp;
      tmp = im[i]; im[i] = im[j]; im[j] = tmp;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    const half = len >> 1;
    for (let i = 0; i < n; i += len) {
      let wRe = 1;
      let wIm = 0;
      for (let k = 0; k < half; k++) {
        const a = i + k;
        const b = a + half;
        const ur = re[a];
        const ui = im[a];
        const vr = re[b] * wRe - im[b] * wIm;
        const vi = re[b] * wIm + im[b] * wRe;
        re[a] = ur + vr; im[a] = ui + vi;
        re[b] = ur - vr; im[b] = ui - vi;
        const nwRe = wRe * wr - wIm * wi;
        const nwIm = wRe * wi + wIm * wr;
        wRe = nwRe; wIm = nwIm;
      }
    }
  }
}

function ifft(re, im) {
  const n = im.length;
  for (let i = 0; i < n; i++) im[i] = -im[i];
  fft(re, im);
  for (let i = 0; i < n; i++) { im[i] = -im[i] / n; re[i] /= n; }
}

/* ── phase-vocoder time stretch ───────────────────────────────────── */

function wrapPhase(a) {
  return a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
}

function timeStretch(input, alpha) {
  const N = 1024;
  const Ha = N / 4;
  const Hs = Ha * alpha;
  const win = new Float32Array(N);
  for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);

  const len = input.length;
  const frameCount = Math.max(1, Math.floor((len - N) / Ha) + 1);
  const outLen = Math.floor(frameCount * Hs) + N;
  const out = new Float32Array(outLen);
  const norm = new Float32Array(outLen);

  const re = new Float32Array(N);
  const im = new Float32Array(N);
  const mag = new Float32Array(N);
  const phi = new Float32Array(N);
  const phiPrev = new Float32Array(N);
  const psi = new Float32Array(N);
  const omega = new Float32Array(N);
  for (let k = 0; k < N; k++) omega[k] = 2 * Math.PI * k / N;

  for (let m = 0; m < frameCount; m++) {
    const pos = Math.round(m * Ha);
    for (let k = 0; k < N; k++) {
      const s = pos + k < len ? input[pos + k] : 0;
      re[k] = s * win[k];
      im[k] = 0;
    }
    fft(re, im);
    for (let k = 0; k < N; k++) {
      const r = re[k];
      const i = im[k];
      mag[k] = Math.hypot(r, i);
      phi[k] = Math.atan2(i, r);
    }
    for (let k = 0; k < N; k++) {
      let dPhi = phi[k] - phiPrev[k] - omega[k] * Ha;
      phiPrev[k] = phi[k];
      dPhi = wrapPhase(dPhi);
      const trueFreq = omega[k] + dPhi / Ha;
      psi[k] += trueFreq * Hs;
      re[k] = mag[k] * Math.cos(psi[k]);
      im[k] = mag[k] * Math.sin(psi[k]);
    }
    ifft(re, im);
    const synPos = Math.round(m * Hs);
    for (let k = 0; k < N; k++) {
      const j = synPos + k;
      if (j >= outLen) break;
      out[j] += re[k] * win[k];
      norm[j] += win[k] * win[k];
    }
  }
  for (let i = 0; i < outLen; i++) {
    if (norm[i] > 1e-6) out[i] /= norm[i];
  }
  return out;
}

function resampleLinear(input, factor) {
  const outLen = Math.max(1, Math.round(input.length / factor));
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const p = i * factor;
    const i0 = Math.floor(p);
    const frac = p - i0;
    const i1 = Math.min(i0 + 1, input.length - 1);
    out[i] = input[i0] * (1 - frac) + input[i1] * frac;
  }
  return out;
}

function shiftPitch(input, semitones) {
  const r = Math.pow(2, semitones / 12);
  const stretched = timeStretch(input, r);
  const shifted = resampleLinear(stretched, r);
  if (shifted.length === input.length) return shifted;
  const out = new Float32Array(input.length);
  out.set(shifted.subarray(0, Math.min(shifted.length, input.length)));
  return out;
}

/* ── biquad EQ ────────────────────────────────────────────────────── */

function rbjCoef(type, fs, f0, Q, dB) {
  const A = Math.pow(10, dB / 40);
  const w0 = 2 * Math.PI * f0 / fs;
  const cw = Math.cos(w0);
  const sw = Math.sin(w0);
  const alpha = sw / (2 * Q);
  let b0; let b1; let b2; let a0; let a1; let a2;
  if (type === 'lowShelf') {
    const sq = 2 * Math.sqrt(A) * alpha;
    b0 = A * ((A + 1) - (A - 1) * cw + sq);
    b1 = 2 * A * ((A - 1) - (A + 1) * cw);
    b2 = A * ((A + 1) - (A - 1) * cw - sq);
    a0 = (A + 1) + (A - 1) * cw + sq;
    a1 = -2 * ((A - 1) + (A + 1) * cw);
    a2 = (A + 1) + (A - 1) * cw - sq;
  } else if (type === 'highShelf') {
    const sq = 2 * Math.sqrt(A) * alpha;
    b0 = A * ((A + 1) + (A - 1) * cw + sq);
    b1 = -2 * A * ((A - 1) + (A + 1) * cw);
    b2 = A * ((A + 1) + (A - 1) * cw - sq);
    a0 = (A + 1) - (A - 1) * cw + sq;
    a1 = 2 * ((A - 1) - (A + 1) * cw);
    a2 = (A + 1) - (A - 1) * cw - sq;
  } else { // peaking
    b0 = 1 + alpha * A;
    b1 = -2 * cw;
    b2 = 1 - alpha * A;
    a0 = 1 + alpha / A;
    a1 = -2 * cw;
    a2 = 1 - alpha / A;
  }
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0 };
}

function runBiquad(x, c) {
  const out = new Float32Array(x.length);
  let x1 = 0; let x2 = 0; let y1 = 0; let y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const x0 = x[i];
    const y0 = c.b0 * x0 + c.b1 * x1 + c.b2 * x2 - c.a1 * y1 - c.a2 * y2;
    out[i] = y0;
    x2 = x1; x1 = x0; y2 = y1; y1 = y0;
  }
  return out;
}

/* ── mastering ────────────────────────────────────────────────────── */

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

export function eqPostActive(eq) {
  if (!eq) return false;
  return Math.abs(Number(eq.semitones) || 0) > 0.01
    || Math.abs(Number(eq.bass) || 0) > 0.01
    || Math.abs(Number(eq.mid) || 0) > 0.01
    || Math.abs(Number(eq.treble) || 0) > 0.01;
}

export function processWav(arrayBuffer, { semitones = 0, bass = 0, mid = 0, treble = 0 } = {}) {
  const semis = clamp(Number(semitones) || 0, -12, 12);
  const b = clamp(Number(bass) || 0, -24, 24);
  const m = clamp(Number(mid) || 0, -24, 24);
  const t = clamp(Number(treble) || 0, -24, 24);

  const wav = parseWav(arrayBuffer);
  if (!wav) return null;
  const sr = wav.sampleRate;
  const data = wav.data.map(ch => {
    let s = new Float32Array(ch);
    removeDc(s);
    highPass(s, sr, 60);
    if (Math.abs(semis) >= 0.01) s = shiftPitch(s, semis);
    if (Math.abs(b) >= 0.01) s = runBiquad(s, rbjCoef('lowShelf', sr, 250, 0.7, b));
    if (Math.abs(m) >= 0.01) s = runBiquad(s, rbjCoef('peaking', sr, 1100, 0.9, m));
    if (Math.abs(t) >= 0.01) s = runBiquad(s, rbjCoef('highShelf', sr, 3500, 0.7, t));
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
