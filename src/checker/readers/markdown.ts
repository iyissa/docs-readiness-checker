// The only file that knows Markdown. It turns .md and .mdx source into the neutral outline.
// The source is never edited before parsing, so every line number is the original file's.
import { fromMarkdown } from "mdast-util-from-markdown";
import { frontmatterFromMarkdown } from "mdast-util-frontmatter";
import { gfmFromMarkdown } from "mdast-util-gfm";
import { mdxFromMarkdown } from "mdast-util-mdx";
import { frontmatter } from "micromark-extension-frontmatter";
import { gfm } from "micromark-extension-gfm";
import { mdxjs } from "micromark-extension-mdxjs";

import type { Block, Outline, Paragraph, Span } from "../outline";
import type { ReadMode, ReadResult } from "./types";

type Point = { line: number; column: number; offset?: number };
type Attribute = { type: string; name?: string; value?: string | { type: string } | null };
type Node = {
  type: string;
  children?: Node[];
  position?: { start: Point; end: Point };
  value?: string;
  depth?: number;
  ordered?: boolean | null;
  start?: number | null;
  lang?: string | null;
  url?: string;
  alt?: string | null;
  identifier?: string;
  name?: string | null;
  attributes?: Attribute[];
};

const FRONT_MATTER: ("yaml" | "toml")[] = ["yaml", "toml"];
const COMPONENT_TAG = /<\/?[A-Z][A-Za-z0-9.]*[\s>/]/;

function parse(source: string, mode: ReadMode): Node {
  const tree = fromMarkdown(source, {
    extensions: [frontmatter(FRONT_MATTER), gfm(), ...(mode === "mdx" ? [mdxjs()] : [])],
    mdastExtensions: [
      frontmatterFromMarkdown(FRONT_MATTER),
      gfmFromMarkdown(),
      ...(mode === "mdx" ? [mdxFromMarkdown()] : []),
    ],
  });
  return tree as unknown as Node;
}

const lineOf = (node: Node): number => node.position?.start.line ?? 1;
const endLineOf = (node: Node): number => node.position?.end.line ?? lineOf(node);

function attribute(node: Node, name: string): string | null | undefined {
  const found = node.attributes?.find((a) => a.type === "mdxJsxAttribute" && a.name === name);
  if (!found) return undefined; // not written
  if (found.value === null || found.value === undefined) return "";
  return typeof found.value === "string" ? found.value : null; // null: a {expression} we cannot read
}

function htmlAttribute(tag: string, name: string): string {
  const match = tag.match(new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
  return match?.[1] ?? match?.[2] ?? match?.[3] ?? "";
}

/** <img> tags inside raw HTML. Other tags and comments are ignored. */
function htmlImages(node: Node): Span[] {
  const spans: Span[] = [];
  const html = node.value ?? "";
  for (const match of html.matchAll(/<img\b[^>]*>/gi)) {
    const line = lineOf(node) + (html.slice(0, match.index).match(/\n/g)?.length ?? 0);
    spans.push({ kind: "image", alt: htmlAttribute(match[0], "alt"), source: htmlAttribute(match[0], "src"), line });
  }
  return spans;
}

/** An <img> written as an MDX tag. A missing alt counts as empty; alt={expression} cannot be judged. */
function jsxImage(node: Node): Span | null {
  const alt = attribute(node, "alt");
  if (alt === null) return null;
  return { kind: "image", alt: alt ?? "", source: attribute(node, "src") ?? "", line: lineOf(node) };
}

function textOf(nodes: Node[]): string {
  let text = "";
  for (const node of nodes) {
    if (node.type === "text") text += node.value ?? "";
    else if (node.type === "break") text += "\n";
    else if (node.type !== "inlineCode" && node.children) text += textOf(node.children);
  }
  return text;
}

function nestedImages(nodes: Node[], context: Context, out: Span[]): void {
  for (const node of nodes) {
    if (node.type === "image" || node.type === "imageReference") readSpans([node], context, out);
    else if (node.children) nestedImages(node.children, context, out);
  }
}

type Context = { source: string; definitions: Map<string, string>; componentTags: boolean };

function readSpans(nodes: Node[], context: Context, out: Span[]): Span[] {
  for (const node of nodes) {
    const line = lineOf(node);
    switch (node.type) {
      case "text":
        out.push({ kind: "text", value: node.value ?? "", line, column: node.position?.start.column ?? 1 });
        break;
      case "break":
        out.push({ kind: "text", value: "\n", line, column: node.position?.start.column ?? 1 });
        break;
      case "inlineCode":
      case "mdxTextExpression":
      case "footnoteReference":
        out.push({ kind: "omitted", line });
        break;
      case "link":
      case "linkReference": {
        const children = node.children ?? [];
        const target =
          node.type === "link" ? (node.url ?? "") : (context.definitions.get(node.identifier ?? "") ?? "");
        // A link the author wrote starts with "["; a typed URL or <https://…> does not.
        const written = context.source.charAt(node.position?.start.offset ?? -1) === "[" ? "explicit" : "auto";
        out.push({ kind: "link", text: textOf(children), target, written, line });
        nestedImages(children, context, out);
        break;
      }
      case "image":
        out.push({ kind: "image", alt: node.alt ?? "", source: node.url ?? "", line });
        break;
      case "imageReference":
        out.push({
          kind: "image",
          alt: node.alt ?? "",
          source: context.definitions.get(node.identifier ?? "") ?? "",
          line,
        });
        break;
      case "html":
        if (COMPONENT_TAG.test(node.value ?? "")) context.componentTags = true;
        out.push(...htmlImages(node));
        break;
      case "mdxJsxTextElement":
        // The tag itself is not checked; its text is.
        if (node.name === "img") {
          const image = jsxImage(node);
          if (image) out.push(image);
        } else {
          readSpans(node.children ?? [], context, out);
        }
        break;
      default:
        if (node.children) readSpans(node.children, context, out);
    }
  }
  return out;
}

function paragraph(node: Node, spans: Span[]): Paragraph {
  return { kind: "paragraph", line: lineOf(node), endLine: endLineOf(node), spans };
}

function language(node: Node): string | null {
  const lang = node.lang?.trim() ?? "";
  if (!lang) return null;
  // "{1,3}" is line-highlight metadata, not a language; "{python}" and "{.python}" are labels.
  if (lang.startsWith("{") && !/^\{\.?[a-z]/i.test(lang)) return null;
  return lang;
}

function readBlocks(nodes: Node[], context: Context, out: Block[]): Block[] {
  for (const node of nodes) {
    switch (node.type) {
      case "heading":
        out.push({
          kind: "heading",
          level: node.depth ?? 1,
          line: lineOf(node),
          spans: readSpans(node.children ?? [], context, []),
        });
        break;
      case "paragraph":
        out.push(paragraph(node, readSpans(node.children ?? [], context, [])));
        break;
      case "list":
        out.push({
          kind: "list",
          ordered: node.ordered === true,
          start: node.ordered === true ? (node.start ?? 1) : null,
          line: lineOf(node),
          endLine: endLineOf(node),
          items: (node.children ?? []).map((item) => ({
            line: lineOf(item),
            blocks: readBlocks(item.children ?? [], context, []),
          })),
        });
        break;
      case "code": {
        const opener = context.source.charAt(node.position?.start.offset ?? -1);
        out.push({
          kind: "code",
          fenced: opener === "`" || opener === "~",
          language: language(node),
          line: lineOf(node),
          endLine: endLineOf(node),
        });
        break;
      }
      case "table":
        out.push({
          kind: "table",
          line: lineOf(node),
          endLine: endLineOf(node),
          cells: (node.children ?? []).flatMap((row) =>
            (row.children ?? []).map((cell) => paragraph(cell, readSpans(cell.children ?? [], context, []))),
          ),
        });
        break;
      case "html": {
        if (COMPONENT_TAG.test(node.value ?? "")) context.componentTags = true;
        const images = htmlImages(node);
        if (images.length > 0) out.push(paragraph(node, images));
        break;
      }
      case "mdxJsxFlowElement":
        if (node.name === "img") {
          const image = jsxImage(node);
          if (image) out.push(paragraph(node, [image]));
        } else {
          readBlocks(node.children ?? [], context, out);
        }
        break;
      case "blockquote":
      case "footnoteDefinition":
        readBlocks(node.children ?? [], context, out);
        break;
      default:
      // Front matter, imports, {expressions}, link definitions and rules carry no prose to check.
    }
  }
  return out;
}

function collectDefinitions(node: Node, into: Map<string, string>): void {
  if (node.type === "definition" && node.identifier) into.set(node.identifier, node.url ?? "");
  for (const child of node.children ?? []) collectDefinitions(child, into);
}

export function readMarkdown(source: string, mode: ReadMode): ReadResult {
  let tree: Node;
  try {
    tree = parse(source, mode);
  } catch (error) {
    const problem = error as { reason?: string; message?: string; line?: number | null; place?: { line?: number } };
    return {
      ok: false,
      error: {
        message: problem.reason ?? problem.message ?? "This file could not be read.",
        line: problem.line ?? problem.place?.line ?? null,
      },
    };
  }
  const context: Context = { source, definitions: new Map(), componentTags: false };
  collectDefinitions(tree, context.definitions);
  const outline: Outline = { blocks: readBlocks(tree.children ?? [], context, []) };
  const notices: string[] = [];
  if (mode === "markdown" && context.componentTags) {
    notices.push(
      "This file contains component tags such as <Tabs>. Read as Markdown, text inside them can be missed. Switch to MDX to check it.",
    );
  }
  return { ok: true, outline, notices };
}
