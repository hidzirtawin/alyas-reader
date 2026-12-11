# TextHighlighter

Non-destructive sentence + current-word highlighting for narration, extracted
from Alya's Reader into a drop-in module. It maps the rendered article's text
nodes to character offsets, builds live DOM `Range`s for every sentence and
word, and paints them with the **CSS Custom Highlight API**.

No `<mark>` elements are inserted, so the ~5 Hz word update never forces a
reflow, never disturbs the user's selection, and never touches the source
HTML.

## Files

- `highlighter.js` — `createHighlighter(root, options)`
- `highlighter.css` — the named `::highlight(...)` buckets and the fallback class
- `demo.html` / `demo.js` — reads a sample article with `SpeechQueue` and a fake tone generator

## Usage

```html
<link rel="stylesheet" href="./highlighter.css">
<article id="article">…your rendered article…</article>
```

```js
import { createHighlighter } from './highlighter.js';

const highlighter = createHighlighter(document.getElementById('article'));
highlighter.rebuild();          // call again whenever the article re-renders

// On sentence change:
highlighter.sentence(sentenceIndex);
// On each progress tick (0..1 within the current sentence):
highlighter.word(sentenceIndex, sentenceFraction);
// Stop:
highlighter.clear();
```

It pairs directly with the `SpeechQueue` in `reference/speech-queue`:

```js
const queue = new SpeechQueue({
  synthesize,
  onSentence: s => {
    highlighter.setFollow(true);
    highlighter.sentence(s.index);
  },
  onProgress: p => highlighter.word(p.sentenceIndex, p.sentenceFraction),
});
// Pass the same sentence list the highlighter built so indices stay aligned:
queue.load(highlighter.sentences.map(s => s.text), { autoplay: true });
```

`onSentence` fires when playback enters a new sentence, and `onProgress`
carries `sentenceIndex` and `sentenceFraction` (0–1) so the word highlight
tracks the audio without any timestamps.

## API

```js
const h = createHighlighter(root, {
  sentenceName = 'lumen-tts',   // CSS.highlights bucket for the sentence
  wordName = 'lumen-tts-word',  // bucket for the current word
  blockClass = 'tts-block-hl',  // fallback when Highlight API is missing
  filter = null,                // (text, index) => boolean; drop a sentence
});
```

- `h.rebuild()` — rescan `root`, rebuild the text map and all ranges. Call it
  after the article DOM changes (new content, re-layout that replaces nodes).
- `h.sentence(index, { scroll = true })` — paint the sentence; smooth-scroll it
  into view when `follow` is on.
- `h.word(sentenceIndex, fraction)` — paint the word whose cumulative weight
  crosses `fraction` (word length stands in for spoken duration).
- `h.clear()` — remove both highlight buckets and the fallback class.
- `h.setFollow(flag)` — allow/stop auto-scrolling while the user reads ahead.
- `h.sentences` — the computed `{ index, text, range, wordRanges }` records.
- `h.currentSentence` — the sentence record currently highlighted.

## CSS

```css
::highlight(lumen-tts) {
  background-color: color-mix(in srgb, var(--accent) 26%, transparent);
  color: inherit;
}
::highlight(lumen-tts-word) {
  background-color: var(--accent-2);
  color: var(--accent-ink);
  border-radius: 2px;
}
.tts-block-hl { /* fallback */ }
```

Firefox/Chrome/Safari 17+ support `Highlight`; older browsers fall back to
highlighting the whole parent block by class.

## How it works

1. `buildTextMap(root)` walks `NodeFilter.SHOW_TEXT`, rejecting whitespace-only
   nodes and anything inside `script/style/noscript`. It records, for each text
   node, the character range `{ node, start, end }` in the flattened text, and
   inserts `\n` between block elements so paragraphs stay separate.
2. `sentenceOffsets(text)` finds sentence boundaries as plain character offsets,
   keeping abbreviations (`Dr.`, `e.g.`, `3.14`) intact.
3. `rangeFromOffsets(map, start, end)` binary-searches the node list and builds
   a live `Range` between the two DOM points.
4. Sentences and their word tokens are given real `Range`s once, in
   `rebuild()`.
5. `sentence()`/`word()` only swap the named `CSS.highlights` entries and
   optionally scroll — nothing is written into the DOM.

## Notes for a newsreader

- Rebuild on every render; the ranges are cheap to compute for an article.
- If you lazy-load images or reflow the layout, rebuild again after it settles.
- The same technique works for search-hit highlighting (a third bucket,
  e.g. `lumen-search`) without disturbing narration.
- For PDFs there is no text-node DOM; overlay rectangles on the page canvas
  instead of `::highlight`, exactly like Alya's PDF view.
