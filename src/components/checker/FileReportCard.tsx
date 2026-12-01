import { useMemo, useState } from "react";

import type { ReadMode } from "@/checker/readers";
import type { Level } from "@/checker/rules";
import type { FileReport, ReportedFinding } from "@/checker/run";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { SourceView } from "./SourceView";

const LEVEL_LABEL: Record<Level, string> = { error: "Error", suggestion: "Suggestion" };

export function LevelBadge({ level }: { level: Level }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-sm px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide",
        level === "error" ? "bg-error-soft text-error" : "bg-suggestion-soft text-suggestion",
      )}
    >
      {LEVEL_LABEL[level]}
    </span>
  );
}

export function Counts({ errors, suggestions }: { errors: number; suggestions: number }) {
  if (errors === 0 && suggestions === 0) {
    return <span className="rounded-sm bg-ok-soft px-2 py-0.5 text-xs font-medium text-ok">No findings</span>;
  }
  return (
    <span className="flex flex-wrap items-center gap-1.5 text-xs font-medium">
      <span className="rounded-sm bg-error-soft px-2 py-0.5 text-error">
        {errors} {errors === 1 ? "error" : "errors"}
      </span>
      <span className="rounded-sm bg-suggestion-soft px-2 py-0.5 text-suggestion">
        {suggestions} {suggestions === 1 ? "suggestion" : "suggestions"}
      </span>
    </span>
  );
}

function FindingRow({ finding, active, onSelect }: { finding: ReportedFinding; active: boolean; onSelect: () => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        aria-current={active ? "true" : undefined}
        className={cn(
          "block w-full cursor-pointer rounded-md border border-border bg-card px-3 py-2.5 text-left transition-colors hover:border-primary/50 hover:bg-accent/50 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
          active && "border-primary bg-accent/60",
        )}
      >
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <LevelBadge level={finding.level} />
          <span className="font-mono text-xs font-medium text-primary underline underline-offset-2">
            Line {finding.line}
          </span>
          <span className="text-xs text-muted-foreground">
            Rule {finding.ruleNumber}: {finding.ruleTitle}
          </span>
        </span>
        <span className="mt-1.5 block text-sm font-medium">{finding.message}</span>
        <span className="mt-1.5 block text-[13px] leading-snug text-muted-foreground">
          <span className="font-semibold text-foreground">Why it matters: </span>
          {finding.why}
        </span>
        <span className="mt-1 block text-[13px] leading-snug text-muted-foreground">
          <span className="font-semibold text-foreground">Fix: </span>
          {finding.fix}
        </span>
      </button>
    </li>
  );
}

type Props = { report: FileReport; onModeChange: (mode: ReadMode) => void };

export function FileReportCard({ report, onModeChange }: Props) {
  const [jump, setJump] = useState<{ line: number; index: number; tick: number } | null>(null);

  const marks = useMemo(() => {
    const map = new Map<number, Level>();
    for (const finding of report.findings) {
      if (finding.level === "error" || !map.has(finding.line)) map.set(finding.line, finding.level);
    }
    return map;
  }, [report.findings]);

  const readErrorLine = report.readError?.line ?? null;

  return (
    <article aria-label={`Report for ${report.name}`} className="rounded-md border border-border bg-card">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border px-4 py-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5">
          <h3 className="min-w-0 truncate font-mono text-sm font-medium">{report.name}</h3>
          {!report.readError && <Counts errors={report.errors} suggestions={report.suggestions} />}
        </div>
        <div role="group" aria-label={`Read ${report.name} as`} className="flex items-center gap-1 text-xs">
          <span className="mr-1 text-muted-foreground">Read as</span>
          {(["markdown", "mdx"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              aria-pressed={report.mode === mode}
              onClick={() => onModeChange(mode)}
              className={cn(
                "cursor-pointer rounded-sm border border-border px-2 py-1 font-medium transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                report.mode === mode ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-accent",
              )}
            >
              {mode === "markdown" ? "Markdown" : "MDX"}
            </button>
          ))}
        </div>
      </header>

      <div className="space-y-3 p-4">
        {report.readError && (
          <div role="alert" className="rounded-md border border-error/40 bg-error-soft px-3 py-2.5 text-sm">
            <p className="font-medium text-error">
              This file could not be read as MDX{readErrorLine ? ` (line ${readErrorLine})` : ""}, so it was not checked.
            </p>
            <p className="mt-1 text-[13px] text-foreground">{report.readError.message}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {readErrorLine && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setJump((j) => ({ line: readErrorLine, index: -1, tick: (j?.tick ?? 0) + 1 }))}
                >
                  Go to line {readErrorLine}
                </Button>
              )}
              <Button type="button" size="sm" variant="outline" onClick={() => onModeChange("markdown")}>
                Read as plain Markdown
              </Button>
            </div>
          </div>
        )}

        {report.notices.map((notice) => (
          <div key={notice} role="status" className="rounded-md border border-suggestion/40 bg-suggestion-soft px-3 py-2.5 text-[13px]">
            <p>{notice}</p>
            <Button type="button" size="sm" variant="outline" className="mt-2" onClick={() => onModeChange("mdx")}>
              Read as MDX
            </Button>
          </div>
        ))}

        <div className="grid gap-4 xl:grid-cols-2">
          <div className="min-w-0">
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Findings</h4>
            {report.findings.length === 0 ? (
              <p className="rounded-md border border-border bg-background px-3 py-2.5 text-sm text-muted-foreground">
                {report.readError
                  ? "No findings, because the file was not checked."
                  : "No findings from the rules that are switched on."}
              </p>
            ) : (
              <ol className="max-h-[30rem] space-y-2 overflow-auto pr-1">
                {report.findings.map((finding, index) => (
                  <FindingRow
                    key={`${finding.line}-${finding.ruleId}-${index}`}
                    finding={finding}
                    active={jump?.index === index}
                    onSelect={() => setJump((j) => ({ line: finding.line, index, tick: (j?.tick ?? 0) + 1 }))}
                  />
                ))}
              </ol>
            )}
          </div>
          <div className="min-w-0">
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Source</h4>
            <SourceView source={report.source} marks={marks} jump={jump} label={`Source of ${report.name}`} />
          </div>
        </div>
      </div>
    </article>
  );
}
