"use client";

import ClientOnly from "@/components/ClientOnly";
import Link from "next/link";
import { useState } from "react";
import CycleCalendar from "@/components/CycleCalendar";
import PeriodDay from "@/components/PeriodDay";
import Sheet from "@/components/Sheet";
import { Card, PageTitle } from "@/components/ui";
import { ArrowIcon } from "@/components/Icons";
import { canTrackCycle, cycleInfo, PHASE_COLOR, PHASES, phaseFoods, predictions } from "@/lib/cycle";
import { LOGS_KEY, type DayLog } from "@/lib/logs";
import { useProfile } from "@/lib/profile";
import { dayKey, useStored } from "@/lib/store";

const fmt = (key: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long" }) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-IN", { ...opts, timeZone: "UTC" });
};

function CyclePage() {
  const [profile] = useProfile();
  const [cycleOn] = useStored<boolean>("petal.cycle", profile.cycleTracking);
  const [logs, setLogs] = useStored<Record<string, DayLog>>(LOGS_KEY, {});
  const [editing, setEditing] = useState<string | null>(null);
  const today = dayKey();

  if (!canTrackCycle(profile) || !cycleOn) {
    return (
      <div className="animate-rise space-y-4">
        <PageTitle eyebrow="Cycle" title="Cycle tracking is off" />
        <Card>
          <p className="text-[15px] leading-relaxed">
            {canTrackCycle(profile)
              ? "Turn on cycle tracking in Me to see your calendar, phases and period pain over time."
              : "Cycle tracking is for women. If that's you, choose Woman under Edit your details in Me, then turn on cycle tracking."}
          </p>
          <Link href="/me" className="mt-4 flex items-center gap-1 text-[15px] font-medium text-marigold-deep">
            Go to Me <ArrowIcon width={16} height={16} />
          </Link>
        </Card>
      </div>
    );
  }

  const info = cycleInfo(logs, today);
  const { period: expected, ovulation } = predictions(info);
  const phase = info.phase;
  const text = phase ? PHASES[phase] : null;
  const foods = phase ? phaseFoods(phase, profile.foodStyle) : [];
  const onPeriodToday = Boolean(logs[today]?.period);
  const update = (day: string, patch: Partial<DayLog>) => setLogs({ ...logs, [day]: { ...logs[day], ...patch, feel: logs[day]?.feel ?? [] } });

  const sub = !info.lastStart
    ? "Mark the first day of your last period on the calendar below, and Petal will do the rest."
    : phase === "late"
      ? `Your period is ${-(info.daysUntilNext ?? 0)} ${-(info.daysUntilNext ?? 0) === 1 ? "day" : "days"} later than your usual.`
      : phase === "period"
        ? `Next period expected around ${fmt(info.nextStart!)}.`
        : `Next period in about ${info.daysUntilNext} ${info.daysUntilNext === 1 ? "day" : "days"}, around ${fmt(info.nextStart!)}.`;

  return (
    <div className="animate-rise space-y-4">
      <PageTitle eyebrow="Cycle" title={info.cycleDay ? `Day ${info.cycleDay}` : "Your cycle"} sub={sub} />

      <button
        type="button"
        onClick={() => {
          if (!onPeriodToday) update(today, { period: true });
          setEditing(today);
        }}
        className="min-h-13 w-full rounded-2xl bg-petal py-3.5 text-[16px] font-semibold text-white transition active:scale-[0.99]"
      >
        {onPeriodToday ? "Log today's flow and pain" : "My period started today"}
      </button>

      {phase && text && (
        <Card>
          <span className={`inline-block rounded-full px-3 py-1 text-[12.5px] font-semibold ${PHASE_COLOR[phase]}`}>{text.name}</span>
          <p className="mt-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-3">What many women feel</p>
          <p className="mt-1 font-display text-[19px] leading-snug">{text.feel}</p>
          <ul className="mt-4 space-y-2 text-[14.5px] leading-relaxed text-ink-2">
            {text.care.map((c) => (
              <li key={c} className="flex gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-petal" aria-hidden />
                {c}
              </li>
            ))}
          </ul>
          {foods.length > 0 && (
            <>
              <p className="mt-5 text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-3">Food that can help</p>
              <ul className="mt-2 space-y-2 text-[14.5px] leading-relaxed text-ink-2">
                {foods.map((f) => (
                  <li key={f} className="flex gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-leaf" aria-hidden />
                    {f}
                  </li>
                ))}
              </ul>
            </>
          )}
          {text.note && <p className="mt-4 rounded-2xl bg-paper-2 px-4 py-3 text-[13.5px] leading-relaxed text-ink-2">{text.note}</p>}
        </Card>
      )}

      <Card>
        <CycleCalendar logs={logs} today={today} expected={expected} ovulation={ovulation} onPick={setEditing} />
        <p className="mt-3 text-[12.5px] leading-relaxed text-ink-3">Tap any day to mark your period or change it.</p>
      </Card>

      {info.lastStart && (
        <Card className="!py-2">
          <div className="divide-y divide-line text-[15px]">
            <div className="flex min-h-14 items-center justify-between">
              <span>Last period started</span>
              <span className="text-ink-2">{fmt(info.lastStart)}</span>
            </div>
            <div className="flex min-h-14 items-center justify-between">
              <span>Usual cycle</span>
              <span className="text-ink-2">{info.personal ? `${info.avgCycle} days` : "28 days (until you log two periods)"}</span>
            </div>
            <div className="flex min-h-14 items-center justify-between">
              <span>Usual period</span>
              <span className="text-ink-2">{info.avgPeriod} days</span>
            </div>
          </div>
          {info.personal && (info.avgCycle < 21 || info.avgCycle > 35) && (
            <p className="mb-3 rounded-2xl bg-marigold-soft/60 px-4 py-3 text-[13.5px] leading-relaxed">
              Your cycles are {info.avgCycle < 21 ? "shorter" : "longer"} than most (21 to 35 days). It&apos;s worth mentioning to a
              doctor; your summary page has your dates.
            </p>
          )}
        </Card>
      )}

      <p className="px-1 text-[12.5px] leading-relaxed text-ink-3">
        Dates are estimates from what you log. Every body is different, and Petal can&apos;t be used for birth control.
      </p>

      {editing && (
        <Sheet label="Edit this day" onClose={() => setEditing(null)}>
          <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-3">{fmt(editing, { weekday: "long", day: "numeric", month: "long" })}</p>
          <div className="mt-3">
            <PeriodDay
              log={logs[editing] ?? { feel: [] }}
              onChange={(patch) => update(editing, patch)}
              question={editing === today ? "Period today?" : "Period this day?"}
            />
          </div>
          <button type="button" onClick={() => setEditing(null)} className="mt-6 min-h-12 w-full rounded-2xl bg-ink text-[15.5px] font-semibold text-paper">
            Done
          </button>
        </Sheet>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <ClientOnly>
      <CyclePage />
    </ClientOnly>
  );
}
