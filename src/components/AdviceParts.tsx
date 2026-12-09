"use client";

import { useEffect } from "react";
import { CheckIcon } from "@/components/Icons";
import { ADVICE_KEY, answerTried, hideIdea, pendingQuestion, saveShown, showHiddenAgain, tryIdea, untryIdea, type AdviceMemory } from "@/lib/advice-memory";
import { addDays } from "@/lib/cycle";
import { mealWord, type Advice } from "@/lib/cycle-advice";
import { useStored } from "@/lib/store";

export function useAdviceMemory() {
  return useStored<AdviceMemory>(ADVICE_KEY, {})[0];
}

/** Food ideas with "I'll have this" and "Not for me", so Petal learns what fits her. */
export function AdviceFoods({ advice, today, memory }: { advice: Advice; today: string; memory: AdviceMemory }) {
  const ids = advice.foods.map((f) => f.id).join();
  useEffect(() => {
    if ((memory.shown?.[today] ?? []).join() !== ids) saveShown(today, ids ? ids.split(",") : []);
  }, [ids, today, memory.shown]);

  const picked = new Set((memory.tried ?? []).filter((t) => t.day === today).map((t) => t.id));
  const hiddenCount = memory.hidden?.length ?? 0;

  return (
    <>
      <ul className="mt-2 space-y-3">
        {advice.foods.map((f) => {
          const on = picked.has(f.id);
          return (
            <li key={f.id} className="text-[15px] leading-snug">
              <div className="flex gap-3">
                <span className="mt-0.5 w-[92px] shrink-0 text-[12.5px] font-medium uppercase tracking-wide text-leaf">{mealWord(f.meal)}</span>
                <span className="min-w-0 flex-1">
                  {f.text}
                  {f.helped && <span className="ml-1.5 whitespace-nowrap rounded-full bg-leaf/10 px-2 py-0.5 text-[11.5px] font-medium text-leaf">Helped you before</span>}
                </span>
              </div>
              <div className="ml-[104px] mt-1.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => (on ? untryIdea(today, f.id) : tryIdea(today, f.id, f.text, advice.reasons))}
                  className={`flex min-h-9 items-center gap-1 rounded-full border px-3 text-[13px] font-medium transition ${
                    on ? "border-transparent bg-leaf text-white" : "border-line text-ink-2"
                  }`}
                >
                  {on && <CheckIcon width={14} height={14} />}
                  I&apos;ll have this
                </button>
                {!on && (
                  <button type="button" onClick={() => hideIdea(f.id)} className="min-h-9 rounded-full px-2 text-[13px] text-ink-3">
                    Not for me
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {hiddenCount > 0 && (
        <button type="button" onClick={showHiddenAgain} className="mt-3 min-h-9 text-[13px] text-ink-3 underline underline-offset-2">
          Show the {hiddenCount === 1 ? "idea" : `${hiddenCount} ideas`} you hid again
        </button>
      )}
    </>
  );
}

/** "Yesterday you had ajwain water for cramps. Did it help?" Her answer shapes what Petal suggests next time. */
export function AdviceCheckIn({ today, memory, className = "" }: { today: string; memory: AdviceMemory; className?: string }) {
  const t = pendingQuestion(memory, today);
  if (!t) return null;
  const yesterday = t.day === addDays(today, -1);
  const what = t.text.charAt(0).toLowerCase() + t.text.slice(1);
  const forWhat = t.for.length ? ` for ${t.for.join(" and ")}` : "";
  return (
    <div className={`rounded-2xl bg-leaf/10 px-4 py-3.5 ${className}`}>
      <p className="text-[14.5px] leading-relaxed">
        {yesterday ? "Yesterday" : "The other day"} you planned {what}
        {forWhat}. {t.for.length ? "Did it help?" : "Did you like it?"}
      </p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        <button type="button" onClick={() => answerTried(t, true)} className="min-h-10 rounded-full bg-ink px-4 text-[14px] font-medium text-paper">
          {t.for.length ? "Yes, it helped" : "Yes"}
        </button>
        <button type="button" onClick={() => answerTried(t, false)} className="min-h-10 rounded-full border border-line px-4 text-[14px] text-ink-2">
          Not really
        </button>
        <button type="button" onClick={() => answerTried(t, null)} className="min-h-10 px-2 text-[14px] text-ink-3">
          Didn&apos;t have it
        </button>
      </div>
    </div>
  );
}

