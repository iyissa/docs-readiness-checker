import type { Span } from "../outline";

/** Stands in for inline code and images so the words around them never join up. */
export const GAP = "\uFFFC";

export type Prose = {
  text: string;
  /** Character ranges of `text` that are link text. */
  links: { start: number; end: number }[];
  /** Original file line of the character at `index`. */
  lineAt: (index: number) => number;
};

export function toProse(spans: Span[]): Prose {
  const segments: { start: number; value: string; line: number }[] = [];
  const links: { start: number; end: number }[] = [];
  let text = "";
  for (const span of spans) {
    const value = span.kind === "text" ? span.value : span.kind === "link" ? span.text : GAP;
    if (span.kind === "link") links.push({ start: text.length, end: text.length + value.length });
    segments.push({ start: text.length, value, line: span.line });
    text += value;
  }
  const lineAt = (index: number): number => {
    let found = segments[0];
    for (const segment of segments) {
      if (segment.start <= index) found = segment;
      else break;
    }
    if (!found) return 1;
    const before = found.value.slice(0, Math.max(0, index - found.start));
    return found.line + (before.match(/\n/g)?.length ?? 0);
  };
  return { text, links, lineAt };
}

/** Readable text of a heading or paragraph with the stand-ins removed. */
export function plainText(spans: Span[]): string {
  return toProse(spans).text.split(GAP).join("").replace(/\s+/g, " ").trim();
}
