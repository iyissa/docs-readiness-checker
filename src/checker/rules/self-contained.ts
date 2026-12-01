import { leaves, sections } from "../outline";
import { toProse } from "../text/prose";
import { sentenceRanges } from "../text/sentences";
import type { Finding, Rule } from "./types";

type Phrase = {
  label: string;
  pattern: RegExp;
  /** "As mentioned in [Authentication](…)" names its target, so a link in the sentence clears it. */
  clearedByLink: boolean;
  /** Only a problem when nothing comes after it in the section. */
  needsNothingAfter: boolean;
};

const PHRASES: Phrase[] = [
  { label: "the above", pattern: /\bthe\s+above\b/gi, clearedByLink: false, needsNothingAfter: false },
  { label: "as mentioned", pattern: /\bas\s+mentioned\b/gi, clearedByLink: true, needsNothingAfter: false },
  { label: "previous section", pattern: /\bprevious\s+section\b/gi, clearedByLink: true, needsNothingAfter: false },
  { label: "see below", pattern: /\bsee\s+below\b/gi, clearedByLink: false, needsNothingAfter: true },
];

const OPENING = /^["'“‘(]*(This|That|These|It)\b/;

export const selfContained: Rule = {
  id: "self-contained",
  number: 2,
  group: "chunk-safety",
  title: "Sections don't point outside themselves",
  flags:
    '"the above", "as mentioned", "previous section"; "see below" with nothing after it; a section that opens with "This", "That", "These" or "It".',
  why: "A chunk is read without the text around it, so it may not include what these words point to.",
  fix: "Name the thing directly instead of pointing to it.",
  check(outline) {
    const findings: Finding[] = [];
    for (const section of sections(outline)) {
      const first = section.blocks[0];
      if (first && first.kind === "paragraph") {
        const prose = toProse(first.spans);
        const opening = prose.text.trimStart().match(OPENING);
        if (opening?.[1]) {
          findings.push({
            ruleId: this.id,
            level: "suggestion",
            line: prose.lineAt(prose.text.length - prose.text.trimStart().length),
            message: `The section's first sentence starts with "${opening[1]}".`,
            excerpt: opening[1],
          });
        }
      }

      const parts = leaves(section.blocks);
      parts.forEach((part, index) => {
        if (part.kind !== "paragraph") return;
        const prose = toProse(part.spans);
        const ranges = sentenceRanges(prose.text);
        for (const phrase of PHRASES) {
          for (const match of prose.text.matchAll(phrase.pattern)) {
            if (phrase.needsNothingAfter && index < parts.length - 1) continue;
            if (phrase.clearedByLink) {
              const sentence = ranges.find((r) => match.index >= r.start && match.index < r.end);
              if (sentence && prose.links.some((l) => l.start < sentence.end && l.end > sentence.start)) {
                continue;
              }
            }
            findings.push({
              ruleId: this.id,
              level: "error",
              line: prose.lineAt(match.index),
              message: phrase.needsNothingAfter
                ? `"${match[0]}" has nothing after it in this section.`
                : `"${match[0]}" points to something outside this section.`,
              excerpt: match[0],
            });
          }
        }
      });
    }
    return findings;
  },
};
