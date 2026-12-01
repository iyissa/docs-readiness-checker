import { Download } from "lucide-react";

import type { ReadMode } from "@/checker/readers";
import { GROUPS, RULES } from "@/checker/rules";
import type { FileReport } from "@/checker/run";
import { Button } from "@/components/ui/button";

import { Counts, FileReportCard } from "./FileReportCard";

type Props = {
  reports: FileReport[];
  onModeChange: (id: string, mode: ReadMode) => void;
  onDownload: () => void;
};

export function ReportPanel({ reports, onModeChange, onDownload }: Props) {
  const errors = reports.reduce((sum, report) => sum + report.errors, 0);
  const suggestions = reports.reduce((sum, report) => sum + report.suggestions, 0);

  return (
    <section aria-labelledby="report-heading" className="space-y-4">
      <h2 id="report-heading" className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        Report
      </h2>

      {reports.length === 0 ? (
        <div className="rounded-md border border-dashed border-input bg-card px-5 py-6">
          <p className="text-sm font-medium">Paste a page or add files to see its report here.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Six rules check structure that breaks when AI systems search or read your docs.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {GROUPS.map((group) => (
              <div key={group.id}>
                <h3 className="text-sm font-semibold">{group.title}</h3>
                <p className="text-xs text-muted-foreground">{group.about}</p>
                <ul className="mt-2 space-y-1 text-sm">
                  {RULES.filter((rule) => rule.group === group.id).map((rule) => (
                    <li key={rule.id}>
                      {rule.number}. {rule.title}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          <div
            aria-label="Summary"
            role="group"
            className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-card px-4 py-3"
          >
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <span className="text-sm font-semibold">
                {reports.length} {reports.length === 1 ? "file" : "files"} checked
              </span>
              <Counts errors={errors} suggestions={suggestions} />
            </div>
            <Button type="button" size="sm" onClick={onDownload}>
              <Download aria-hidden="true" />
              Download findings as JSON
            </Button>
          </div>
          {reports.map((report) => (
            <FileReportCard key={report.id} report={report} onModeChange={(mode) => onModeChange(report.id, mode)} />
          ))}
        </>
      )}
    </section>
  );
}
