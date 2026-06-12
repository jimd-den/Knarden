const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'of', 'to', 'in', 'on', 'at', 'by',
  'for', 'with', 'from', 'into', 'that', 'this', 'these', 'those', 'is',
  'are', 'was', 'were', 'be', 'been', 'it', 'its', 'as', 'not', 'than',
  'then', 'they', 'their', 'there', 'which', 'when', 'what', 'who', 'how',
]);

export function contentWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

/** Fraction of `target`'s content words present in `response` (0..1). */
export function coverage(target: string, response: string): number {
  const targetWords = contentWords(target);
  if (targetWords.length === 0) return 0;
  const responseWords = new Set(contentWords(response));
  const hit = targetWords.filter((w) => responseWords.has(w)).length;
  return hit / targetWords.length;
}
