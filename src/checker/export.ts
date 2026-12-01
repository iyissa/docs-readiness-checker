import { RULES } from "./rules";
import type { FileReport } from "./run";

/** The JSON download. It carries no date or random value, so equal input gives an identical file. */
export function buildExport(reports: FileReport[], enabled: ReadonlySet<string>) {
  return {
    tool: "Docs Readiness Checker",
    formatVersion: 1,
    summary: {
      files: reports.length,
      errors: reports.reduce((sum, r) => sum + r.errors, 0),
      suggestions: reports.reduce((sum, r) => sum + r.suggestions, 0),
    },
    rules: RULES.map((rule) => ({
      id: rule.id,
      number: rule.number,
      title: rule.title,
      group: rule.group,
      enabled: enabled.has(rule.id),
    })),
    files: reports.map((report) => ({
      name: report.name,
      readAs: report.mode,
      errors: report.errors,
      suggestions: report.suggestions,
      readError: report.readError,
      findings: report.findings.map((f) => ({
        rule: f.ruleId,
        ruleNumber: f.ruleNumber,
        ruleTitle: f.ruleTitle,
        group: f.group,
        level: f.level,
        line: f.line,
        message: f.message,
        excerpt: f.excerpt,
        why: f.why,
        fix: f.fix,
      })),
    })),
  };
}
