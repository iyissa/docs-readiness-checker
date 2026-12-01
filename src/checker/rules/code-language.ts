import type { Block, CodeBlock } from "../outline";
import type { Finding, Rule } from "./types";

function codeBlocks(blocks: Block[]): CodeBlock[] {
  const result: CodeBlock[] = [];
  for (const block of blocks) {
    if (block.kind === "code") result.push(block);
    else if (block.kind === "list") for (const item of block.items) result.push(...codeBlocks(item.blocks));
  }
  return result;
}

export const codeLanguage: Rule = {
  id: "code-language",
  number: 5,
  group: "agent-readiness",
  title: "Code blocks have a language label",
  flags: "A fenced code block with no language after the opening fence.",
  why: "An agent can't tell a terminal command from a config file or a code sample, so it may run or paste the wrong thing.",
  fix: "Add the language after the opening fence (bash, python, json), or text for plain output.",
  check(outline) {
    const findings: Finding[] = [];
    for (const block of codeBlocks(outline.blocks)) {
      // Indented code blocks have no fence, so they cannot carry a label.
      if (!block.fenced || block.language !== null) continue;
      findings.push({
        ruleId: this.id,
        level: "error",
        line: block.line,
        message: "The opening fence has no language.",
        excerpt: "",
      });
    }
    return findings;
  },
};
