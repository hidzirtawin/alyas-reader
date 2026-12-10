/* Adapter: SpeechQueue.synthesize backed by speech-worker.js and a TTS endpoint.
 *
 *   const tts = createWorkerSynthesizer({
 *     workerUrl: new URL('./speech-worker.js', import.meta.url),
 *     endpoint: '/api/tts',
 *     voice: 'angus',
 *     buildBody: ({ text, voice }) => ({ text, voice }),
 *   });
 *
 *   const queue = new SpeechQueue({ synthesize: tts.synthesize });
 */

export function createWorkerSynthesizer({
  workerUrl,
  endpoint,
  method = 'POST',
  headers = {},
  voice = '',
  buildBody = ({ text, voice: selected }) => ({ text, voice: selected }),
  bodyIsText = false,
  timeoutMs = 45000,
} = {}) {
  if (!workerUrl || !endpoint) throw new Error('workerUrl and endpoint are required.');

  let worker = null;
  let seq = 0;
  const pending = new Map();

  function ensureWorker() {
    if (worker) return worker;
    worker = new Worker(workerUrl, { type: 'module' });
    worker.onmessage = event => {
      const msg = event.data || {};
      const entry = pending.get(msg.id);
      if (!entry) return;
      pending.delete(msg.id);
      clearTimeout(entry.timer);
      if (entry.signal) entry.signal.removeEventListener('abort', entry.onAbort);
      if (msg.type === 'error') {
        const err = new Error(msg.message || 'Speech generation failed.');
        err.name = msg.name || 'Error';
        entry.reject(err);
        return;
      }
      if (msg.type === 'result') {
        entry.resolve(new Blob([msg.buffer], { type: msg.mimeType || 'audio/mpeg' }));
      }
    };
    worker.onerror = event => {
      const err = new Error(event.message || 'The speech worker crashed.');
      for (const entry of pending.values()) {
        clearTimeout(entry.timer);
        if (entry.signal) entry.signal.removeEventListener('abort', entry.onAbort);
        entry.reject(err);
      }
      pending.clear();
      try { worker.terminate(); } catch {}
      worker = null;
    };
    return worker;
  }

  function synthesize(text, { signal, voice: requested } = {}) {
    const selected = requested || voice;
    const id = ++seq;
    return new Promise((resolve, reject) => {
      const onAbort = () => {
        try { worker?.postMessage({ type: 'cancel', id }); } catch {}
        if (!pending.has(id)) return;
        const current = pending.get(id);
        pending.delete(id);
        clearTimeout(current?.timer);
        if (signal) signal.removeEventListener('abort', onAbort);
        reject(new DOMException('Speech generation was aborted.', 'AbortError'));
      };
      if (signal?.aborted) { reject(new DOMException('Aborted.', 'AbortError')); return; }
      const timer = setTimeout(() => {
        if (!pending.has(id)) return;
        try { worker?.postMessage({ type: 'cancel', id }); } catch {}
        pending.delete(id);
        if (signal) signal.removeEventListener('abort', onAbort);
        reject(new Error('The speech request timed out.'));
      }, Math.max(5000, Number(timeoutMs) || 45000));
      const entry = { resolve, reject, signal, onAbort, timer };
      pending.set(id, entry);
      signal?.addEventListener('abort', onAbort, { once: true });
      try {
        ensureWorker().postMessage({
          type: 'synthesize',
          id,
          url: typeof endpoint === 'function' ? endpoint(text) : endpoint,
          method,
          headers,
          body: buildBody({ text, voice: selected }),
          bodyIsText,
        });
      } catch (err) {
        onAbort();
        reject(err);
      }
    });
  }

  function destroy() {
    for (const entry of pending.values()) {
      clearTimeout(entry.timer);
      if (entry.signal) entry.signal.removeEventListener('abort', entry.onAbort);
      entry.reject(new DOMException('Speech engine destroyed.', 'AbortError'));
    }
    pending.clear();
    try { worker?.terminate(); } catch {}
    worker = null;
  }

  return { synthesize, destroy, get worker() { return worker; } };
}
