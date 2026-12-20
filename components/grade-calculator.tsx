"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import {
  Copy,
  Download,
  Moon,
  RotateCcw,
  Sun,
  Upload,
} from "lucide-react";
import { AttendanceForm } from "@/components/attendance-form";
import { GradeDashboard } from "@/components/grade-dashboard";
import { GradeUpload } from "@/components/grade-upload";
import { LectureForm } from "@/components/lecture-form";
import { RecitationForm } from "@/components/recitation-form";
import { SamForm } from "@/components/sam-form";
import { ScenarioSimulator } from "@/components/scenario-simulator";
import { TargetCalculator } from "@/components/target-calculator";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { COURSE_CONFIG } from "@/lib/course-config";
import { createEmptyGradeState } from "@/lib/empty-state";
import { buildBreakdownText, exportSummaryPdf } from "@/lib/export-summary";
import { calculateGrades } from "@/lib/grade-calculator";
import { formatPercent } from "@/lib/grade-scale";
import { createSampleGradeState } from "@/lib/sample-data";
import {
  clearSavedData,
  exportGradesJson,
  getConsentValue,
  getSavedGradesRaw,
  importGradesJson,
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
  const savedConsent = useSyncExternalStore(subscribeStorage, getConsentValue, () => "pending");
  const storedGrades = useSyncExternalStore(subscribeStorage, readStoredGrades, () => null);
  const [draft, setDraft] = useState<GradeState | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const emptyState = useMemo(() => createEmptyGradeState(), []);
  const state = draft ?? storedGrades ?? emptyState;
  const calculation = useMemo(() => calculateGrades(state), [state]);
  const consentOpen = savedConsent !== "pending" && savedConsent !== "yes" && savedConsent !== "no";

  const setState = (next: GradeState | ((current: GradeState) => GradeState)) => {
    setDraft((currentDraft) => {
      const base = currentDraft ?? storedGrades ?? createEmptyGradeState();
      return typeof next === "function" ? next(base) : next;
    });
  };

  useEffect(() => {
    saveGrades(state);
  }, [state]);

  const copyBreakdown = async () => {
    await navigator.clipboard.writeText(buildBreakdownText(state, calculation));
    setStatus("Grade breakdown copied.");
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-primary">BUS 2000</p>
            <h1 className="text-2xl font-semibold tracking-tight">Grade Calculator</h1>
            <p className="text-sm text-muted-foreground">
              {COURSE_CONFIG.school} • {COURSE_CONFIG.term}
            </p>
            <p className="mt-2 max-w-2xl text-xs text-muted-foreground">{COURSE_CONFIG.disclaimer}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={() => setState(createSampleGradeState())}>
              Load Example Grades
            </Button>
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

      <div className="sticky top-0 z-20 border-b border-border bg-background/90 px-4 py-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Current grade</p>
            <p className="text-xl font-semibold">{formatPercent(calculation.current.overall)}</p>
          </div>
          <p className="text-sm text-muted-foreground">
            {calculation.current.letter ?? "—"} · {(calculation.current.completedWeight * 100).toFixed(0)}% graded
          </p>
        </div>
      </div>

      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
        <section className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={() => void copyBreakdown()}>
              <Copy />
              Copy breakdown
            </Button>
            <Button type="button" variant="outline" onClick={() => void exportSummaryPdf(state, calculation)}>
              <Download />
              Export PDF
            </Button>
            <Button type="button" variant="outline" onClick={() => exportGradesJson(state)}>
              Export JSON
            </Button>
            <Button type="button" variant="outline" onClick={() => importRef.current?.click()}>
              <Upload />
              Import JSON
            </Button>
            <Button type="button" variant="outline" onClick={() => setResetOpen(true)}>
              <RotateCcw />
              Reset
            </Button>
            <Button type="button" variant="ghost" onClick={() => setClearOpen(true)}>
              Clear saved data
            </Button>
            <input
              ref={importRef}
              type="file"
              accept="application/json"
              className="sr-only"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                try {
                  setState(await importGradesJson(file));
                  setStatus("Imported grade data.");
                } catch {
                  setStatus("That JSON file is not a valid BUS 2000 grade export.");
                }
                event.target.value = "";
              }}
            />
          </div>
          {status ? <p className="text-sm text-muted-foreground">{status}</p> : null}

          <Tabs defaultValue="upload">
            <TabsList className="grid h-auto w-full grid-cols-2">
              <TabsTrigger value="upload">Upload Grades</TabsTrigger>
              <TabsTrigger value="manual">Manual Entry</TabsTrigger>
            </TabsList>
            <TabsContent value="upload" className="mt-4 rounded-2xl border border-border bg-card p-4">
              <GradeUpload state={state} onApply={setState} />
            </TabsContent>
            <TabsContent value="manual" className="mt-4">
              <Accordion multiple defaultValue={["lecture", "recitation", "sam", "attendance"]}>
                <AccordionItem value="lecture" className="rounded-2xl border border-border bg-card px-4">
                  <AccordionTrigger>Section A — Lecture Exams</AccordionTrigger>
                  <AccordionContent>
                    <LectureForm
                      state={state}
                      onChange={setState}
                      droppedExamId={calculation.current.droppedExamId}
                    />
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="recitation" className="mt-3 rounded-2xl border border-border bg-card px-4">
                  <AccordionTrigger>Section B — Recitation</AccordionTrigger>
                  <AccordionContent>
                    <RecitationForm state={state} onChange={setState} />
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="sam" className="mt-3 rounded-2xl border border-border bg-card px-4">
                  <AccordionTrigger>Section C — SAM Excel</AccordionTrigger>
                  <AccordionContent>
                    <SamForm state={state} onChange={setState} />
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="attendance" className="mt-3 rounded-2xl border border-border bg-card px-4">
                  <AccordionTrigger>Section D — Attendance</AccordionTrigger>
                  <AccordionContent>
                    <AttendanceForm state={state} onChange={setState} />
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </TabsContent>
          </Tabs>

          <TargetCalculator state={state} />
          <ScenarioSimulator state={state} />
        </section>

        <aside className="hidden lg:block">
          <div className="sticky top-6">
            <GradeDashboard state={state} calculation={calculation} />
          </div>
        </aside>

        <div className="lg:hidden">
          <GradeDashboard state={state} calculation={calculation} />
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/95 p-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <span className="text-sm text-muted-foreground">Estimated overall</span>
          <span className="text-lg font-semibold">{formatPercent(calculation.current.overall)}</span>
        </div>
      </div>
      <div className="h-16 lg:hidden" />

      <AlertDialog
        open={consentOpen}
        onOpenChange={(open) => {
          if (!open) setConsent(false);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Save grades on this device?</AlertDialogTitle>
            <AlertDialogDescription>
              Grades stay in your browser. If you allow local saving, this calculator can restore your
              entries after a refresh. Nothing is sent to a server.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setConsent(false);
              }}
            >
              No thanks
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConsent(true);
                saveGrades(state);
              }}
            >
              Allow local save
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset all grades?</AlertDialogTitle>
            <AlertDialogDescription>
              This clears every entered score from the calculator. Saved local data is also removed if
              local saving is enabled.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const empty = createEmptyGradeState();
                setState(empty);
                saveGrades(empty);
                setStatus("All grades were reset.");
              }}
            >
              Reset grades
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={clearOpen} onOpenChange={setClearOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Clear saved data?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes locally saved grades and the save preference from this browser.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                clearSavedData();
                setStatus("Saved data was cleared.");
              }}
            >
              Clear saved data
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
