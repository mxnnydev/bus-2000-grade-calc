import { describe, expect, it } from "vitest";
import { applyExtractedFields, identifySection, parseGradeText } from "@/lib/grade-parser";
import { createEmptyGradeState } from "@/lib/empty-state";
import {
  SAMPLE_DUPLICATE_TEXT,
  SAMPLE_LECTURE_TEXT,
  SAMPLE_RECITATION_TEXT,
} from "@/lib/sample-data";

describe("Brightspace parser", () => {
  it("identifies lecture and recitation reports", () => {
    expect(identifySection("lecture.pdf", SAMPLE_LECTURE_TEXT)).toBe("lecture");
    expect(identifySection("recitation.pdf", SAMPLE_RECITATION_TEXT)).toBe("recitation");
  });

  it("extracts original and curved exam scores without double counting", () => {
    const report = parseGradeText(SAMPLE_LECTURE_TEXT, "lecture.pdf");
    const exam1 = report.fields.find((field) => field.key === "exam1");
    const exam1Curve = report.fields.find((field) => field.key === "exam1-curved");
    expect(exam1?.earned).toBe(82.5);
    expect(exam1?.possible).toBe(100);
    expect(exam1Curve?.earned).toBe(87.5);
    expect(exam1Curve?.possible).toBe(102.5);
    expect(report.fields.filter((field) => field.key.startsWith("exam1"))).toHaveLength(2);
    expect(report.fields.find((field) => field.key === "sam")?.earned).toBe(99.75);
  });

  it("handles recitation labels, missing scores, and feedback", () => {
    const report = parseGradeText(SAMPLE_RECITATION_TEXT, "recitation.pdf");
    expect(report.fields.find((field) => field.key === "written1")?.earned).toBe(4.9);
    expect(report.fields.find((field) => field.key === "researchPaper")?.earned).toBeNull();
    expect(report.fields.find((field) => field.key === "researchPaper")?.possible).toBe(37.5);
    expect(report.fields.some((field) => /feedback/i.test(field.label))).toBe(false);
    expect(report.warnings.some((warning) => /attendance week/i.test(warning))).toBe(true);
  });

  it("keeps the first duplicate entry", () => {
    const report = parseGradeText(SAMPLE_DUPLICATE_TEXT, "lecture.pdf");
    expect(report.fields.filter((field) => field.key === "exam1")).toHaveLength(1);
    expect(report.fields.filter((field) => field.key === "exam1-curved")).toHaveLength(1);
  });

  it("populates grade state from a partial lecture report", () => {
    const lecture = parseGradeText(SAMPLE_LECTURE_TEXT, "lecture.pdf");
    const next = applyExtractedFields(createEmptyGradeState(), [lecture]);
    expect(next.exams.exam1.curved.earned).toBe(87.5);
    expect(next.exams.exam4.original.earned).toBe(62.5);
    expect(next.samCombined.earned).toBe(99.75);
    expect(next.researchPaper.earned).toBeNull();
  });
});
