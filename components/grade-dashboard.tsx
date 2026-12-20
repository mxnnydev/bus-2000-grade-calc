"use client";

import { motion } from "framer-motion";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { CalculationExplanation } from "@/components/calculation-explanation";
import { GradeBreakdown } from "@/components/grade-breakdown";
import { COURSE_CONFIG } from "@/lib/course-config";
import { formatGpa, formatPercent } from "@/lib/grade-scale";
import type { GradeCalculation, GradeState } from "@/types/grades";

function ResultCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <motion.div
      layout
      className="rounded-2xl border border-border bg-card p-4"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </motion.div>
  );
}

function GradeRing({ value }: { value: number | null }) {
  const pct = Math.max(0, Math.min(100, value ?? 0));
  const data = [
    { name: "earned", value: pct },
    { name: "rest", value: 100 - pct },
  ];
  return (
    <div className="relative mx-auto h-44 w-44">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" innerRadius={62} outerRadius={80} startAngle={90} endAngle={-270}>
            <Cell fill="var(--primary)" />
            <Cell fill="var(--muted)" />
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-semibold tracking-tight">
          {value === null ? "—" : value.toFixed(2)}
        </span>
        <span className="text-xs text-muted-foreground">Current %</span>
      </div>
    </div>
  );
}

export function GradeDashboard({
  state,
  calculation,
}: {
  state: GradeState;
  calculation: GradeCalculation;
}) {
  const { current, minimum, maximum } = calculation;
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-card p-5">
        <GradeRing value={current.overall} />
        {!current.examDropFinalized && current.overall !== null ? (
          <p className="mt-2 text-center text-sm text-amber-700 dark:text-amber-300">
            Provisional grade. Exam drop is not finalized.
          </p>
        ) : null}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <ResultCard
          label="Current Grade"
          value={formatPercent(current.overall)}
          hint={current.examDropFinalized ? undefined : "Provisional"}
        />
        <ResultCard label="Estimated Letter Grade" value={current.letter ?? "—"} />
        <ResultCard label="Estimated GPA" value={formatGpa(current.gpa)} />
        <ResultCard
          label="Course Weight Completed"
          value={`${(current.completedWeight * 100).toFixed(2)}%`}
        />
        <ResultCard label="Minimum Possible Grade" value={formatPercent(minimum.overall)} />
        <ResultCard label="Maximum Possible Grade" value={formatPercent(maximum.overall)} />
        <ResultCard
          label="Remaining Course Weight"
          value={`${(current.remainingWeight * 100).toFixed(2)}%`}
        />
      </div>
      <div className="rounded-2xl border border-border bg-card p-4">
        <h2 className="mb-3 font-medium">Breakdown</h2>
        <GradeBreakdown scenario={current} />
      </div>
      <CalculationExplanation state={state} calculation={calculation} />
      <p className="text-xs leading-5 text-muted-foreground">{COURSE_CONFIG.letterGradeDisclaimer}</p>
    </div>
  );
}
