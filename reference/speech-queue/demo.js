import { SpeechQueue } from './speech-queue.js';
import { createClipCache } from './clip-cache.js';

const text = document.getElementById('text');
const status = document.getElementById('status');
const segment = document.getElementById('segment');
const progress = document.querySelector('#progress i');
const banner = document.getElementById('banner');
const rateOut = document.getElementById('rateOut');

/* A fake synthesizer: a short tone per chunk, with artificial latency. It
   proves the queue works without downloading a voice model. */
function toneBlob(seconds = 0.7, frequency = 220) {
  const rate = 22050;
  const samples = Math.max(1, Math.floor(rate * seconds));
  const buffer = new ArrayBuffer(44 + samples * 2);
  const view = new DataView(buffer);
  const write = (offset, value) => {
    for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i));
  };
  write(0, 'RIFF');
  view.setUint32(4, 36 + samples * 2, true);
  write(8, 'WAVE'); write(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  write(36, 'data'); view.setUint32(40, samples * 2, true);
  for (let i = 0; i < samples; i++) {
    const fade = Math.min(1, i / 400, (samples - i) / 400);
    const sample = Math.sin((2 * Math.PI * frequency * i) / rate) * 0.18 * fade;
    view.setInt16(44 + i * 2, sample * 0x7fff, true);
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

async function fakeSynthesize(chunk, { signal }) {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, 180 + Math.min(700, chunk.length * 2));
    signal?.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    }, { once: true });
  });
  return toneBlob(Math.min(1.1, 0.45 + chunk.length / 500), 180 + (chunk.length % 80));
}

const cache = createClipCache({ maxBytes: 20 * 1024 * 1024 });
const queue = new SpeechQueue({
  synthesize: fakeSynthesize,
  cache,
  chunkChars: 180,
  lookahead: 7,
  resumeKey: 'speech-queue-demo-v1',
  autoResumeOnGesture: true,
  onResume({ index, total }) {
    status.textContent = `resumed at ${index + 1} / ${total}`;
  },
  onState(state) {
    status.textContent = `${state} · ${queue.index + 1 || 0} / ${queue.total}`;
    banner.classList.toggle('show', state === 'blocked');
    if (state === 'blocked') status.textContent = 'blocked — tap resume';
  },
  onSegment(item) {
    segment.textContent = item.text;
    status.textContent = `${queue.state} · ${item.index + 1} / ${item.total}`;
  },
  onProgress(p) {
    progress.style.width = p.duration > 0 ? `${Math.min(100, (p.position / p.duration) * 100)}%` : '0%';
  },
  onBlocked() { banner.classList.add('show'); },
  onError(err) { console.warn('Speech error', err); },
});

document.getElementById('load').onclick = () => {
  queue.load(text.value, { autoplay: false, resume: false });
  status.textContent = `idle · 0 / ${queue.total}`;
};
document.getElementById('play').onclick = () => queue.play();
document.getElementById('pause').onclick = () => queue.pause();
document.getElementById('prev').onclick = () => queue.prev();
document.getElementById('next').onclick = () => queue.next();
document.getElementById('stop').onclick = () => {
  queue.stop();
  segment.textContent = '';
  status.textContent = 'idle';
};
document.getElementById('resume').onclick = () => queue.play();
document.getElementById('rate').oninput = event => {
  const rate = Number(event.target.value);
  queue.setRate(rate);
  rateOut.textContent = `${rate.toFixed(2).replace(/0$/, '')}×`;
};

const autoResume = document.getElementById('autoresume')?.checked ?? true;
queue.load(text.value, { autoplay: autoResume, resumeKey: 'speech-queue-demo-v1' });
window.queue = queue;
