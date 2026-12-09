"use client";

import { dayKey } from "./store";

/** Everything Petal keeps lives in localStorage under this prefix. */
const PREFIX = "petal.";
export const LAST_BACKUP_KEY = "petal.lastBackup";
/** The Petal code is never put in a backup file or the safe copy, and restoring keeps it. */
const SYNC_KEY = "petal.sync";

export type Backup = { app: "petal"; version: 1; savedAt: string; data: Record<string, unknown> };
export type BackupSummary = { savedAt: string; name: string; mealDays: number; reports: number; logDays: number };

export function makeBackup(): Backup {
  const data: Record<string, unknown> = {};
  for (const k of Object.keys(localStorage)) {
    if (!k.startsWith(PREFIX) || k === LAST_BACKUP_KEY || k === SYNC_KEY) continue;
    try {
      data[k] = JSON.parse(localStorage.getItem(k) ?? "null");
    } catch {
      // Skip anything that isn't JSON; Petal only writes JSON.
    }
  }
  return { app: "petal", version: 1, savedAt: new Date().toISOString(), data };
}

const count = (v: unknown) => (v && typeof v === "object" ? Object.keys(v).length : 0);

/** Read a backup file; throws a message a person can understand if it isn't one. */
export function parseBackup(text: string): { backup: Backup; summary: BackupSummary } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error("That file isn't a Petal backup.");
  }
  const b = raw as Partial<Backup>;
  if (!b || b.app !== "petal" || b.version !== 1 || !b.data || typeof b.data !== "object") {
    throw new Error("That file isn't a Petal backup.");
  }
  const data = Object.fromEntries(Object.entries(b.data).filter(([k]) => k.startsWith(PREFIX) && k !== SYNC_KEY));
  const profile = data["petal.profile"] as { name?: string } | undefined;
  const reports = data["petal.reports"];
  return {
    backup: { app: "petal", version: 1, savedAt: String(b.savedAt ?? ""), data },
    summary: {
      savedAt: String(b.savedAt ?? ""),
      name: profile?.name ?? "",
      mealDays: count(data["petal.meals"]),
      reports: Array.isArray(reports) ? reports.length : 0,
      logDays: count(data["petal.logs"]),
    },
  };
}

/** Replace everything on this phone with the backup. */
export function restoreBackup(backup: Backup) {
  for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIX) && k !== SYNC_KEY) localStorage.removeItem(k);
  for (const [k, v] of Object.entries(backup.data)) localStorage.setItem(k, JSON.stringify(v));
}

/** Share the backup (Android share sheet: Drive, WhatsApp, email) or download it. */
export async function saveBackup(): Promise<"shared" | "downloaded" | "cancelled"> {
  const backup = makeBackup();
  const name = `petal-backup-${dayKey()}.json`;
  const file = new File([JSON.stringify(backup)], name, { type: "application/json" });
  const done = () => localStorage.setItem(LAST_BACKUP_KEY, JSON.stringify(backup.savedAt));

  if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "Petal backup", text: "My Petal backup. Keep it somewhere safe." });
      done();
      return "shared";
    } catch (e) {
      if ((e as Error).name === "AbortError") return "cancelled";
      // Sharing failed for another reason: fall back to a download.
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  done();
  return "downloaded";
}

export const fmtWhen = (iso: string) =>
  iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" }) : "an unknown date";
