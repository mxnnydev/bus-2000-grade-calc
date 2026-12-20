"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Moon, RotateCcw, Sun } from "lucide-react";
import { GradeDashboard } from "@/components/grade-dashboard";
import { GradeUpload } from "@/components/grade-upload";
import { Button } from "@/components/ui/button";
import { COURSE_CONFIG } from "@/lib/course-config";
import { createEmptyGradeState } from "@/lib/empty-state";
import { calculateGrades } from "@/lib/grade-calculator";
import {
  getSavedGradesRaw,
  saveGrades,
  setConsent,
  subscribeStorage,
} from "@/lib/storage";
import { parseImportedGradeState } from "@/lib/validation";
import type { GradeState } from "@/types/grades";

let cachedRaw: string | null = null;
let cachedState: GradeState | null = null;

function readStoredGrades(): GradeState | null {
  const raw = getSavedGradesRaw();
  if (raw === cachedRaw) return cachedState;
  cachedRaw = raw;
  if (!raw) {
    cachedState = null;
    return null;
  }
  try {
    cachedState = parseImportedGradeState(JSON.parse(raw));
  } catch {
    cachedState = null;
  }
  return cachedState;
}

export function GradeCalculator() {
  const { theme, setTheme } = useTheme();
  const storedGrades = useSyncExternalStore(subscribeStorage, readStoredGrades, () => null);
  const [draft, setDraft] = useState<GradeState | null>(null);
  const [uploadKey, setUploadKey] = useState(0);
  const emptyState = useMemo(() => createEmptyGradeState(), []);
  const state = draft ?? storedGrades ?? emptyState;
  const calculation = useMemo(() => calculateGrades(state), [state]);
  const hasGrades = calculation.current.overall !== null;

  const setState = (next: GradeState) => {
    setDraft(next);
  };

  useEffect(() => {
    setConsent(true);
  }, []);

  useEffect(() => {
    saveGrades(state);
  }, [state]);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/80 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-start justify-between gap-4 px-4 py-5">
          <div>
            <p className="text-sm font-medium text-primary">BUS 2000</p>
            <h1 className="text-2xl font-semibold tracking-tight">Grade Calculator</h1>
            <p className="text-sm text-muted-foreground">
              {COURSE_CONFIG.school} • {COURSE_CONFIG.term}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">{COURSE_CONFIG.disclaimer}</p>
          </div>
          <div className="flex gap-2">
            {hasGrades ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  const empty = createEmptyGradeState();
                  setState(empty);
                  saveGrades(empty);
                  setUploadKey((value) => value + 1);
                }}
              >
                <RotateCcw />
                Start over
              </Button>
            ) : null}
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Toggle dark mode"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {theme === "dark" ? <Sun /> : <Moon />}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6">
        <GradeUpload key={uploadKey} onApply={setState} />
        <GradeDashboard calculation={calculation} />
        <p className="text-center text-xs text-muted-foreground">
          Grades stay in your browser. Nothing is uploaded to a server.
        </p>
      </main>
    </div>
  );
}
