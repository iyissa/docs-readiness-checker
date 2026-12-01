import { FileText, Upload, X } from "lucide-react";
import { useRef, useState, type DragEvent } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export type UploadedFile = { id: string; name: string };

type Props = {
  pasted: string;
  onPastedChange: (value: string) => void;
  onExample: () => void;
  files: UploadedFile[];
  onAddFiles: (files: File[]) => void;
  onRemoveFile: (id: string) => void;
  skipped: string[];
};

export function InputPanel({ pasted, onPastedChange, onExample, files, onAddFiles, onRemoveFile, skipped }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    onAddFiles(Array.from(event.dataTransfer.files));
  };

  return (
    <section aria-labelledby="input-heading" className="space-y-5">
      <h2 id="input-heading" className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        Your docs
      </h2>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="paste" className="text-sm font-medium">
            Paste Markdown
          </label>
          <div className="flex items-center gap-1">
            <Button type="button" variant="ghost" size="sm" onClick={onExample}>
              Try an example
            </Button>
            {pasted && (
              <Button type="button" variant="ghost" size="sm" onClick={() => onPastedChange("")}>
                Clear
              </Button>
            )}
          </div>
        </div>
        <Textarea
          id="paste"
          value={pasted}
          onChange={(event) => onPastedChange(event.target.value)}
          placeholder={"# Page title\n\nPaste a Markdown or MDX page here. The report updates as you type."}
          spellCheck={false}
          className="h-64 resize-y bg-card font-mono text-[13px] leading-relaxed"
        />
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">Or add files</p>
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            "rounded-md border border-dashed border-input bg-card px-4 py-5 text-center transition-colors",
            dragging && "border-primary bg-accent",
          )}
        >
          <input
            ref={input}
            type="file"
            accept=".md,.mdx,text/markdown"
            multiple
            aria-label="Add .md or .mdx files"
            className="sr-only"
            onChange={(event) => {
              onAddFiles(Array.from(event.target.files ?? []));
              event.target.value = "";
            }}
          />
          <Button type="button" variant="outline" size="sm" onClick={() => input.current?.click()}>
            <Upload aria-hidden="true" />
            Choose files
          </Button>
          <p className="mt-2 text-xs text-muted-foreground">One or more .md or .mdx files. You can also drop them here.</p>
        </div>

        {skipped.length > 0 && (
          <p role="status" className="text-xs text-error">
            Skipped {skipped.join(", ")}: only .md and .mdx files are checked.
          </p>
        )}

        {files.length > 0 && (
          <ul className="divide-y divide-border rounded-md border border-border bg-card">
            {files.map((file) => (
              <li key={file.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-1.5 pl-3 pr-1.5">
                <span className="flex min-w-0 items-center gap-2 text-sm">
                  <FileText aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                  <span className="truncate font-mono text-[13px]">{file.name}</span>
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  aria-label={`Remove ${file.name}`}
                  onClick={() => onRemoveFile(file.id)}
                >
                  <X aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
