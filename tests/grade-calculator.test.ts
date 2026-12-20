import { describe, expect, it } from "vitest";
import { recitationAttendancePenalty, effectiveRecitationAbsences } from "@/lib/attendance";
import { createEmptyGradeState } from "@/lib/empty-state";
import { calculateGrades, examPercentage, scorePercent } from "@/lib/grade-calculator";
import { getLetterGrade } from "@/lib/grade-scale";
import { createSampleGradeState } from "@/lib/sample-data";

describe("score normalization", () => {
  it("uses the Brightspace curved denominator", () => {
    expect(scorePercent({ earned: 87.5, possible: 102.5 })).toBeCloseTo(85.3658536585, 8);
    expect(scorePercent({ earned: 87.5, possible: 102.5 })).not.toBe(87.5);
  });

  it("defaults to curved percentages when available", () => {
    const state = createSampleGradeState();
    expect(examPercentage(state, "exam1")).toBeCloseTo((87.5 / 102.5) * 100, 10);
  });

  it("can treat adjusted points as percentages out of 100", () => {
    const state = createSampleGradeState();
    state.treatAdjustedAsPercent = true;
    expect(examPercentage(state, "exam1")).toBe(87.5);
  });
});

describe("exam drop rule", () => {
  it("drops the lowest of exams 1-3 and always includes the final", () => {
    const result = calculateGrades(createSampleGradeState());
    expect(result.current.droppedExamId).toBe("exam2");
    expect(result.current.countedExamIds).toEqual(expect.arrayContaining(["exam1", "exam3", "exam4"]));
    expect(result.current.countedExamIds).not.toContain("exam2");
    const final = result.current.examDecisions.find((exam) => exam.examId === "exam4");
    expect(final?.counted).toBe(true);
    expect(final?.dropped).toBe(false);
  });

  it("counts a confirmed missed exam as zero", () => {
    const state = createSampleGradeState();
    state.exams.exam3.missed = true;
    state.exams.exam3.original.earned = null;
    state.exams.exam3.curved.earned = null;
    const result = calculateGrades(state);
    expect(result.current.droppedExamId).toBe("exam3");
    expect(examPercentage(state, "exam3")).toBe(0);
  });

  it("leaves an ungraded exam pending rather than zero", () => {
    const state = createSampleGradeState();
    state.exams.exam3.original.earned = null;
    state.exams.exam3.curved.earned = null;
    const result = calculateGrades(state);
    const exam3 = result.current.examDecisions.find((exam) => exam.examId === "exam3");
    expect(exam3?.pending).toBe(true);
    expect(exam3?.percentage).toBeNull();
    expect(result.current.examDropFinalized).toBe(false);
    expect(result.minimum.examDecisions.find((exam) => exam.examId === "exam3")?.percentage).toBe(0);
    expect(result.maximum.examDecisions.find((exam) => exam.examId === "exam3")?.percentage).toBe(100);
  });
});

describe("weighted calculations", () => {
  it("computes sample current, min, and max grades with full precision", () => {
    const state = createSampleGradeState();
    const result = calculateGrades(state);
    const exam1 = (87.5 / 102.5) * 100;
    const exam3 = (85 / 103) * 100;
    const lecture = exam1 * 0.2 + exam3 * 0.2 + 62.5 * 0.2;
    const individual = (4.9 / 5) * 100 * 0.25 + 100 * 0.25 + 100 * 0.25 + 82 * 0.25;
    const presentation = (22 / 25) * 100;
    const recitationMin = presentation * 0.25 + individual * 0.25;
    const recitationMax = 100 * 0.375 + presentation * 0.25 + individual * 0.25 + 100 * 0.125;
    const sam = 99.75 * 0.08;
    const min = lecture + recitationMin * 0.32 + sam;
    const max = lecture + recitationMax * 0.32 + sam;
    const completed = 0.6 + 0.08 + 0.08 + 0.08;
    const current = min / completed;

    expect(result.current.individualAssignmentsPercentage).toBeCloseTo(individual, 10);
    expect(result.minimum.overall).toBeCloseTo(min, 10);
    expect(result.maximum.overall).toBeCloseTo(max, 10);
    expect(result.current.overall).toBeCloseTo(current, 10);
    expect(result.current.completedWeight).toBeCloseTo(completed, 10);
    expect(result.current.remainingWeight).toBeCloseTo(0.16, 10);
  });

  it("does not treat blank grades as zero in the current grade", () => {
    const empty = calculateGrades(createEmptyGradeState());
    expect(empty.current.overall).toBeNull();
    const state = createEmptyGradeState();
    state.samCombined.earned = 90;
    const result = calculateGrades(state);
    expect(result.current.overall).toBeCloseTo(90, 10);
    expect(result.minimum.overall).toBeCloseTo(7.2, 10);
  });

  it("never counts combined SAM and individual projects together", () => {
    const state = createSampleGradeState();
    state.samMode = "individual";
    state.samProjects[0].attempt1.earned = 50;
    state.samProjects[1].attempt1.earned = 50;
    state.samProjects[2].attempt1.earned = 50;
    state.samProjects[3].attempt1.earned = 50;
    const result = calculateGrades(state);
    expect(result.current.samPercentage).toBeCloseTo(50, 10);
    expect(result.current.samContribution).toBeCloseTo(4, 10);
  });

  it("uses the highest SAM attempt", () => {
    const state = createEmptyGradeState();
    state.samMode = "individual";
    state.samProjects[0].attempt1 = { earned: 70, possible: 100 };
    state.samProjects[0].attempt2 = { earned: 90, possible: 100 };
    state.samProjects[1].attempt1 = { earned: 80, possible: 100 };
    state.samProjects[2].attempt1 = { earned: 80, possible: 100 };
    state.samProjects[3].attempt1 = { earned: 80, possible: 100 };
    const result = calculateGrades(state);
    expect(result.current.samPercentage).toBeCloseTo(82.5, 10);
  });
});

describe("attendance", () => {
  it("computes recitation effective absences and penalty", () => {
    const attendance = {
      lectureAbsences: 0,
      lectureLates: 0,
      recitationAbsences: 3,
      recitationLates: 2,
      deductionsAlreadyPosted: false,
    };
    expect(effectiveRecitationAbsences(attendance)).toBe(4);
    expect(recitationAttendancePenalty(attendance)).toBe(6);
  });

  it("subtracts the recitation penalty before applying the 32% weight", () => {
    const state = createSampleGradeState();
    state.researchPaper.earned = 30;
    state.participation.earned = 12.5;
    state.attendance.recitationAbsences = 4;
    const without = calculateGrades({
      ...state,
      attendance: { ...state.attendance, recitationAbsences: 0 },
    });
    const withPenalty = calculateGrades(state);
    expect(withPenalty.current.recitationPenalty).toBe(6);
    expect(withPenalty.current.adjustedRecitation).toBeCloseTo((without.current.recitationPercentage ?? 0) - 6, 10);
    expect(withPenalty.current.overall).toBeLessThan(without.current.overall ?? 0);
  });

  it("does not double-count posted attendance deductions", () => {
    const state = createSampleGradeState();
    state.attendance.recitationAbsences = 5;
    state.attendance.deductionsAlreadyPosted = true;
    expect(calculateGrades(state).current.recitationPenalty).toBe(0);
  });
});

describe("letter grades", () => {
  it("uses syllabus lower-bound thresholds", () => {
    expect(getLetterGrade(93)).toBe("A");
    expect(getLetterGrade(92.99)).toBe("A-");
    expect(getLetterGrade(90)).toBe("A-");
    expect(getLetterGrade(87.1)).toBe("B+");
    expect(getLetterGrade(87.09)).toBe("B");
    expect(getLetterGrade(83)).toBe("B");
    expect(getLetterGrade(80)).toBe("B-");
    expect(getLetterGrade(77.1)).toBe("C+");
    expect(getLetterGrade(73)).toBe("C");
    expect(getLetterGrade(70)).toBe("C-");
    expect(getLetterGrade(67.1)).toBe("D+");
    expect(getLetterGrade(60)).toBe("D");
    expect(getLetterGrade(59.99)).toBe("F");
  });
});

describe("completed coursework", () => {
  it("uses the full weighted formula when every category is graded", () => {
    const state = createSampleGradeState();
    state.researchPaper.earned = 37.5;
    state.participation.earned = 12.5;
    const result = calculateGrades(state);
    expect(result.current.completedWeight).toBeCloseTo(1, 10);
    expect(result.current.overall).toBeCloseTo(result.minimum.overall ?? 0, 10);
    expect(result.current.overall).toBeCloseTo(result.maximum.overall ?? 0, 10);
  });
});
