export type Range = { start: number; end: number };

// A sentence ends at . ! or ? when the next word starts with a capital, a digit or inline code.
// "e.g. the" therefore stays inside its sentence.
const BOUNDARY = /[.!?]["')\]]?\s+(?=["'(\[]?[A-Z0-9\uFFFC])/g;

export function sentenceRanges(text: string): Range[] {
  const ranges: Range[] = [];
  let start = 0;
  for (const match of text.matchAll(BOUNDARY)) {
    const end = match.index + match[0].length;
    ranges.push({ start, end });
    start = end;
  }
  if (start < text.length) ranges.push({ start, end: text.length });
  return ranges;
}

/** Where the last sentence of a text starts. */
export function lastSentenceStart(text: string): number {
  const ranges = sentenceRanges(text.trimEnd());
  return ranges[ranges.length - 1]?.start ?? 0;
}
