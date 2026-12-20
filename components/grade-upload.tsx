"use client";

import { useCallback, useRef, useState } from "react";
import { FileUp, LoaderCircle, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createEmptyGradeState } from "@/lib/empty-state";
import { applyExtractedFields } from "@/lib/grade-parser";
import { parsePdfFile } from "@/lib/pdf-parser";
import type { GradeState, ParsedGradeReport, UploadedFileResult } from "@/types/grades";

interface GradeUploadProps {
  onApply: (state: GradeState) => void;
}

export function GradeUpload({ onApply }: GradeUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const filesRef = useRef<UploadedFileResult[]>([]);
  const [files, setFiles] = useState<UploadedFileResult[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const applyParsed = useCallback(
    (parsed: UploadedFileResult[]) => {
      const reports = parsed.flatMap((file) => (file.report ? [file.report] : []));
      const next = applyExtractedFields(createEmptyGradeState(), reports);
      next.mapping.confirmed = true;
      onApply(next);
    },
    [onApply],
  );

  const parseOne = async (file: File): Promise<UploadedFileResult> => {
    const id = `${file.name}-${file.size}-${file.lastModified}`;
    try {
      if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
        throw new Error("Please upload a Brightspace grades PDF.");
      }
      const report: ParsedGradeReport = await parsePdfFile(file);
      return {
        id,
        fileName: file.name,
        mimeType: file.type,
        section: report.section,
        status: "parsed",
        report,
      };
    } catch (err) {
      return {
        id,
        fileName: file.name,
        mimeType: file.type,
        section: "unknown",
        status: "error",
        error: err instanceof Error ? err.message : "Could not read this PDF.",
      };
    }
  };

  const handleFiles = useCallback(
    async (list: FileList | File[]) => {
      const incoming = Array.from(list);
      if (incoming.length === 0) return;
      setError(null);
      const placeholders: UploadedFileResult[] = incoming.map((file) => ({
        id: `${file.name}-${file.size}-${file.lastModified}`,
        fileName: file.name,
        mimeType: file.type,
        section: "unknown",
        status: "parsing",
      }));
      const withPlaceholders = [...filesRef.current, ...placeholders];
      filesRef.current = withPlaceholders;
      setFiles(withPlaceholders);
      const parsed = await Promise.all(incoming.map(parseOne));
      const nextFiles = [
        ...filesRef.current.filter(
          (file) => !placeholders.some((placeholder) => placeholder.id === file.id),
        ),
        ...parsed,
      ];
      filesRef.current = nextFiles;
      setFiles(nextFiles);
      applyParsed(nextFiles);
    },
    [applyParsed],
  );

  const removeFile = (id: string) => {
    const nextFiles = filesRef.current.filter((file) => file.id !== id);
    filesRef.current = nextFiles;
    setFiles(nextFiles);
    applyParsed(nextFiles);
  };

  return (
    <div className="space-y-4">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragOver(false);
          void handleFiles(event.dataTransfer.files);
        }}
        className={`rounded-3xl border border-dashed px-6 py-12 text-center transition ${
          dragOver ? "border-primary bg-primary/5" : "border-border bg-card"
        }`}
      >
        <FileUp className="mx-auto mb-4 size-10 text-primary" />
        <h2 className="text-xl font-semibold tracking-tight">Upload your Brightspace PDFs</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          Add the Lecture grades PDF and the Recitation grades PDF. Your estimate appears as soon as
          the files are read.
        </p>
        <div className="mt-6 flex justify-center">
          <Button type="button" size="lg" onClick={() => inputRef.current?.click()}>
            Choose PDFs
          </Button>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          multiple
          className="sr-only"
          onChange={(event) => {
            if (event.target.files) void handleFiles(event.target.files);
            event.target.value = "";
          }}
        />
      </div>

      <div className="rounded-2xl border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
        <p className="font-medium text-foreground">How to download the PDFs</p>
        <p className="mt-2">
          Brightspace → BUS 2000 Lecture → Grades → Print → Save as PDF. Repeat for Recitation, then
          upload both files here.
        </p>
      </div>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      {files.length > 0 ? (
        <div className="space-y-2">
          {files.map((file) => (
            <div
              key={file.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3"
            >
              <div>
                <p className="font-medium">{file.fileName}</p>
                <p className="text-sm text-muted-foreground">
                  {file.status === "parsing" ? (
                    <span className="inline-flex items-center gap-2">
                      <LoaderCircle className="size-4 animate-spin" />
                      Reading PDF…
                    </span>
                  ) : file.status === "error" ? (
                    file.error
                  ) : (
                    `${file.section === "unknown" ? "Grades" : file.section} report · ${
                      file.report?.fields.filter((field) => field.earned !== null).length ?? 0
                    } scores found`
                  )}
                </p>
              </div>
              <Button type="button" variant="ghost" onClick={() => removeFile(file.id)}>
                <Trash2 />
                Remove
              </Button>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
