"use client";

import { ScoreFields } from "@/components/score-fields";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { parseNullableNumber } from "@/lib/validation";
import type { AssignmentWeighting, GradeState, RecitationAssignment } from "@/types/grades";

interface RecitationFormProps {
  state: GradeState;
  onChange: (state: GradeState) => void;
}

export function RecitationForm({ state, onChange }: RecitationFormProps) {
  const updateAssignment = (id: string, patch: Partial<RecitationAssignment>) => {
    onChange({
      ...state,
      assignments: state.assignments.map((assignment) =>
        assignment.id === id ? { ...assignment, ...patch } : assignment,
      ),
    });
  };

  return (
    <div className="space-y-5">
      <ScoreFields
        id="sis"
        label="Student Information Sheet"
        value={state.studentInfoSheet}
        onChange={(studentInfoSheet) => onChange({ ...state, studentInfoSheet })}
        pendingLabel="Administrative"
      />
      <p className="text-sm text-muted-foreground">
        The Student Information Sheet is not counted toward the academic grade unless you add it as an
        information-literacy assignment.
      </p>

      <ScoreFields
        id="presentation"
        label="Group Presentation PPT"
        value={state.presentation}
        onChange={(presentation) => onChange({ ...state, presentation })}
      />
      <ScoreFields
        id="paper"
        label="Shadow-a-Company Research Paper"
        value={state.researchPaper}
        onChange={(researchPaper) => onChange({ ...state, researchPaper })}
      />
      <ScoreFields
        id="participation"
        label="Participation and Attendance"
        value={state.participation}
        onChange={(participation) => onChange({ ...state, participation })}
      />

      <div className="space-y-3 rounded-2xl border border-border p-4">
        <h3 className="font-medium">Individual information literacy mapping</h3>
        <p className="text-sm text-muted-foreground">
          The syllabus lists four information literacy assignments but does not fully specify how every
          Brightspace item maps to that category. Written Assignments 1–3 and the ESG Quiz are a
          suggested four-item mapping and require confirmation.
        </p>
        <label className="flex items-start gap-2 text-sm">
          <Checkbox
            checked={state.mapping.confirmed}
            onCheckedChange={(checked) =>
              onChange({ ...state, mapping: { ...state.mapping, confirmed: checked === true } })
            }
          />
          I confirm this assignment mapping with my recitation instructor.
        </label>

        <div className="grid gap-2 sm:grid-cols-2">
          {(
            [
              ["equal", "Equal weighting"],
              ["custom", "Custom weighting"],
              ["points", "Points-based weighting"],
              ["categoryAverage", "Instructor category average"],
            ] as [AssignmentWeighting, string][]
          ).map(([weighting, label]) => (
            <button
              key={weighting}
              type="button"
              onClick={() => onChange({ ...state, mapping: { ...state.mapping, weighting } })}
              className={`rounded-xl border px-3 py-2 text-left text-sm ${
                state.mapping.weighting === weighting
                  ? "border-primary bg-primary/10"
                  : "border-border hover:bg-muted"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {state.mapping.weighting === "categoryAverage" ? (
          <div className="grid gap-2">
            <Label htmlFor="category-average">Instructor-provided category average (%)</Label>
            <Input
              id="category-average"
              inputMode="decimal"
              value={state.mapping.categoryAverage ?? ""}
              onChange={(event) =>
                onChange({
                  ...state,
                  mapping: {
                    ...state.mapping,
                    categoryAverage: parseNullableNumber(event.target.value),
                  },
                })
              }
            />
          </div>
        ) : null}

        {state.mapping.weighting === "points" ? (
          <p className="text-sm text-amber-700 dark:text-amber-300">
            Points-based weighting combines raw points. Only use this if your instructor combines
            assignments that way.
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            Raw assignment points with different denominators are converted to percentages before
            averaging.
          </p>
        )}

        <div className="space-y-3">
          {state.assignments.map((assignment) => (
            <div key={assignment.id} className="space-y-2 rounded-xl border border-border p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Input
                  aria-label="Assignment name"
                  value={assignment.name}
                  onChange={(event) => updateAssignment(assignment.id, { name: event.target.value })}
                />
                {!assignment.builtin ? (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() =>
                      onChange({
                        ...state,
                        assignments: state.assignments.filter((item) => item.id !== assignment.id),
                      })
                    }
                  >
                    Remove
                  </Button>
                ) : null}
              </div>
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                <Input
                  inputMode="decimal"
                  placeholder="Earned"
                  value={assignment.earned ?? ""}
                  onChange={(event) =>
                    updateAssignment(assignment.id, { earned: parseNullableNumber(event.target.value) })
                  }
                />
                <span>/</span>
                <Input
                  inputMode="decimal"
                  placeholder="Possible"
                  value={assignment.possible}
                  onChange={(event) =>
                    updateAssignment(assignment.id, {
                      possible: parseNullableNumber(event.target.value) ?? assignment.possible,
                    })
                  }
                />
              </div>
              <div className="flex flex-wrap gap-4 text-sm">
                <label className="flex items-center gap-2">
                  <Checkbox
                    checked={assignment.countsTowardIndividual}
                    onCheckedChange={(checked) =>
                      updateAssignment(assignment.id, { countsTowardIndividual: checked === true })
                    }
                  />
                  Count toward individual assignments
                </label>
                <label className="flex items-center gap-2">
                  <Checkbox
                    checked={assignment.administrative}
                    onCheckedChange={(checked) =>
                      updateAssignment(assignment.id, {
                        administrative: checked === true,
                        countsTowardIndividual: checked === true ? false : assignment.countsTowardIndividual,
                      })
                    }
                  />
                  Administrative / exclude
                </label>
              </div>
              {state.mapping.weighting === "custom" ? (
                <div className="grid gap-1">
                  <Label>Custom weight</Label>
                  <Input
                    inputMode="decimal"
                    value={assignment.customWeight}
                    onChange={(event) =>
                      updateAssignment(assignment.id, {
                        customWeight: parseNullableNumber(event.target.value) ?? 0,
                      })
                    }
                  />
                </div>
              ) : null}
            </div>
          ))}
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() =>
            onChange({
              ...state,
              assignments: [
                ...state.assignments,
                {
                  id: `custom-${Date.now()}`,
                  name: "Additional assignment",
                  earned: null,
                  possible: 100,
                  countsTowardIndividual: true,
                  administrative: false,
                  customWeight: 1,
                  builtin: false,
                },
              ],
            })
          }
        >
          Add assignment
        </Button>
      </div>
    </div>
  );
}
