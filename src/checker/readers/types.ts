import type { Outline } from "../outline";

export type ReadMode = "markdown" | "mdx";

export type ReadResult =
  | { ok: true; outline: Outline; notices: string[] }
  | { ok: false; error: { message: string; line: number | null } };
