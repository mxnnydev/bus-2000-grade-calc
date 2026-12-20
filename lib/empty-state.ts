import {
  COURSE_CONFIG,
  DEFAULT_ASSIGNMENTS,
  DEFAULT_SAM_PROJECTS,
} from "@/lib/course-config";
import type { ExamEntry, ExamId, GradeState } from "@/types/grades";

function emptyExam(id: ExamId): ExamEntry {
  return {
    id,
    original: { earned: null, possible: COURSE_CONFIG.defaultDenominators.exam },
    curved: { earned: null, possible: null },
    customPercent: null,
    missed: false,
  };
}

export function createEmptyGradeState(): GradeState {
  return {
    percentageMode: "curved",
    treatAdjustedAsPercent: false,
    exams: {
      exam1: emptyExam("exam1"),
      exam2: emptyExam("exam2"),
      exam3: emptyExam("exam3"),
      exam4: emptyExam("exam4"),
    },
    studentInfoSheet: {
      earned: null,
      possible: COURSE_CONFIG.defaultDenominators.studentInfoSheet,
    },
    presentation: {
      earned: null,
      possible: COURSE_CONFIG.defaultDenominators.presentation,
    },
    researchPaper: {
      earned: null,
      possible: COURSE_CONFIG.defaultDenominators.researchPaper,
    },
    participation: {
      earned: null,
      possible: COURSE_CONFIG.defaultDenominators.participation,
    },
    assignments: DEFAULT_ASSIGNMENTS.map((assignment) => ({ ...assignment })),
    mapping: {
      weighting: "equal",
      categoryAverage: null,
      confirmed: false,
    },
    samMode: "combined",
    samCombined: { earned: null, possible: COURSE_CONFIG.defaultDenominators.sam },
    samProjects: DEFAULT_SAM_PROJECTS.map((project) => ({
      ...project,
      attempt1: { ...project.attempt1 },
      attempt2: { ...project.attempt2 },
    })),
    attendance: {
      lectureAbsences: 0,
      lectureLates: 0,
      recitationAbsences: 0,
      recitationLates: 0,
      deductionsAlreadyPosted: false,
    },
  };
}

export function cloneGradeState(state: GradeState): GradeState {
  return structuredClone(state);
}
