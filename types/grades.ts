export type ExamId = "exam1" | "exam2" | "exam3" | "exam4";

export type PercentageMode = "curved" | "original" | "custom";

export type AssignmentWeighting = "equal" | "custom" | "points" | "categoryAverage";

export type SamMode = "combined" | "individual";

export type FileSection = "lecture" | "recitation" | "unknown";

export type ExtractionConfidence = "high" | "medium" | "low";

export type GradeStatus = "graded" | "pending" | "missed" | "dropped";

export interface ScorePair {
  earned: number | null;
  possible: number | null;
}

export interface ExamEntry {
  id: ExamId;
  original: ScorePair;
  curved: ScorePair;
  customPercent: number | null;
  missed: boolean;
}

export interface RecitationAssignment {
  id: string;
  name: string;
  earned: number | null;
  possible: number;
  countsTowardIndividual: boolean;
  administrative: boolean;
  customWeight: number;
  builtin: boolean;
}

export interface SamProject {
  id: string;
  name: string;
  attempt1: ScorePair;
  attempt2: ScorePair;
}

export interface AttendanceState {
  lectureAbsences: number;
  lectureLates: number;
  recitationAbsences: number;
  recitationLates: number;
  deductionsAlreadyPosted: boolean;
}

export interface RecitationMapping {
  weighting: AssignmentWeighting;
  categoryAverage: number | null;
  confirmed: boolean;
}

export interface GradeState {
  percentageMode: PercentageMode;
  treatAdjustedAsPercent: boolean;
  exams: Record<ExamId, ExamEntry>;
  studentInfoSheet: ScorePair;
  presentation: ScorePair;
  researchPaper: ScorePair;
  participation: ScorePair;
  assignments: RecitationAssignment[];
  mapping: RecitationMapping;
  samMode: SamMode;
  samCombined: ScorePair;
  samProjects: SamProject[];
  attendance: AttendanceState;
}

export interface ExtractedField {
  key: string;
  label: string;
  earned: number | null;
  possible: number | null;
  originalText: string;
  confidence: ExtractionConfidence;
  needsConfirmation: boolean;
  section: FileSection;
}

export interface ParsedGradeReport {
  section: FileSection;
  fileName: string;
  fields: ExtractedField[];
  unrecognized: string[];
  missing: string[];
  rawText: string;
  warnings: string[];
}

export interface UploadedFileResult {
  id: string;
  fileName: string;
  mimeType: string;
  section: FileSection;
  status: "parsing" | "parsed" | "error";
  error?: string;
  report?: ParsedGradeReport;
}

export interface CategoryResult {
  id: string;
  name: string;
  percentage: number | null;
  weight: number;
  earnedPoints: number | null;
  status: GradeStatus;
  pending: boolean;
  dropped: boolean;
  detail?: string;
}

export interface ExamDecision {
  examId: ExamId;
  percentage: number | null;
  counted: boolean;
  dropped: boolean;
  pending: boolean;
  missed: boolean;
}

export interface CalculationScenario {
  overall: number | null;
  letter: string | null;
  gpa: number | null;
  lectureContribution: number;
  recitationContribution: number;
  samContribution: number;
  recitationPercentage: number | null;
  adjustedRecitation: number | null;
  recitationPenalty: number;
  samPercentage: number | null;
  individualAssignmentsPercentage: number | null;
  completedWeight: number;
  remainingWeight: number;
  earnedCoursePoints: number;
  examDecisions: ExamDecision[];
  countedExamIds: ExamId[];
  droppedExamId: ExamId | null;
  examDropFinalized: boolean;
  categories: CategoryResult[];
  notes: string[];
}

export interface GradeCalculation {
  current: CalculationScenario;
  minimum: CalculationScenario;
  maximum: CalculationScenario;
  lectureAttendanceWarning: string | null;
  recitationAttendance: {
    effectiveAbsences: number;
    penalty: number;
  };
}

export interface TargetOption {
  id: string;
  label: string;
  percentage: number;
}

export interface RemainingItem {
  id: string;
  name: string;
  weight: number;
  maxPoints: number;
  kind: "exam" | "paper" | "presentation" | "assignment" | "participation" | "sam" | "final";
}

export interface TargetResult {
  target: number;
  status: "reached" | "achievable" | "impossible" | "depends";
  message: string;
  requiredAverage: number | null;
  requiredFinal: number | null;
  requiredPaperPercent: number | null;
  requiredPaperPoints: number | null;
  requiredExamCorrect: number | null;
  remainingItems: RemainingItem[];
  unlockedRequired: number | null;
  explanation: string[];
}

export interface ScenarioProjection {
  label: string;
  projectedScore: number;
  overall: number;
  letter: string;
  gpa: number;
}

export interface SavedScenario {
  id: "worst" | "expected" | "best";
  name: string;
  scores: Record<string, number>;
  overall: number | null;
  letter: string | null;
  gpa: number | null;
}
