"use client";

import ClientOnly from "@/components/ClientOnly";
import { useState } from "react";
import { Card, Eyebrow, PageTitle, SourceTag } from "@/components/ui";
import { CheckIcon, PlusIcon } from "@/components/Icons";
import { planFor, type PlanItem } from "@/lib/data";
import { useProfile } from "@/lib/profile";
import { ADD_ONS } from "@/lib/kb";
import { fitsStyle } from "@/lib/diet";
import { useStored, weekKeys } from "@/lib/store";

const MOMENTS: PlanItem["moment"][] = ["Breakfast", "Lunch", "Evening", "Dinner", "Anytime"];

function PlanPage() {
  const [profile] = useProfile();
  const week = weekKeys()[0];
  const [ticked, setTicked] = useStored<Record<string, boolean>>(`petal.plan.${week}`, {});
  const [open, setOpen] = useState<string | null>(null);

  const monday = new Date(week);
  const label = monday.toLocaleDateString("en-IN", { day: "numeric", month: "long" });

  return (
    <div className="animate-rise">
      <PageTitle
        eyebrow={`Week of ${label}`}
        title="Small add-ons"
        sub="Built around the food you already eat. Try what feels easy; there's no score."
      />

      <div className="space-y-6">
        {MOMENTS.map((m) => {
          const items = planFor(profile.foodStyle).filter((p) => p.moment === m);
          if (!items.length) return null;
          return (
            <section key={m}>
              <Eyebrow>With {m === "Evening" ? "your evening" : m.toLowerCase()}</Eyebrow>
              <ul className="mt-2 space-y-2">
                {items.map((p) => {
                  const on = Boolean(ticked[p.id]);
                  const expanded = open === p.id;
                  return (
                    <li key={p.id} className="rounded-card border border-line bg-card">
                      <div className="flex items-start gap-3 p-4">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={on}
                          aria-label={`Tried: ${p.text}`}
                          onClick={() => setTicked({ ...ticked, [p.id]: !on })}
                          className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 transition ${
                            on ? "border-leaf bg-leaf text-white" : "border-line text-transparent hover:border-ink-3"
                          }`}
                        >
                          <CheckIcon width={15} height={15} strokeWidth={2.6} />
                        </button>
                        <button
                          type="button"
                          className="min-w-0 flex-1 text-left"
                          aria-expanded={expanded}
                          onClick={() => setOpen(expanded ? null : p.id)}
                        >
                          <p className="text-[16px] font-medium leading-snug">{p.text}</p>
                          <p className="mt-0.5 text-[13px] text-ink-3">{expanded ? "Hide why" : "Why this?"}</p>
                        </button>
                      </div>
                      {expanded && (
                        <div className="animate-rise border-t border-line px-4 pb-4 pl-14 pt-3">
                          <p className="text-[14px] leading-relaxed text-ink-2">{p.why}</p>
                          <div className="mt-2">
                            <SourceTag>{p.source}</SourceTag>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}

        <section>
          <Eyebrow>Ideas for meals you love</Eyebrow>
          <div className="-mx-5 mt-2 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none]">
            {ADD_ONS.filter((a) => (!a.styles || a.styles.includes(profile.foodStyle)) && fitsStyle(a.addOn, profile.foodStyle)).map((a) => (
              <div key={a.meal + a.addOn} className="w-[220px] shrink-0 snap-start rounded-card bg-marigold-soft/70 p-4">
                <p className="text-[12.5px] font-semibold uppercase tracking-wide text-marigold-deep">{a.meal}</p>
                <p className="mt-2 font-display text-[17px] leading-snug">+ {a.addOn}</p>
              </div>
            ))}
          </div>
        </section>

        <Card>
          <Eyebrow>Advice I was given</Eyebrow>
          {profile.adviceGiven.length ? (
            <ul className="mt-2 list-disc pl-5 text-[15px]">
              {profile.adviceGiven.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-[14.5px] leading-relaxed text-ink-2">
              If a doctor or dietitian gave you advice, add it here. It joins your plan exactly as written.
            </p>
          )}
          <button
            type="button"
            className="mt-4 flex min-h-11 items-center gap-2 rounded-full border border-line px-4 text-[14.5px] font-medium"
          >
            <PlusIcon width={18} height={18} /> Add advice
          </button>
        </Card>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <ClientOnly>
      <PlanPage />
    </ClientOnly>
  );
}
