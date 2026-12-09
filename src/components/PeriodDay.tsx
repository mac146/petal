"use client";

import { Chip } from "@/components/ui";
import PainScale from "@/components/PainScale";
import { CYCLE_SIGNS, OVULATION_TEST, painLevel } from "@/lib/cycle";
import { FLOW, type DayLog } from "@/lib/logs";

/** Period yes/no, flow, pain and body signs for one day. Used on Log (today) and the calendar (any past day). */
export default function PeriodDay({ log, onChange, question = "Period today?" }: { log: DayLog; onChange: (patch: Partial<DayLog>) => void; question?: string }) {
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <p className="text-[16px] font-medium">{question}</p>
        <div className="flex gap-2">
          <Chip tone="petal" selected={log.period === true} onClick={() => onChange({ period: true })}>
            Yes
          </Chip>
          <Chip tone="petal" selected={log.period === false} onClick={() => onChange({ period: false, flow: undefined, pain: undefined, painLevel: undefined })}>
            No
          </Chip>
        </div>
      </div>
      {log.period && (
        <div className="animate-rise">
          <p className="mt-5 text-[14px] font-medium text-ink-2">Flow</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {[...FLOW, "Spotting"].map((v) => (
              <Chip key={v} tone="petal" selected={log.flow === v} onClick={() => onChange({ flow: log.flow === v ? undefined : v })}>
                {v}
              </Chip>
            ))}
          </div>
          <div className="mt-5">
            <PainScale value={painLevel(log)} onChange={(n) => onChange({ painLevel: n, pain: undefined })} />
          </div>
        </div>
            )}
      <p className="mt-5 text-[14px] font-medium text-ink-2">Anything else? (optional)</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {CYCLE_SIGNS.filter((v) => !(log.period && v === OVULATION_TEST)).map((v) => {
          const on = log.cycleSigns?.includes(v) ?? false;
          return (
            <Chip
              key={v}
              tone="petal"
              selected={on}
              onClick={() => onChange({ cycleSigns: on ? (log.cycleSigns ?? []).filter((x) => x !== v) : [...(log.cycleSigns ?? []), v] })}
            >
              {v}
            </Chip>
          );
        })}
      </div>
      {log.cycleSigns?.includes(OVULATION_TEST) && (
        <p className="mt-3 text-[13px] leading-relaxed text-ink-2">
          Thanks. Petal will expect ovulation around the next day and your period about two weeks after.
        </p>
      )}
    </div>
  );
}
