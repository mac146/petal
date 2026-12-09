"use client";

import { Chip } from "@/components/ui";
import PainScale from "@/components/PainScale";
import { painLevel } from "@/lib/cycle";
import { FLOW, type DayLog } from "@/lib/logs";

/** Period yes/no, flow and pain for one day. Used on Log (today) and the calendar (any past day). */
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
    </div>
  );
}
