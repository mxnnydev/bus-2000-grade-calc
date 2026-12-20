import { COURSE_CONFIG } from "@/lib/course-config";
import { formatGpa, formatPercent } from "@/lib/grade-scale";
import type { GradeCalculation, GradeState } from "@/types/grades";

export function buildBreakdownText(state: GradeState, calculation: GradeCalculation): string {
  const { current, minimum, maximum } = calculation;
  const lines = [
    `${COURSE_CONFIG.courseName}`,
    `${COURSE_CONFIG.school} • ${COURSE_CONFIG.term}`,
    COURSE_CONFIG.disclaimer,
    "",
    `Current grade: ${formatPercent(current.overall)}${current.examDropFinalized ? "" : " (provisional)"}`,
    `Letter: ${current.letter ?? "—"}    GPA: ${formatGpa(current.gpa)}`,
    `Completed weight: ${(current.completedWeight * 100).toFixed(2)}%`,
    `Remaining weight: ${(current.remainingWeight * 100).toFixed(2)}%`,
    `Minimum possible: ${formatPercent(minimum.overall)}`,
    `Maximum possible: ${formatPercent(maximum.overall)}`,
    "",
    "Breakdown",
    ...current.categories.map((category) => {
      const score = category.percentage === null ? "Pending" : `${category.percentage.toFixed(2)}%`;
      const earned = category.earnedPoints === null ? "—" : category.earnedPoints.toFixed(2);
      const flag = category.dropped ? " [Dropped]" : category.pending ? " [Pending]" : "";
      return `${category.name}: ${score} × ${(category.weight * 100).toFixed(1)}% = ${earned}${flag}`;
    }),
    "",
    COURSE_CONFIG.letterGradeDisclaimer,
  ];
  return lines.join("\n");
}

export async function exportSummaryPdf(state: GradeState, calculation: GradeCalculation) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF();
  const text = buildBreakdownText(state, calculation);
  const lines = doc.splitTextToSize(text, 180);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text(lines, 14, 18);
  doc.save("bus-2000-grade-summary.pdf");
}
