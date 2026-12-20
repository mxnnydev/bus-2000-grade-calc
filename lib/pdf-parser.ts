import { parseGradeText } from "@/lib/grade-parser";
import type { ParsedGradeReport } from "@/types/grades";

async function loadPdfJs() {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  return pdfjs;
}

export async function extractPdfText(file: File): Promise<string> {
  const pdfjs = await loadPdfJs();
  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjs.getDocument({ data });
  const pdf = await loadingTask.promise;
  const pages: string[] = [];

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const strings = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .filter(Boolean);
    pages.push(strings.join("\n"));
  }

  return pages.join("\n\n");
}

export async function parsePdfFile(file: File): Promise<ParsedGradeReport> {
  const text = await extractPdfText(file);
  if (!text.trim()) {
    throw new Error("No readable text was found in this PDF. Try a Brightspace Print → Save as PDF export, or upload a screenshot.");
  }
  return parseGradeText(text, file.name);
}
