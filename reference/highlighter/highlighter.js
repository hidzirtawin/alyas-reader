/* TextHighlighter — non-destructive sentence/word highlighting for narration.
 *
 * It maps the rendered article's text nodes to character offsets, builds live
 * DOM Ranges for every sentence and word, and paints them with the CSS Custom
 * Highlight API. No elements are inserted, so the frequent word update never
 * forces a reflow or disturbs the user's selection.
 *
 *   const highlighter = createHighlighter(articleElement);
 *   highlighter.rebuild();
 *
 *   queue = new SpeechQueue({
 *     synthesize: ...,
 *     onSentence: s => highlighter.sentence(s.index),
 *     onProgress: p => highlighter.word(p.sentenceIndex, p.sentenceFraction),
 *   });
 */

const BLOCK_TAGS = /^(ADDRESS|ARTICLE|ASIDE|BLOCKQUOTE|CAPTION|DD|DIV|DL|DT|FIGCAPTION|FIGURE|FOOTER|H[1-6]|HEADER|HR|LI|MAIN|NAV|OL|P|PRE|SECTION|TABLE|TD|TH|TR|UL)$/;

function blockOf(node, root) {
  let el = node.parentElement;
  while (el && el !== root) {
    if (BLOCK_TAGS.test(el.tagName)) return el;
    el = el.parentElement;
  }
  return root;
}

function buildTextMap(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const value = node.nodeValue || '';
      if (!value.trim()) return NodeFilter.FILTER_REJECT;
      if (node.parentElement?.closest('script,style,noscript')) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  const nodes = [];
  let text = '';
  let previousBlock = null;
  let node;
  while ((node = walker.nextNode())) {
    const value = node.nodeValue;
    const block = blockOf(node, root);
    if (previousBlock && block !== previousBlock) text += '\n';
    else if (text && /\S$/.test(text) && /^\S/.test(value)) text += ' ';
    previousBlock = block;
    const start = text.length;
    text += value;
    nodes.push({ node, start, end: text.length });
  }
  return { text, nodes };
}

function pointForOffset(map, offset) {
  if (!map.nodes.length) return null;
  let lo = 0;
  let hi = map.nodes.length - 1;
  let found = map.nodes[0];
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (map.nodes[mid].start <= offset) { found = map.nodes[mid]; lo = mid + 1; }
    else hi = mid - 1;
  }
  return { node: found.node, offset: clamp(offset - found.start, 0, found.node.nodeValue.length) };
}

function rangeFromOffsets(map, start, end) {
  const a = pointForOffset(map, start);
  const b = pointForOffset(map, end);
  if (!a || !b) return null;
  try {
    const range = document.createRange();
    range.setStart(a.node, a.offset);
    range.setEnd(b.node, b.offset);
    return range;
  } catch {
    return null;
  }
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

const ABBREV = /^(mr|mrs|ms|dr|jr|sr|st|prof|rev|vs|etc|fig|no|vol|p|pp|e\.g|i\.e)$/i;

function isAbbrev(text, dotIndex) {
  const before = text.slice(Math.max(0, dotIndex - 12), dotIndex);
  const word = before.match(/([A-Za-z]{1,4})\.?$/);
  if (word && ABBREV.test(word[1])) return true;
  if (dotIndex > 0 && dotIndex + 1 < text.length && /\d/.test(text[dotIndex - 1]) && /\d/.test(text[dotIndex + 1])) return true;
  return false;
}

/* Sentence boundaries as character offsets in map text. Keeps "Dr." "3.14"
   "e.g." together while splitting on ordinary . ! ? … . */
function sentenceOffsets(text) {
  const out = [];
  const n = text.length;
  let start = 0;
  let i = 0;
  while (i < n) {
    const ch = text[i];
    if (ch === '!' || ch === '?') {
      i = endIndex(text, i);
      emit(i);
    } else if (ch === '.') {
      if (isAbbrev(text, i)) { i += 1; continue; }
      i = endIndex(text, i);
      emit(i);
    } else if (ch === '…') {
      i += 1;
      emit(i);
    } else {
      i += 1;
    }
  }
  if (start < n) push(text.slice(start).trim(), start, n);

  return out;

  function endIndex(t, from) {
    let j = from + 1;
    while (j < n && /[.!?…]/.test(t[j])) j++;
    while (j < n && /["'”’)\]\]]/.test(t[j])) j++;
    return j;
  }
  function emit(end) {
    const raw = text.slice(start, end);
    const trimmed = raw.trim();
    if (trimmed.length >= 2) push(trimmed, start, end);
    start = end;
    i = end;
  }
  function push(trimmed, rawStart, rawEnd) {
    const lead = text.slice(rawStart, rawEnd).indexOf(trimmed);
    const s = rawStart + (lead < 0 ? 0 : lead);
    out.push({ text: trimmed, start: s, end: s + trimmed.length });
  }
}

const WORD_RE = /[\p{L}\p{M}\p{N}]+(?:[’'\-][\p{L}\p{M}\p{N}]+)*/gu;

export function createHighlighter(root, {
  sentenceName = 'lumen-tts',
  wordName = 'lumen-tts-word',
  blockClass = 'tts-block-hl',
  filter = null,          // (text) => boolean; drop a sentence when false
} = {}) {
  if (!root || !root.nodeType) throw new TypeError('createHighlighter needs a root element.');
  let map = null;
  let sentences = [];
  let sentenceIndex = -1;
  let wordIndex = -1;
  let follow = true;
  let usingApi = typeof window !== 'undefined' && !!(window.Highlight && window.CSS?.highlights);

  function rebuild() {
    clear();
    if (!root.isConnected) return [];
    map = buildTextMap(root);
    sentences = [];
    for (const part of sentenceOffsets(map.text)) {
      if (filter && !filter(part.text, sentences.length)) continue;
      const range = rangeFromOffsets(map, part.start, part.end);
      const wordRanges = [];
      let match;
      WORD_RE.lastIndex = 0;
      while ((match = WORD_RE.exec(part.text))) {
        const wordRange = rangeFromOffsets(map, part.start + match.index, part.start + match.index + match[0].length);
        if (wordRange) wordRanges.push({ text: match[0], range: wordRange, weight: Math.max(1, match[0].length) });
      }
      if (range && wordRanges.length) {
        sentences.push({ index: sentences.length, text: part.text, range, wordRanges });
      }
    }
    return sentences;
  }

  function sentence(index, { scroll = true } = {}) {
    const target = sentences[index];
    if (!target) return;
    sentenceIndex = index;
    if (usingApi) {
      try { CSS.highlights.set(sentenceName, new Highlight(target.range)); } catch {}
    } else {
      const el = target.range.startContainer.nodeType === Node.TEXT_NODE
        ? target.range.startContainer.parentElement
        : target.range.startContainer;
      el?.closest('p,li,blockquote,h1,h2,h3,h4,div')?.classList.add(blockClass);
    }
    if (scroll && follow) scrollIntoView(target.range);
    wordIndex = -1;
  }

  function word(index, fraction = 0) {
    const target = sentences[index];
    if (!target || !target.wordRanges?.length) return;
    const weights = target.wordRanges.map(w => w.weight);
    const totalW = weights.reduce((a, b) => a + b, 0) || 1;
    const goal = clamp(fraction, 0, 1) * totalW;
    let sum = 0;
    let i = target.wordRanges.length - 1;
    for (let k = 0; k < target.wordRanges.length; k++) {
      sum += weights[k];
      if (goal < sum) { i = k; break; }
    }
    if (i === wordIndex) return;
    wordIndex = i;
    if (usingApi) {
      try { CSS.highlights.set(wordName, new Highlight(target.wordRanges[i].range)); } catch {}
    }
  }

  function clear() {
    if (usingApi) {
      try { CSS.highlights?.delete(sentenceName); } catch {}
      try { CSS.highlights?.delete(wordName); } catch {}
    }
    if (typeof document !== 'undefined') {
      document.querySelectorAll(`.${blockClass}`).forEach(el => el.classList.remove(blockClass));
    }
    sentenceIndex = -1;
    wordIndex = -1;
  }

  function scrollIntoView(range) {
    const rects = range.getClientRects();
    if (!rects.length || !root.isConnected) return;
    const r = rects[0];
    const box = root.getBoundingClientRect();
    if (r.top < box.top + 24 || r.bottom > box.bottom - 24) {
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      root.scrollTo({ top: root.scrollTop + (r.top - box.top) - root.clientHeight * 0.32, behavior: reduce ? 'auto' : 'smooth' });
    }
  }

  function setFollow(flag) { follow = flag !== false; }

  return {
    rebuild,
    sentence,
    word,
    clear,
    setFollow,
    get sentences() { return sentences; },
    get currentSentence() { return sentences[sentenceIndex] || null; },
  };
}
