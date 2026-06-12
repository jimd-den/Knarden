/**
 * Rule-based sentence segmentation. Deliberately not dependent on
 * Intl.Segmenter (Hermes Intl coverage is incomplete); this regexless
 * scanner is the deterministic, unit-tested contract.
 */
const ABBREVIATIONS = new Set([
  'dr', 'mr', 'mrs', 'ms', 'prof', 'st', 'sr', 'jr', 'rev',
  'vs', 'etc', 'cf', 'fig', 'no', 'al', 'ed', 'vol', 'pp',
  'e.g', 'i.e', 'a.m', 'p.m',
]);

const TERMINALS = new Set(['.', '!', '?', '…']);
const TRAILERS = new Set(['"', "'", '”', '’', ')', ']']);

function isDigit(ch: string | undefined): boolean {
  return ch !== undefined && ch >= '0' && ch <= '9';
}

function isLetter(ch: string | undefined): boolean {
  return ch !== undefined && ch.toLowerCase() !== ch.toUpperCase();
}

/** The word (letters and internal periods) ending just before index `i`. */
function wordBefore(text: string, i: number): string {
  let start = i;
  while (start > 0) {
    const ch = text[start - 1];
    if (ch !== undefined && (isLetter(ch) || ch === '.')) start--;
    else break;
  }
  return text.slice(start, i).replace(/\.$/, '');
}

export function segmentSentences(paragraph: string): string[] {
  const text = paragraph.trim();
  const sentences: string[] = [];
  let start = 0;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === undefined || !TERMINALS.has(ch)) continue;

    // Decimal number: 3.14
    if (ch === '.' && isDigit(text[i - 1]) && isDigit(text[i + 1])) continue;

    // Consume dot-runs (ellipsis "...") as one terminal.
    let end = i;
    while (ch === '.' && text[end + 1] === '.') end++;

    // Abbreviation check only applies to a bare single period.
    if (ch === '.' && end === i) {
      const word = wordBefore(text, i);
      if (ABBREVIATIONS.has(word.toLowerCase())) continue;
      // Single-capital initials: "J. Smith"
      if (word.length === 1 && word === word.toUpperCase() && isLetter(word)) continue;
    }

    // Pull closing quotes/brackets into the sentence.
    while (TRAILERS.has(text[end + 1] ?? '')) end++;

    // A sentence boundary needs whitespace (or end of text) after it.
    const next = text[end + 1];
    if (next !== undefined && !/\s/.test(next)) {
      i = end;
      continue;
    }

    const sentence = text.slice(start, end + 1).trim();
    if (sentence) sentences.push(sentence);
    start = end + 1;
    i = end;
  }

  const rest = text.slice(start).trim();
  if (rest) sentences.push(rest);
  return sentences;
}

export interface SegmentedParagraph {
  sentences: string[];
}

/** Splits text into paragraphs (blank-line separated), then into sentences. */
export function segmentText(text: string): SegmentedParagraph[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter((p) => p.length > 0)
    .map((p) => ({ sentences: segmentSentences(p) }))
    .filter((p) => p.sentences.length > 0);
}
