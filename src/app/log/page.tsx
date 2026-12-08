"use client";

import ClientOnly from "@/components/ClientOnly";
import { useState } from "react";
import { Card, Chip, Eyebrow, PageTitle } from "@/components/ui";
import { profile } from "@/lib/data";
import { dayKey, useStored } from "@/lib/store";

type DayLog = {
  energy?: string;
  feel: string[];
  sleep?: string;
  period?: boolean;
  flow?: string;
  pain?: string;
};

const ENERGY = ["Good", "Okay", "Tired"];
const FEEL = ["Calm", "Happy", "Low", "Anxious", "Irritable", "Dizzy", "Headache", "Cramps"];
const SLEEP = ["Slept well", "Restless", "Poor"];
const FLOW = ["Light", "Medium", "Heavy"];
const PAIN = ["None", "Mild", "Strong"];

function LogPage() {
  const [logs, setLogs] = useStored<Record<string, DayLog>>("petal.logs", {});
  const [cycleOn] = useStored<boolean>("petal.cycle", profile.cycleTracking);
  const today = dayKey();
  const saved = logs[today];
  const [draft, setDraft] = useState<DayLog | null>(null);
  const log: DayLog = draft ?? saved ?? { feel: [] };

  const set = (patch: Partial<DayLog>) => setDraft({ ...log, ...patch });
  const pick = (k: "energy" | "sleep" | "flow" | "pain", v: string) => set({ [k]: log[k] === v ? undefined : v });
  const toggleFeel = (v: string) =>
    set({ feel: log.feel.includes(v) ? log.feel.filter((x) => x !== v) : [...log.feel, v] });

  function save() {
    setLogs({ ...logs, [today]: log });
    setDraft(null);
  }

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

      <button
        type="button"
        onClick={save}
        disabled={!draft}
        className="min-h-12 w-full rounded-2xl bg-ink text-[15.5px] font-semibold text-paper transition active:scale-[0.99] disabled:bg-line disabled:text-ink-3"
      >
        {saved && !draft ? "Saved for today" : "Save"}
      </button>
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
