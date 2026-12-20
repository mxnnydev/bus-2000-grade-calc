"use client";

import { useCallback, useRef, useState } from "react";
import { FileUp, LoaderCircle, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { applyExtractedFields, mergeReports } from "@/lib/grade-parser";
import { parseImageFile } from "@/lib/ocr-parser";
import { parsePdfFile } from "@/lib/pdf-parser";
import type { GradeState, ParsedGradeReport, UploadedFileResult } from "@/types/grades";

interface GradeUploadProps {
  state: GradeState;
  onApply: (state: GradeState) => void;
}

const ACCEPT = ".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp";

export function GradeUpload({ state, onApply }: GradeUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<UploadedFileResult[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parseOne = async (file: File): Promise<UploadedFileResult> => {
    const id = `${file.name}-${file.size}-${file.lastModified}`;
    try {
      let report: ParsedGradeReport;
      if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
        report = await parsePdfFile(file);
      } else if (file.type.startsWith("image/")) {
        report = await parseImageFile(file);
      } else {
        throw new Error("Upload a PDF or a PNG, JPG, JPEG, or WEBP screenshot.");
      }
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
        error: err instanceof Error ? err.message : "Could not parse this file.",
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
      setFiles((current) => [...current, ...placeholders]);
      const parsed = await Promise.all(incoming.map(parseOne));
      setFiles((current) => {
        const withoutPlaceholders = current.filter(
          (file) => !placeholders.some((placeholder) => placeholder.id === file.id),
        );
        return [...withoutPlaceholders, ...parsed];
      });
    },
    [],
  );

  const parsedReports = files.flatMap((file) => (file.report ? [file.report] : []));
  const merged = parsedReports.length > 0 ? mergeReports(parsedReports) : null;

  const applyReports = (reports: ParsedGradeReport[]) => {
    onApply(applyExtractedFields(state, reports));
  };

  return (
    <div className="space-y-5">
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
        className={`rounded-2xl border border-dashed p-8 text-center transition ${
          dragOver ? "border-primary bg-primary/5" : "border-border bg-muted/40"
        }`}
      >
        <FileUp className="mx-auto mb-3 size-8 text-primary" />
        <p className="font-medium">Drop Brightspace PDFs or screenshots here</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Lecture PDF, recitation PDF, PNG, JPG, JPEG, or WEBP. Multiple files are supported.
        </p>
        <div className="mt-4 flex justify-center">
          <Button type="button" onClick={() => inputRef.current?.click()}>
            Select files
          </Button>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          multiple
          className="sr-only"
          onChange={(event) => {
            if (event.target.files) void handleFiles(event.target.files);
            event.target.value = "";
          }}
        />
      </div>

      <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
        <li>Open Brightspace.</li>
        <li>Select BUS 2000 Lecture.</li>
        <li>Open Grades.</li>
        <li>Select Print.</li>
        <li>Save as PDF.</li>
        <li>Repeat for BUS 2000 Recitation.</li>
        <li>Upload both PDFs.</li>
      </ol>
      <p className="text-sm text-muted-foreground">
        You can upload only one report and enter the remaining grades manually. Missing grades are
        never guessed.
      </p>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <div className="space-y-3">
        {files.map((file) => (
          <div key={file.id} className="rounded-2xl border border-border p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-medium">{file.fileName}</p>
                <p className="text-sm text-muted-foreground">
                  {file.status === "parsing"
                    ? "Reading file locally…"
                    : file.status === "error"
                      ? file.error
                      : `Identified as ${file.section}`}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setFiles((current) => current.filter((item) => item.id !== file.id));
                    inputRef.current?.click();
                  }}
                >
                  Replace
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setFiles((current) => current.filter((item) => item.id !== file.id))}
                >
                  <Trash2 />
                  Remove
                </Button>
              </div>
            </div>
            {file.status === "parsing" ? (
              <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                <LoaderCircle className="size-4 animate-spin" />
                Extracting grades in your browser
              </div>
            ) : null}
            {file.report ? (
              <div className="mt-3 space-y-2">
                {file.report.fields.map((field) => (
                  <div
                    key={`${file.id}-${field.key}`}
                    className={`grid gap-2 rounded-xl border p-3 sm:grid-cols-[1fr_auto] ${
                      field.needsConfirmation || field.confidence === "low"
                        ? "border-amber-400/70 bg-amber-50/60 dark:bg-amber-950/20"
                        : "border-border"
                    }`}
                  >
                    <div>
                      <p className="text-sm font-medium">{field.label}</p>
                      <p className="text-xs text-muted-foreground">Original: {field.originalText}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Input
                        className="w-20"
                        inputMode="decimal"
                        value={field.earned ?? ""}
                        placeholder="—"
                        onChange={(event) => {
                          const earned = event.target.value === "" ? null : Number(event.target.value);
                          setFiles((current) =>
                            current.map((item) =>
                              item.id !== file.id || !item.report
                                ? item
                                : {
                                    ...item,
                                    report: {
                                      ...item.report,
                                      fields: item.report.fields.map((entry) =>
                                        entry.key === field.key ? { ...entry, earned } : entry,
                                      ),
                                    },
                                  },
                            ),
                          );
                        }}
                      />
                      <span>/</span>
                      <Input
                        className="w-20"
                        inputMode="decimal"
                        value={field.possible ?? ""}
                        onChange={(event) => {
                          const possible = event.target.value === "" ? null : Number(event.target.value);
                          setFiles((current) =>
                            current.map((item) =>
                              item.id !== file.id || !item.report
                                ? item
                                : {
                                    ...item,
                                    report: {
                                      ...item.report,
                                      fields: item.report.fields.map((entry) =>
                                        entry.key === field.key ? { ...entry, possible } : entry,
                                      ),
                                    },
                                  },
                            ),
                          );
                        }}
                      />
                    </div>
                  </div>
                ))}
                {file.report.missing.length > 0 ? (
                  <p className="text-sm text-amber-700 dark:text-amber-300">
                    Missing: {file.report.missing.join(", ")}
                  </p>
                ) : null}
                {file.report.unrecognized.length > 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Unrecognized: {file.report.unrecognized.join(" · ")}
                  </p>
                ) : null}
                {file.report.warnings.map((warning) => (
                  <p key={warning} className="text-sm text-amber-700 dark:text-amber-300">
                    {warning}
                  </p>
                ))}
              </div>
            ) : null}
          </div>
        ))}
      </div>

      {merged ? (
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => applyReports(parsedReports)}>
            Apply extracted grades
          </Button>
          <p className="self-center text-sm text-muted-foreground">
            {merged.fields.filter((field) => field.earned !== null).length} scored items extracted.
            Review highlighted fields before relying on the estimate.
          </p>
        </div>
      ) : null}
    </div>
  );
}
