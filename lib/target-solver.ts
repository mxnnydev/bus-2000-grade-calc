import { COURSE_CONFIG } from "@/lib/course-config";
import { calculateScenario, remainingItems } from "@/lib/grade-calculator";
import { ceilToHundredths, getLetterGrade, requiredCorrectAnswers } from "@/lib/grade-scale";
import type { GradeState, TargetResult } from "@/types/grades";

function projectedOverall(state: GradeState, projected: Record<string, number>): number {
  return calculateScenario(state, "projected", projected).overall ?? 0;
}

function fillProjected(
  remainingIds: string[],
  locked: Record<string, number>,
  unlockedValue: number,
): Record<string, number> {
  const projected: Record<string, number> = { ...locked };
  for (const id of remainingIds) {
    if (projected[id] === undefined) projected[id] = unlockedValue;
  }
  return projected;
}

export function solveUniformRequired(
  state: GradeState,
  target: number,
  locked: Record<string, number> = {},
): { required: number | null; achievable: boolean; alreadyReached: boolean } {
  const remaining = remainingItems(state);
  const unlocked = remaining.filter((item) => locked[item.id] === undefined);
  const ids = remaining.map((item) => item.id);

  const atZero = projectedOverall(state, fillProjected(ids, locked, 0));
  if (atZero + 1e-10 >= target) {
    return { required: 0, achievable: true, alreadyReached: true };
  }

  const atHundred = projectedOverall(state, fillProjected(ids, locked, 100));
  if (atHundred + 1e-10 < target) {
    return { required: null, achievable: false, alreadyReached: false };
  }

  if (unlocked.length === 0) {
    const lockedOverall = projectedOverall(state, fillProjected(ids, locked, 0));
    return {
      required: lockedOverall + 1e-10 >= target ? 0 : null,
      achievable: lockedOverall + 1e-10 >= target,
      alreadyReached: lockedOverall + 1e-10 >= target,
    };
  }

  let low = 0;
  let high = 100;
  for (let i = 0; i < 60; i += 1) {
    const mid = (low + high) / 2;
    const overall = projectedOverall(state, fillProjected(ids, locked, mid));
    if (overall + 1e-12 >= target) high = mid;
    else low = mid;
  }

  return { required: high, achievable: true, alreadyReached: false };
}

export function calculateTarget(
  state: GradeState,
  target: number,
  locked: Record<string, number> = {},
): TargetResult {
  const remaining = remainingItems(state);
  const explanation: string[] = [];
  const current = calculateScenario(state, "current");
  const minimum = calculateScenario(state, "min");
  const maximum = calculateScenario(state, "max");

  if (remaining.length === 0) {
    const overall = current.overall ?? 0;
    if (overall + 1e-10 >= target) {
      return {
        target,
        status: "reached",
        message: "You have already reached this numerical target.",
        requiredAverage: null,
        requiredFinal: null,
        requiredPaperPercent: null,
        requiredPaperPoints: null,
        requiredExamCorrect: null,
        remainingItems: remaining,
        unlockedRequired: null,
        explanation: [
          `All coursework is graded. Current grade ${overall.toFixed(2)}% meets or exceeds ${target.toFixed(2)}%.`,
        ],
      };
    }
    return {
      target,
      status: "impossible",
      message: "This target is no longer mathematically achievable.",
      requiredAverage: null,
      requiredFinal: null,
      requiredPaperPercent: null,
      requiredPaperPoints: null,
      requiredExamCorrect: null,
      remainingItems: remaining,
      unlockedRequired: null,
      explanation: [
        `All coursework is graded. Current grade ${overall.toFixed(2)}% is below ${target.toFixed(2)}%.`,
      ],
    };
  }

  if ((maximum.overall ?? 0) + 1e-10 < target) {
    return {
      target,
      status: "impossible",
      message: "This target is no longer mathematically achievable.",
      requiredAverage: null,
      requiredFinal: null,
      requiredPaperPercent: null,
      requiredPaperPoints: null,
      requiredExamCorrect: null,
      remainingItems: remaining,
      unlockedRequired: null,
      explanation: [
        `Even with 100% on remaining work, the maximum possible grade is ${(maximum.overall ?? 0).toFixed(2)}%.`,
      ],
    };
  }

  if ((minimum.overall ?? 0) + 1e-10 >= target) {
    return {
      target,
      status: "reached",
      message: "You have already reached this numerical target.",
      requiredAverage: 0,
      requiredFinal: remaining.length === 1 && remaining[0].id === "exam4" ? 0 : null,
      requiredPaperPercent: remaining.length === 1 && remaining[0].id === "researchPaper" ? 0 : null,
      requiredPaperPoints: remaining.length === 1 && remaining[0].id === "researchPaper" ? 0 : null,
      requiredExamCorrect: 0,
      remainingItems: remaining,
      unlockedRequired: 0,
      explanation: [
        `Even if remaining work scores 0, the minimum possible grade is ${(minimum.overall ?? 0).toFixed(2)}%.`,
      ],
    };
  }

  const only = remaining.length === 1 ? remaining[0] : null;
  let requiredFinal: number | null = null;
  let requiredPaperPercent: number | null = null;
  let requiredPaperPoints: number | null = null;
  let requiredExamCorrect: number | null = null;
  let requiredAverage: number | null = null;
  let unlockedRequired: number | null = null;

  if (only?.id === "exam4" && current.examDropFinalized) {
    const earned = minimum.earnedCoursePoints;
    requiredFinal = (target - earned) / COURSE_CONFIG.weights.exam;
    requiredFinal = Math.max(0, requiredFinal);
    const display = ceilToHundredths(requiredFinal);
    requiredExamCorrect = requiredCorrectAnswers(requiredFinal, COURSE_CONFIG.examQuestions);
    explanation.push(
      `Only the final exam remains. requiredFinal = (${target} − ${earned.toFixed(6)}) / 0.20 = ${requiredFinal.toFixed(6)}%.`,
    );
    explanation.push(
      `Displayed required score is rounded up to ${display.toFixed(2)}%. Minimum correct answers out of 40: ${requiredExamCorrect}.`,
    );
    return {
      target,
      status: requiredFinal > 100 ? "impossible" : "achievable",
      message:
        requiredFinal > 100
          ? "This target is no longer mathematically achievable."
          : `You need at least ${display.toFixed(2)}% on your final.`,
      requiredAverage: display,
      requiredFinal: display,
      requiredPaperPercent: null,
      requiredPaperPoints: null,
      requiredExamCorrect,
      remainingItems: remaining,
      unlockedRequired: display,
      explanation,
    };
  }

  if (only?.id === "researchPaper") {
    const earned = minimum.earnedCoursePoints;
    requiredPaperPercent = (target - earned) / COURSE_CONFIG.weights.researchPaper;
    requiredPaperPercent = Math.max(0, requiredPaperPercent);
    const display = ceilToHundredths(requiredPaperPercent);
    const possible = state.researchPaper.possible ?? 37.5;
    requiredPaperPoints = (requiredPaperPercent / 100) * possible;
    const displayPoints = Math.ceil(requiredPaperPoints * 100 - Number.EPSILON) / 100;
    explanation.push(
      `Only the research paper remains. requiredPaper = (${target} − ${earned.toFixed(6)}) / 0.12 = ${requiredPaperPercent.toFixed(6)}%.`,
    );
    explanation.push(`That equals ${requiredPaperPoints.toFixed(6)} / ${possible} points, displayed as ${displayPoints} / ${possible}.`);
    return {
      target,
      status: requiredPaperPercent > 100 ? "impossible" : "achievable",
      message:
        requiredPaperPercent > 100
          ? "This target is no longer mathematically achievable."
          : `You need at least ${display.toFixed(2)}% (${displayPoints} / ${possible}) on the research paper.`,
      requiredAverage: display,
      requiredFinal: null,
      requiredPaperPercent: display,
      requiredPaperPoints: displayPoints,
      requiredExamCorrect: null,
      remainingItems: remaining,
      unlockedRequired: display,
      explanation,
    };
  }

  const solved = solveUniformRequired(state, target, locked);
  if (!solved.achievable || solved.required === null) {
    return {
      target,
      status: "impossible",
      message: "This target is no longer mathematically achievable.",
      requiredAverage: null,
      requiredFinal: null,
      requiredPaperPercent: null,
      requiredPaperPoints: null,
      requiredExamCorrect: null,
      remainingItems: remaining,
      unlockedRequired: null,
      explanation: ["Locked projections and remaining work cannot reach the target even at 100%."],
    };
  }

  unlockedRequired = ceilToHundredths(solved.required);
  requiredAverage = unlockedRequired;
  const unlockedItems = remaining.filter((item) => locked[item.id] === undefined);
  const examRemaining = unlockedItems.filter((item) => item.kind === "exam" || item.kind === "final");
  if (examRemaining.length === 1 && unlockedItems.length === 1) {
    requiredExamCorrect = requiredCorrectAnswers(solved.required, COURSE_CONFIG.examQuestions);
  }

  explanation.push(
    `Remaining ungraded items: ${remaining.map((item) => item.name).join(", ")}.`,
  );
  explanation.push(
    `A numerical solver searched for the lowest uniform percentage on unlocked remaining work that still reaches ${target.toFixed(2)}% after applying the exam drop rule.`,
  );
  if (Object.keys(locked).length > 0) {
    explanation.push("Locked projected scores were held constant while unlocked items were solved.");
  }
  explanation.push("Required scores are never rounded down.");

  const depends = remaining.length > 1;
  return {
    target,
    status: depends ? "depends" : "achievable",
    message: depends
      ? `Your result depends on ${remaining.length} ungraded assignments. You need an average of at least ${unlockedRequired.toFixed(2)}% on unlocked remaining work.`
      : `You need at least ${unlockedRequired.toFixed(2)}% on ${remaining[0].name}.`,
    requiredAverage,
    requiredFinal: remaining.some((item) => item.id === "exam4") ? unlockedRequired : null,
    requiredPaperPercent: remaining.some((item) => item.id === "researchPaper") ? unlockedRequired : null,
    requiredPaperPoints:
      remaining.some((item) => item.id === "researchPaper")
        ? Math.ceil(((solved.required / 100) * (state.researchPaper.possible ?? 37.5)) * 100 - Number.EPSILON) / 100
        : null,
    requiredExamCorrect,
    remainingItems: remaining,
    unlockedRequired,
    explanation,
  };
}

export function letterForTarget(target: number): string | null {
  return getLetterGrade(target);
}
