/* Text normalization before speech synthesis.
   Keeps the written text intact on screen; only the string sent to the voice
   engine is expanded. This is deliberately conservative: it removes markup and
   expands the common abbreviations/currency that sound wrong when read raw. */

const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const TEENS = ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const ORD_ONES = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth', 'nineteenth'];
const ORD_TENS = ['', '', 'twentieth', 'thirtieth', 'fortieth', 'fiftieth', 'sixtieth', 'seventieth', 'eightieth', 'ninetieth'];

function underThousandWords(n) {
  const parts = [];
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  if (hundreds) parts.push(`${ONES[hundreds]} hundred`);
  if (rest >= 20) {
    parts.push(TENS[Math.floor(rest / 10)] + (rest % 10 ? `-${ONES[rest % 10]}` : ''));
  } else if (rest >= 10) parts.push(TEENS[rest - 10]);
  else if (rest) parts.push(ONES[rest]);
  return parts.join(' ');
}

function numberToWords(n) {
  if (n === 0) return 'zero';
  if (n >= 1000) {
    const thousands = Math.floor(n / 1000);
    const rest = n % 1000;
    return `${underThousandWords(thousands)} thousand${rest ? ` ${underThousandWords(rest)}` : ''}`;
  }
  return underThousandWords(n);
}

function ordinalWords(n) {
  if (n < 20) return ORD_ONES[n] || numberToWords(n);
  if (n < 100) {
    const tens = Math.floor(n / 10);
    const rest = n % 10;
    return rest ? `${TENS[tens]}-${ORD_ONES[rest]}` : ORD_TENS[tens];
  }
  if (n < 1000) {
    const hundreds = Math.floor(n / 100);
    const rest = n % 100;
    return rest ? `${ONES[hundreds]} hundred ${ordinalWords(rest)}` : `${ONES[hundreds]} hundredth`;
  }
  return numberToWords(n);
}

function romanToNumber(numeral) {
  const valid = /^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/;
  if (!valid.test(numeral)) return null;
  const values = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  let total = 0;
  let prev = 0;
  for (let i = numeral.length - 1; i >= 0; i--) {
    const value = values[numeral[i]];
    total += value < prev ? -value : value;
    prev = Math.max(prev, value);
  }
  return total > 0 ? total : null;
}

/* User pronunciation fixes: whole-word (or phrase) respellings applied
   after the conservative normalization above. */
export function applyPronunciations(text, list = []) {
  let out = String(text || '');
  for (const item of list || []) {
    const from = String(item?.from || '').trim();
    const to = String(item?.to || '').trim();
    if (!from || !to) continue;
    const escaped = from.split(/\s+/).map(word => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    try {
      out = out.replace(new RegExp(`\\b${escaped.join('\\s+')}\\b`, 'gi'), () => to);
    } catch {}
  }
  return out;
}

export function normalizeForSpeech(input = '') {
  let text = String(input)
    .replace(/\u00a0/g, ' ')
    .replace(/[\u200B-\u200D\uFEFF]/g, '');

  // Markdown/HTML wrapper: keep the words, drop the formatting.
  text = text.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1');
  text = text.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
  text = text.replace(/```[\s\S]*?```/g, ' code ');
  text = text.replace(/`([^`]*)`/g, '$1');
  text = text.replace(/<br\s*\/?>/gi, ' ');
  text = text.replace(/<\/?[a-z][^>]*>/gi, ' ');
  text = text.replace(/&nbsp;/gi, ' ');
  text = text.replace(/&amp;/gi, ' and ');
  text = text.replace(/&(?:mdash|ndash);/gi, ' — ');
  text = text.replace(/&#\d+;/g, ' ');
  text = text.replace(/^\s{0,3}#{1,6}\s+/gm, ' ');
  text = text.replace(/^\s{0,3}>\s?/gm, ' ');
  text = text.replace(/(\d)\s*[*×]\s*(\d)/g, '$1 times $2');
  text = text.replace(/[*_~]{1,3}/g, ' ');
  text = text.replace(/\|/g, ' ');
  text = text.replace(/(\d)\s*[*×]\s*(\d)/g, '$1 times $2');

  // Chapter/Part numerals in roman form are spoken as numbers.
  text = text.replace(/\b(Chapter|Ch|Part|Book|Volume|Vol|Act|Scene|Canto|Appendix)\s+([IVXLCDM]{1,})\b/g, (match, label, roman) => {
    const value = romanToNumber(roman);
    return value ? `${label} ${numberToWords(value)}` : match;
  });

  // Ordinals and simple fractions Pipers often mangle as digits.
  text = text.replace(/\b(\d{1,3})(?:st|nd|rd|th)\b/gi, (match, num) => {
    const value = Number(num);
    return value >= 1 && value <= 999 ? ordinalWords(value) : match;
  });
  text = text.replace(/½/g, ' one half').replace(/¼/g, ' one quarter').replace(/¾/g, ' three quarters');
  text = text.replace(/(?<!\d)(\d{1,2})\/(\d{1,2})(?!\d)/g, (match, num, den) => {
    const n = Number(num);
    const d = Number(den);
    if (!(d >= 2 && d <= 12 && n >= 1 && n < d)) return match;
    const denomWord = d === 2 ? (n > 1 ? 'halves' : 'half') : d === 4 ? (n > 1 ? 'quarters' : 'quarter') : `${ordinalWords(d)}${n > 1 ? 's' : ''}`;
    return `${numberToWords(n)} ${denomWord}`;
  });

  // Initials: "J. R. R. Tolkien" / "U.S. Army" read better without stops.
  text = text.replace(/\b([A-Z])\.\s+(?=[A-Z]\.)/g, '$1 ');
  text = text.replace(/\b([A-Z])\.(?=\s+[A-Z][a-z])/g, '$1');

  // Dashes and ellipses become comma pauses; curly quotes to straight.
  text = text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
  text = text.replace(/…/g, ', ').replace(/\.{3,}/g, ', ');
  text = text.replace(/\s*—\s*/g, ', ');
  text = text.replace(/\s*–\s*/g, '-');

  // Links and addresses.
  text = text.replace(/\bhttps?:\/\/\S+/gi, ' a link ');
  text = text.replace(/\bwww\.\S+/gi, ' a link ');
  text = text.replace(/\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/gi, ' an email address ');

  // Abbreviations that should not be read letter-by-letter.
  text = text.replace(/\be\.g\./gi, 'for example');
  text = text.replace(/\bi\.e\./gi, 'that is');
  text = text.replace(/\betc\./gi, 'et cetera');
  text = text.replace(/\bvs\.?/gi, 'versus');
  text = text.replace(/\bDr\.?\s+/g, 'Doctor ');
  text = text.replace(/\bMr\.?\s+/g, 'Mister ');
  text = text.replace(/\bMrs\.?\s+/g, 'Missus ');
  text = text.replace(/\bMs\.?\s+/g, 'Miz ');

  // Money and percentages.
  const amount = '([\\d][\\d,]*(?:\\.[\\d]+)?)';
  text = text.replace(new RegExp(`\\bRM\\s*${amount}`, 'gi'), '$1 ringgit');
  text = text.replace(new RegExp(`\\$\\s*${amount}`, 'g'), '$1 dollars');
  text = text.replace(new RegExp(`£\\s*${amount}`, 'g'), '$1 pounds');
  text = text.replace(new RegExp(`€\\s*${amount}`, 'g'), '$1 euros');
  text = text.replace(new RegExp(`${amount}\\s*RM\\b`, 'gi'), '$1 ringgit');
  text = text.replace(/([\d])\s*%/g, '$1 percent');
  text = text.replace(/%/g, ' percent ');
  text = text.replace(/&/g, ' and ');

  return text
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .trim();
}
