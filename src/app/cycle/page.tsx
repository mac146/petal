"use client";

import ClientOnly from "@/components/ClientOnly";
import Link from "next/link";
import { useState } from "react";
import CycleCalendar from "@/components/CycleCalendar";
import PeriodDay from "@/components/PeriodDay";
import Sheet from "@/components/Sheet";
import { Card, PageTitle, Toggle } from "@/components/ui";
import { ArrowIcon } from "@/components/Icons";
import {
  canTrackCycle,
  CYCLE_SETTINGS_KEY,
  fmtDay,
  fmtRange,
  cycleInfo,
  PHASE_COLOR,
  PHASES,
  predictions,
  type CycleInfo,
  type CycleSettings,
} from "@/lib/cycle";
import { cycleAdvice } from "@/lib/cycle-advice";
import { AdviceCheckIn, AdviceFoods, useAdviceMemory } from "@/components/AdviceParts";
import { LOGS_KEY, type DayLog } from "@/lib/logs";
import { eatenToday, MEALS_KEY, nextMealToLog, type DayMeals } from "@/lib/meals";
import { useProfile } from "@/lib/profile";
import { currentReport, REPORTS_KEY, reportFocus, type SavedReport } from "@/lib/reports";
import { dayKey, useStored } from "@/lib/store";

const fmt = fmtDay;
const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

function subline(info: CycleInfo) {
  if (!info.lastStart) return "Mark the first day of your last period on the calendar below, and Petal will do the rest.";
  const range = fmtRange(info.nextEarliest!, info.nextLatest!);
  switch (info.phase) {
    case "period":
      return `Day ${info.periodDay} of your period. Next one likely ${range}.`;
    case "late":
      return (info.daysLate ?? 0) > 45
        ? "It's been a while since your last logged period. Tap the day your latest one started."
        : `Your period is ${days(info.daysLate ?? 0)} later than your usual. It could come any day.`;
    case "due":
      return `Your period could start any day now, most likely around ${fmt(info.nextStart!)}.`;
    default:
      return `Next period likely ${range}, most likely around ${fmt(info.nextStart!)}.`;
  }
}

function basisText(info: CycleInfo) {
  if (info.basis === "history")
    return info.range
      ? `From your last ${info.cyclesUsed} cycles (${info.range[0]} to ${info.range[1]} days)`
      : "From your last cycle. Gets better with each period you log.";
  if (info.basis === "told") return "What you told Petal, until you log two periods";
  return "The most common length, until you log two periods";
}

function CyclePage() {
  const [profile] = useProfile();
  const [cycleOn] = useStored<boolean>("petal.cycle", profile.cycleTracking);
  const [logs, setLogs] = useStored<Record<string, DayLog>>(LOGS_KEY, {});
  const [settings, setSettings] = useStored<CycleSettings>(CYCLE_SETTINGS_KEY, {});
  const [meals] = useStored<Record<string, DayMeals>>(MEALS_KEY, {});
  const [reports] = useStored<SavedReport[]>(REPORTS_KEY, []);
  const [editing, setEditing] = useState<string | null>(null);
  const [editingCycle, setEditingCycle] = useState(false);
  const adviceMemory = useAdviceMemory();
  const now = new Date();
  const today = dayKey(now);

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

  const info = cycleInfo(logs, today, settings);
  const { likely, possible, fertile, ovulation } = predictions(info, today);
  const phase = info.phase;
  const text = phase ? PHASES[phase] : null;
  const todayMeals = meals[today] ?? {};
  const hm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const mine = currentReport(reports);
  const advice = cycleAdvice({
    info,
    logs,
    today,
    style: profile.foodStyle,
    focus: [...new Set([...(mine.sample ? [] : reportFocus(mine.results)), ...profile.focus])],
    eaten: eatenToday(todayMeals),
    nextMeal: nextMealToLog(profile.routine, hm, todayMeals),
    avoid: [...profile.dislikes, ...profile.allergies],
    memory: adviceMemory,
  });
  const onPeriodToday = Boolean(logs[today]?.period);
  const update = (day: string, patch: Partial<DayLog>) => setLogs({ ...logs, [day]: { ...logs[day], ...patch, feel: logs[day]?.feel ?? [] } });

  return (
    <div className="animate-rise space-y-4">
      <PageTitle eyebrow="Cycle" title={info.cycleDay && info.cycleDay <= 60 ? `Day ${info.cycleDay}` : "Your cycle"} sub={subline(info)} />

      <button
        type="button"
        onClick={() => {
          if (!onPeriodToday) update(today, { period: true });
          setEditing(today);
        }}
        className="min-h-13 w-full rounded-2xl bg-petal py-3.5 text-[16px] font-semibold text-white transition active:scale-[0.99]"
      >
        {onPeriodToday ? "Log today's flow, pain and signs" : "My period started today"}
      </button>
      {!onPeriodToday && (
        <button type="button" onClick={() => setEditing(today)} className="-mt-2 min-h-11 w-full text-[14.5px] font-medium text-ink-2">
          Log how my body feels today
        </button>
      )}

      {phase && text && advice && (
        <Card>
          <span className={`inline-block rounded-full px-3 py-1 text-[12.5px] font-semibold ${PHASE_COLOR[phase]}`}>{text.name}</span>
          <AdviceCheckIn today={today} memory={adviceMemory} className="mt-3" />
          <h2 className="mt-3 font-display text-[22px] leading-snug">{advice.title}</h2>
          {advice.because.length > 0 && (
            <p className="mt-1 text-[13.5px] text-ink-3">
              Because of: <span className="text-ink-2">{advice.because.join(" · ")}</span>
            </p>
          )}

          {advice.foods.length > 0 && (
            <>
              <p className="mt-5 text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-3">Food for you today</p>
              <AdviceFoods advice={advice} today={today} memory={adviceMemory} />
            </>
          )}

          {advice.care.length > 0 && (
            <>
              <p className="mt-5 text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-3">Take care</p>
              <ul className="mt-2 space-y-2 text-[14.5px] leading-relaxed text-ink-2">
                {advice.care.map((c) => (
                  <li key={c} className="flex gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-petal" aria-hidden />
                    {c}
                  </li>
                ))}
              </ul>
            </>
          )}

          {advice.headsUp && (
            <p className="mt-4 rounded-2xl bg-petal-soft/60 px-4 py-3 text-[13.5px] leading-relaxed">
              <span className="font-semibold">Your pattern: </span>
              {advice.headsUp}
            </p>
          )}

          {advice.doctor && (
            <p role="note" className="mt-4 rounded-2xl bg-marigold-soft/60 px-4 py-3 text-[13.5px] leading-relaxed">
              {advice.doctor}
            </p>
          )}

          {advice.ahead && (
            <div className="mt-5">
              <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-3">Coming up</p>
              <p className="mt-1 text-[14.5px] leading-relaxed text-ink-2">{advice.ahead}</p>
            </div>
          )}

          <div className="mt-5 border-t border-line pt-4">
            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-3">What many women feel now</p>
            <p className="mt-1 text-[14.5px] leading-relaxed text-ink-2">{text.feel}</p>
            {text.note && <p className="mt-2 text-[13px] leading-relaxed text-ink-3">{text.note}</p>}
          </div>
          {!logs[today] && (
            <p className="mt-4 text-[13px] text-ink-3">Log cramps, bloating or cravings today and these ideas will fit you better.</p>
          )}
        </Card>
      )}

      <Card>
        <CycleCalendar logs={logs} today={today} likely={likely} possible={possible} fertile={fertile} ovulation={ovulation} onPick={setEditing} />
        <p className="mt-3 text-[12.5px] leading-relaxed text-ink-3">Tap any day to mark your period or log how you felt.</p>
      </Card>

      <Card className="!py-2">
        <div className="flex items-center justify-between pt-3">
          <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-3">Your cycle</p>
          <button type="button" onClick={() => setEditingCycle(true)} className="min-h-11 px-2 text-[14.5px] font-medium text-marigold-deep">
            Edit
          </button>
        </div>
        <div className="divide-y divide-line text-[15px]">
          {info.lastStart && <Row label="Last period started" value={fmt(info.lastStart)} />}
          <Row label="Usual cycle" value={`${info.irregular ? "About " : ""}${info.avgCycle} days`} hint={basisText(info)} />
          <Row label="Usual period" value={days(info.avgPeriod)} />
          {info.nextEarliest && info.phase !== "late" && <Row label="Next period" value={fmtRange(info.nextEarliest, info.nextLatest!)} />}
          {info.fertileStart && info.phase !== "late" && (
            <Row
              label="Fertile window"
              value={fmtRange(info.fertileStart, info.fertileEnd!)}
              hint={info.ovulationConfirmed ? "From your positive ovulation test" : "An estimate. Not for birth control."}
            />
          )}
        </div>
        {info.irregular && (
          <p className="mb-3 rounded-2xl bg-paper-2 px-4 py-3 text-[13.5px] leading-relaxed text-ink-2">
            Your cycles vary, so Petal shows a wider range. That&apos;s common, especially with stress or PCOS. Logging an ovulation test makes
            the dates much sharper.
          </p>
        )}
      </Card>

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

      {editingCycle && <CycleSettingsSheet settings={settings} onSave={setSettings} onClose={() => setEditingCycle(false)} />}
    </div>
  );
}

function Row({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="py-3">
      <div className="flex min-h-8 items-center justify-between gap-3">
        <span>{label}</span>
        <span className="text-right text-ink-2">{value}</span>
      </div>
      {hint && <p className="mt-0.5 text-[12.5px] text-ink-3">{hint}</p>}
    </div>
  );
}

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[15px]">{label}</span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label={`Fewer days, ${label}`}
          disabled={value <= min}
          onClick={() => onChange(value - 1)}
          className="grid h-11 w-11 place-items-center rounded-full border border-line text-[20px] disabled:opacity-40"
        >
          −
        </button>
        <span aria-live="polite" className="w-16 text-center text-[16px] font-semibold">
          {value} days
        </span>
        <button
          type="button"
          aria-label={`More days, ${label}`}
          disabled={value >= max}
          onClick={() => onChange(value + 1)}
          className="grid h-11 w-11 place-items-center rounded-full border border-line text-[20px] disabled:opacity-40"
        >
          +
        </button>
      </div>
    </div>
  );
}

function CycleSettingsSheet({ settings, onSave, onClose }: { settings: CycleSettings; onSave: (s: CycleSettings) => void; onClose: () => void }) {
  const [cycle, setCycle] = useState(settings.usualCycle ?? 28);
  const [period, setPeriod] = useState(settings.usualPeriod ?? 5);
  const [irregular, setIrregular] = useState(Boolean(settings.irregular));
  return (
    <Sheet label="Your cycle" onClose={onClose}>
      <h2 className="font-display text-[24px] leading-tight">Your cycle</h2>
      <p className="mt-2 text-[14.5px] leading-relaxed text-ink-2">
        Count from the first day of one period to the day before the next. Anything from 21 to 35 days is common. Once you&apos;ve logged two
        periods, Petal uses your own dates.
      </p>
      <div className="mt-5 space-y-4">
        <Stepper label="Usual cycle" value={cycle} min={18} max={45} onChange={setCycle} />
        <Stepper label="Usual period" value={period} min={2} max={10} onChange={setPeriod} />
        <div className="flex items-center justify-between gap-3">
          <span className="text-[15px]">My cycles change a lot</span>
          <Toggle on={irregular} onChange={setIrregular} label="My cycles change a lot" />
        </div>
      </div>
      <button
        type="button"
        onClick={() => {
          onSave({ usualCycle: cycle, usualPeriod: period, irregular });
          onClose();
        }}
        className="mt-6 min-h-12 w-full rounded-2xl bg-ink text-[15.5px] font-semibold text-paper"
      >
        Save
      </button>
      <button
        type="button"
        onClick={() => {
          onSave({});
          onClose();
        }}
        className="mt-2 min-h-12 w-full text-[15px] text-ink-2"
      >
        I&apos;m not sure, use the usual 28 days
      </button>
    </Sheet>
  );
}

export default function Page() {
  return (
    <ClientOnly>
      <CyclePage />
    </ClientOnly>
  );
}
