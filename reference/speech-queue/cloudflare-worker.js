/* Example Cloudflare Worker TTS endpoint for SpeechQueue.
 *
 * wrangler.toml:
 *
 *   name = "newreader-tts"
 *   main = "cloudflare-worker.js"
 *   compatibility_date = "2026-12-01"
 *
 *   [ai]
 *   binding = "AI"
 *
 * Optional:
 *   [vars]
 *   ALLOWED_ORIGIN = "https://your-reader.example"
 *   TTS_TOKEN = "a-long-random-token"
 *
 * The reader sends POST JSON { text, voice } and receives MP3 bytes.
 * `@cf/deepgram/aura-1` returns raw audio when `returnRawResponse` is set.
 */

const SPEAKERS = new Set([
  'angus', 'asteria', 'arcas', 'orion', 'orpheus', 'athena',
  'luna', 'zeus', 'perseus', 'helios', 'hera', 'stella',
]);

const MAX_CHARS = 900;

function json(body, status, cors) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  });
}

export default {
  async fetch(request, env) {
    const origin = env.ALLOWED_ORIGIN || '*';
    const cors = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-TTS-Token',
      'Access-Control-Max-Age': '86400',
      Vary: 'Origin',
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return json({ error: 'POST only.' }, 405, cors);

    if (env.TTS_TOKEN) {
      const token = request.headers.get('X-TTS-Token') || '';
      if (token !== env.TTS_TOKEN) return json({ error: 'Unauthorized.' }, 401, cors);
    }

    let payload;
    try { payload = await request.json(); } catch { return json({ error: 'Invalid JSON.' }, 400, cors); }
    const text = String(payload?.text || '').replace(/\s+/g, ' ').trim();
    if (!text) return json({ error: 'Missing text.' }, 400, cors);
    if (text.length > MAX_CHARS) return json({ error: `Text is too long (max ${MAX_CHARS}).` }, 413, cors);

    const speaker = SPEAKERS.has(payload?.voice) ? payload.voice : 'angus';

    try {
      // Deepgram Aura-1. Older accounts may still have @cf/myshell-ai/melotts;
      // keep the model name in an env var if you prefer.
      const model = env.TTS_MODEL || '@cf/deepgram/aura-1';
      const result = await env.AI.run(model, {
        text,
        speaker,
        encoding: 'mp3',
      }, { returnRawResponse: true });

      const body = result instanceof Response ? result.body : result;
      if (!body) return json({ error: 'The speech model returned no audio.' }, 502, cors);

      return new Response(body, {
        headers: {
          ...cors,
          'Content-Type': 'audio/mpeg',
          'Cache-Control': 'no-store',
        },
      });
    } catch (err) {
      // Do not leak provider details to the browser.
      console.error('TTS failed', err);
      return json({ error: 'Speech generation failed.' }, 502, cors);
    }
  },
};
