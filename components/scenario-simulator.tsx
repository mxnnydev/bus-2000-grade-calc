"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { calculateScenario, remainingItems } from "@/lib/grade-calculator";
import { formatGpa, getGpa, getLetterGrade } from "@/lib/grade-scale";
import type { GradeState, SavedScenario } from "@/types/grades";

const COMPARISON = [0, 50, 60, 70, 75, 80, 85, 90, 95, 100];

export function ScenarioSimulator({ state }: { state: GradeState }) {
  const remaining = remainingItems(state);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [saved, setSaved] = useState<SavedScenario[]>([
    { id: "worst", name: "Worst Case", scores: {}, overall: null, letter: null, gpa: null },
    { id: "expected", name: "Expected Case", scores: {}, overall: null, letter: null, gpa: null },
    { id: "best", name: "Best Case", scores: {}, overall: null, letter: null, gpa: null },
  ]);

  const projected = useMemo(() => {
    const filled: Record<string, number> = {};
    for (const item of remaining) filled[item.id] = scores[item.id] ?? 0;
    return calculateScenario(state, "projected", filled);
  }, [remaining, scores, state]);

  const saveScenario = (id: SavedScenario["id"]) => {
    setSaved((current) =>
      current.map((scenario) =>
        scenario.id === id
          ? {
              ...scenario,
              scores: { ...scores },
              overall: projected.overall,
              letter: projected.letter,
              gpa: projected.gpa,
            }
          : scenario,
      ),
    );
  };

  if (remaining.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-4 text-sm text-muted-foreground">
        All coursework is graded, so there is nothing left to simulate.
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-card p-4">
      <h2 className="font-medium">What-if simulator</h2>
      <p className="text-sm text-muted-foreground">
        Hypothetical scores stay separate from posted grades. Projected overall:{" "}
        {projected.overall === null ? "—" : `${projected.overall.toFixed(2)}%`} · {projected.letter ?? "—"} ·
        GPA {formatGpa(projected.gpa)}
      </p>
      {remaining.map((item) => {
        const value = scores[item.id] ?? 0;
        return (
          <div key={item.id} className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>{item.name}</span>
              <span>
                {value.toFixed(1)}%
                {item.maxPoints !== 100 ? ` · ${((value / 100) * item.maxPoints).toFixed(2)} / ${item.maxPoints}` : ""}
              </span>
            </div>
            <Slider
              min={0}
              max={100}
              value={[value]}
              onValueChange={(next) => {
                const numeric = Array.isArray(next) ? next[0] : next;
                setScores((current) => ({ ...current, [item.id]: Number(numeric) }));
              }}
            />
          </div>
        );
      })}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] text-left text-sm">
          <thead className="text-muted-foreground">
            <tr className="border-b border-border">
              <th className="py-2 pr-3 font-medium">Projected Score</th>
              <th className="py-2 pr-3 font-medium">Overall Grade</th>
              <th className="py-2 pr-3 font-medium">Letter Grade</th>
              <th className="py-2 font-medium">GPA</th>
            </tr>
          </thead>
          <tbody>
            {COMPARISON.map((score) => {
              const filled: Record<string, number> = {};
              for (const item of remaining) filled[item.id] = score;
              const result = calculateScenario(state, "projected", filled);
              return (
                <tr key={score} className="border-b border-border/70">
                  <td className="py-2 pr-3">{score}%</td>
                  <td className="py-2 pr-3">{result.overall?.toFixed(2) ?? "—"}%</td>
                  <td className="py-2 pr-3">{getLetterGrade(result.overall) ?? "—"}</td>
                  <td className="py-2">{formatGpa(getGpa(result.overall))}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap gap-2">
        {saved.map((scenario) => (
          <Button key={scenario.id} type="button" variant="outline" onClick={() => saveScenario(scenario.id)}>
            Save {scenario.name}
          </Button>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        {saved.map((scenario) => (
          <div key={scenario.id} className="rounded-xl border border-border p-3 text-sm">
            <p className="font-medium">{scenario.name}</p>
            <p className="text-muted-foreground">
              {scenario.overall === null
                ? "Not saved yet"
                : `${scenario.overall.toFixed(2)}% · ${scenario.letter} · ${formatGpa(scenario.gpa)}`}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
