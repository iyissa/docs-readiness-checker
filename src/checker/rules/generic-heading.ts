import { plainText } from "../text/prose";
import type { Finding, Rule } from "./types";

const GENERIC = new Set(["overview", "introduction", "details", "notes", "more information", "other", "misc"]);

export const genericHeading: Rule = {
  id: "generic-heading",
  number: 4,
  group: "chunk-safety",
  title: "Headings say what the section answers",
  flags: 'Generic headings: "Overview", "Introduction", "Details", "Notes", "More information", "Other", "Misc".',
  why: "The heading is often the strongest clue a chunk has about what it covers, so a generic heading tells search very little.",
  fix: "Rewrite as the question or task the section covers.",
  check(outline) {
    const findings: Finding[] = [];
    for (const block of outline.blocks) {
      if (block.kind !== "heading") continue;
      const text = plainText(block.spans);
      // Only the whole heading counts: "Overview of sharing options" is not generic.
      const normalised = text
        .toLowerCase()
        .replace(/^\d+(\.\d+)*[.)]?\s+/, "")
        .replace(/[\s.:!?]+$/, "");
      if (GENERIC.has(normalised)) {
        findings.push({
          ruleId: this.id,
          level: "suggestion",
          line: block.line,
          message: `Generic heading: "${text}".`,
          excerpt: text,
        });
      }
    }
    return findings;
  },
};
