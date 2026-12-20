import type {
  ExtractedField,
  ExtractionConfidence,
  FileSection,
  GradeState,
  ParsedGradeReport,
} from "@/types/grades";

const SCORE_RE =
  /(-|–|—)?\s*(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)|(-|–|—)\s*\/\s*(\d+(?:\.\d+)?)/;

interface LabelRule {
  key: string;
  label: string;
  section: FileSection;
  test: (normalized: string) => boolean;
  ignore?: boolean;
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[#:]/g, " ")
    .replace(/[_|]/g, " ")
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

function compact(text: string): string {
  return normalize(text).replace(/\s+/g, "");
}

const RULES: LabelRule[] = [
  {
    key: "ignore-feedback",
    label: "Feedback",
    section: "unknown",
    ignore: true,
    test: (n) =>
      /(feedback|comment total|feedback total)/.test(n) &&
      !/group presentation ppt|powerpoint/.test(n),
  },
  {
    key: "exam1-curved",
    label: "Exam 1 curved",
    section: "lecture",
    test: (n) => /exam\s*1/.test(n) && /(curve|curved|adjusted)/.test(n),
  },
  {
    key: "exam2-curved",
    label: "Exam 2 curved",
    section: "lecture",
    test: (n) => /exam\s*2/.test(n) && /(curve|curved|adjusted)/.test(n),
  },
  {
    key: "exam3-curved",
    label: "Exam 3 curved",
    section: "lecture",
    test: (n) => /exam\s*3/.test(n) && /(curve|curved|adjusted)/.test(n),
  },
  {
    key: "exam4-curved",
    label: "Final Exam curved",
    section: "lecture",
    test: (n) => /(final exam|exam\s*4)/.test(n) && /(curve|curved|adjusted)/.test(n),
  },
  {
    key: "exam1",
    label: "Exam 1",
    section: "lecture",
    test: (n) => /exam\s*1/.test(n) && !/(curve|curved|adjusted)/.test(n),
  },
  {
    key: "exam2",
    label: "Exam 2",
    section: "lecture",
    test: (n) => /exam\s*2/.test(n) && !/(curve|curved|adjusted)/.test(n),
  },
  {
    key: "exam3",
    label: "Exam 3",
    section: "lecture",
    test: (n) => /exam\s*3/.test(n) && !/(curve|curved|adjusted)/.test(n),
  },
  {
    key: "exam4",
    label: "Final Exam",
    section: "lecture",
    test: (n) => /(final exam|exam\s*4)/.test(n) && !/(curve|curved|adjusted)/.test(n),
  },
  {
    key: "sam",
    label: "SAM Excel",
    section: "lecture",
    test: (n) => /sam\s*excel/.test(n) || compact(n).includes("samexcel"),
  },
  {
    key: "sis",
    label: "Student Information Sheet",
    section: "recitation",
    test: (n) => /student information sheet/.test(n),
  },
  {
    key: "written1",
    label: "Written Assignment 1",
    section: "recitation",
    test: (n) => /written\s*assignment\s*1/.test(n) || compact(n).includes("writtenassignment1"),
  },
  {
    key: "written2",
    label: "Written Assignment 2",
    section: "recitation",
    test: (n) => /written\s*assignment\s*2/.test(n) || compact(n).includes("writtenassignment2"),
  },
  {
    key: "written3",
    label: "Written Assignment 3",
    section: "recitation",
    test: (n) => /written\s*assignment\s*3/.test(n) || compact(n).includes("writtenassignment3"),
  },
  {
    key: "esg",
    label: "ESG Quiz",
    section: "recitation",
    test: (n) => /esg\s*quiz/.test(n) || compact(n).includes("esgquiz"),
  },
  {
    key: "presentation",
    label: "Group Presentation PPT",
    section: "recitation",
    test: (n) =>
      (/group presentation/.test(n) || /presentation ppt/.test(n) || /powerpoint/.test(n)) &&
      !/feedback/.test(n),
  },
  {
    key: "researchPaper",
    label: "Shadow-a-Company Research Paper",
    section: "recitation",
    test: (n) =>
      /shadow-?a-?company/.test(n) ||
      /research paper/.test(n) ||
      /company summary/.test(n),
  },
  {
    key: "participation",
    label: "Participation and Attendance",
    section: "recitation",
    test: (n) =>
      (/participation/.test(n) || /attend[ae]nce/.test(n) || /attendence/.test(n)) &&
      !/week\s*\d+/.test(n),
  },
];

function isNoise(line: string): boolean {
  const n = normalize(line);
  if (!n) return true;
  if (/^page \d+/.test(n)) return true;
  if (/https?:\/\//.test(n)) return true;
  if (/brightspace\.baruch/.test(n)) return true;
  if (/^printed on/.test(n)) return true;
  if (/^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(n)) return true;
  if (/^(baruch college|grades|student grades)$/.test(n)) return true;
  return false;
}

function classify(line: string): LabelRule | null {
  const n = normalize(line);
  const c = compact(line);
  for (const rule of RULES) {
    if (rule.test(n) || rule.test(c)) return rule;
  }
  return null;
}

function parseScore(text: string): { earned: number | null; possible: number | null; raw: string } | null {
  const match = text.match(SCORE_RE);
  if (!match) return null;
  if (match[4] || (match[1] && !match[2])) {
    const possible = Number(match[5] ?? match[3]);
    return { earned: null, possible: Number.isFinite(possible) ? possible : null, raw: match[0] };
  }
  if (match[1] && match[2]) {
    return { earned: null, possible: Number(match[3]), raw: match[0] };
  }
  const earned = Number(match[2]);
  const possible = Number(match[3]);
  if (!Number.isFinite(earned) || !Number.isFinite(possible)) return null;
  return { earned, possible, raw: match[0] };
}

function confidenceFor(labelLine: string, scoreLine: string, rule: LabelRule): ExtractionConfidence {
  const sameLine = normalize(labelLine) === normalize(scoreLine) || labelLine.includes(scoreLine);
  if (rule.key.includes("curved") || sameLine) return "high";
  if (SCORE_RE.test(scoreLine)) return "high";
  return "medium";
}

export function identifySection(fileName: string, text: string): FileSection {
  const blob = `${fileName} ${text}`.toLowerCase();
  const lectureHits = [/lecture/, /exam\s*1/, /sam\s*excel/, /final exam/].filter((re) => re.test(blob)).length;
  const recitationHits = [
    /recitation/,
    /written assignment/,
    /shadow-?a-?company/,
    /esg quiz/,
    /group presentation/,
  ].filter((re) => re.test(blob)).length;
  if (lectureHits > recitationHits && lectureHits > 0) return "lecture";
  if (recitationHits > lectureHits && recitationHits > 0) return "recitation";
  if (lectureHits > 0 && recitationHits === 0) return "lecture";
  if (recitationHits > 0 && lectureHits === 0) return "recitation";
  return "unknown";
}

export function parseGradeText(text: string, fileName = "pasted-text"): ParsedGradeReport {
  const lines = text
    .replace(/\r/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => !isNoise(line));

  const fields: ExtractedField[] = [];
  const unrecognized: string[] = [];
  const warnings: string[] = [];
  const seen = new Map<string, ExtractedField>();

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const rule = classify(line);
    if (!rule) {
      if (/[A-Za-z]{4,}/.test(line) && !SCORE_RE.test(line) && !/week\s*\d+\s*attend/i.test(line)) {
        if (!/bus 2000|fall 2026|oommen/i.test(line)) unrecognized.push(line);
      }
      continue;
    }
    if (rule.ignore) continue;

    let score = parseScore(line);
    let scoreLine = line;
    if (!score) {
      for (let j = i + 1; j < Math.min(lines.length, i + 5); j += 1) {
        if (classify(lines[j]) && !parseScore(lines[j])) break;
        const nextScore = parseScore(lines[j]);
        if (nextScore) {
          score = nextScore;
          scoreLine = lines[j];
          break;
        }
      }
    }

    if (!score) {
      warnings.push(`Found ${rule.label} but could not read a score. Confirm this field manually.`);
      continue;
    }

    const field: ExtractedField = {
      key: rule.key,
      label: rule.label,
      earned: score.earned,
      possible: score.possible,
      originalText: `${line} ${score.raw}`.trim(),
      confidence: confidenceFor(line, scoreLine, rule),
      needsConfirmation: score.earned === null || rule.key === "participation",
      section: rule.section,
    };

    const existing = seen.get(rule.key);
    if (existing) {
      const same =
        existing.earned === field.earned &&
        existing.possible === field.possible;
      if (!same) {
        warnings.push(
          `Duplicate entries for ${rule.label} had different scores. The first extracted value was kept; please confirm.`,
        );
        existing.needsConfirmation = true;
        existing.confidence = "low";
      }
      continue;
    }

    seen.set(rule.key, field);
    fields.push(field);
  }

  const expected =
    identifySection(fileName, text) === "recitation"
      ? ["sis", "written1", "written2", "written3", "esg", "presentation", "researchPaper", "participation"]
      : identifySection(fileName, text) === "lecture"
        ? ["exam1", "exam1-curved", "exam2", "exam2-curved", "exam3", "exam3-curved", "exam4", "sam"]
        : [];

  const missing = expected.filter((key) => !seen.has(key)).map((key) => RULES.find((rule) => rule.key === key)?.label ?? key);

  if (/week\s*\d+\s*attend/i.test(text)) {
    warnings.push("Attendance week rows were ignored. Ungraded attendance rows are not treated as absences.");
  }

  return {
    section: identifySection(fileName, text),
    fileName,
    fields,
    unrecognized: [...new Set(unrecognized)].slice(0, 20),
    missing,
    rawText: text,
    warnings,
  };
}

export function applyExtractedFields(state: GradeState, reports: ParsedGradeReport[]): GradeState {
  const next = structuredClone(state);
  const fields = reports.flatMap((report) => report.fields);

  const setScore = (target: { earned: number | null; possible: number | null }, field: ExtractedField) => {
    target.earned = field.earned;
    if (field.possible !== null) target.possible = field.possible;
  };

  for (const field of fields) {
    switch (field.key) {
      case "exam1":
        setScore(next.exams.exam1.original, field);
        break;
      case "exam1-curved":
        setScore(next.exams.exam1.curved, field);
        break;
      case "exam2":
        setScore(next.exams.exam2.original, field);
        break;
      case "exam2-curved":
        setScore(next.exams.exam2.curved, field);
        break;
      case "exam3":
        setScore(next.exams.exam3.original, field);
        break;
      case "exam3-curved":
        setScore(next.exams.exam3.curved, field);
        break;
      case "exam4":
        setScore(next.exams.exam4.original, field);
        break;
      case "exam4-curved":
        setScore(next.exams.exam4.curved, field);
        break;
      case "sam":
        next.samMode = "combined";
        setScore(next.samCombined, field);
        break;
      case "sis":
        setScore(next.studentInfoSheet, field);
        break;
      case "presentation":
        setScore(next.presentation, field);
        break;
      case "researchPaper":
        setScore(next.researchPaper, field);
        break;
      case "participation":
        setScore(next.participation, field);
        break;
      default: {
        const assignment = next.assignments.find((item) => item.id === field.key);
        if (assignment) {
          assignment.earned = field.earned;
          if (field.possible !== null) assignment.possible = field.possible;
        }
      }
    }
  }

  const hasCurved = fields.some((field) => field.key.endsWith("-curved") && field.earned !== null);
  if (hasCurved) next.percentageMode = "curved";
  return next;
}

export function mergeReports(reports: ParsedGradeReport[]): ParsedGradeReport {
  const fields: ExtractedField[] = [];
  const seen = new Set<string>();
  const warnings: string[] = [];
  const unrecognized: string[] = [];
  const missing: string[] = [];

  for (const report of reports) {
    warnings.push(...report.warnings);
    unrecognized.push(...report.unrecognized);
    missing.push(...report.missing);
    for (const field of report.fields) {
      if (seen.has(field.key)) {
        warnings.push(`Duplicate ${field.label} across files. The first extracted value was kept.`);
        continue;
      }
      seen.add(field.key);
      fields.push(field);
    }
  }

  return {
    section: "unknown",
    fileName: reports.map((report) => report.fileName).join(", "),
    fields,
    unrecognized: [...new Set(unrecognized)],
    missing: [...new Set(missing)].filter((label) => !fields.some((field) => field.label === label)),
    rawText: reports.map((report) => report.rawText).join("\n\n"),
    warnings: [...new Set(warnings)],
  };
}
