import { allSpans } from "../outline";
import type { Finding, Rule } from "./types";

const VAGUE = new Set(["click here", "here", "this", "link", "read more", "this article"]);
const URL = /^(https?:\/\/|www\.)\S+$/i;

export const linkText: Rule = {
  id: "link-text",
  number: 3,
  group: "chunk-safety",
  title: "Links stand alone",
  flags: 'Vague link text ("click here", "here", "this", "link", "read more", "this article") and bare URLs used as link text.',
  why: "In a chunk, the link text is all the reader gets to tell them where it goes.",
  fix: "Use the target article's title as the link text.",
  check(outline) {
    const findings: Finding[] = [];
    for (const span of allSpans(outline.blocks)) {
      if (span.kind !== "link") continue;
      const text = span.text.replace(/\s+/g, " ").trim();
      if (!text) continue;
      if (URL.test(text)) {
        if (span.written === "explicit") {
          findings.push({
            ruleId: this.id,
            level: "error",
            line: span.line,
            message: "A bare URL is used as the link text.",
            excerpt: text,
          });
        } else {
          findings.push({
            ruleId: this.id,
            level: "suggestion",
            line: span.line,
            message: "A URL typed into the text is its own link text.",
            excerpt: text,
            fix: "If readers need the address itself, put it in backticks. Otherwise link the target article's title.",
          });
        }
        continue;
      }
      const normalised = text.toLowerCase().replace(/[\s.,:;!?→»›>-]+$/, "");
      if (VAGUE.has(normalised)) {
        findings.push({
          ruleId: this.id,
          level: "error",
          line: span.line,
          message: `Vague link text: "${text}".`,
          excerpt: text,
        });
      }
    }
    return findings;
  },
};
