"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { parseNullableNumber } from "@/lib/validation";
import type { ScorePair } from "@/types/grades";

interface ScoreFieldsProps {
  id: string;
  label: string;
  value: ScorePair;
  onChange: (value: ScorePair) => void;
  pendingLabel?: string;
  highlight?: boolean;
}

export function ScoreFields({
  id,
  label,
  value,
  onChange,
  pendingLabel = "Pending",
  highlight = false,
}: ScoreFieldsProps) {
  return (
    <div
      className={`grid gap-2 rounded-xl border p-3 ${
        highlight ? "border-amber-400/70 bg-amber-50/70 dark:bg-amber-950/20" : "border-border bg-background"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor={`${id}-earned`} className="text-sm font-medium">
          {label}
        </Label>
        {value.earned === null ? (
          <span className="text-xs text-amber-700 dark:text-amber-300">{pendingLabel}</span>
        ) : null}
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <Input
          id={`${id}-earned`}
          inputMode="decimal"
          aria-label={`${label} earned`}
          placeholder="Earned"
          value={value.earned ?? ""}
          onChange={(event) =>
            onChange({ ...value, earned: parseNullableNumber(event.target.value) })
          }
        />
        <span className="text-muted-foreground">/</span>
        <Input
          id={`${id}-possible`}
          inputMode="decimal"
          aria-label={`${label} possible`}
          placeholder="Possible"
          value={value.possible ?? ""}
          onChange={(event) =>
            onChange({ ...value, possible: parseNullableNumber(event.target.value) })
          }
        />
      </div>
    </div>
  );
}
