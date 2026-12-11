# SpeechQueue

A small, dependency-free streaming narration player for a web reader. It turns
an article into short chunks and plays them through **one native `<audio>`
element**, generating a bounded amount ahead. The speech engine is pluggable:
Piper in the browser, a Cloudflare Worker, or any endpoint that returns audio.

This is the playback/queue half of the architecture used in Alya's Reader. It
does not include a TTS model; bring your own `synthesize()`.

## Files

| File | Purpose |
| --- | --- |
| `speech-queue.js` | `SpeechQueue`, sentence/chunk splitting, look-ahead, cache, recovery |
| `clip-cache.js` | Optional IndexedDB clip cache (metadata + blob stores, LRU trim) |
| `worker-synthesizer.js` | Runs TTS fetches in a Web Worker and returns `Blob`s |
| `speech-worker.js` | The Web Worker used by `worker-synthesizer.js` |
| `cloudflare-worker.js` | Example Cloudflare Worker using Workers AI TTS |
| `wrangler.toml` | Minimal Worker config with the `AI` binding |
| `demo.html`, `demo.js` | Self-contained demo with a fake tone generator |

## Why this avoids the common crashes

- **No model at startup.** Create the queue (and load Piper/the model) only
  after the user presses Play.
- **No huge base64 wasm strings.** If you use Piper, serve `.wasm` as separate
  files; do not embed them in JS.
- **No decoded audio buffers.** Generate blobs and play them through one
  `Audio` element.
- **No whole-article synthesis before playback.** Generate the first chunk,
  start playing, and keep 1–3 minutes ahead.
- **No permanently stuck queue.** The runner tracks the current job; resetting
  rejects the current and queued jobs so a hung request cannot block later
  chunks.
- **Autoplay rejection is not an error.** If the browser blocks `play()` after
  a lock screen or phone call, the queue pauses at that clip and asks for a tap;
  the tap resumes the same audio instead of skipping through the article.

## Quick start: local Piper

```js
import { SpeechQueue } from './speech-queue.js';
import { createClipCache } from './clip-cache.js';

const queue = new SpeechQueue({
  synthesize: async (text, { signal }) => {
    // Your Piper wrapper: return a WAV Blob or ArrayBuffer.
    return piperGenerate(text, voiceId, speaker, { signal });
  },
  cache: createClipCache(),
  chunkChars: 320,
  lookahead: 8,
  onState: state => updatePlayButton(state),
  onSegment: item => highlight(item.sentenceIndex),
  onBlocked: () => showTapToResumeBanner(),
  onError: err => console.warn('Speech failed', err),
});

queue.load(articleText, { autoplay: true });
```

For a short article you can synthesize the whole thing, but the queue is still
the right shape: start as soon as chunk 0 is ready and let the rest fill in.

## Quick start: Cloudflare Worker

1. Put `cloudflare-worker.js` and `wrangler.toml` in a Worker project.
2. Enable the Workers AI binding (`[ai] binding = "AI"`).
3. Set `ALLOWED_ORIGIN` to your reader’s origin and `TTS_TOKEN` to a long
   random value.
4. Deploy with `wrangler deploy`.

The Worker accepts:

```http
POST / HTTP/1.1
Content-Type: application/json
X-TTS-Token: ...

{ "text": "Hello from the reader.", "voice": "angus" }
```

and returns `audio/mpeg`. `@cf/deepgram/aura-1` is the current model; the
deprecated `@cf/myshell-ai/melotts` can be selected with `TTS_MODEL` but has a
different response shape (base64 `audio`), so adapt the Worker if you use it.

Client:

```js
import { SpeechQueue } from './speech-queue.js';
import { createClipCache } from './clip-cache.js';
import { createWorkerSynthesizer } from './worker-synthesizer.js';

const tts = createWorkerSynthesizer({
  workerUrl: new URL('./speech-worker.js', import.meta.url),
  endpoint: 'https://newreader-tts.example.workers.dev/',
  headers: { 'X-TTS-Token': TTS_TOKEN },
  voice: 'angus',
  buildBody: ({ text, voice }) => ({ text, voice }),
});

const queue = new SpeechQueue({
  synthesize: tts.synthesize,
  cache: createClipCache(),
  onBlocked: () => showBanner(),
});

queue.load(article.text, { autoplay: true });
```

`TTS_TOKEN` in browser code is not a secret. It only makes casual abuse
harder. Put real protection at the edge: Cloudflare rate limiting, Turnstile,
a signed short-lived token from your backend, or an allow-list of origins.
Validate text length in the Worker (the example caps at 900 chars) and never
expose an unlimited open TTS endpoint.

## API

```js
const queue = new SpeechQueue({
  synthesize,          // async (text, { signal, key, voice, index }) => Blob | ArrayBuffer | URL | { url, blob? }
  audio,               // optional existing HTMLAudioElement (reuse one per player)
  chunkChars = 320,    // max characters per synthesis request
  lookahead = 8,       // chunks generated ahead
  normalize = true,    // expand currency, titles, URLs/markdown before synthesis
  sentencePauseMs = 150, // silence between sentences (not between chunks)
  rate = 1,            // playbackRate, 0.5–3
  volume = 1,
  voice = '',          // included in the cache key and passed to synthesize()
  cache = null,        // { get(key), set(key, blob), clear() }
  cacheKey = null,     // (text, { voice }) => string
  memoryClips = 18,    // in-memory blob/URL LRU size
  loadTimeoutMs = 60000,
  maxRetries = 2,
  mediaSession = null, // { title, artist, album, artwork } or ({ index, total }) => ...
  resumeKey = '',      // optional; auto-derived from the article text when omitted
  resume = true,       // restore the saved chunk on load()
  autoResumeOnGesture = true, // after a blocked play, resume on the next tap/key
  storage = null,      // localStorage by default; pass sessionStorage or a custom adapter
  saveIntervalMs = 3000,
  onState, onSegment, onProgress, onBlocked, onError, onResume,
});
```

`load()` accepts either a single string or an array of sentences. An array keeps
sentence boundaries 1:1, so sentence indices line up with a DOM highlighter.

Methods:

- `load(text | sentences[], { start = null, autoplay, resume, resumeKey })` — returns `{ resumed, index, total }`
- `play()`, `pause()`, `toggle()`
- `next()`, `prev()`
- `seek(index, fraction = 0)`
- `stop({ reset = true })`
- `setRate(rate)`, `setVolume(volume)`, `setVoice(voice)`
- `preview(text, { voice, rate, volume, duck })`, `stopPreview()`
- `destroy()`
- `state`, `index`, `total`, `current`

Callbacks:

- `onState(state)` — `idle | loading | playing | paused | blocked | ended`
- `onSegment({ index, total, text, sentenceIndex })` — a synthesis chunk starts
- `onSentence({ index, total, text })` — playback enters a new sentence
- `onProgress({ index, total, position, duration, state, sentenceIndex, sentenceFraction })` — `sentenceFraction` is 0–1 within the sentence, for word-level highlighting
- `onBlocked()` — show your tap-to-resume UI and call `queue.play()` on tap
- `onError(err)` — log or show a small alert

## Auto-resume

Autoresume works automatically, with no checkbox and no required key:

1. **Reload / return later** — the queue saves `{ index, fraction, time }`
   while playing, when paused, on `stop`, and on `pagehide`. On `load()` it
   restores the chunk and position.

   If no `resumeKey` is supplied, one is derived from the article text, so a
   normal article reader needs no extra setup:

   ```js
   const result = queue.load(articleText);
   // result.resumed === true when a saved position was found.
   // It starts playing automatically only when it is resuming.
   ```

   First visits stay idle. To auto-play a first visit too, pass
   `autoplay: true`. To start over intentionally, pass `resume: false`.

   For dynamic article text or to share a key with your own storage, pass an
   explicit key:

   ```js
   queue.load(articleText, {
     resumeKey: `article:${article.id}:v${article.updatedAt}`,
     autoplay: true,
   });
   ```

   If the browser blocks autoplay, the position is still restored. The first
   tap or key press resumes (see below).

2. **Blocked autoplay** — when `audio.play()` rejects with `NotAllowedError`,
   the queue pauses at that clip and arms a one-time `pointerdown` /
   `touchstart` / `keydown` listener. The next interaction (outside a button,
   link or form field) resumes the same clip. Buttons can still handle their
   own actions; mark anything that should not auto-resume with
   `data-speech-no-autoresume`.

3. **Returning to the tab** — on `visibilitychange` back to visible, if the
   queue was blocked it tries `play()` again and re-arms the gesture fallback
   if the browser still refuses.

The queue never stores the article text, only the position. The automatic key
is a hash of the text, so edited articles naturally get a fresh position. If
you pass an explicit key, include a version when the content or voice changes:

```js
resumeKey: `article:${article.id}:v${article.updatedAt}:${voice}`
```

To start over intentionally, pass `resume: false` to `load()`, or call
`queue.stop({ reset: true })` and then `load()` with `resume: false`.

The `onResume({ index, total, fraction, time })` callback fires when a saved
position is found, so you can show “Resuming at 3:21” before playback starts.

## Text normalization and pauses

Before splitting, the queue runs `normalize-text.js`:

- `RM 1,200` → “1,200 ringgit”; `$`, `£`, `€` → dollars/pounds/euros
- `25%` → “25 percent”
- `Dr`, `Mr`, `Mrs`, `Ms`, `vs`, `etc`, `e.g`, `i.e` expanded
- URLs, emails, markdown links/emphasis/code fences and HTML tags removed
- repeated whitespace collapsed

Set `normalize: false` if your source is already clean. The original text is
still what your page displays; only the synthesis string changes.

`sentencePauseMs` (default 150 ms) is inserted when crossing a sentence
boundary, not between chunks of the same sentence. Set it to `0` for gapless
narration.

## Voice preview

`preview()` synthesizes and plays a sample on a **separate** audio element, so
it does not change the article queue. If the article is playing, `duck: true`
(the default) lowers its volume to 15% for the sample and restores it on end.

```js
await queue.preview('This is how this voice sounds.', { voice: 'angus' });
queue.stopPreview();
```

The voice string is passed to `synthesize(..., { voice })`, so the same call
works for Piper, a Cloudflare Worker, or a voice menu that switches providers.

## Exporting MP3 (separate from playback)

The queue plays WAV/MP3 blobs; export is a separate step. For 96 kbps with EBU
R128 loudness normalization, the usual ffmpeg command is:

```bash
ffmpeg -i narration.wav \
  -af loudnorm=I=-16:TP=-1.5:LRA=11 \
  -c:a libmp3lame -b:a 96k narration.mp3
```

Use `-16` LUFS for streaming/podcast-style output; use `-19` for a mono
audiobook or `-23` for broadcast EBU R128. Two-pass `loudnorm` is more accurate
for long files. In a browser-only pipeline, use ffmpeg.wasm or normalize with
an RMS/peak gain pass before the LAME encoder.

## Voices (Kokoro, Supertonic, LibriTTS)

The queue is voice-agnostic. A voice is just a string passed to
`synthesize`/your Worker. Kokoro-82M and Supertonic are **separate model
runtimes or APIs**, not Piper catalog entries:

- Local: run the model in a Web Worker (ONNX/WebGPU) and return a `Blob`.
- Remote: accept `{ text, voice }` in your Cloudflare Worker and route to the
  provider/model. The queue's cache key includes the voice string.

For LibriTTS, the Piper catalog in Alya's Reader already has the medium model;
a high/studio model is another catalog entry and a desktop/phone selection rule,
not a queue change.

## Tuning

- **Articles:** `chunkChars` 250–400 and `lookahead` 6–10 is plenty. A typical
  article is a few minutes; the queue will often have it entirely buffered.
- **Books:** use 280–320 for medium voices, 420 for fast ones. Generate the
  next chapter’s opening chunks when the current chapter is halfway through.
- **Slow devices:** keep `memoryClips` modest (10–14), rely on the IndexedDB
  cache, and do not synthesize the whole book.
- **Cold TTS / network:** raise `loadTimeoutMs`; show progress. A real timeout
  should reset the runner, not the page.
- **Changing voice or endpoint:** include voice/endpoint in `cacheKey` and call
  `setVoice()` / recreate the cache key so old clips are not reused.

## Demo

From the repository root:

```bash
python3 -m http.server 8777
open http://127.0.0.1:8777/reference/speech-queue/demo.html
```

The demo uses a fake tone synthesizer, so Play/Pause, look-ahead, the cache and
the blocked-autoplay banner can be tested without a voice model. Replace
`fakeSynthesize` with your Piper function or the Cloudflare adapters.

## Production checklist

- Lazy-load the TTS bundle and voice only after the first Play tap.
- Serve wasm as `.wasm` files, not base64 inside JS.
- Cache the voice model in IndexedDB; show download progress.
- Keep one native audio element; never create an `Audio` per sentence.
- Start playback on the first chunk; maintain a bounded look-ahead.
- Cache clips in memory and IndexedDB; trim by size and age.
- Catch `NotAllowedError` and resume on a tap.
- Reset the synthesis runner on timeout, rejecting the current and queued jobs.
- Add a visible retry button after ~8–10 seconds of “Preparing”.
- Use `playsinline`, Media Session, and a wake lock for phone listening.
- Set CORS and rate limits on the Cloudflare Worker; never ship a secret.
