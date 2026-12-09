"use client";

import { useState } from "react";
import { BackIcon } from "@/components/Icons";
import { addDays } from "@/lib/cycle";
import type { DayLog } from "@/lib/logs";

type Props = {
  logs: Record<string, DayLog>;
  today: string;
  expected: Set<string>;
  ovulation: Set<string>;
  onPick: (day: string) => void;
};

const WEEK = ["M", "T", "W", "T", "F", "S", "S"];

/** A month at a time: logged period days, expected period days and the estimated ovulation day. */
export default function CycleCalendar({ logs, today, expected, ovulation, onPick }: Props) {
  const [month, setMonth] = useState(today.slice(0, 7)); // "YYYY-MM"
  const [y, m] = month.split("-").map(Number);
  const first = `${month}-01`;
  const daysIn = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7; // Monday first
  const title = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
  const shift = (n: number) => {
    const d = new Date(Date.UTC(y, m - 1 + n, 1));
    setMonth(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <button type="button" onClick={() => shift(-1)} aria-label="Previous month" className="grid h-11 w-11 place-items-center rounded-full text-ink-2">
          <BackIcon width={18} height={18} />
        </button>
        <p className="font-display text-[19px]">{title}</p>
        <button type="button" onClick={() => shift(1)} aria-label="Next month" className="grid h-11 w-11 place-items-center rounded-full text-ink-2">
          <BackIcon width={18} height={18} className="rotate-180" />
        </button>
      </div>
      <div className="mt-2 grid grid-cols-7 gap-1 text-center text-[11.5px] font-semibold text-ink-3">
        {WEEK.map((d, i) => (
          <span key={i}>{d}</span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {Array.from({ length: lead }, (_, i) => (
          <span key={`x${i}`} />
        ))}
        {Array.from({ length: daysIn }, (_, i) => {
          const key = addDays(first, i);
          const period = Boolean(logs[key]?.period);
          const future = key > today;
          const isExpected = !period && expected.has(key);
          const isOv = !period && ovulation.has(key);
          const label = [
            new Date(Date.UTC(y, m - 1, i + 1)).toLocaleDateString("en-IN", { day: "numeric", month: "long", timeZone: "UTC" }),
            period && "period",
            isExpected && "period expected",
            isOv && "estimated ovulation",
            key === today && "today",
          ]
            .filter(Boolean)
            .join(", ");
          return (
            <button
              key={key}
              type="button"
              disabled={future}
              onClick={() => onPick(key)}
              aria-label={label}
              className={`relative grid aspect-square min-h-10 place-items-center rounded-full text-[14px] transition active:scale-95 ${
                period
                  ? "bg-petal font-semibold text-white"
                  : isExpected
                    ? "border-2 border-dashed border-petal text-[#8f3f2b]"
                    : future
                      ? "text-ink-3"
                      : "text-ink hover:bg-paper-2"
              } ${key === today ? "ring-2 ring-ink ring-offset-2 ring-offset-card" : ""}`}
            >
              {i + 1}
              {isOv && <span className="absolute bottom-1 h-1.5 w-1.5 rounded-full bg-marigold" aria-hidden />}
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[12.5px] text-ink-2">
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full bg-petal" /> Period
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full border-2 border-dashed border-petal" /> Expected
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-marigold" /> Ovulation (estimate)
        </span>
      </div>
    </div>
  );
}
