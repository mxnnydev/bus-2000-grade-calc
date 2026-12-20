import { z } from "zod";

const nullableNumber = z.number().finite().nullable();

const scorePairSchema = z.object({
  earned: nullableNumber,
  possible: nullableNumber,
});

const examSchema = z.object({
  id: z.enum(["exam1", "exam2", "exam3", "exam4"]),
  original: scorePairSchema,
  curved: scorePairSchema,
  customPercent: nullableNumber,
  missed: z.boolean(),
});

const assignmentSchema = z.object({
  id: z.string(),
  name: z.string(),
  earned: nullableNumber,
  possible: z.number().finite(),
  countsTowardIndividual: z.boolean(),
  administrative: z.boolean(),
  customWeight: z.number().finite(),
  builtin: z.boolean(),
});

const samProjectSchema = z.object({
  id: z.string(),
  name: z.string(),
  attempt1: scorePairSchema,
  attempt2: scorePairSchema,
});

export const gradeStateSchema = z.object({
  percentageMode: z.enum(["curved", "original", "custom"]),
  treatAdjustedAsPercent: z.boolean(),
  exams: z.object({
    exam1: examSchema,
    exam2: examSchema,
    exam3: examSchema,
    exam4: examSchema,
  }),
  studentInfoSheet: scorePairSchema,
  presentation: scorePairSchema,
  researchPaper: scorePairSchema,
  participation: scorePairSchema,
  assignments: z.array(assignmentSchema),
  mapping: z.object({
    weighting: z.enum(["equal", "custom", "points", "categoryAverage"]),
    categoryAverage: nullableNumber,
    confirmed: z.boolean(),
  }),
  samMode: z.enum(["combined", "individual"]),
  samCombined: scorePairSchema,
  samProjects: z.array(samProjectSchema),
  attendance: z.object({
    lectureAbsences: z.number().finite(),
    lectureLates: z.number().finite(),
    recitationAbsences: z.number().finite(),
    recitationLates: z.number().finite(),
    deductionsAlreadyPosted: z.boolean(),
  }),
});

export const customTargetSchema = z.object({
  target: z.number().min(0).max(100),
});

export function parseImportedGradeState(data: unknown) {
  return gradeStateSchema.parse(data);
}

export function parseNullableNumber(value: string): number | null {
  const trimmed = value.trim();
  if (trimmed === "") return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) return null;
  return parsed;
}
