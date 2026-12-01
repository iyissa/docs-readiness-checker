import type { Block, List } from "../outline";
import { findStepCount } from "../text/numbers";
import { plainText, toProse } from "../text/prose";
import { lastSentenceStart } from "../text/sentences";
import type { Finding, Rule } from "./types";

const MIN_STEPS = 3;

function describe(between: Block[]): string {
  const heading = between.find((block) => block.kind === "heading");
  if (heading && heading.kind === "heading") {
    return `the heading "${plainText(heading.spans)}" on line ${heading.line}`;
  }
  const first = between[0];
  if (!first) return "a break in the list";
  const names: Record<Block["kind"], string> = {
    heading: "a heading",
    paragraph: "a paragraph",
    code: "a code block",
    table: "a table",
    list: "another list",
  };
  return `${names[first.kind]} on line ${first.line}`;
}

function firstWords(list: List): string {
  const first = list.items[0]?.blocks[0];
  return first && first.kind === "paragraph" ? plainText(first.spans) : "";
}

export const stepCount: Rule = {
  id: "step-count",
  number: 1,
  group: "chunk-safety",
  title: "Steps are counted and kept together",
  flags:
    "A numbered list of 3 or more steps with no step count before it, a count that doesn't match, or a list split in two.",
  why: "A stated count shows when chunking has cut steps from a list, and a list kept under one heading is more likely to stay in one chunk.",
  fix: 'Add "There are N steps" before the list.',
  check(outline) {
    const findings: Finding[] = [];
    const blocks = outline.blocks;
    const split = new Set<List>();

    let previous: { list: List; index: number } | null = null;
    blocks.forEach((block, index) => {
      if (block.kind !== "list" || !block.ordered) return;
      const start = block.start ?? 1;
      if (previous) {
        const earlier = previous.list;
        const earlierEnd = (earlier.start ?? 1) + earlier.items.length - 1;
        if (start > 1 && start === earlierEnd + 1) {
          split.add(earlier);
          split.add(block);
          findings.push({
            ruleId: this.id,
            level: "error",
            line: block.line,
            message: `This list starts at ${start}. It continues the list that ends on line ${earlier.endLine} and is split by ${describe(blocks.slice(previous.index + 1, index))}.`,
            excerpt: firstWords(block),
            fix: "Keep all the steps in one numbered list under one heading. Indent anything that belongs to a step so it stays inside the list.",
          });
        }
      }
      previous = { list: block, index };
    });

    blocks.forEach((block, index) => {
      if (block.kind !== "list" || !block.ordered) return;
      // A split list is reported once, as a split, not again for its count.
      if (split.has(block) || block.items.length < MIN_STEPS) return;
      // Only the sentence directly before the list counts.
      const before = blocks[index - 1];
      let stated: { value: number; line: number } | null = null;
      if (before && before.kind === "paragraph") {
        const prose = toProse(before.spans);
        const from = lastSentenceStart(prose.text);
        const count = findStepCount(prose.text.slice(from));
        if (count) stated = { value: count.value, line: prose.lineAt(from + count.index) };
      }
      const actual = block.items.length;
      if (stated === null) {
        findings.push({
          ruleId: this.id,
          level: "suggestion",
          line: block.line,
          message: `This list has ${actual} steps but no step count in the sentence before it.`,
          excerpt: firstWords(block),
          fix: `Add "There are ${actual} steps" before the list.`,
        });
      } else if (stated.value !== actual) {
        // Reported on the line of the count, which is the line to edit.
        findings.push({
          ruleId: this.id,
          level: "error",
          line: stated.line,
          message: `The count says ${stated.value} steps but the list on line ${block.line} has ${actual}.`,
          excerpt: firstWords(block),
          fix: `Change the count to ${actual}, or add the missing steps.`,
        });
      }
    });
    return findings;
  },
};
