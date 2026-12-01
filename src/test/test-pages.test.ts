import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { buildExport } from "@/checker/export";
import { RULES } from "@/checker/rules";
import { checkDocument } from "@/checker/run";

const ALL = new Set(RULES.map((rule) => rule.id));

function check(source: string, mode: "markdown" | "mdx" = "markdown", enabled: ReadonlySet<string> = ALL) {
  return checkDocument({ id: "t", name: "t.md", source, mode }, enabled);
}
const found = (source: string, mode: "markdown" | "mdx" = "markdown") =>
  check(source, mode).findings.map((f) => [f.line, f.ruleId, f.level]);

// The user's six test pages and the exact findings they expect: nothing missing, nothing extra.
const EXPECTED: Record<string, [number, string, string][]> = {
  "01-clean.md": [],
  "02-steps.md": [
    [7, "step-count", "suggestion"],
    [13, "step-count", "error"],
    [27, "step-count", "error"],
  ],
  "03-references.md": [
    [11, "self-contained", "error"],
    [15, "self-contained", "suggestion"],
    [19, "self-contained", "error"],
    [23, "self-contained", "error"],
  ],
  "04-links-headings.md": [
    [5, "generic-heading", "suggestion"],
    [7, "link-text", "error"],
    [11, "link-text", "error"],
    [13, "generic-heading", "suggestion"],
  ],
  "05-agent.md": [
    [9, "code-language", "error"],
    [21, "image-alt", "suggestion"],
    [27, "image-alt", "suggestion"],
    [33, "image-alt", "suggestion"],
  ],
  "06-near-misses.md": [],
};

describe("the six test pages", () => {
  for (const [name, expected] of Object.entries(EXPECTED)) {
    it(`${name} gives exactly the expected findings`, () => {
      const source = readFileSync(path.resolve(__dirname, "../../test-pages", name), "utf8");
      expect(found(source)).toEqual(expected);
    });
  }
});

describe("rule 1: steps are counted and kept together", () => {
  it("ignores a number after first, last, next or remaining", () => {
    expect(found("The first two steps are optional:\n\n1. a\n2. b\n3. c\n")).toEqual([[3, "step-count", "suggestion"]]);
  });
  it("accepts up to two words between the number and steps", () => {
    expect(found("Follow these 3 quick steps:\n\n1. a\n2. b\n3. c\n")).toEqual([]);
  });
  it("reports a list split by a code block as an error that names the code block", () => {
    const report = check("There are 3 steps:\n\n1. a\n2. b\n\n```bash\nls\n```\n\n3. c\n");
    expect(report.findings.map((f) => [f.line, f.ruleId, f.level])).toEqual([[10, "step-count", "error"]]);
    expect(report.findings[0]?.message).toContain("a code block on line 6");
  });
  it("does not call a list split when it starts above 1 without continuing an earlier list", () => {
    expect(found("There are 3 steps:\n\n5. a\n6. b\n7. c\n")).toEqual([]);
  });
});

describe("rule 2: sections don't point outside themselves", () => {
  it("skips as mentioned and previous section when the sentence has a link", () => {
    expect(found("# Roles\n\nAdmins, as mentioned in [Team roles](/roles), can do more.\n")).toEqual([]);
  });
  it("flags every opening This, That, These or It, including It takes", () => {
    expect(found("# Setup\n\nIt takes 5 minutes.\n")).toEqual([[3, "self-contained", "suggestion"]]);
  });
  it("reports the line of the phrase, not of the paragraph", () => {
    expect(found("# Roles\n\nAdmins can do more\nthan the above list shows.\n")).toEqual([[4, "self-contained", "error"]]);
  });
});

describe("rule 3: links stand alone", () => {
  it("makes a URL written as link text an error", () => {
    expect(found("Go to [https://example.com](https://example.com).\n")).toEqual([[1, "link-text", "error"]]);
  });
  it("makes a URL typed into the text a suggestion", () => {
    expect(found("Open http://localhost:3000 in your browser.\n")).toEqual([[1, "link-text", "suggestion"]]);
  });
  it("makes an <angle-bracket> URL a suggestion", () => {
    expect(found("Open <https://example.com> in your browser.\n")).toEqual([[1, "link-text", "suggestion"]]);
  });
  it("skips a URL in inline code", () => {
    expect(found("Open `http://localhost:3000` in your browser.\n")).toEqual([]);
  });
});

describe("rule 6: images have useful alt text", () => {
  it("always flags alt text that ends in an image extension", () => {
    expect(found("![Dashboard.PNG](a/other.png)\n")).toEqual([[1, "image-alt", "suggestion"]]);
  });
  it("flags a base name without extension only with a hyphen, underscore or digit", () => {
    expect(found("![dashboard-01](img/dashboard-01.png)\n")).toEqual([[1, "image-alt", "suggestion"]]);
    expect(found("![Architecture](img/architecture.png)\n")).toEqual([]);
  });
  it("checks <img> tags in Markdown and MDX and treats a missing alt as empty", () => {
    expect(found('Text.\n\n<img src="a.png">\n')).toEqual([[3, "image-alt", "suggestion"]]);
    expect(found('Text.\n\n<img src="a.png" alt="screenshot" />\n', "mdx")).toEqual([[3, "image-alt", "suggestion"]]);
    expect(found('Text.\n\n<img src="a.png" alt="The billing page with the plan picker open" />\n', "mdx")).toEqual([]);
  });
});

describe("reading files", () => {
  it("keeps original line numbers after front matter and with Windows line endings", () => {
    expect(found("---\r\ntitle: X\r\n---\r\n\r\n## Notes\r\n\r\n```\r\nls\r\n```\r\n")).toEqual([
      [5, "generic-heading", "suggestion"],
      [7, "code-language", "error"],
    ]);
  });
  it("checks text inside MDX components but not their tags or attributes", () => {
    const source = '<Card title="Overview">\n\nRead more: [click here](/a).\n\n</Card>\n\n<Tabs>\n  <Tab title="Notes">\n    ## Notes\n  </Tab>\n</Tabs>\n';
    expect(found(source, "mdx")).toEqual([
      [3, "link-text", "error"],
      [9, "generic-heading", "suggestion"],
    ]);
  });
  it("reports an MDX syntax error with its line instead of findings", () => {
    const report = check("# Title\n\nA stray { brace.\n", "mdx");
    expect(report.findings).toEqual([]);
    expect(report.readError?.line).toBe(3);
  });
  it("runs only the rules that are switched on", () => {
    const source = "## Notes\n\n[click here](/a)\n";
    expect(check(source, "markdown", new Set(["link-text"])).findings.map((f) => f.ruleId)).toEqual(["link-text"]);
  });
  it("gives an identical JSON export for identical input", () => {
    const source = readFileSync(path.resolve(__dirname, "../../test-pages/02-steps.md"), "utf8");
    const once = JSON.stringify(buildExport([check(source)], ALL));
    const twice = JSON.stringify(buildExport([check(source)], ALL));
    expect(once).toBe(twice);
    expect(once).not.toMatch(/\d{4}-\d{2}-\d{2}T/);
  });
});
