import { useEffect, useMemo, useRef } from "react";

import type { Level } from "@/checker/rules";
import { cn } from "@/lib/utils";

type Props = {
  source: string;
  /** The strongest level found on each line. */
  marks: ReadonlyMap<number, Level>;
  /** The line to show; `tick` changes on every click so the same line can be jumped to again. */
  jump: { line: number; tick: number } | null;
  label: string;
};

/** The original file, unchanged, with its own line numbers. */
export function SourceView({ source, marks, jump, label }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const lines = useMemo(() => source.split(/\r\n|\r|\n/), [source]);

  useEffect(() => {
    const box = container.current;
    if (!jump || !box) return;
    const row = box.querySelector<HTMLElement>(`[data-line="${jump.line}"]`);
    if (!row) return;
    box.scrollTop = row.offsetTop - box.clientHeight / 2 + row.clientHeight / 2;
    box.scrollIntoView({ block: "nearest" });
  }, [jump]);

  return (
    <div
      ref={container}
      role="region"
      aria-label={label}
      tabIndex={0}
      className="relative max-h-[30rem] overflow-auto rounded-md border border-border bg-background font-mono text-[12.5px] leading-6 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="min-w-max py-1">
        {lines.map((text, index) => {
          const line = index + 1;
          const mark = marks.get(line);
          const active = jump?.line === line;
          return (
            <div
              key={line}
              data-line={line}
              aria-current={active ? "location" : undefined}
              className={cn(
                "flex border-l-2 border-transparent",
                mark === "error" && "border-error bg-error-soft/60",
                mark === "suggestion" && "border-suggestion bg-suggestion-soft/60",
                active && "bg-primary/15 outline outline-1 -outline-offset-1 outline-primary",
              )}
            >
              <span className="w-11 shrink-0 select-none pr-3 text-right text-muted-foreground">{line}</span>
              <span className="whitespace-pre pr-4">{text || " "}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
