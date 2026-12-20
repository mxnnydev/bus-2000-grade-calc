"use client";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { COURSE_CONFIG } from "@/lib/course-config";
import type { GradeCalculation, GradeState } from "@/types/grades";

export function CalculationExplanation({
  state,
  calculation,
}: {
  state: GradeState;
  calculation: GradeCalculation;
}) {
  const current = calculation.current;
  const examLines = current.examDecisions.map((exam) => {
    const name = COURSE_CONFIG.exams.find((item) => item.id === exam.examId)?.name ?? exam.examId;
    const score = exam.percentage === null ? "pending" : `${exam.percentage.toFixed(4)}%`;
    const flag = exam.dropped ? "dropped" : exam.counted ? "counted" : "not counted";
    return `${name}: ${score} (${flag})`;
  });

  return (
    <Collapsible className="rounded-2xl border border-border p-4">
      <CollapsibleTrigger className="text-sm font-medium">Show my math</CollapsibleTrigger>
      <CollapsibleContent className="mt-3 space-y-2 text-sm text-muted-foreground">
        <p>Each score is converted with earned / possible × 100. Intermediate values are not rounded.</p>
        {examLines.map((line) => (
          <p key={line}>{line}</p>
        ))}
        <p>
          Lecture contribution = counted exam percentages × 0.20 = {current.lectureContribution.toFixed(4)}
        </p>
        <p>
          Recitation percentage = paper × 0.375 + presentation × 0.25 + individual assignments × 0.25 +
          participation × 0.125
          {current.recitationPercentage !== null
            ? ` = ${current.recitationPercentage.toFixed(4)}%`
            : " (incomplete)"}
        </p>
        <p>
          Adjusted recitation = max(0, recitation − {current.recitationPenalty}) ={" "}
          {current.adjustedRecitation === null ? "—" : current.adjustedRecitation.toFixed(4)}
        </p>
        <p>Recitation contribution = {current.recitationContribution.toFixed(4)}</p>
        <p>
          SAM percentage = {current.samPercentage === null ? "pending" : current.samPercentage.toFixed(4)}
          %, contribution = {current.samContribution.toFixed(4)}
        </p>
        <p>
          Current grade = earned course points / completed weight = {current.earnedCoursePoints.toFixed(4)} /{" "}
          {current.completedWeight.toFixed(4)}
          {current.overall !== null ? ` = ${current.overall.toFixed(4)}%` : ""}
        </p>
        <p>
          Minimum assumes remaining work is 0. Maximum assumes remaining work is 100%. The exam drop
          rule is recalculated in each scenario.
        </p>
        <p>Percentage mode: {state.percentageMode}. Mapping confirmed: {state.mapping.confirmed ? "yes" : "no"}.</p>
        {current.notes.map((note) => (
          <p key={note}>{note}</p>
        ))}
      </CollapsibleContent>
    </Collapsible>
  );
}
