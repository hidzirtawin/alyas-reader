/* Multi-voice casting helpers: who is speaking, and how to match them.
 *
 * Detection works on the book's sentences: it looks for a quoted line
 * attributed to a name ("Anna said", "said Anna", "Anna quietly said",
 * "Mr. Smith replied", 「安娜说」), counts how many lines each character
 * speaks, and builds a cast with a distinct speaker per character.
 */

export function isDialogueText(text = '') {
  const value = String(text).trim();
  if (!value) return false;
  if (/^[—–-]\s+/.test(value)) return true;
  const match = value.match(/[“"«„]([^”"»“]{1,})[”"»“]/);
  if (!match) return false;
  const words = match[1].trim().split(/\s+/).filter(Boolean).length;
  if (words >= 2) return true;
  return /\b(said|says|asked|replied|answered|whispered|shouted|cried|murmured|muttered|called|added|continued|began|thought|wondered)\b/i.test(value);
}

/* Verbs that attribute a quote to someone. */
const SPEECH_VERBS = [
  'said', 'says', 'say', 'asked', 'asks', 'replied', 'replies', 'answered', 'answers',
  'whispered', 'shouted', 'yelled', 'cried', 'murmured', 'muttered', 'called', 'calls',
  'exclaimed', 'continued', 'added', 'began', 'laughed', 'sighed', 'nodded', 'smiled',
  'snapped', 'growled', 'drawled', 'repeated', 'suggested', 'insisted', 'offered',
  'warned', 'pleaded', 'urged', 'protested', 'retorted', 'boomed', 'breathed',
  'announced', 'confirmed', 'admitted', 'denied', 'responded', 'wondered', 'observed',
  'declared', 'interrupted', 'finished', 'hesitated', 'signed', 'replied', 'murmured',
  'put in', 'piped up', 'broke in', 'cut in', 'spoke up', 'jumped in', 'called out',
].join('|');

/* Adverbs can sit between a name and its verb: "Anna quietly said". */
const ADVERB = '(?:[a-z]+ly\\s+){0,2}';

/* A capitalised name, optionally with a title, initials or up to three words:
   "Anna", "Mr. Smith", "J. R. Smith", "Mary Anne". */
const NAME_INITIAL = '[A-Z]\\.(?:\\s+[A-Z]\\.)*';
const NAME_WORD = "[A-Z][A-Za-z'’\\u00C0-\\u024F]*";
const NAME_TOKEN = `(?:${NAME_INITIAL}|${NAME_WORD})`;
const NAME_TITLE = '(?:Mr|Mrs|Ms|Miss|Dr|Prof|Professor|Sir|Lady|Lord|Captain|Sergeant|Aunt|Uncle|Mother|Father)\\.?\\s+';
const NAME = `(?:${NAME_TITLE})?${NAME_TOKEN}(?:\\s+${NAME_TOKEN}){0,2}`;

/* Chinese/Japanese dialogue tags: 「你好」安娜说 */
const CJK_NAME = '[\\u3040-\\u30ff\\u4e00-\\u9fff]{1,4}';
const CJK_VERB = '(?:说|道|问|答|喊|叫|低语|轻声|大声)';

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/* Words that look like names in a tag but are not people. */
const NOT_A_NAME = new Set([
  'he', 'she', 'it', 'they', 'we', 'you', 'i', 'the', 'a', 'an', 'and', 'but', 'then',
  'this', 'that', 'there', 'here', 'everyone', 'everyone', 'someone', 'somebody', 'anyone',
  'nobody', 'no one', 'one', 'other', 'others', 'both', 'neither', 'either', 'all',
  'god', 'heaven', 'lord', 'yes', 'no', 'so', 'well', 'now', 'then', 'thus', 'yet',
  'my', 'his', 'her', 'their', 'our', 'your', 'its', 'him', 'them', 'us', 'me',
  'what', 'why', 'how', 'who', 'where', 'when', 'which', 'not', 'nothing', 'anything',
]);

const normalizeName = name => String(name).trim().toLowerCase().replace(/[’']s?$/i, '');

/* Find the character whose name is attributed to this line of dialogue.
   Returns the cast entry, or null. When several names appear, the one
   closest to the speech verb wins. */
export function characterMatch(text = '', characters = []) {
  if (!Array.isArray(characters) || !characters.length) return null;
  const value = String(text);
  if (!value) return null;
  let best = null;
  let bestAt = Infinity;
  for (const character of characters) {
    const name = String(character?.name || '').trim();
    if (!name) continue;
    const speaker = Number(character?.speaker);
    if (!Number.isFinite(speaker)) continue;
    const part = escapeRegExp(name);
    // "said Anna", "asked Anna", "said to Anna"
    const after = new RegExp(`(?:${SPEECH_VERBS})\\s+(?:(?:to|the|our|my|his|her|their)\\s+)?${part}\\b`, 'i');
    // "Anna said", "Anna quietly said", "Anna, he said"
    const before = new RegExp(`\\b${part}\\s*,?\\s*${ADVERB}(?:${SPEECH_VERBS})\\b`, 'i');
    const afterAt = value.search(after);
    const beforeAt = value.search(before);
    const at = afterAt >= 0 ? afterAt : beforeAt;
    if (at < 0) continue;
    if (at < bestAt) { bestAt = at; best = character; }
  }
  return best;
}

/* Speaker number for a sentence attributed to a known character. */
export function characterSpeaker(text = '', characters = []) {
  const character = characterMatch(text, characters);
  if (!character) return null;
  const speaker = Number(character.speaker);
  return Number.isFinite(speaker) ? speaker : null;
}

/* Any quoted speech in the line, however short. Used for voice continuity,
   where a one-word reply still belongs to whoever spoke before. */
export function hasQuotedSpeech(text = '') {
  const match = String(text).match(/[“"«„]([^”"»“]+)[”"»“]/);
  if (!match) return false;
  return match[1].trim().length > 0;
}

/* Count the lines each character speaks, and keep the order they first
   appear in the book. Returns [{ name, lines, sample }]. */
export function extractDialogueStats(sentences = []) {
  const found = new Map();
  const order = new Map();
  const bump = (rawName, sample) => {
    const name = String(rawName || '').trim();
    if (!name || name.length > 40) return;
    const key = normalizeName(name);
    if (!key || NOT_A_NAME.has(key)) return;
    if (!found.has(key)) {
      found.set(key, { name, lines: 0, sample: '' });
      order.set(key, order.size);
    }
    const entry = found.get(key);
    entry.lines += 1;
    if (!entry.sample && sample) entry.sample = sample;
  };

  const after = new RegExp(`(?:${SPEECH_VERBS})\\s+(?:(?:to|the|our|my|his|her|their)\\s+)?(${NAME})`, 'g');
  const before = new RegExp(`\\b(${NAME})\\s*,?\\s*${ADVERB}(?:${SPEECH_VERBS})\\b`, 'g');
  const cjkAfter = new RegExp(`(?:${CJK_VERB})(?:了)?\\s*(${CJK_NAME})`, 'g');
  const cjkBefore = new RegExp(`(${CJK_NAME})(?:说|道|问|答|喊|叫)`, 'g');

  for (const entry of sentences) {
    const text = String(entry?.text || entry || '').replace(/[\u201c\u201d]/g, '"');
    if (!text.trim()) continue;
    const quote = (text.match(/["“«„][^"”»“]{2,}["”»“]/) || [''])[0];
    let match;
    after.lastIndex = 0;
    while ((match = after.exec(text))) bump(match[1], quote);
    before.lastIndex = 0;
    while ((match = before.exec(text))) bump(match[1], quote);
    cjkAfter.lastIndex = 0;
    while ((match = cjkAfter.exec(text))) bump(match[1], quote);
    cjkBefore.lastIndex = 0;
    while ((match = cjkBefore.exec(text))) bump(match[1], quote);
  }

  const title = name => normalizeName(name).replace(/\b\w/g, c => c.toUpperCase());
  return [...found.entries()]
    .map(([key, entry]) => ({ name: title(entry.name), lines: entry.lines, sample: entry.sample }))
    .sort((a, b) => b.lines - a.lines || a.name.localeCompare(b.name));
}

/* Extract likely speaker names from dialogue tags ("hello," said Anna,
   "yes," Anna replied). Used to auto-build a cast. */
export function extractDialogueSpeakers(sentences = []) {
  return extractDialogueStats(sentences).map(entry => entry.name);
}
