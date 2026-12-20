import { LETTER_SCALE } from "@/lib/course-config";

export function getLetterGrade(percentage: number | null): string | null {
  if (percentage === null || Number.isNaN(percentage)) return null;
  for (const row of LETTER_SCALE) {
    if (percentage >= row.min) return row.letter;
  }
  return "F";
}

export function getGpa(percentage: number | null): number | null {
  const letter = getLetterGrade(percentage);
  if (!letter) return null;
  return LETTER_SCALE.find((row) => row.letter === letter)?.gpa ?? 0;
}

export function getLetterRow(percentage: number | null) {
  const letter = getLetterGrade(percentage);
  if (!letter) return null;
  return LETTER_SCALE.find((row) => row.letter === letter) ?? null;
}

export function formatPercent(value: number | null, digits = 2): string {
  if (value === null || Number.isNaN(value)) return "—";
  return `${value.toFixed(digits)}%`;
}

export function formatGpa(value: number | null): string {
  if (value === null || Number.isNaN(value)) return "—";
  return value.toFixed(1);
}

export function ceilToHundredths(value: number): number {
  return Math.ceil(value * 100 - Number.EPSILON) / 100;
}

export function requiredCorrectAnswers(requiredPercent: number, questions = 40): number {
  if (requiredPercent <= 0) return 0;
  return Math.ceil((requiredPercent / 100) * questions - Number.EPSILON);
}
