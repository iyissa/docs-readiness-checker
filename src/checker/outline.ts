// The neutral outline every reader produces and every rule reads.
// Nothing in this file knows about Markdown: a reStructuredText reader would emit the same shapes.

/** A piece of inline content. Line numbers are 1-based lines of the original file. */
export type Span =
  | { kind: "text"; value: string; line: number; column: number }
  /** `written` is "explicit" when the author wrote link text, "auto" when a URL was typed as-is. */
  | { kind: "link"; text: string; target: string; written: "explicit" | "auto"; line: number }
  | { kind: "image"; alt: string; source: string; line: number }
  /** Inline code or another inline piece whose content rules must not read. */
  | { kind: "omitted"; line: number };

export type Heading = { kind: "heading"; level: number; line: number; spans: Span[] };
export type Paragraph = { kind: "paragraph"; line: number; endLine: number; spans: Span[] };
export type ListItem = { line: number; blocks: Block[] };
export type List = {
  kind: "list";
  ordered: boolean;
  /** First number of an ordered list; null for bulleted lists. */
  start: number | null;
  line: number;
  endLine: number;
  items: ListItem[];
};
/** Code block contents are never part of the outline; only the opening line's facts are. */
export type CodeBlock = {
  kind: "code";
  fenced: boolean;
  language: string | null;
  line: number;
  endLine: number;
};
export type Table = { kind: "table"; line: number; endLine: number; cells: Paragraph[] };

export type Block = Heading | Paragraph | List | CodeBlock | Table;

/** Blocks in document order. Quotes, callouts and components are transparent: their contents appear here. */
export type Outline = { blocks: Block[] };

export type Section = { heading: Heading | null; blocks: Block[] };

/** A section is a heading plus everything up to the next heading of any level. */
export function sections(outline: Outline): Section[] {
  const result: Section[] = [];
  let current: Section = { heading: null, blocks: [] };
  for (const block of outline.blocks) {
    if (block.kind === "heading") {
      if (current.heading || current.blocks.length > 0) result.push(current);
      current = { heading: block, blocks: [] };
    } else {
      current.blocks.push(block);
    }
  }
  if (current.heading || current.blocks.length > 0) result.push(current);
  return result;
}

export type Leaf = Paragraph | CodeBlock;

/** Paragraphs and code blocks in reading order, including those inside lists and tables. */
export function leaves(blocks: Block[]): Leaf[] {
  const result: Leaf[] = [];
  for (const block of blocks) {
    if (block.kind === "paragraph" || block.kind === "code") result.push(block);
    else if (block.kind === "table") result.push(...block.cells);
    else if (block.kind === "list") {
      for (const item of block.items) result.push(...leaves(item.blocks));
    }
  }
  return result;
}

/** Every inline span in the document, headings included, in reading order. */
export function allSpans(blocks: Block[]): Span[] {
  const result: Span[] = [];
  for (const block of blocks) {
    if (block.kind === "heading" || block.kind === "paragraph") result.push(...block.spans);
    else if (block.kind === "table") for (const cell of block.cells) result.push(...cell.spans);
    else if (block.kind === "list") {
      for (const item of block.items) result.push(...allSpans(item.blocks));
    }
  }
  return result;
}
