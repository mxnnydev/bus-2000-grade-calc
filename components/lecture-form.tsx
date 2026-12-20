"use client";

import { ScoreFields } from "@/components/score-fields";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { COURSE_CONFIG } from "@/lib/course-config";
import { examPercentage } from "@/lib/grade-calculator";
import { parseNullableNumber } from "@/lib/validation";
import type { ExamId, GradeState, PercentageMode } from "@/types/grades";

interface LectureFormProps {
  state: GradeState;
  onChange: (state: GradeState) => void;
  droppedExamId: ExamId | null;
}

export function LectureForm({ state, onChange, droppedExamId }: LectureFormProps) {
  const updateExam = (examId: ExamId, patch: Partial<GradeState["exams"][ExamId]>) => {
    onChange({
      ...state,
      exams: {
        ...state.exams,
        [examId]: { ...state.exams[examId], ...patch },
      },
    });
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-3">
        <Label>Exam percentage source</Label>
        <div className="grid gap-2 sm:grid-cols-3">
          {(
            [
              ["curved", "Use Brightspace curved percentages"],
              ["original", "Use original percentages"],
              ["custom", "Enter custom adjusted percentages"],
            ] as [PercentageMode, string][]
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => onChange({ ...state, percentageMode: mode })}
              className={`rounded-xl border px-3 py-2 text-left text-sm transition ${
                state.percentageMode === mode
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-border bg-background hover:bg-muted"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="flex items-start gap-2 text-sm text-muted-foreground">
          <Checkbox
            checked={state.treatAdjustedAsPercent}
            onCheckedChange={(checked) =>
              onChange({ ...state, treatAdjustedAsPercent: checked === true })
            }
          />
          <span>
            Alternative mode: treat adjusted points as percentages out of 100. This is an assumption
            and requires instructor confirmation. The default uses the actual Brightspace denominator,
            so 87.5 / 102.5 = 85.37%, not 87.5%.
          </span>
        </label>
      </div>

      {COURSE_CONFIG.exams.map((exam) => {
        const entry = state.exams[exam.id];
        const percent = examPercentage(state, exam.id);
        const dropped = droppedExamId === exam.id;
        return (
          <div
            key={exam.id}
            className={`space-y-3 rounded-2xl border p-4 ${
              dropped ? "border-dashed border-muted-foreground/40 opacity-80" : "border-border"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className={`font-medium ${dropped ? "line-through" : ""}`}>{exam.name}</h3>
                <p className="text-xs text-muted-foreground">
                  {exam.droppable ? "Best two of Exams 1–3 count" : "Mandatory final exam"}
                  {percent !== null ? ` · ${percent.toFixed(2)}%` : " · Pending"}
                </p>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={entry.missed}
                  onCheckedChange={(checked) => updateExam(exam.id, { missed: checked === true })}
                />
                Confirmed missed (counts as zero)
              </label>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <ScoreFields
                id={`${exam.id}-original`}
                label={exam.id === "exam4" ? "Score" : "Original score"}
                value={entry.original}
                onChange={(original) => updateExam(exam.id, { original })}
              />
              <ScoreFields
                id={`${exam.id}-curved`}
                label={exam.id === "exam4" ? "Optional curved score" : "Curved score"}
                value={entry.curved}
                onChange={(curved) => updateExam(exam.id, { curved })}
              />
            </div>
            {state.percentageMode === "custom" ? (
              <div className="grid gap-2">
                <Label htmlFor={`${exam.id}-custom`}>Custom adjusted percentage</Label>
                <Input
                  id={`${exam.id}-custom`}
                  inputMode="decimal"
                  value={entry.customPercent ?? ""}
                  onChange={(event) =>
                    updateExam(exam.id, { customPercent: parseNullableNumber(event.target.value) })
                  }
                />
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
