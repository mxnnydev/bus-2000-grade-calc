import { parseGradeText } from "@/lib/grade-parser";
import type { ParsedGradeReport } from "@/types/grades";

export async function parseImageFile(
  file: File,
  onProgress?: (progress: number) => void,
): Promise<ParsedGradeReport> {
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("eng", 1, {
    logger: (message) => {
      if (message.status === "recognizing text" && typeof message.progress === "number") {
        onProgress?.(message.progress);
      }
    },
  });

  try {
    const result = await worker.recognize(file);
    const text = result.data.text ?? "";
    if (!text.trim()) {
      throw new Error("OCR could not read any text from this screenshot. Try a clearer image or enter grades manually.");
    }
    const report = parseGradeText(text, file.name);
    report.warnings.push("Screenshot grades were read with OCR. Please verify every extracted value.");
    report.fields = report.fields.map((field) => ({
      ...field,
      confidence: field.confidence === "high" ? "medium" : "low",
      needsConfirmation: true,
    }));
    return report;
  } finally {
    await worker.terminate();
  }
}
