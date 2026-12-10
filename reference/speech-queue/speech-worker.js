/* Web Worker that talks to a TTS HTTP endpoint.
 *
 * Keeping the fetch in a worker means the main thread only deals with blobs;
 * a slow or failing TTS request cannot block scrolling or playback.
 *
 * Message in:
 *   { type: 'synthesize', id, url, method?, headers?, body?, bodyIsText? }
 *   { type: 'cancel', id }
 *
 * Message out:
 *   { type: 'result', id, buffer, type }
 *   { type: 'error', id, name, message }
 */

const controllers = new Map();

self.onmessage = async event => {
  const msg = event.data || {};
  if (msg.type === 'cancel') {
    controllers.get(msg.id)?.abort();
    return;
  }
  if (msg.type !== 'synthesize') return;

  const controller = new AbortController();
  controllers.set(msg.id, controller);
  try {
    const headers = { ...(msg.headers || {}) };
    const init = { method: msg.method || 'POST', headers, signal: controller.signal };
    if (msg.body !== undefined) {
      if (msg.bodyIsText) {
        init.body = String(msg.body);
      } else {
        if (!Object.keys(headers).some(key => key.toLowerCase() === 'content-type')) {
          headers['Content-Type'] = 'application/json';
        }
        init.body = JSON.stringify(msg.body);
      }
    }
    const response = await fetch(msg.url, init);
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new Error(`TTS ${response.status}: ${detail.slice(0, 300)}`);
    }
    const type = response.headers.get('content-type') || 'audio/mpeg';
    const buffer = await response.arrayBuffer();
    self.postMessage({ type: 'result', id: msg.id, buffer, mimeType: type }, [buffer]);
  } catch (err) {
    self.postMessage({
      type: 'error',
      id: msg.id,
      name: err?.name || 'Error',
      message: String(err?.message || err),
    });
  } finally {
    controllers.delete(msg.id);
  }
};
