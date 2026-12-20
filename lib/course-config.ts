import type { ExamId, RecitationAssignment, SamProject, TargetOption } from "@/types/grades";

export const COURSE_CONFIG = {
  courseCode: "BUS 2000",
  courseName: "BUS 2000 Grade Calculator",
  school: "Baruch College",
  term: "Fall 2026",
  professor: "Professor Oommen",
  disclaimer:
    "Unofficial student-built calculator based on Professor Oommen's Fall 2026 syllabus. This is not an official Baruch College or instructor tool.",
  letterGradeDisclaimer:
    "BUS 2000 uses departmental grade distribution requirements, so final instructor-assigned letter grades may differ from the calculated percentage. This tool does not guarantee an official letter grade or degree-requirement eligibility.",
  weights: {
    lecture: 0.6,
    exam: 0.2,
    recitation: 0.32,
    researchPaperOfRecitation: 0.375,
    presentationOfRecitation: 0.25,
    individualOfRecitation: 0.25,
    participationOfRecitation: 0.125,
    researchPaper: 0.12,
    presentation: 0.08,
    individual: 0.08,
    participation: 0.04,
    sam: 0.08,
    samProject: 0.02,
  },
  exams: [
    { id: "exam1" as ExamId, name: "Exam 1", droppable: true, questions: 40 },
    { id: "exam2" as ExamId, name: "Exam 2", droppable: true, questions: 40 },
    { id: "exam3" as ExamId, name: "Exam 3", droppable: true, questions: 40 },
    { id: "exam4" as ExamId, name: "Final Exam", droppable: false, questions: 40 },
  ],
  defaultDenominators: {
    exam: 100,
    studentInfoSheet: 1,
    writtenAssignment: 5,
    esgQuiz: 100,
    presentation: 25,
    researchPaper: 37.5,
    participation: 12.5,
    sam: 100,
  },
  attendance: {
    permittedAbsences: 2,
    recitationPointsPerExtraAbsence: 3,
    latesPerAbsence: 2,
    lectureStepReductionAbsences: 3,
  },
  examQuestions: 40,
} as const;

export const LETTER_SCALE = [
  { letter: "A", min: 93.0, gpa: 4.0 },
  { letter: "A-", min: 90.0, gpa: 3.7 },
  { letter: "B+", min: 87.1, gpa: 3.3 },
  { letter: "B", min: 83.0, gpa: 3.0 },
  { letter: "B-", min: 80.0, gpa: 2.7 },
  { letter: "C+", min: 77.1, gpa: 2.3 },
  { letter: "C", min: 73.0, gpa: 2.0 },
  { letter: "C-", min: 70.0, gpa: 1.7 },
  { letter: "D+", min: 67.1, gpa: 1.3 },
  { letter: "D", min: 60.0, gpa: 1.0 },
  { letter: "F", min: 0, gpa: 0.0 },
] as const;

export const TARGET_OPTIONS: TargetOption[] = [
  { id: "A", label: "A — 93%", percentage: 93 },
  { id: "A-", label: "A- — 90%", percentage: 90 },
  { id: "B+", label: "B+ — 87.1%", percentage: 87.1 },
  { id: "B", label: "B — 83%", percentage: 83 },
  { id: "B-", label: "B- — 80%", percentage: 80 },
  { id: "C+", label: "C+ — 77.1%", percentage: 77.1 },
  { id: "C", label: "C — 73%", percentage: 73 },
  { id: "C-", label: "C- — 70%", percentage: 70 },
  { id: "D+", label: "D+ — 67.1%", percentage: 67.1 },
  { id: "D", label: "D — 60%", percentage: 60 },
  { id: "custom", label: "Custom target", percentage: 85 },
];

export const DEFAULT_ASSIGNMENTS: RecitationAssignment[] = [
  {
    id: "written1",
    name: "Written Assignment 1",
    earned: null,
    possible: COURSE_CONFIG.defaultDenominators.writtenAssignment,
    countsTowardIndividual: true,
    administrative: false,
    customWeight: 1,
    builtin: true,
  },
  {
    id: "written2",
    name: "Written Assignment 2",
    earned: null,
    possible: COURSE_CONFIG.defaultDenominators.writtenAssignment,
    countsTowardIndividual: true,
    administrative: false,
    customWeight: 1,
    builtin: true,
  },
  {
    id: "written3",
    name: "Written Assignment 3",
    earned: null,
    possible: COURSE_CONFIG.defaultDenominators.writtenAssignment,
    countsTowardIndividual: true,
    administrative: false,
    customWeight: 1,
    builtin: true,
  },
  {
    id: "esg",
    name: "ESG Quiz",
    earned: null,
    possible: COURSE_CONFIG.defaultDenominators.esgQuiz,
    countsTowardIndividual: true,
    administrative: false,
    customWeight: 1,
    builtin: true,
  },
];

export const DEFAULT_SAM_PROJECTS: SamProject[] = [
  {
    id: "sam1",
    name: "SAM Project 1",
    attempt1: { earned: null, possible: 100 },
    attempt2: { earned: null, possible: 100 },
  },
  {
    id: "sam2",
    name: "SAM Project 2",
    attempt1: { earned: null, possible: 100 },
    attempt2: { earned: null, possible: 100 },
  },
  {
    id: "sam3",
    name: "SAM Project 3",
    attempt1: { earned: null, possible: 100 },
    attempt2: { earned: null, possible: 100 },
  },
  {
    id: "sam4",
    name: "SAM Project 4",
    attempt1: { earned: null, possible: 100 },
    attempt2: { earned: null, possible: 100 },
  },
];

export const STORAGE_KEYS = {
  consent: "bus2000-grade-consent",
  grades: "bus2000-grade-state",
  theme: "bus2000-theme",
} as const;
