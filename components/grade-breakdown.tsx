"use client";

import { Badge } from "@/components/ui/badge";
import type { CalculationScenario } from "@/types/grades";

export function GradeBreakdown({ scenario }: { scenario: CalculationScenario }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] text-left text-sm">
        <thead className="text-muted-foreground">
          <tr className="border-b border-border">
            <th className="py-2 pr-3 font-medium">Category</th>
            <th className="py-2 pr-3 font-medium">Score</th>
            <th className="py-2 pr-3 font-medium">Weight</th>
            <th className="py-2 font-medium">Earned Points</th>
          </tr>
        </thead>
        <tbody>
          {scenario.categories.map((category) => (
            <tr key={category.id} className="border-b border-border/70">
              <td className={`py-2 pr-3 ${category.dropped ? "text-muted-foreground line-through" : ""}`}>
                <div className="flex items-center gap-2">
                  <span>{category.name}</span>
                  {category.dropped ? <Badge variant="secondary">Dropped</Badge> : null}
                  {category.pending ? (
                    <Badge className="bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100">
                      Pending
                    </Badge>
                  ) : null}
                </div>
              </td>
              <td className="py-2 pr-3">
                {category.percentage === null ? "—" : `${category.percentage.toFixed(2)}%`}
              </td>
              <td className="py-2 pr-3">{(category.weight * 100).toFixed(1)}%</td>
              <td className="py-2">
                {category.earnedPoints === null ? "—" : category.earnedPoints.toFixed(2)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
