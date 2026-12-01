import { codeLanguage } from "./code-language";
import { genericHeading } from "./generic-heading";
import { imageAlt } from "./image-alt";
import { linkText } from "./link-text";
import { selfContained } from "./self-contained";
import { stepCount } from "./step-count";
import type { GroupId, Rule } from "./types";

/** Every rule, in report order. Adding a rule means adding its module here. */
export const RULES: Rule[] = [stepCount, selfContained, linkText, genericHeading, codeLanguage, imageAlt];

export const GROUPS: { id: GroupId; title: string; about: string }[] = [
  { id: "chunk-safety", title: "Chunk safety", about: "For AI search that splits docs into chunks." },
  { id: "agent-readiness", title: "Agent readiness", about: "For AI agents that read the whole page." },
];

export type { Finding, GroupId, Level, Rule } from "./types";
