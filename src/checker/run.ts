import type { Outline } from "./outline";
import { read, type ReadMode } from "./readers";
import { RULES, type Finding, type GroupId, type Level } from "./rules";

export type ReportedFinding = {
  ruleId: string;
  ruleNumber: number;
  ruleTitle: string;
  group: GroupId;
  level: Level;
  line: number;
  message: string;
  excerpt: string;
  why: string;
  fix: string;
};

export type FileReport = {
  id: string;
  name: string;
  mode: ReadMode;
  source: string;
  findings: ReportedFinding[];
  errors: number;
  suggestions: number;
  notices: string[];
  /** Set when the file could not be read (for example an MDX syntax error); then there are no findings. */
  readError: { message: string; line: number | null } | null;
};

/** Runs the enabled rules on an outline. The order is fixed, so equal input gives equal output. */
export function checkOutline(outline: Outline, enabled: ReadonlySet<string>): ReportedFinding[] {
  const findings: ReportedFinding[] = [];
  for (const rule of RULES) {
    if (!enabled.has(rule.id)) continue;
    for (const finding of rule.check(outline) as Finding[]) {
      findings.push({
        ruleId: rule.id,
        ruleNumber: rule.number,
        ruleTitle: rule.title,
        group: rule.group,
        level: finding.level,
        line: finding.line,
        message: finding.message,
        excerpt: finding.excerpt,
        why: rule.why,
        fix: finding.fix ?? rule.fix,
      });
    }
  }
  return findings.sort(
    (a, b) => a.line - b.line || a.ruleNumber - b.ruleNumber || a.message.localeCompare(b.message, "en"),
  );
}

export function checkDocument(
  doc: { id: string; name: string; source: string; mode: ReadMode },
  enabled: ReadonlySet<string>,
): FileReport {
  const result = read(doc.source, doc.mode);
  const base = { id: doc.id, name: doc.name, mode: doc.mode, source: doc.source };
  if (!result.ok) {
    return { ...base, findings: [], errors: 0, suggestions: 0, notices: [], readError: result.error };
  }
  const findings = checkOutline(result.outline, enabled);
  return {
    ...base,
    findings,
    errors: findings.filter((f) => f.level === "error").length,
    suggestions: findings.filter((f) => f.level === "suggestion").length,
    notices: result.notices,
    readError: null,
  };
}
