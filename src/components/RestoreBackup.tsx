"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { notifyStored } from "@/lib/store";
import Sheet from "@/components/Sheet";
import { fmtWhen, parseBackup, restoreBackup, type Backup, type BackupSummary } from "@/lib/backup";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Pick a backup file, see what's in it, then replace this phone's data with it. */
export default function RestoreBackup({ label, className }: { label: string; className?: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [found, setFound] = useState<{ backup: Backup; summary: BackupSummary } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function pick(file: File) {
    setError(null);
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error("That file is too big to be a Petal backup.");
      setFound(parseBackup(await file.text()));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <>
      <input
        ref={input}
        type="file"
        accept="application/json,.json"
        className="hidden"
        aria-label="Backup file"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) pick(f);
        }}
      />
      <button type="button" onClick={() => input.current?.click()} className={className}>
        {label}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-[13.5px] text-[#a2412c]">
          {error}
        </p>
      )}
      {found && (
        <Sheet label="Restore backup" onClose={() => setFound(null)}>
          <h2 className="font-display text-[24px] leading-tight">Restore this backup?</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-2">
            Saved {fmtWhen(found.summary.savedAt)}
            {found.summary.name ? ` by ${found.summary.name}` : ""}. It has{" "}
            {plural(found.summary.mealDays, "day", "days")} of meals, {plural(found.summary.reports, "report", "reports")} and{" "}
            {plural(found.summary.logDays, "day", "days")} of logs.
          </p>
          <p className="mt-3 rounded-2xl bg-marigold-soft/60 px-4 py-3 text-[14px] leading-relaxed">
            Anything already on this phone will be replaced by the backup.
          </p>
          <button
            type="button"
            onClick={() => {
              restoreBackup(found.backup);
              notifyStored();
              setFound(null);
              router.replace("/");
            }}
            className="mt-6 min-h-12 w-full rounded-2xl bg-ink text-[15.5px] font-semibold text-paper"
          >
            Restore backup
          </button>
          <button type="button" onClick={() => setFound(null)} className="mt-2 min-h-12 w-full text-[15px] text-ink-2">
            Cancel
          </button>
        </Sheet>
      )}
    </>
  );
}
