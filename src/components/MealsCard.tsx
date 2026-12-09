"use client";

import { useState } from "react";
import { Card, Chip, Eyebrow } from "@/components/ui";
import { CheckIcon, PlusIcon } from "@/components/Icons";
import { matchGroups } from "@/lib/meal-words";
import { checkInput } from "@/lib/ai/safety";
import { knownRead, MEALS, quickPicks, rememberRead, type DayMeals, type Meal, type MealId } from "@/lib/meals";
import type { FoodStyle } from "@/lib/kb";

type Props = {
  day: DayMeals;
  yesterday: DayMeals;
  history: Record<string, DayMeals>;
  style: FoodStyle;
  routine: Record<string, string>;
  current: MealId;
  onSave: (id: MealId, meal: Meal | null) => void;
  /** Called when the meal reader answers later; applied only if the meal wasn't changed meanwhile. */
  onRefine: (id: MealId, note: string, items: Meal["items"]) => void;
};

/** Breakfast, lunch, snack and dinner as separate rows, each logged whenever it suits the person. */
export default function MealsCard({ day, yesterday, history, style, routine, current, onSave, onRefine }: Props) {
  const [open, setOpen] = useState<MealId | null>(null);
  const [text, setText] = useState("");

  function start(id: MealId) {
    setOpen(id);
    setText(day[id] && !day[id]!.skipped ? day[id]!.note : "");
  }

  function addPick(name: string) {
    setText((t) => {
      const parts = t.split(",").map((p) => p.trim()).filter(Boolean);
      if (parts.some((p) => p.toLowerCase() === name.toLowerCase())) return t;
      return [...parts, name].join(", ");
    });
  }

  /** Saves at once on the phone; the meal reader names the foods better in the background. */
  function save(id: MealId) {
    const note = text.trim();
    if (!note) return;
    const items = note
      .split(/,|\band\b|\baur\b|\bwith\b|\+/i)
      .map((n) => n.trim())
      .filter(Boolean)
      .map((n) => ({ name: n, groups: matchGroups(n) }));
    const care = checkInput(note) ?? undefined;
    const known = knownRead(note);
    onSave(id, { note, items: known ?? items, ...(care ? { care } : {}) });
    setOpen(null);
    if (known) return; // Read before: no need to ask again.
    fetch("/api/meal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: note }),
      signal: AbortSignal.timeout(45_000),
    })
      .then((r) => r.json())
      .then((read: { foods?: Meal["items"]; source?: string }) => {
        if (!read.foods?.length) return;
        if (read.source === "gemini") rememberRead(note, read.foods);
        onRefine(id, note, read.foods);
      })
      .catch(() => {
        // Offline or Gemini busy: the word match stays.
      });
  }

  const fmt = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    const d = new Date();
    d.setHours(h, m);
    return d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
  };

  return (
    <Card className="!px-0 !py-2">
      <div className="px-5 pt-3">
        <Eyebrow>Today&apos;s meals</Eyebrow>
      </div>
      <ul className="divide-y divide-line">
        {MEALS.map((m) => {
          const meal = day[m.id];
          const isOpen = open === m.id;
          const isNow = m.id === current && !meal;
          const prev = yesterday[m.id];
          return (
            <li key={m.id} className="px-5 py-3">
              {!isOpen ? (
                <button type="button" onClick={() => start(m.id)} className="flex min-h-12 w-full items-center gap-3 text-left">
                  <span
                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${
                      meal ? (meal.skipped ? "bg-paper-2 text-ink-3" : "bg-leaf-soft text-leaf") : isNow ? "bg-marigold-soft text-marigold-deep" : "bg-paper text-ink-3"
                    }`}
                  >
                    {meal ? <CheckIcon width={17} height={17} /> : <PlusIcon width={17} height={17} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="text-[15.5px] font-medium">{m.label}</span>
                      <span className="text-[12.5px] text-ink-3">{fmt(routine[m.routine])}</span>
                    </span>
                    <span className={`block truncate text-[14px] ${meal ? "text-ink-2" : isNow ? "text-marigold-deep" : "text-ink-3"}`}>
                      {meal ? (meal.skipped ? "Skipped" : meal.items.map((i) => i.name).join(", ") || meal.note) : isNow ? "What did you have?" : "Not logged yet"}
                    </span>
                  </span>
                </button>
              ) : (
                <div className="animate-rise">
                  <div className="flex items-baseline justify-between">
                    <label htmlFor={`meal-${m.id}`} className="font-display text-[19px]">
                      {m.label}
                    </label>
                    <button type="button" onClick={() => setOpen(null)} className="min-h-10 px-1 text-[14px] text-ink-2">
                      Close
                    </button>
                  </div>
                  <textarea
                    id={`meal-${m.id}`}
                    autoFocus
                    rows={2}
                    maxLength={300}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder={`What did you have? e.g. ${m.placeholder}`}
                    className="mt-2 w-full resize-none rounded-2xl border border-line bg-paper px-4 py-3 text-[16px] leading-relaxed outline-none placeholder:text-ink-3 focus:border-marigold"
                  />
                  <p className="mt-2 text-[13px] text-ink-3">Or tap what you had. Any amount counts.</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {prev && !prev.skipped && (
                      <Chip selected={false} onClick={() => setText(prev.note)}>
                        Same as yesterday
                      </Chip>
                    )}
                    {quickPicks(m.id, style, history).map((p) => (
                      <Chip key={p} selected={text.toLowerCase().includes(p.toLowerCase())} onClick={() => addPick(p)}>
                        {p}
                      </Chip>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => save(m.id)}
                    disabled={!text.trim()}
                    className="mt-4 min-h-12 w-full rounded-2xl bg-ink text-[15.5px] font-semibold text-paper transition active:scale-[0.99] disabled:bg-line disabled:text-ink-3"
                  >
                    {`Save ${m.label.toLowerCase()}`}
                  </button>
                  <div className="mt-1 flex justify-center gap-4">
                    <button
                      type="button"
                      onClick={() => {
                        onSave(m.id, { note: "", items: [], skipped: true });
                        setOpen(null);
                      }}
                      className="min-h-11 text-[14px] text-ink-2"
                    >
                      I skipped it
                    </button>
                    {meal && (
                      <button
                        type="button"
                        onClick={() => {
                          onSave(m.id, null);
                          setOpen(null);
                        }}
                        className="min-h-11 text-[14px] text-ink-2"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
