import { allSpans } from "../outline";
import type { Finding, Rule } from "./types";

const GENERIC = new Set(["image", "screenshot", "diagram"]);
const IMAGE_EXTENSION = /\.(png|jpe?g|gif|svg|webp)$/i;

function baseName(source: string): string {
  const file = source.split(/[?#]/)[0]?.split("/").pop() ?? "";
  return file.replace(/\.[a-z0-9]+$/i, "");
}

function isFileName(alt: string, source: string): boolean {
  // Alt text ending in an image extension is always a file name.
  if (IMAGE_EXTENSION.test(alt)) return true;
  // Without an extension, "Architecture" for architecture.png is acceptable; "dashboard-01" is not.
  const base = baseName(source);
  return base !== "" && alt.toLowerCase() === base.toLowerCase() && /[-_\d]/.test(alt);
}

export const imageAlt: Rule = {
  id: "image-alt",
  number: 6,
  group: "agent-readiness",
  title: "Images have useful alt text",
  flags: 'Images with empty alt text, generic alt text ("image", "screenshot", "diagram") or a file name as alt text.',
  why: "Agents can't see images, so the alt text is all they get.",
  fix: "If the image carries information, describe what it shows. If it shows a command or setting, also put that in the text.",
  check(outline) {
    const findings: Finding[] = [];
    for (const span of allSpans(outline.blocks)) {
      if (span.kind !== "image") continue;
      const alt = span.alt.replace(/\s+/g, " ").trim();
      let message: string | null = null;
      if (!alt) message = "Empty alt text. That is correct only if the image is decorative.";
      else if (GENERIC.has(alt.toLowerCase().replace(/[\s.:!?]+$/, ""))) message = `Generic alt text: "${alt}".`;
      else if (isFileName(alt, span.source)) message = `Alt text is just a file name: "${alt}".`;
      if (message) {
        findings.push({ ruleId: this.id, level: "suggestion", line: span.line, message, excerpt: alt });
      }
    }
    return findings;
  },
};
