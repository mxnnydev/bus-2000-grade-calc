"use client";

import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TARGET_OPTIONS } from "@/lib/course-config";
import { calculateTarget } from "@/lib/target-solver";
import { customTargetSchema } from "@/lib/validation";
import type { GradeState } from "@/types/grades";

export function TargetCalculator({ state }: { state: GradeState }) {
  const [targetId, setTargetId] = useState("B");
  const [locked, setLocked] = useState<Record<string, number>>({});
  const form = useForm<{ target: number }>({
    resolver: zodResolver(customTargetSchema),
    defaultValues: { target: 85 },
  });
  const customTarget = useWatch({ control: form.control, name: "target" });
  const selected = TARGET_OPTIONS.find((option) => option.id === targetId) ?? TARGET_OPTIONS[3];
  const target = targetId === "custom" ? customTarget : selected.percentage;
  const result = useMemo(() => calculateTarget(state, target, locked), [state, target, locked]);

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-card p-4">
      <h2 className="font-medium">What do I need to pass?</h2>
      <div className="flex flex-wrap gap-2">
        {TARGET_OPTIONS.map((option) => (
          <Button
            key={option.id}
            type="button"
            size="sm"
            variant={targetId === option.id ? "default" : "outline"}
            onClick={() => setTargetId(option.id)}
          >
            {option.label}
          </Button>
        ))}
      </div>
      {targetId === "custom" ? (
        <form className="grid gap-2" onSubmit={form.handleSubmit(() => undefined)}>
          <Label htmlFor="custom-target">Custom target percentage</Label>
          <Input
            id="custom-target"
            inputMode="decimal"
            {...form.register("target", { valueAsNumber: true })}
          />
        </form>
      ) : null}
      <div className="rounded-xl bg-muted/60 p-3 text-sm">
        <p className="font-medium">{result.message}</p>
        {result.requiredExamCorrect !== null ? (
          <p className="mt-1 text-muted-foreground">
            That is at least {result.requiredExamCorrect} correct answers out of 40, assuming equal
            question weighting and no additional curve.
          </p>
        ) : null}
      </div>
      {result.remainingItems.length > 0 ? (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">Lock projected scores for remaining work:</p>
          {result.remainingItems.map((item) => (
            <label key={item.id} className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={locked[item.id] !== undefined}
                onCheckedChange={(checked) => {
                  setLocked((current) => {
                    const next = { ...current };
                    if (checked === true) next[item.id] = 80;
                    else delete next[item.id];
                    return next;
                  });
                }}
              />
              <span className="flex-1">{item.name}</span>
              {locked[item.id] !== undefined ? (
                <Input
                  className="w-24"
                  inputMode="decimal"
                  value={locked[item.id]}
                  onChange={(event) =>
                    setLocked((current) => ({
                      ...current,
                      [item.id]: Number(event.target.value),
                    }))
                  }
                />
              ) : null}
            </label>
          ))}
        </div>
      ) : null}
      <ul className="space-y-1 text-xs text-muted-foreground">
        {result.explanation.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  );
}
