import { createHighlighter } from './highlighter.js';
import { SpeechQueue } from '../speech-queue/speech-queue.js';

const root = document.getElementById('article');
const highlighter = createHighlighter(root);
highlighter.rebuild();

/* A fake synthesizer: a short tone per chunk with a little latency. Swap this
   for a real TTS call (Piper/Cloudflare/Piper) and the highlight keeps working. */
function toneBlob(seconds = 0.55) {
  const rate = 22050;
  const samples = Math.max(1, Math.floor(rate * seconds));
  const buffer = new ArrayBuffer(44 + samples * 2);
  const view = new DataView(buffer);
  const write = (offset, text) => { for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i)); };
  write(0, 'RIFF'); view.setUint32(4, 36 + samples * 2, true); write(8, 'WAVE'); write(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  write(36, 'data'); view.setUint32(40, samples * 2, true);
  for (let i = 0; i < samples; i++) {
    const fade = Math.min(1, i / 300, (samples - i) / 300);
    view.setInt16(44 + i * 2, Math.sin(2 * Math.PI * 220 * i / rate) * 0.16 * fade * 0x7fff, true);
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

async function fakeSynthesize(chunk, { signal }) {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, 140);
    signal?.addEventListener('abort', () => { clearTimeout(timer); reject(new DOMException('Aborted', 'AbortError')); }, { once: true });
  });
  return toneBlob();
}

const queue = new SpeechQueue({
  synthesize: fakeSynthesize,
  chunkChars: 140,
  lookahead: 4,
  onSentence: event => {
    highlighter.setFollow(true);
    highlighter.sentence(event.index);
  },
  onProgress: progress => {
    // Word-level highlight follows the audio position within the sentence.
    highlighter.word(progress.sentenceIndex, progress.sentenceFraction);
  },
  onState: state => {
    document.getElementById('banner').classList.toggle('show', state === 'blocked');
  },
  onBlocked: () => document.getElementById('banner').classList.add('show'),
});

document.getElementById('play').onclick = () => queue.play();
document.getElementById('pause').onclick = () => queue.pause();
document.getElementById('stop').onclick = () => { queue.stop(); highlighter.clear(); };
document.getElementById('prev').onclick = () => queue.prev();
document.getElementById('next').onclick = () => queue.next();
document.getElementById('resume').onclick = () => queue.play();
document.getElementById('follow').onchange = event => highlighter.setFollow(event.target.checked);

queue.load(highlighter.sentences.map(sentence => sentence.text), { autoplay: false });
window.highlighter = highlighter;
window.queue = queue;
