import { createFileRoute } from "@tanstack/react-router";
import { LockKeyhole } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { EXAMPLE } from "@/checker/example";
import { buildExport } from "@/checker/export";
import { isSupportedFile, modeForFile, type ReadMode } from "@/checker/readers";
import { RULES } from "@/checker/rules";
import { checkDocument } from "@/checker/run";
import { InputPanel } from "@/components/checker/InputPanel";
import { ReportPanel } from "@/components/checker/ReportPanel";
import { RuleSwitches } from "@/components/checker/RuleSwitches";

const DESCRIPTION =
  "Check whether Markdown documentation is ready to be read by AI search and AI agents. Runs in your browser; nothing is stored.";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Docs Readiness Checker: is your documentation ready for AI?" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Docs Readiness Checker" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Doc = { id: string; name: string; source: string; mode: ReadMode };

const PASTED_ID = "pasted";

function Index() {
  // Everything lives in memory for this tab only: no storage, no requests.
  const [pasted, setPasted] = useState("");
  const [pastedMode, setPastedMode] = useState<ReadMode>("markdown");
  const [files, setFiles] = useState<Doc[]>([]);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [enabled, setEnabled] = useState<ReadonlySet<string>>(() => new Set(RULES.map((rule) => rule.id)));
  const nextId = useRef(1);
  // Marks the page as interactive once the browser has taken over from the server-rendered HTML.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  const reports = useMemo(() => {
    const docs: Doc[] = [
      ...(pasted.trim() ? [{ id: PASTED_ID, name: "Pasted text", source: pasted, mode: pastedMode }] : []),
      ...files,
    ];
    return docs.map((doc) => checkDocument(doc, enabled));
  }, [pasted, pastedMode, files, enabled]);

  const addFiles = async (picked: File[]) => {
    const supported = picked.filter((file) => isSupportedFile(file.name));
    setSkipped(picked.filter((file) => !isSupportedFile(file.name)).map((file) => file.name));
    const read = await Promise.all(
      supported.map(async (file) => ({ name: file.name, source: await file.text(), mode: modeForFile(file.name) })),
    );
    setFiles((current) => [...current, ...read.map((doc) => ({ ...doc, id: `file-${nextId.current++}` }))]);
  };

  const changeMode = (id: string, mode: ReadMode) => {
    if (id === PASTED_ID) setPastedMode(mode);
    else setFiles((current) => current.map((doc) => (doc.id === id ? { ...doc, mode } : doc)));
  };

  const toggleRule = (ruleId: string, on: boolean) => {
    setEnabled((current) => {
      const next = new Set(current);
      if (on) next.add(ruleId);
      else next.delete(ruleId);
      return next;
    });
  };

  const download = () => {
    const json = JSON.stringify(buildExport(reports, enabled), null, 2);
    const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "docs-readiness-findings.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-end justify-between gap-x-8 gap-y-3 px-4 py-5 sm:px-6">
          <div className="min-w-0">
            <h1 className="text-xl font-semibold tracking-tight">Docs Readiness Checker</h1>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              Checks Markdown files for structure problems that break when AI systems search or read your documentation.
            </p>
          </div>
          <p className="flex max-w-md items-start gap-2 rounded-md bg-ok-soft px-3 py-2 text-[13px] leading-snug text-foreground">
            <LockKeyhole aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-ok" />
            <span>
              <strong className="font-semibold">Nothing is stored.</strong> Your docs are checked inside this browser tab.
              Nothing is uploaded, there are no accounts, and it's all gone when you close the tab.
            </span>
          </p>
        </div>
      </header>

      <main data-ready={ready} className="mx-auto grid max-w-[1500px] gap-8 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,23rem)_minmax(0,1fr)]">
        <div className="space-y-8">
          <InputPanel
            pasted={pasted}
            onPastedChange={setPasted}
            onExample={() => setPasted(EXAMPLE)}
            files={files}
            onAddFiles={addFiles}
            onRemoveFile={(id) => setFiles((current) => current.filter((doc) => doc.id !== id))}
            skipped={skipped}
          />
          <RuleSwitches enabled={enabled} onToggle={toggleRule} />
        </div>
        <ReportPanel reports={reports} onModeChange={changeMode} onDownload={download} />
      </main>
    </div>
  );
}
