"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import ClientOnly from "@/components/ClientOnly";
import RangeBar from "@/components/RangeBar";
import { Card, Eyebrow, PageTitle } from "@/components/ui";
import { ArrowIcon, CheckIcon, UploadIcon } from "@/components/Icons";
import type { LabResult } from "@/lib/data";
import { currentReport, REPORTS_KEY, status, type SavedReport } from "@/lib/reports";
import { dayKey, useStored } from "@/lib/store";

type DraftRow = {
  test: string;
  value: string;
  unit: string;
  low: string;
  high: string;
  plain: string;
  unclear: boolean;
};
type Draft = { lab: string; date: string; rows: DraftRow[] };

function rangeText(r: LabResult) {
  if (r.low !== null && r.high !== null) return `${r.low}–${r.high}`;
  if (r.high !== null) return `under ${r.high}`;
  if (r.low !== null) return `over ${r.low}`;
  return "not printed";
}

const toNum = (s: string) => (s.trim() === "" ? null : Number(s));
const isNum = (s: string) => s.trim() !== "" && Number.isFinite(Number(s));
const optNum = (s: string) => s.trim() === "" || Number.isFinite(Number(s));

function ReportsPage() {
  const [saved, setSaved] = useStored<SavedReport[]>(REPORTS_KEY, []);
  const [consent, setConsent] = useStored<boolean>("petal.aiConsent", false);
  const [askConsent, setAskConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const { lab, date, results, sample } = currentReport(saved);
  const outside = results.filter((r) => status(r) !== "In range");
  const inside = results.filter((r) => status(r) === "In range");
  const when = date ? new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : "";

  function startUpload() {
    setError(null);
    setJustSaved(false);
    if (!consent) {
      setAskConsent(true);
      return;
    }
    input.current?.click();
  }

  async function read(picked: File) {
    setBusy(true);
    setError(null);
    try {
      const file = await fitForUpload(picked);
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/report", { method: "POST", body, signal: AbortSignal.timeout(120_000) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Petal couldn't read that file.");
      setDraft({
        lab: data.lab || "",
        date: /^\d{4}-\d{2}-\d{2}$/.test(data.date) ? data.date : dayKey(),
        rows: data.results.map((r: { test: string; value: number | null; unit: string; low: number | null; high: number | null; plain: string; unclear: boolean }) => ({
          test: r.test,
          value: r.value === null ? "" : String(r.value),
          unit: r.unit,
          low: r.low === null ? "" : String(r.low),
          high: r.high === null ? "" : String(r.high),
          plain: r.plain,
          unclear: r.unclear,
        })),
      });
    } catch (e) {
      setError(e instanceof Error && e.name !== "TimeoutError" ? e.message : "That took too long. Please try again.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  function saveDraft() {
    if (!draft) return;
    const report: SavedReport = {
      id: `${Date.now()}`,
      lab: draft.lab.trim() || "Lab report",
      date: draft.date,
      results: draft.rows.map((r) => ({
        test: r.test.trim(),
        value: Number(r.value),
        unit: r.unit.trim(),
        low: toNum(r.low),
        high: toNum(r.high),
        plain: r.plain,
      })),
    };
    setSaved([...saved, report]);
    setDraft(null);
    setJustSaved(true);
  }

  const draftValid =
    draft !== null &&
    draft.rows.length > 0 &&
    /^\d{4}-\d{2}-\d{2}$/.test(draft.date) &&
    draft.rows.every((r) => r.test.trim() && isNum(r.value) && optNum(r.low) && optNum(r.high));

  const updateRow = (i: number, patch: Partial<DraftRow>) =>
    setDraft((d) => (d ? { ...d, rows: d.rows.map((r, j) => (j === i ? { ...r, ...patch, unclear: false } : r)) } : d));

  return (
    <div className="animate-rise">
      <PageTitle eyebrow="Reports" title="Your results" sub="Shown against your lab's own ranges. Petal explains words, not diagnoses." />

      <input
        ref={input}
        type="file"
        accept="application/pdf,image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) read(f);
        }}
      />

      <button
        type="button"
        onClick={startUpload}
        disabled={busy}
        className="flex w-full items-center gap-4 rounded-card border-2 border-dashed border-line bg-card/60 p-4 text-left transition hover:border-marigold disabled:opacity-80"
      >
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-marigold-soft text-marigold-deep">
          {busy ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-marigold-deep border-t-transparent" /> : <UploadIcon width={22} height={22} />}
        </span>
        <span>
          <span className="block text-[16px] font-medium">{busy ? "Reading your report…" : "Add a report"}</span>
          <span className="block text-[13.5px] text-ink-2">
            {busy ? "This can take up to a minute." : "PDF or a photo. You check every value before it's saved."}
          </span>
        </span>
      </button>

      {error && <p className="mt-3 rounded-2xl bg-petal-soft px-4 py-3 text-[14px] text-ink">{error}</p>}
      {justSaved && (
        <p className="mt-3 flex items-center gap-2 rounded-2xl bg-leaf-soft px-4 py-3 text-[14px] text-leaf">
          <CheckIcon width={16} height={16} /> Report saved. Your results below are up to date.
        </p>
      )}

      <div className="mb-3 mt-7 flex items-baseline justify-between gap-3">
        <Eyebrow>{sample ? "Sample report" : lab}</Eyebrow>
        <span className="shrink-0 text-[12.5px] text-ink-3">{when}</span>
      </div>

      {outside.length > 0 && (
        <p className="mb-3 rounded-2xl bg-marigold-soft/60 px-4 py-3 text-[14px] leading-relaxed text-ink">
          {outside.length === 1 ? "1 result is" : `${outside.length} results are`} outside the lab&apos;s range. Worth showing a doctor; your summary page is ready when you are.
        </p>
      )}

      <Card className="!p-0">
        <ul className="divide-y divide-line">
          {[...outside, ...inside].map((r) => {
            const s = status(r);
            const good = s === "In range";
            return (
              <li key={r.test} className="px-5 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[16px] font-medium">{r.test}</p>
                    <p className="text-[13px] leading-snug text-ink-3">{r.plain}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-display text-[22px] leading-none">
                      {r.value}
                      <span className="ml-1 font-sans text-[12px] text-ink-3">{r.unit}</span>
                    </p>
                    <p className={`mt-1 text-[12px] font-semibold ${good ? "text-leaf" : "text-marigold-deep"}`}>{s}</p>
                  </div>
                </div>
                {(r.low !== null || r.high !== null) && (
                  <div className="mt-3">
                    <RangeBar value={r.value} low={r.low} high={r.high} />
                  </div>
                )}
                <div className="mt-1 flex justify-between text-[12px] text-ink-3">
                  <span>Lab range {rangeText(r)}</span>
                  {r.previous && (
                    <span>
                      {r.previous.date}: {r.previous.value}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </Card>

      {saved.length > 0 && (
        <div className="mt-6">
          <Eyebrow>Saved reports</Eyebrow>
          <ul className="mt-2 divide-y divide-line rounded-card border border-line bg-card">
            {[...saved]
              .sort((a, b) => b.date.localeCompare(a.date))
              .map((rep) => (
                <li key={rep.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <span className="min-w-0">
                    <span className="block truncate text-[15px]">{rep.lab}</span>
                    <span className="text-[12.5px] text-ink-3">
                      {new Date(rep.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} · {rep.results.length} tests
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSaved(saved.filter((x) => x.id !== rep.id))}
                    className="min-h-11 shrink-0 px-2 text-[13.5px] text-[#a2412c]"
                  >
                    Remove
                  </button>
                </li>
              ))}
          </ul>
        </div>
      )}

      <Link
        href="/me#summary"
        className="mt-4 flex min-h-14 items-center justify-between rounded-card bg-ink px-5 text-[15.5px] font-medium text-paper"
      >
        Prepare a summary for your doctor <ArrowIcon width={18} height={18} />
      </Link>

      {/* One-time consent before the first upload */}
      {askConsent && (
        <Sheet onClose={() => setAskConsent(false)} label="Before Petal reads your report">
          <h2 className="font-display text-[24px] leading-tight">Before Petal reads your report</h2>
          <ul className="mt-4 space-y-3 text-[14.5px] leading-relaxed text-ink-2">
            <li>Your file is sent to Google&apos;s Gemini AI to read the results. Nothing else about you is sent.</li>
            <li>
              Petal is using a <b className="text-ink">free test key</b> right now. On the free tier Google may use what&apos;s sent to improve its
              products. Use a sample report until Petal moves to a paid key.
            </li>
            <li>You check every value before anything is saved. Saved reports stay on this phone.</li>
          </ul>
          <button
            type="button"
            onClick={() => {
              setConsent(true);
              setAskConsent(false);
              input.current?.click();
            }}
            className="mt-6 min-h-12 w-full rounded-2xl bg-ink text-[15.5px] font-semibold text-paper"
          >
            I understand, choose a file
          </button>
          <button type="button" onClick={() => setAskConsent(false)} className="mt-2 min-h-12 w-full text-[15px] text-ink-2">
            Not now
          </button>
        </Sheet>
      )}

      {/* Review what was read */}
      {draft && (
        <Sheet onClose={() => setDraft(null)} label="Check what Petal read" tall>
          <h2 className="font-display text-[24px] leading-tight">Check what Petal read</h2>
          <p className="mt-1 text-[14px] text-ink-2">Compare with your report. Fix anything that looks off; highlighted rows need a careful look.</p>

          <div className="mt-4 grid grid-cols-[minmax(0,1fr)_9.5rem] gap-2">
            <Field label="Lab" value={draft.lab} onChange={(v) => setDraft({ ...draft, lab: v })} />
            <Field label="Date" type="date" value={draft.date} onChange={(v) => setDraft({ ...draft, date: v })} />
          </div>

          <ul className="mt-4 space-y-2.5">
            {draft.rows.map((r, i) => (
              <li
                key={i}
                className={`rounded-2xl border p-3 ${r.unclear || !isNum(r.value) ? "border-marigold bg-marigold-soft/40" : "border-line bg-card"}`}
              >
                <div className="flex items-center gap-2">
                  <input
                    aria-label="Test name"
                    value={r.test}
                    onChange={(e) => updateRow(i, { test: e.target.value })}
                    className="min-h-10 min-w-0 flex-1 rounded-lg bg-transparent px-1 text-[15.5px] font-medium outline-none focus:bg-paper"
                  />
                  <button
                    type="button"
                    aria-label={`Remove ${r.test}`}
                    onClick={() => setDraft({ ...draft, rows: draft.rows.filter((_, j) => j !== i) })}
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[18px] text-ink-3 hover:bg-paper-2"
                  >
                    ×
                  </button>
                </div>
                <div className="mt-1 grid grid-cols-4 gap-1.5">
                  <Field label="Value" mode="decimal" value={r.value} onChange={(v) => updateRow(i, { value: v })} />
                  <Field label="Unit" value={r.unit} onChange={(v) => updateRow(i, { unit: v })} />
                  <Field label="Low" mode="decimal" value={r.low} onChange={(v) => updateRow(i, { low: v })} />
                  <Field label="High" mode="decimal" value={r.high} onChange={(v) => updateRow(i, { high: v })} />
                </div>
                {(r.unclear || !isNum(r.value)) && <p className="mt-1.5 text-[12.5px] text-marigold-deep">Please check this one against your report.</p>}
              </li>
            ))}
          </ul>

          <div className="sticky bottom-0 -mx-5 mt-4 bg-paper px-5 pb-[max(env(safe-area-inset-bottom),16px)] pt-3">
            <button
              type="button"
              onClick={saveDraft}
              disabled={!draftValid}
              className="min-h-12 w-full rounded-2xl bg-ink text-[15.5px] font-semibold text-paper disabled:bg-line disabled:text-ink-3"
            >
              Looks right, save {draft.rows.length} results
            </button>
            <button type="button" onClick={() => setDraft(null)} className="mt-1 min-h-11 w-full text-[15px] text-ink-2">
              Cancel
            </button>
          </div>
        </Sheet>
      )}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  mode,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  mode?: "decimal";
}) {
  return (
    <label className="block">
      <span className="block px-1 text-[11px] font-medium uppercase tracking-wide text-ink-3">{label}</span>
      <input
        type={type}
        inputMode={mode}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-0.5 min-h-10 w-full rounded-lg border border-line bg-paper px-2 text-[16px] outline-none focus:border-marigold"
      />
    </label>
  );
}

/** Bottom sheet, rendered into <body> so page animations (transforms) can't trap its fixed position. */
function Sheet({ children, onClose, label, tall }: { children: React.ReactNode; onClose: () => void; label: string; tall?: boolean }) {
  return createPortal(
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-ink/40 backdrop-blur-[2px]" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onClick={(e) => e.stopPropagation()}
        className={`animate-rise w-full max-w-[440px] overflow-y-auto rounded-t-[28px] bg-paper px-5 pt-6 ${tall ? "h-[92dvh]" : "max-h-[92dvh] pb-[max(env(safe-area-inset-bottom),20px)]"}`}
      >
        <div className="mx-auto -mt-2 mb-4 h-1.5 w-10 rounded-full bg-line" />
        {children}
      </div>
    </div>,
    document.body,
  );
}

export default function Page() {
  return (
    <ClientOnly>
      <ReportsPage />
    </ClientOnly>
  );
}

/** Servers like Vercel accept about 4.5 MB per request. Phone photos are shrunk here; PDFs must already fit. */
const UPLOAD_LIMIT = 4 * 1024 * 1024;
async function fitForUpload(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) {
    if (file.size > UPLOAD_LIMIT) throw new Error("That PDF is over 4 MB. Try a photo of each page instead.");
    return file;
  }
  if (file.size <= UPLOAD_LIMIT / 2) return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  for (const quality of [0.85, 0.7, 0.55]) {
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", quality));
    if (blob && blob.size <= UPLOAD_LIMIT) return new File([blob], "report.jpg", { type: "image/jpeg" });
  }
  throw new Error("That photo is too large to send. Try a closer, simpler photo.");
}
