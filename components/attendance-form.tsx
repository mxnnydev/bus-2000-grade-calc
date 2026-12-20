"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { lectureAttendanceWarning, recitationAttendanceSummary } from "@/lib/attendance";
import { parseNullableNumber } from "@/lib/validation";
import type { GradeState } from "@/types/grades";

interface AttendanceFormProps {
  state: GradeState;
  onChange: (state: GradeState) => void;
}

function CountField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        inputMode="numeric"
        value={value}
        onChange={(event) => onChange(Math.max(0, parseNullableNumber(event.target.value) ?? 0))}
      />
    </div>
  );
}

export function AttendanceForm({ state, onChange }: AttendanceFormProps) {
  const warning = lectureAttendanceWarning(state.attendance);
  const update = (patch: Partial<GradeState["attendance"]>) =>
    onChange({ ...state, attendance: { ...state.attendance, ...patch } });

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <CountField
          id="lecture-absences"
          label="Lecture absences"
          value={state.attendance.lectureAbsences}
          onChange={(lectureAbsences) => update({ lectureAbsences })}
        />
        <CountField
          id="lecture-lates"
          label="Lecture late arrivals"
          value={state.attendance.lectureLates}
          onChange={(lectureLates) => update({ lectureLates })}
        />
        <CountField
          id="recitation-absences"
          label="Recitation absences"
          value={state.attendance.recitationAbsences}
          onChange={(recitationAbsences) => update({ recitationAbsences })}
        />
        <CountField
          id="recitation-lates"
          label="Recitation late arrivals"
          value={state.attendance.recitationLates}
          onChange={(recitationLates) => update({ recitationLates })}
        />
      </div>
      <p className="text-sm text-muted-foreground">
        Lecture: the first two absences are permitted, and lateness counts as an absence. Three
        absences can result in a letter-grade step reduction. Recitation: two late arrivals equal one
        absence, and arriving 15 or more minutes late counts as an absence. Every recitation absence
        after the first two deducts three points from the recitation grade.
      </p>
      <label className="flex items-start gap-2 text-sm">
        <Checkbox
          checked={state.attendance.deductionsAlreadyPosted}
          onCheckedChange={(checked) => update({ deductionsAlreadyPosted: checked === true })}
        />
        Attendance deductions are already reflected in posted grades
      </label>
      {warning ? (
        <div className="rounded-xl border border-amber-400/60 bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
          {warning}
        </div>
      ) : null}
      <p className="text-sm text-muted-foreground">{recitationAttendanceSummary(state.attendance)}</p>
    </div>
  );
}
