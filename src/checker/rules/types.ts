import type { Outline } from "../outline";

export type Level = "error" | "suggestion";
export type GroupId = "chunk-safety" | "agent-readiness";

export type Finding = {
  ruleId: string;
  level: Level;
  /** 1-based line in the original file. */
  line: number;
  message: string;
  /** The words, link text, heading or alt text the finding is about. */
  excerpt: string;
  /** Replaces the rule's general fix when this finding needs a more specific one. */
  fix?: string;
};

export type Rule = {
  id: string;
  number: number;
  group: GroupId;
  title: string;
  /** One line for the rule switch: what the rule flags. */
  flags: string;
  why: string;
  fix: string;
  /** Rules read the outline only, never the source text. */
  check: (outline: Outline) => Finding[];
};
