"use client";

import ClientOnly from "@/components/ClientOnly";
import { Card, Chip, Eyebrow, PageTitle } from "@/components/ui";
import { useProfile } from "@/lib/profile";
import { dayKey, useStored } from "@/lib/store";
import { ENERGY, FEEL, FLOW, LOGS_KEY, PAIN, SLEEP, type DayLog } from "@/lib/logs";

function LogPage() {
  const [logs, setLogs] = useStored<Record<string, DayLog>>(LOGS_KEY, {});
  const [profile] = useProfile();
  const [cycleOn] = useStored<boolean>("petal.cycle", profile.cycleTracking);
  const today = dayKey();
  const saved = logs[today];
  const log: DayLog = saved ?? { feel: [] };

  // Every tap saves straight away; there is no Save button to forget.
  const set = (patch: Partial<DayLog>) => setLogs({ ...logs, [today]: { ...log, ...patch } });
  const pick = (k: "energy" | "sleep" | "flow" | "pain", v: string) => set({ [k]: log[k] === v ? undefined : v });
  const toggleFeel = (v: string) =>
    set({ feel: log.feel.includes(v) ? log.feel.filter((x) => x !== v) : [...log.feel, v] });

  // Last 28 days strip for cycle tracking
  const days = Array.from({ length: 28 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (27 - i));
    return { key: dayKey(d), n: d.getDate() };
  });

  const dizzyDays = Object.entries(logs).filter(([k, l]) => l.feel.includes("Dizzy") && daysAgo(k) < 7).length;


  return (
    <div className="animate-rise space-y-4">
      <PageTitle eyebrow="Log" title="How are you feeling?" sub="A few taps. It helps you and your doctor see patterns." />

      <Card>
        <Eyebrow>Energy</Eyebrow>
        <div className="mt-3 flex flex-wrap gap-2">
          {ENERGY.map((v) => (
            <Chip key={v} selected={log.energy === v} onClick={() => pick("energy", v)}>
              {v}
            </Chip>
          ))}
        </div>

        <div className="mt-6">
          <Eyebrow>Anything else today?</Eyebrow>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {FEEL.filter((f) => f !== "Cramps" || cycleOn).map((v) => (
            <Chip key={v} tone="leaf" selected={log.feel.includes(v)} onClick={() => toggleFeel(v)}>
              {v}
            </Chip>
          ))}
        </div>
        {log.notes && log.notes.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {log.notes.map((n) => (
              <Chip key={n} tone="leaf" selected onClick={() => set({ notes: log.notes!.filter((x) => x !== n) })}>
                {n} ×
              </Chip>
            ))}
          </div>
        )}

        <div className="mt-6">
          <Eyebrow>Last night</Eyebrow>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {SLEEP.map((v) => (
            <Chip key={v} selected={log.sleep === v} onClick={() => pick("sleep", v)}>
              {v}
            </Chip>
          ))}
        </div>
      </Card>

      {cycleOn && (
        <Card>
          <Eyebrow>Cycle</Eyebrow>
          <div className="mt-3 flex items-center justify-between">
            <p className="text-[16px] font-medium">Period today?</p>
            <div className="flex gap-2">
              <Chip tone="petal" selected={log.period === true} onClick={() => set({ period: true })}>
                Yes
              </Chip>
              <Chip tone="petal" selected={log.period === false} onClick={() => set({ period: false, flow: undefined, pain: undefined })}>
                No
              </Chip>
            </div>
          </div>
          {log.period && (
            <div className="animate-rise">
              <p className="mt-5 text-[14px] font-medium text-ink-2">Flow</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {FLOW.map((v) => (
                  <Chip key={v} tone="petal" selected={log.flow === v} onClick={() => pick("flow", v)}>
                    {v}
                  </Chip>
                ))}
              </div>
              <p className="mt-4 text-[14px] font-medium text-ink-2">Pain</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {PAIN.map((v) => (
                  <Chip key={v} tone="petal" selected={log.pain === v} onClick={() => pick("pain", v)}>
                    {v}
                  </Chip>
                ))}
              </div>
            </div>
          )}
          <div className="mt-5 grid grid-cols-14 gap-1" aria-label="Last 28 days">
            {days.map((d) => {
              const l = d.key === today ? log : logs[d.key];
              return (
                <span
                  key={d.key}
                  title={d.key}
                  className={`grid aspect-square place-items-center rounded-full text-[9.5px] ${
                    l?.period ? "bg-petal text-white" : d.key === today ? "ring-1 ring-marigold text-ink" : "bg-paper-2 text-ink-3"
                  }`}
                >
                  {d.n}
                </span>
              );
            })}
          </div>
        </Card>
      )}

      {dizzyDays >= 2 && (
        <p className="rounded-2xl bg-marigold-soft/60 px-4 py-3 text-[14px] leading-relaxed">
          You&apos;ve felt dizzy a few times this week. It&apos;s worth mentioning to a doctor; your summary page can help.
        </p>
      )}

      <p className="text-center text-[13px] text-ink-3">
        {saved ? "Saved for today. Tap again to change." : "Each tap is saved straight away."}
      </p>
    </div>
  );
}

function daysAgo(key: string) {
  return (Date.now() - new Date(key).getTime()) / 86_400_000;
}

export default function Page() {
  return (
    <ClientOnly>
      <LogPage />
    </ClientOnly>
  );
}
