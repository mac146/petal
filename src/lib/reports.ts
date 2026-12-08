import { latestReport, type LabResult } from "./data";

/** A report the person has checked and saved (kept on the phone in this prototype). */
export type SavedReport = {
  id: string;
  lab: string;
  date: string; // YYYY-MM-DD
  results: { test: string; value: number; unit: string; low: number | null; high: number | null; plain: string }[];
};

export const REPORTS_KEY = "petal.reports";

export function status(r: { value: number; low: number | null; high: number | null }) {
  if (r.low !== null && r.value < r.low) return "Below range" as const;
  if (r.high !== null && r.value > r.high) return "Above range" as const;
  return "In range" as const;
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Newest saved report with previous values from the one before it, or the sample report if none. */
export function currentReport(saved: SavedReport[]): { lab: string; date: string; results: LabResult[]; sample: boolean } {
  const sorted = [...saved].sort((a, b) => b.date.localeCompare(a.date));
  const [latest, before] = sorted;
  if (!latest) return { ...latestReport, sample: true };
  const month = before ? new Date(before.date).toLocaleDateString("en-IN", { month: "short" }) : "";
  return {
    lab: latest.lab,
    date: latest.date,
    sample: false,
    results: latest.results.map((r) => {
      const prev = before?.results.find((p) => norm(p.test) === norm(r.test) && p.unit === r.unit);
      return { ...r, previous: prev ? { value: prev.value, date: month } : undefined };
    }),
  };
}
