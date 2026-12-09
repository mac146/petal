"use client";

import ClientOnly from "@/components/ClientOnly";
import Link from "next/link";
import type { ReactNode } from "react";
import { BackIcon } from "@/components/Icons";
import { useProfile } from "@/lib/profile";
import { currentReport, REPORTS_KEY, status, type SavedReport } from "@/lib/reports";
import { MEALS, MEALS_KEY, FEEL_KEY, type DayMeals, type Eating } from "@/lib/meals";
import { dayKey, useStored } from "@/lib/store";
import type { DayLog } from "@/lib/logs";
import { addDays, canTrackCycle, CYCLE_SETTINGS_KEY, cycleInfo, painLevel, type CycleSettings } from "@/lib/cycle";


const STYLE: Record<string, string> = { veg: "Vegetarian", egg: "Vegetarian + egg", nonveg: "Non-vegetarian", jain: "Jain", vegan: "Vegan" };

function lastDays(n: number) {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - i);
    return dayKey(d);
  });
}

const range = (low: number | null, high: number | null) =>
  low !== null && high !== null ? `${low}–${high}` : high !== null ? `under ${high}` : low !== null ? `over ${low}` : "–";
const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

const fmtDate = (s: string) => new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="break-inside-avoid border-t border-line pt-4">
      <h2 className="text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-3">{title}</h2>
      <div className="mt-2 text-[14.5px] leading-relaxed">{children}</div>
    </section>
  );
}

/** One page a person can show or send their doctor. Facts only, in plain words, from what they logged. */
function SummaryPage() {
  const [profile] = useProfile();
  const [saved] = useStored<SavedReport[]>(REPORTS_KEY, []);
  const [logs] = useStored<Record<string, DayLog>>("petal.logs", {});
  const [meals] = useStored<Record<string, DayMeals>>(MEALS_KEY, {});
  const [feel] = useStored<Record<string, Eating>>(FEEL_KEY, {});
  const report = currentReport(saved);
  const outside = report.results.filter((r) => status(r) !== "In range");

  const days30 = lastDays(30);
  const logged = days30.filter((k) => logs[k]);
  const counts = new Map<string, number>();
  for (const k of logged) {
    const l = logs[k];
    for (const f of [...l.feel, ...(l.notes ?? [])]) counts.set(f, (counts.get(f) ?? 0) + 1);
    if (l.energy === "Tired") counts.set("Tired", (counts.get("Tired") ?? 0) + 1);
    if (l.sleep && l.sleep !== "Slept well") counts.set(`Sleep: ${l.sleep.toLowerCase()}`, (counts.get(`Sleep: ${l.sleep.toLowerCase()}`) ?? 0) + 1);
    if ((painLevel(l) ?? 0) >= 7) counts.set("Severe period pain (7+ of 10)", (counts.get("Severe period pain (7+ of 10)") ?? 0) + 1);
    if (l.flow === "Heavy") counts.set("Heavy flow", (counts.get("Heavy flow") ?? 0) + 1);
  }
  const symptoms = [...counts.entries()].filter(([k]) => !["Calm", "Happy"].includes(k)).sort((a, b) => b[1] - a[1]);

  const days14 = lastDays(14);
  const mealDays = days14.filter((k) => Object.keys(meals[k] ?? {}).length);
  const skipped = MEALS.map((m) => ({ label: m.label, n: days14.filter((k) => meals[k]?.[m.id]?.skipped).length })).filter((x) => x.n > 0);
  const hardDays = days14.filter((k) => feel[k] === "hard" || feel[k] === "less").length;

  const [cycleSetting] = useStored<boolean>("petal.cycle", profile.cycleTracking);
  const [cycleSettings] = useStored<CycleSettings>(CYCLE_SETTINGS_KEY, {});
  const today = dayKey();
  const cycle = canTrackCycle(profile) && cycleSetting ? cycleInfo(logs, today, cycleSettings) : null;
  const since90 = addDays(today, -90);
  const periodDays90 = Object.keys(logs).filter((k) => k >= since90 && k <= today && logs[k]?.period);
  const pains = periodDays90.map((k) => painLevel(logs[k])).filter((n): n is number => typeof n === "number");
  const topPain = pains.length ? Math.max(...pains) : undefined;
  const severeDays = pains.filter((n) => n >= 7).length;
  const heavyDays = periodDays90.filter((k) => logs[k]?.flow === "Heavy").length;
  const signCounts = new Map<string, number>();
  for (const k of Object.keys(logs)) if (k >= since90 && k <= today) for (const sgn of logs[k]?.cycleSigns ?? []) signCounts.set(sgn, (signCounts.get(sgn) ?? 0) + 1);
  const signsSeen = [...signCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);

  return (
    <div className="animate-rise space-y-5 pb-10 print:pb-0">
      <div className="flex items-center justify-between print:hidden">
        <Link href="/me" className="-ml-1 inline-flex min-h-11 items-center gap-1.5 text-[15px] text-ink-2">
          <BackIcon width={18} height={18} /> Me
        </Link>
        <button type="button" onClick={() => window.print()} className="min-h-11 rounded-full bg-ink px-5 text-[14.5px] font-medium text-paper">
          Save as PDF or print
        </button>
      </div>

      <header>
        <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-3">Health summary · {fmtDate(dayKey())}</p>
        <h1 className="mt-1 font-display text-[30px] leading-tight">{profile.name}{profile.age ? `, ${profile.age}` : ""}</h1>
        <p className="mt-1 text-[14px] text-ink-2">
          Made from what {profile.name} logged in Petal, a personal food and wellbeing diary. Not a medical record.
        </p>
      </header>

      <Block title="About">
        <p>Food style: {STYLE[profile.foodStyle]}</p>
        <p>Allergies: {profile.allergies.length ? profile.allergies.join(", ") : "None reported"}</p>
        {profile.concerns.length > 0 && <p>Would like help with: {profile.concerns.join(", ")}</p>}
      </Block>

      <Block title={report.sample ? "Latest report" : `Latest report · ${report.lab} · ${fmtDate(report.date)}`}>
        {report.sample ? (
          <p>No blood report added yet.</p>
        ) : outside.length === 0 ? (
          <p>All results were within the lab&apos;s range.</p>
        ) : (
          <table className="w-full text-left">
            <thead className="text-[12.5px] text-ink-3">
              <tr>
                <th className="py-1 font-medium">Test</th>
                <th className="py-1 font-medium">Result</th>
                <th className="py-1 font-medium">Lab range</th>
              </tr>
            </thead>
            <tbody>
              {outside.map((r) => (
                <tr key={r.test} className="border-t border-line">
                  <td className="py-1.5 pr-2">{r.test}</td>
                  <td className="py-1.5 pr-2">
                    {r.value} {r.unit} <span className="text-ink-3">({status(r).toLowerCase()})</span>
                  </td>
                  <td className="py-1.5">{range(r.low, r.high)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {!report.sample && <p className="mt-2 text-[13px] text-ink-3">
          {report.results.length - outside.length} other results were within range. Values as checked by {profile.name} against the paper report.
        </p>}
      </Block>

      <Block title="How they've felt · last 30 days">
        {logged.length === 0 ? (
          <p>Nothing logged yet.</p>
        ) : symptoms.length === 0 ? (
          <p>Logged on {days(logged.length)}, with nothing out of the ordinary.</p>
        ) : (
          <>
            <p>Logged on {days(logged.length)}.</p>
            <ul className="mt-1 list-disc pl-5">
              {symptoms.map(([k, n]) => (
                <li key={k}>
                  {k}: {days(n)}
                </li>
              ))}
            </ul>
          </>
        )}
      </Block>

      <Block title="Eating · last 14 days">
        {mealDays.length === 0 ? (
          <p>No meals logged yet.</p>
        ) : (
          <>
            <p>Meals logged on {mealDays.length} of 14 days.</p>
            {skipped.length > 0 && <p>Skipped: {skipped.map((s) => `${s.label.toLowerCase()} ${s.n}×`).join(", ")}.</p>}
            {hardDays > 0 && <p>Said eating was hard or less than usual on {days(hardDays)}.</p>}
          </>
        )}
      </Block>

      {cycle && cycle.lastStart && (
        <Block title="Periods · last 3 months">
          <p>Last period started: {fmtDate(cycle.lastStart)}</p>
          <p>
            Usual cycle:{" "}
            {cycle.range
              ? `${cycle.range[0]} to ${cycle.range[1]} days over the last ${cycle.cyclesUsed} cycles (median ${cycle.avgCycle})`
              : cycle.personal
                ? `about ${cycle.avgCycle} days (one cycle logged)`
                : "not enough periods logged yet"}{" "}
            · usual period: about {days(cycle.avgPeriod)}
          </p>
          {topPain !== undefined && (
            <p>
              Highest pain logged: {topPain} of 10{severeDays > 0 ? `, 7 or more on ${days(severeDays)}` : ""}
            </p>
          )}
          {heavyDays > 0 && <p>Heavy flow on {days(heavyDays)}.</p>}
          {signsSeen.length > 0 && <p>Also logged: {signsSeen.map(([k, n]) => `${k.toLowerCase()} (${days(n)})`).join(", ")}.</p>}
          <p className="mt-1 text-[13px] text-ink-3">Dates as logged by {profile.name}.</p>
        </Block>
      )}

      <Block title="Medicines">
        <p>{profile.medicines.length ? profile.medicines.map((m) => `${m.name} (${m.when})`).join(", ") : "None recorded in Petal."}</p>
      </Block>
    </div>
  );
}

export default function Page() {
  return (
    <ClientOnly>
      <SummaryPage />
    </ClientOnly>
  );
}
