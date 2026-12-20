import { COURSE_CONFIG } from "@/lib/course-config";
import type { AttendanceState } from "@/types/grades";

export function effectiveRecitationAbsences(attendance: AttendanceState): number {
  const absences = Math.max(0, attendance.recitationAbsences || 0);
  const lates = Math.max(0, attendance.recitationLates || 0);
  return absences + Math.floor(lates / COURSE_CONFIG.attendance.latesPerAbsence);
}

export function recitationAttendancePenalty(attendance: AttendanceState): number {
  if (attendance.deductionsAlreadyPosted) return 0;
  const extra = Math.max(
    0,
    effectiveRecitationAbsences(attendance) - COURSE_CONFIG.attendance.permittedAbsences,
  );
  return extra * COURSE_CONFIG.attendance.recitationPointsPerExtraAbsence;
}

export function lectureEffectiveAbsences(attendance: AttendanceState): number {
  return Math.max(0, attendance.lectureAbsences || 0) + Math.max(0, attendance.lectureLates || 0);
}

export function lectureAttendanceWarning(attendance: AttendanceState): string | null {
  const effective = lectureEffectiveAbsences(attendance);
  if (effective <= COURSE_CONFIG.attendance.permittedAbsences) return null;
  if (effective === COURSE_CONFIG.attendance.lectureStepReductionAbsences) {
    return "Lecture attendance: three effective absences can result in a letter-grade step reduction for the lecture section. Lateness counts as an absence. This calculator does not apply a numerical lecture penalty.";
  }
  return "Lecture attendance: additional absences beyond three may cause further lecture letter-grade reductions. Lateness counts as an absence. This calculator does not invent a precise numerical lecture penalty.";
}

export function recitationAttendanceSummary(attendance: AttendanceState): string {
  const effective = effectiveRecitationAbsences(attendance);
  const penalty = recitationAttendancePenalty(attendance);
  if (attendance.deductionsAlreadyPosted) {
    return `Effective recitation absences: ${effective}. Posted grades are marked as already including attendance deductions, so no extra penalty is applied.`;
  }
  if (penalty === 0) {
    return `Effective recitation absences: ${effective}. The first two absences are permitted, so the recitation penalty is 0.`;
  }
  return `Effective recitation absences: ${effective}. Penalty = max(0, ${effective} − 2) × 3 = ${penalty} points, subtracted from the recitation percentage.`;
}
