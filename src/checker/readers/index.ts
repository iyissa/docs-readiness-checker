import { readMarkdown } from "./markdown";
import type { ReadMode, ReadResult } from "./types";

/** .mdx files are read as MDX; everything else as Markdown until the user switches. */
export function modeForFile(name: string): ReadMode {
  return /\.mdx$/i.test(name) ? "mdx" : "markdown";
}

export function isSupportedFile(name: string): boolean {
  return /\.(md|mdx)$/i.test(name);
}

/** New formats plug in here with their own reader; rules stay unchanged. */
export function read(source: string, mode: ReadMode): ReadResult {
  return readMarkdown(source, mode);
}

export type { ReadMode, ReadResult } from "./types";
