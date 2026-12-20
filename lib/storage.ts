import { STORAGE_KEYS } from "@/lib/course-config";
import { parseImportedGradeState } from "@/lib/validation";
import type { GradeState } from "@/types/grades";

function notifyStorage() {
  window.dispatchEvent(new Event("bus2000-storage"));
}

export function subscribeStorage(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener("bus2000-storage", onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener("bus2000-storage", onStoreChange);
  };
}

export function getConsentValue(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(STORAGE_KEYS.consent);
}

export function getSavedGradesRaw(): string | null {
  if (typeof window === "undefined" || !getConsent()) return null;
  return window.localStorage.getItem(STORAGE_KEYS.grades);
}

export function getConsent(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(STORAGE_KEYS.consent) === "yes";
}

export function setConsent(value: boolean) {
  window.localStorage.setItem(STORAGE_KEYS.consent, value ? "yes" : "no");
  notifyStorage();
}

export function saveGrades(state: GradeState) {
  if (!getConsent()) return;
  const serialized = JSON.stringify(state);
  if (window.localStorage.getItem(STORAGE_KEYS.grades) === serialized) return;
  window.localStorage.setItem(STORAGE_KEYS.grades, serialized);
  notifyStorage();
}

export function loadGrades(): GradeState | null {
  if (typeof window === "undefined" || !getConsent()) return null;
  const raw = window.localStorage.getItem(STORAGE_KEYS.grades);
  if (!raw) return null;
  try {
    return parseImportedGradeState(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function clearSavedData() {
  window.localStorage.removeItem(STORAGE_KEYS.grades);
  window.localStorage.removeItem(STORAGE_KEYS.consent);
  notifyStorage();
}

export function exportGradesJson(state: GradeState) {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "bus-2000-grades.json";
  link.click();
  URL.revokeObjectURL(url);
}

export async function importGradesJson(file: File): Promise<GradeState> {
  const text = await file.text();
  return parseImportedGradeState(JSON.parse(text));
}
