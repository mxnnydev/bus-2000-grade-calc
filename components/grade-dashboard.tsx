"use client";

import { GradeBreakdown } from "@/components/grade-breakdown";
import { COURSE_CONFIG } from "@/lib/course-config";
import { formatGpa, formatPercent } from "@/lib/grade-scale";
import type { GradeCalculation } from "@/types/grades";

export function GradeDashboard({ calculation }: { calculation: GradeCalculation }) {
  const { current, minimum, maximum } = calculation;
  const missing = current.categories.filter((category) => category.pending && !category.dropped);

  if (current.overall === null) {
    return (
      <div className="rounded-3xl border border-border bg-card p-6 text-center">
        <p className="text-sm text-muted-foreground">Your estimated grade will show up here after you upload PDFs.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-border bg-card p-6 text-center">
        <p className="text-sm text-muted-foreground">Estimated course grade</p>
        <p className="mt-2 text-5xl font-semibold tracking-tight">{formatPercent(current.overall)}</p>
        <p className="mt-2 text-lg">
          {current.letter ?? "—"} · GPA {formatGpa(current.gpa)}
        </p>
        {!current.examDropFinalized ? (
          <p className="mt-2 text-sm text-amber-700 dark:text-amber-300">
            This is provisional until Exams 1–3 are all posted.
          </p>
        ) : null}
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Lowest possible</p>
          <p className="mt-1 text-xl font-semibold">{formatPercent(minimum.overall)}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Highest possible</p>
          <p className="mt-1 text-xl font-semibold">{formatPercent(maximum.overall)}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Still ungraded</p>
          <p className="mt-1 text-xl font-semibold">{(current.remainingWeight * 100).toFixed(0)}%</p>
        </div>
      </div>

      {missing.length > 0 ? (
        <p className="text-sm text-muted-foreground">
          Waiting on: {missing.map((category) => category.name).join(", ")}. Blank grades are not treated as zeros.
        </p>
      ) : null}

      <div className="rounded-2xl border border-border bg-card p-4">
        <h2 className="mb-3 font-medium">Grade breakdown</h2>
        <GradeBreakdown scenario={current} />
      </div>
      <p className="text-xs leading-5 text-muted-foreground">{COURSE_CONFIG.letterGradeDisclaimer}</p>
    </div>
  );
}
