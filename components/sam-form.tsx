"use client";

import { ScoreFields } from "@/components/score-fields";
import type { GradeState, SamMode } from "@/types/grades";

interface SamFormProps {
  state: GradeState;
  onChange: (state: GradeState) => void;
}

export function SamForm({ state, onChange }: SamFormProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        {(
          [
            ["combined", "Combined Grade"],
            ["individual", "Individual Projects"],
          ] as [SamMode, string][]
        ).map(([mode, label]) => (
          <button
            key={mode}
            type="button"
            onClick={() => onChange({ ...state, samMode: mode })}
            className={`rounded-xl border px-3 py-2 text-sm ${
              state.samMode === mode ? "border-primary bg-primary/10" : "border-border hover:bg-muted"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        Combined and individual SAM grades are never counted together. Posted SAM grades may already
        include late deductions. Each project uses the highest of two attempts.
      </p>
      {state.samMode === "combined" ? (
        <ScoreFields
          id="sam-combined"
          label="SAM Excel Grade"
          value={state.samCombined}
          onChange={(samCombined) => onChange({ ...state, samCombined })}
        />
      ) : (
        <div className="space-y-3">
          {state.samProjects.map((project, index) => (
            <div key={project.id} className="space-y-2 rounded-2xl border border-border p-3">
              <h3 className="font-medium">{project.name}</h3>
              <ScoreFields
                id={`${project.id}-a1`}
                label="Attempt 1"
                value={project.attempt1}
                onChange={(attempt1) => {
                  const samProjects = state.samProjects.map((item, itemIndex) =>
                    itemIndex === index ? { ...item, attempt1 } : item,
                  );
                  onChange({ ...state, samProjects });
                }}
              />
              <ScoreFields
                id={`${project.id}-a2`}
                label="Optional attempt 2"
                value={project.attempt2}
                onChange={(attempt2) => {
                  const samProjects = state.samProjects.map((item, itemIndex) =>
                    itemIndex === index ? { ...item, attempt2 } : item,
                  );
                  onChange({ ...state, samProjects });
                }}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
