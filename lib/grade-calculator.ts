import { recitationAttendancePenalty, lectureAttendanceWarning, effectiveRecitationAbsences } from "@/lib/attendance";
import { COURSE_CONFIG } from "@/lib/course-config";
import { getGpa, getLetterGrade } from "@/lib/grade-scale";
import type {
  CalculationScenario,
  CategoryResult,
  ExamDecision,
  ExamId,
  GradeCalculation,
  GradeState,
  RecitationAssignment,
  SamProject,
  ScorePair,
} from "@/types/grades";

export type FillMode = "current" | "min" | "max" | "projected";

const DROPPABLE: ExamId[] = ["exam1", "exam2", "exam3"];

export function scorePercent(score: ScorePair): number | null {
  if (score.earned === null || score.possible === null) return null;
  if (!Number.isFinite(score.earned) || !Number.isFinite(score.possible)) return null;
  if (score.possible === 0) return null;
  return (score.earned / score.possible) * 100;
}

export function examPercentage(state: GradeState, examId: ExamId): number | null {
  const exam = state.exams[examId];
  if (exam.missed) return 0;

  if (state.percentageMode === "custom" && exam.customPercent !== null) {
    return exam.customPercent;
  }

  if (state.percentageMode === "original") {
    return scorePercent(exam.original);
  }

  if (state.treatAdjustedAsPercent && exam.curved.earned !== null) {
    return exam.curved.earned;
  }

  const curved = scorePercent(exam.curved);
  if (curved !== null) return curved;
  return scorePercent(exam.original);
}

function bestAttemptPercent(project: SamProject): number | null {
  const first = scorePercent(project.attempt1);
  const second = scorePercent(project.attempt2);
  if (first === null && second === null) return null;
  if (first === null) return second;
  if (second === null) return first;
  return Math.max(first, second);
}

export function samPercentage(state: GradeState, fill: FillMode, projected?: Record<string, number>): {
  percentage: number | null;
  completedWeight: number;
  pendingIds: string[];
} {
  if (state.samMode === "combined") {
    const posted = scorePercent(state.samCombined);
    const projectedScore = projected?.sam;
    const percentage =
      fill === "projected" && projectedScore !== undefined
        ? projectedScore
        : posted ?? (fill === "min" ? 0 : fill === "max" ? 100 : null);
    return {
      percentage,
      completedWeight: posted !== null || fill !== "current" ? COURSE_CONFIG.weights.sam : 0,
      pendingIds: posted === null ? ["sam"] : [],
    };
  }

  const pendingIds: string[] = [];
  const percents: number[] = [];
  let completed = 0;

  for (const project of state.samProjects) {
    const posted = bestAttemptPercent(project);
    const projectedScore = projected?.[project.id];
    if (posted === null) pendingIds.push(project.id);
    if (fill === "current") {
      if (posted !== null) {
        percents.push(posted);
        completed += 1;
      }
    } else if (fill === "projected") {
      percents.push(projectedScore ?? posted ?? 0);
      completed += 1;
    } else if (fill === "min") {
      percents.push(posted ?? 0);
      completed += 1;
    } else {
      percents.push(posted ?? 100);
      completed += 1;
    }
  }

  if (percents.length === 0) {
    return { percentage: null, completedWeight: 0, pendingIds };
  }

  const percentage = percents.reduce((sum, value) => sum + value, 0) / percents.length;
  const completedWeight =
    fill === "current"
      ? (completed / state.samProjects.length) * COURSE_CONFIG.weights.sam
      : COURSE_CONFIG.weights.sam;

  return { percentage, completedWeight, pendingIds };
}

function selectedAssignments(state: GradeState): RecitationAssignment[] {
  return state.assignments.filter((assignment) => assignment.countsTowardIndividual && !assignment.administrative);
}

export function individualAssignmentsPercentage(
  state: GradeState,
  fill: FillMode,
  projected?: Record<string, number>,
): { percentage: number | null; completedWeight: number; pendingIds: string[] } {
  if (state.mapping.weighting === "categoryAverage") {
    const posted = state.mapping.categoryAverage;
    const projectedScore = projected?.individual;
    const percentage =
      fill === "projected" && projectedScore !== undefined
        ? projectedScore
        : posted ?? (fill === "min" ? 0 : fill === "max" ? 100 : null);
    return {
      percentage,
      completedWeight: posted !== null || fill !== "current" ? COURSE_CONFIG.weights.individual : 0,
      pendingIds: posted === null ? ["individual"] : [],
    };
  }

  const selected = selectedAssignments(state);
  if (selected.length === 0) {
    return { percentage: null, completedWeight: 0, pendingIds: ["individual"] };
  }

  const pendingIds: string[] = [];
  const rows = selected.map((assignment) => {
    const posted = scorePercent({ earned: assignment.earned, possible: assignment.possible });
    if (posted === null) pendingIds.push(assignment.id);
    let percentage: number | null = posted;
    if (fill === "projected" && projected?.[assignment.id] !== undefined) {
      percentage = projected[assignment.id];
    } else if (posted === null && fill === "min") {
      percentage = 0;
    } else if (posted === null && fill === "max") {
      percentage = 100;
    }
    return { assignment, posted, percentage };
  });

  const usable = fill === "current" ? rows.filter((row) => row.percentage !== null) : rows;
  if (usable.length === 0) {
    return { percentage: null, completedWeight: 0, pendingIds };
  }

  let percentage = 0;
  if (state.mapping.weighting === "points") {
    let earned = 0;
    let possible = 0;
    for (const row of usable) {
      const possiblePoints = row.assignment.possible || 0;
      const pct = row.percentage ?? 0;
      earned += (pct / 100) * possiblePoints;
      possible += possiblePoints;
    }
    percentage = possible === 0 ? 0 : (earned / possible) * 100;
  } else if (state.mapping.weighting === "custom") {
    const totalWeight = usable.reduce((sum, row) => sum + (row.assignment.customWeight || 0), 0);
    percentage =
      totalWeight === 0
        ? 0
        : usable.reduce((sum, row) => sum + (row.percentage ?? 0) * (row.assignment.customWeight || 0), 0) /
          totalWeight;
  } else {
    percentage = usable.reduce((sum, row) => sum + (row.percentage ?? 0), 0) / usable.length;
  }

  const completedCount = rows.filter((row) => row.posted !== null).length;
  const completedWeight =
    fill === "current"
      ? (completedCount / selected.length) * COURSE_CONFIG.weights.individual
      : COURSE_CONFIG.weights.individual;

  return { percentage, completedWeight, pendingIds };
}

function fillExamPercent(
  state: GradeState,
  examId: ExamId,
  fill: FillMode,
  projected?: Record<string, number>,
): number | null {
  const posted = examPercentage(state, examId);
  if (fill === "projected" && projected?.[examId] !== undefined) return projected[examId];
  if (posted !== null) return posted;
  if (fill === "min") return 0;
  if (fill === "max") return 100;
  return null;
}

function decideExams(
  state: GradeState,
  fill: FillMode,
  projected?: Record<string, number>,
): {
  decisions: ExamDecision[];
  counted: ExamId[];
  dropped: ExamId | null;
  finalized: boolean;
  contribution: number;
  completedWeight: number;
} {
  const percents = {
    exam1: fillExamPercent(state, "exam1", fill, projected),
    exam2: fillExamPercent(state, "exam2", fill, projected),
    exam3: fillExamPercent(state, "exam3", fill, projected),
    exam4: fillExamPercent(state, "exam4", fill, projected),
  };

  const postedDroppable = DROPPABLE.filter((id) => examPercentage(state, id) !== null);
  const finalized = postedDroppable.length === 3 || fill !== "current";

  const available = DROPPABLE.map((id) => ({ id, percentage: percents[id] })).filter(
    (row) => row.percentage !== null,
  ) as { id: ExamId; percentage: number }[];

  let countedDroppable: ExamId[] = [];
  let dropped: ExamId | null = null;

  if (fill === "current") {
    if (available.length >= 3) {
      const sorted = [...available].sort((a, b) => b.percentage - a.percentage || a.id.localeCompare(b.id));
      countedDroppable = sorted.slice(0, 2).map((row) => row.id);
      dropped = sorted[2]?.id ?? null;
    } else {
      countedDroppable = available.map((row) => row.id);
    }
  } else {
    const filled = DROPPABLE.map((id) => ({ id, percentage: percents[id] ?? 0 }));
    const sorted = [...filled].sort((a, b) => b.percentage - a.percentage || a.id.localeCompare(b.id));
    countedDroppable = sorted.slice(0, 2).map((row) => row.id);
    dropped = sorted[2]?.id ?? null;
  }

  const counted: ExamId[] = [...countedDroppable];
  if (percents.exam4 !== null) counted.push("exam4");

  let contribution = 0;
  let completedWeight = 0;
  for (const id of counted) {
    const percentage = percents[id];
    if (percentage === null) continue;
    contribution += percentage * COURSE_CONFIG.weights.exam;
    completedWeight += COURSE_CONFIG.weights.exam;
  }

  const decisions: ExamDecision[] = (["exam1", "exam2", "exam3", "exam4"] as ExamId[]).map((id) => ({
    examId: id,
    percentage: percents[id],
    counted: counted.includes(id),
    dropped: dropped === id,
    pending: examPercentage(state, id) === null && !state.exams[id].missed,
    missed: state.exams[id].missed,
  }));

  return { decisions, counted, dropped, finalized, contribution, completedWeight };
}

function categoryScore(
  posted: number | null,
  fill: FillMode,
  projectedValue: number | undefined,
): number | null {
  if (fill === "projected" && projectedValue !== undefined) return projectedValue;
  if (posted !== null) return posted;
  if (fill === "min") return 0;
  if (fill === "max") return 100;
  return null;
}

export function calculateScenario(
  state: GradeState,
  fill: FillMode,
  projected?: Record<string, number>,
): CalculationScenario {
  const notes: string[] = [];
  const exams = decideExams(state, fill, projected);
  const paperPosted = scorePercent(state.researchPaper);
  const presentationPosted = scorePercent(state.presentation);
  const participationPosted = scorePercent(state.participation);
  const paper = categoryScore(paperPosted, fill, projected?.researchPaper);
  const presentation = categoryScore(presentationPosted, fill, projected?.presentation);
  const participation = categoryScore(participationPosted, fill, projected?.participation);
  const individual = individualAssignmentsPercentage(state, fill, projected);
  const sam = samPercentage(state, fill, projected);
  const penalty = recitationAttendancePenalty(state.attendance);

  const recitationParts: { weight: number; percentage: number | null; posted: boolean }[] = [
    { weight: COURSE_CONFIG.weights.researchPaperOfRecitation, percentage: paper, posted: paperPosted !== null },
    { weight: COURSE_CONFIG.weights.presentationOfRecitation, percentage: presentation, posted: presentationPosted !== null },
    {
      weight: COURSE_CONFIG.weights.individualOfRecitation,
      percentage: individual.percentage,
      posted: individual.completedWeight > 0 && fill === "current" ? individual.pendingIds.length < selectedAssignments(state).length || state.mapping.weighting === "categoryAverage" && state.mapping.categoryAverage !== null : individual.percentage !== null,
    },
    { weight: COURSE_CONFIG.weights.participationOfRecitation, percentage: participation, posted: participationPosted !== null },
  ];

  let recitationPercentage: number | null = null;
  let recitationCompletedCourseWeight = 0;

  if (fill === "current") {
    const completedParts = recitationParts.filter((part) => part.percentage !== null && part.posted);
    const weightSum = completedParts.reduce((sum, part) => sum + part.weight, 0);
    if (weightSum > 0) {
      recitationPercentage =
        completedParts.reduce((sum, part) => sum + (part.percentage ?? 0) * part.weight, 0) / weightSum;
    }
    recitationCompletedCourseWeight =
      (paperPosted !== null ? COURSE_CONFIG.weights.researchPaper : 0) +
      (presentationPosted !== null ? COURSE_CONFIG.weights.presentation : 0) +
      individual.completedWeight +
      (participationPosted !== null ? COURSE_CONFIG.weights.participation : 0);
  } else {
    recitationPercentage =
      (paper ?? 0) * COURSE_CONFIG.weights.researchPaperOfRecitation +
      (presentation ?? 0) * COURSE_CONFIG.weights.presentationOfRecitation +
      (individual.percentage ?? 0) * COURSE_CONFIG.weights.individualOfRecitation +
      (participation ?? 0) * COURSE_CONFIG.weights.participationOfRecitation;
    recitationCompletedCourseWeight = COURSE_CONFIG.weights.recitation;
  }

  const adjustedRecitation =
    recitationPercentage === null ? null : Math.max(0, recitationPercentage - penalty);
  const recitationContribution =
    adjustedRecitation === null ? 0 : adjustedRecitation * recitationCompletedCourseWeight;
  const samContribution = sam.percentage === null ? 0 : sam.percentage * sam.completedWeight;
  const lectureContribution = exams.contribution;
  const earnedCoursePoints = lectureContribution + recitationContribution + samContribution;
  const completedWeight = exams.completedWeight + recitationCompletedCourseWeight + sam.completedWeight;
  const remainingWeight = Math.max(0, 1 - completedWeight);

  let overall: number | null = null;
  if (fill === "current") {
    overall = completedWeight > 0 ? earnedCoursePoints / completedWeight : null;
  } else {
    overall = earnedCoursePoints;
  }

  if (!exams.finalized) {
    notes.push(
      `Exam drop is not finalized. Currently counted lecture exams: ${
        exams.counted.filter((id) => id !== "exam4").map(examLabel).join(", ") || "none"
      }${exams.counted.includes("exam4") ? ", Final Exam" : ""}.`,
    );
  } else if (exams.dropped) {
    notes.push(`${examLabel(exams.dropped)} is currently dropped. The best two of Exams 1–3 count, and the final exam is mandatory.`);
  }

  if (!state.mapping.confirmed) {
    notes.push(
      "Individual information-literacy mapping is unconfirmed. Written Assignments 1–3 and the ESG Quiz are suggested and require confirmation.",
    );
  }

  if (penalty > 0) {
    notes.push(`Recitation attendance penalty of ${penalty} points is subtracted from the recitation percentage.`);
  }

  const categories: CategoryResult[] = [
    examCategory("exam1", "Exam 1", state, exams, fill),
    examCategory("exam2", "Exam 2", state, exams, fill),
    examCategory("exam3", "Exam 3", state, exams, fill),
    examCategory("exam4", "Final Exam", state, exams, fill),
    simpleCategory("researchPaper", "Research Paper", paper, COURSE_CONFIG.weights.researchPaper, paperPosted === null, exams.dropped === null && false),
    simpleCategory("presentation", "Group Presentation", presentation, COURSE_CONFIG.weights.presentation, presentationPosted === null, false),
    simpleCategory(
      "individual",
      "Individual Assignments",
      individual.percentage,
      COURSE_CONFIG.weights.individual,
      individual.percentage === null || (fill === "current" && individual.completedWeight < COURSE_CONFIG.weights.individual),
      false,
    ),
    simpleCategory("participation", "Participation", participation, COURSE_CONFIG.weights.participation, participationPosted === null, false),
    simpleCategory("sam", "SAM Excel", sam.percentage, COURSE_CONFIG.weights.sam, sam.pendingIds.length > 0, false),
  ];

  return {
    overall,
    letter: getLetterGrade(overall),
    gpa: getGpa(overall),
    lectureContribution,
    recitationContribution,
    samContribution,
    recitationPercentage,
    adjustedRecitation,
    recitationPenalty: penalty,
    samPercentage: sam.percentage,
    individualAssignmentsPercentage: individual.percentage,
    completedWeight,
    remainingWeight,
    earnedCoursePoints,
    examDecisions: exams.decisions,
    countedExamIds: exams.counted,
    droppedExamId: exams.dropped,
    examDropFinalized: exams.finalized,
    categories,
    notes,
  };
}

function examLabel(id: ExamId): string {
  return COURSE_CONFIG.exams.find((exam) => exam.id === id)?.name ?? id;
}

function examCategory(
  id: ExamId,
  name: string,
  state: GradeState,
  exams: ReturnType<typeof decideExams>,
  fill: FillMode,
): CategoryResult {
  const decision = exams.decisions.find((row) => row.examId === id)!;
  const pending = decision.pending && fill === "current";
  const dropped = decision.dropped;
  const percentage = decision.percentage;
  const counted = decision.counted && !dropped;
  return {
    id,
    name,
    percentage,
    weight: counted || fill !== "current" ? COURSE_CONFIG.weights.exam : pending ? COURSE_CONFIG.weights.exam : 0,
    earnedPoints: counted && percentage !== null ? percentage * COURSE_CONFIG.weights.exam : dropped ? 0 : null,
    status: dropped ? "dropped" : pending ? "pending" : decision.missed ? "missed" : percentage === null ? "pending" : "graded",
    pending,
    dropped,
    detail: dropped ? "Dropped" : pending ? "Pending" : counted ? "Counted" : undefined,
  };
}

function simpleCategory(
  id: string,
  name: string,
  percentage: number | null,
  weight: number,
  pending: boolean,
  dropped: boolean,
): CategoryResult {
  return {
    id,
    name,
    percentage,
    weight,
    earnedPoints: percentage === null ? null : percentage * weight,
    status: dropped ? "dropped" : pending ? "pending" : "graded",
    pending,
    dropped,
  };
}

export function calculateGrades(state: GradeState): GradeCalculation {
  return {
    current: calculateScenario(state, "current"),
    minimum: calculateScenario(state, "min"),
    maximum: calculateScenario(state, "max"),
    lectureAttendanceWarning: lectureAttendanceWarning(state.attendance),
    recitationAttendance: {
      effectiveAbsences: effectiveRecitationAbsences(state.attendance),
      penalty: recitationAttendancePenalty(state.attendance),
    },
  };
}

export function remainingItems(state: GradeState): {
  id: string;
  name: string;
  weight: number;
  maxPoints: number;
  kind: "exam" | "paper" | "presentation" | "assignment" | "participation" | "sam" | "final";
}[] {
  const items: ReturnType<typeof remainingItems> = [];
  for (const exam of COURSE_CONFIG.exams) {
    if (examPercentage(state, exam.id) === null) {
      items.push({
        id: exam.id,
        name: exam.name,
        weight: COURSE_CONFIG.weights.exam,
        maxPoints: 100,
        kind: exam.id === "exam4" ? "final" : "exam",
      });
    }
  }
  if (scorePercent(state.researchPaper) === null) {
    items.push({
      id: "researchPaper",
      name: "Research Paper",
      weight: COURSE_CONFIG.weights.researchPaper,
      maxPoints: state.researchPaper.possible ?? 37.5,
      kind: "paper",
    });
  }
  if (scorePercent(state.presentation) === null) {
    items.push({
      id: "presentation",
      name: "Group Presentation",
      weight: COURSE_CONFIG.weights.presentation,
      maxPoints: state.presentation.possible ?? 25,
      kind: "presentation",
    });
  }
  if (state.mapping.weighting === "categoryAverage") {
    if (state.mapping.categoryAverage === null) {
      items.push({
        id: "individual",
        name: "Individual Assignments",
        weight: COURSE_CONFIG.weights.individual,
        maxPoints: 100,
        kind: "assignment",
      });
    }
  } else {
    const selected = selectedAssignments(state);
    const pending = selected.filter((assignment) => assignment.earned === null);
    if (selected.length > 0) {
      for (const assignment of pending) {
        items.push({
          id: assignment.id,
          name: assignment.name,
          weight: COURSE_CONFIG.weights.individual / selected.length,
          maxPoints: assignment.possible,
          kind: "assignment",
        });
      }
    } else {
      items.push({
        id: "individual",
        name: "Individual Assignments",
        weight: COURSE_CONFIG.weights.individual,
        maxPoints: 100,
        kind: "assignment",
      });
    }
  }
  if (scorePercent(state.participation) === null) {
    items.push({
      id: "participation",
      name: "Participation",
      weight: COURSE_CONFIG.weights.participation,
      maxPoints: state.participation.possible ?? 12.5,
      kind: "participation",
    });
  }
  if (state.samMode === "combined") {
    if (scorePercent(state.samCombined) === null) {
      items.push({
        id: "sam",
        name: "SAM Excel",
        weight: COURSE_CONFIG.weights.sam,
        maxPoints: state.samCombined.possible ?? 100,
        kind: "sam",
      });
    }
  } else {
    for (const project of state.samProjects) {
      if (bestAttemptPercent(project) === null) {
        items.push({
          id: project.id,
          name: project.name,
          weight: COURSE_CONFIG.weights.samProject,
          maxPoints: 100,
          kind: "sam",
        });
      }
    }
  }
  return items;
}

export function applyProjectedScores(state: GradeState, projected: Record<string, number>): GradeState {
  const next = structuredClone(state);
  for (const examId of ["exam1", "exam2", "exam3", "exam4"] as ExamId[]) {
    if (projected[examId] !== undefined && examPercentage(state, examId) === null) {
      next.percentageMode = "custom";
      next.exams[examId].customPercent = projected[examId];
    }
  }
  if (projected.researchPaper !== undefined && scorePercent(state.researchPaper) === null) {
    next.researchPaper.earned = (projected.researchPaper / 100) * (next.researchPaper.possible ?? 37.5);
  }
  if (projected.presentation !== undefined && scorePercent(state.presentation) === null) {
    next.presentation.earned = (projected.presentation / 100) * (next.presentation.possible ?? 25);
  }
  if (projected.participation !== undefined && scorePercent(state.participation) === null) {
    next.participation.earned = (projected.participation / 100) * (next.participation.possible ?? 12.5);
  }
  if (projected.sam !== undefined && scorePercent(state.samCombined) === null) {
    next.samCombined.earned = (projected.sam / 100) * (next.samCombined.possible ?? 100);
  }
  if (projected.individual !== undefined && next.mapping.categoryAverage === null) {
    next.mapping.weighting = "categoryAverage";
    next.mapping.categoryAverage = projected.individual;
  }
  for (const assignment of next.assignments) {
    if (projected[assignment.id] !== undefined && assignment.earned === null) {
      assignment.earned = (projected[assignment.id] / 100) * assignment.possible;
    }
  }
  for (const project of next.samProjects) {
    if (projected[project.id] !== undefined && bestAttemptPercent(project) === null) {
      project.attempt1.earned = projected[project.id];
      project.attempt1.possible = 100;
    }
  }
  return next;
}
