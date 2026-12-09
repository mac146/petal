"use client";

import { painWord } from "@/lib/cycle";

/** Warmer colours as the number rises: easy to read at a glance. */
const shade = (n: number) =>
  n === 0 ? "bg-leaf-soft text-leaf" : n <= 3 ? "bg-marigold-soft text-marigold-deep" : n <= 6 ? "bg-[#f3d3c4] text-[#8f3f2b]" : "bg-petal text-white";

/** Period pain from 0 (none) to 10 (worst), one tap. */
export default function PainScale({ value, onChange }: { value?: number; onChange: (n: number | undefined) => void }) {
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <p className="text-[14px] font-medium text-ink-2">Pain</p>
        <p className="text-[13.5px] text-ink-2" aria-live="polite">
          {value === undefined ? "Tap a number" : `${value} · ${painWord(value)}`}
        </p>
      </div>
      <div className="mt-2 grid grid-cols-11 gap-1" role="radiogroup" aria-label="Pain from 0 to 10">
        {Array.from({ length: 11 }, (_, n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n}, ${painWord(n)}`}
            onClick={() => onChange(value === n ? undefined : n)}
            className={`min-h-11 rounded-xl text-[14px] font-semibold transition active:scale-95 ${
              value === n ? `${shade(n)} ring-2 ring-ink ring-offset-1 ring-offset-card` : value !== undefined && n < value ? shade(n) : "bg-paper-2 text-ink-2"
            }`}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[11.5px] text-ink-3">
        <span>None</span>
        <span>Worst</span>
      </div>
      {value !== undefined && value >= 8 && (
        <p className="mt-3 rounded-2xl bg-petal-soft px-4 py-3 text-[13.5px] leading-relaxed text-[#8f3f2b]">
          That&apos;s a lot of pain. If your periods often hurt this much, please see a gynaecologist. Strong period pain isn&apos;t
          something you just have to live with.
        </p>
      )}
    </div>
  );
}
