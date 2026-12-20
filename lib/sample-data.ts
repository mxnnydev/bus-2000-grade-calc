import { createEmptyGradeState } from "@/lib/empty-state";
import type { GradeState } from "@/types/grades";

export function createSampleGradeState(): GradeState {
  const state = createEmptyGradeState();
  state.percentageMode = "curved";
  state.exams.exam1.original = { earned: 82.5, possible: 100 };
  state.exams.exam1.curved = { earned: 87.5, possible: 102.5 };
  state.exams.exam2.original = { earned: 67.5, possible: 100 };
  state.exams.exam2.curved = { earned: 77.5, possible: 110 };
  state.exams.exam3.original = { earned: 80, possible: 100 };
  state.exams.exam3.curved = { earned: 85, possible: 103 };
  state.exams.exam4.original = { earned: 62.5, possible: 100 };
  state.samMode = "combined";
  state.samCombined = { earned: 99.75, possible: 100 };
  state.studentInfoSheet = { earned: 1, possible: 1 };
  state.assignments = state.assignments.map((assignment) => {
    if (assignment.id === "written1") return { ...assignment, earned: 4.9 };
    if (assignment.id === "written2") return { ...assignment, earned: 5 };
    if (assignment.id === "written3") return { ...assignment, earned: 5 };
    if (assignment.id === "esg") return { ...assignment, earned: 82 };
    return assignment;
  });
  state.presentation = { earned: 22, possible: 25 };
  state.researchPaper = { earned: null, possible: 37.5 };
  state.participation = { earned: null, possible: 12.5 };
  state.mapping.confirmed = true;
  return state;
}

export const SAMPLE_LECTURE_TEXT = `
Baruch College Brightspace
BUS 2000 Lecture
Grades
https://brightspace.baruch.cuny.edu
Printed on 12/19/2026
Page 1 of 2

Exam 1- Requires Respondus LockDown Browser
82.5 / 100
Comments: Good work

Exam 1- Grades with curve
87.5 / 102.5

EXAM 2
67.5 / 100

Exam 2 with Curve
77.5 / 110

Exam #3
80 / 100

Exam 3 with curve
85 / 103

Final Exam
62.5 / 100

SAM EXCEL GRADES
99.75 / 100

Page 2 of 2
`;

export const SAMPLE_RECITATION_TEXT = `
BUS 2000 Recitation
Student Grades

Student Information Sheet
1 / 1

Written Assignment 1
4.9 / 5

Written  Assignment  2
5 / 5

Written Assignment 3
5 / 5

ESG QUIZ
82 / 100

Group Presentation PPT
22 / 25

Group Presentation Feedback
18 / 20
Feedback total: 18

Shadow-a-Company Research Paper
- / 37.5

Participation and Attendence
- / 12.5

Week 1 Attendance
Week 1 Attendance
`;

export const SAMPLE_DUPLICATE_TEXT = `
Exam 1- Requires Respondus LockDown Browser
82.5 / 100
Exam 1- Requires Respondus LockDown Browser
82.5 / 100
Exam 1- Grades with curve
87.5 / 102.5
Exam 1- Grades with curve
87.5 / 102.5
`;
