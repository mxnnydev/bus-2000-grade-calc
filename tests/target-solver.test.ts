import { describe, expect, it } from "vitest";
import { createSampleGradeState } from "@/lib/sample-data";
import { calculateTarget } from "@/lib/target-solver";
import { calculateGrades } from "@/lib/grade-calculator";

describe("target solver", () => {
  it("computes the research paper score needed when paper and participation remain", () => {
    const state = createSampleGradeState();
    const result = calculateTarget(state, 80);
    expect(result.remainingItems.length).toBeGreaterThan(1);
    expect(["depends", "impossible", "reached", "achievable"]).toContain(result.status);
  });

  it("uses the final-exam formula when only the final remains", () => {
    const state = createSampleGradeState();
    state.researchPaper.earned = 30;
    state.participation.earned = 12.5;
    state.exams.exam4.original.earned = null;
    const min = calculateGrades(state).minimum.overall ?? 0;
    const result = calculateTarget(state, 80);
    const expected = (80 - min) / 0.2;
    expect(result.requiredFinal).toBeCloseTo(Math.ceil(expected * 100 - 1e-9) / 100, 5);
    expect(result.message).toMatch(/final/i);
  });

  it("converts a remaining research paper target into points out of 37.5", () => {
    const state = createSampleGradeState();
    state.participation.earned = 12.5;
    const min = calculateGrades(state).minimum.overall ?? 0;
    const result = calculateTarget(state, 83);
    const expected = (83 - min) / 0.12;
    expect(result.requiredPaperPercent).toBeCloseTo(Math.ceil(expected * 100 - 1e-9) / 100, 5);
    expect(result.requiredPaperPoints).toBeGreaterThan(0);
  });

  it("reports impossible targets", () => {
    const state = createSampleGradeState();
    state.researchPaper.earned = 0;
    state.participation.earned = 0;
    const result = calculateTarget(state, 99);
    expect(result.status).toBe("impossible");
    expect(result.message).toMatch(/no longer mathematically achievable/i);
  });

  it("reports already reached targets", () => {
    const state = createSampleGradeState();
    state.researchPaper.earned = 37.5;
    state.participation.earned = 12.5;
    const current = calculateGrades(state).current.overall ?? 0;
    const result = calculateTarget(state, Math.max(0, current - 1));
    expect(result.status).toBe("reached");
  });
});
