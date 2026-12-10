/* Text normalization before speech synthesis.
   Keeps the written text intact on screen; only the string sent to the voice
   engine is expanded. This is deliberately conservative: it removes markup and
   expands the common abbreviations/currency that sound wrong when read raw. */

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
