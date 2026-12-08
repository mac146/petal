"use client";

import ClientOnly from "@/components/ClientOnly";
import Link from "next/link";
import type { ReactNode } from "react";
import { Card, Eyebrow, PageTitle, Toggle } from "@/components/ui";
import { ArrowIcon, LockIcon } from "@/components/Icons";
import { profile } from "@/lib/data";
import { useStored } from "@/lib/store";

const STYLE_LABEL = { veg: "Vegetarian", egg: "Vegetarian + egg", nonveg: "Non-vegetarian", jain: "Jain", vegan: "Vegan" };

function Row({ label, value, children }: { label: string; value?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-4 py-3">
      <span className="text-[15px]">{label}</span>
      {children ?? <span className="text-right text-[14px] text-ink-2">{value}</span>}
    </div>
  );
}

function MePage() {
  const [cycleOn, setCycleOn] = useStored<boolean>("petal.cycle", profile.cycleTracking);
  const [push, setPush] = useStored<boolean>("petal.push", false);
  const [discreet, setDiscreet] = useStored<boolean>("petal.discreet", false);

  async function enablePush(v: boolean) {
    if (v && "Notification" in window) {
      const p = await Notification.requestPermission();
      setPush(p === "granted");
      return;
    }
    setPush(v);
  }

  const t = (s: string) => {
    const [h, m] = s.split(":").map(Number);
    const d = new Date();
    d.setHours(h, m);
    return d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
  };

  return (
    <div className="animate-rise space-y-4">
      <PageTitle eyebrow="Me" title={profile.name} sub={`${profile.age} · ${profile.concerns.join(" · ")}`} />

      <Card className="!py-2">
        <div className="divide-y divide-line">
          <Row label="Food style" value={STYLE_LABEL[profile.foodStyle]} />
          <Row label="Usually eats" value={profile.usualFoods.slice(0, 4).join(", ") + "…"} />
          <Row label="Allergies" value={profile.allergies.length ? profile.allergies.join(", ") : "None"} />
          <Row label="Never suggest" value={profile.dislikes.join(", ") || "Nothing yet"} />
        </div>
      </Card>

      <Card className="!py-2">
        <div className="pt-3">
          <Eyebrow>Your day</Eyebrow>
        </div>
        <div className="divide-y divide-line">
          <Row label="Breakfast" value={t(profile.routine.breakfast)} />
          <Row label="Lunch" value={t(profile.routine.lunch)} />
          <Row label="Tea break" value={t(profile.routine.snack)} />
          <Row label="Dinner" value={t(profile.routine.dinner)} />
        </div>
      </Card>

      <Card className="!py-2">
        <div className="divide-y divide-line">
          <Row label="Reminders on this phone">
            <Toggle on={push} onChange={enablePush} label="Reminders" />
          </Row>
          <Row label="Discreet reminder wording">
            <Toggle on={discreet} onChange={setDiscreet} label="Discreet wording" />
          </Row>
          <Row label="Cycle tracking">
            <Toggle on={cycleOn} onChange={setCycleOn} label="Cycle tracking" />
          </Row>
          <div className="py-3">
            <div className="flex items-center justify-between">
              <span className="text-[15px]">Gentle mode</span>
              <span className="flex items-center gap-1.5 text-[13px] text-leaf">
                <LockIcon width={15} height={15} /> Always on
              </span>
            </div>
            <p className="mt-1 text-[13px] leading-relaxed text-ink-3">
              No calories, weights, scores or streaks. Petal only suggests foods to add.
            </p>
          </div>
        </div>
      </Card>

      <Link
        href="/guide"
        className="flex min-h-14 items-center justify-between rounded-card border border-line bg-card px-5 text-[15.5px] font-medium"
      >
        How to use Petal <ArrowIcon width={18} height={18} />
      </Link>

      <a
        id="summary"
        href="#summary"
        className="flex min-h-14 items-center justify-between rounded-card bg-ink px-5 text-[15.5px] font-medium text-paper"
      >
        Doctor summary (PDF) <ArrowIcon width={18} height={18} />
      </a>

      <Card className="!py-2">
        <div className="divide-y divide-line">
          <Row label="What Petal sends to AI" value="Only what a task needs" />
          <Row label="Where data is kept" value="India (Mumbai)" />
          <div className="py-3">
            <button type="button" className="text-[15px] font-medium text-[#a2412c]">
              Delete everything
            </button>
            <p className="mt-1 text-[13px] text-ink-3">Removes your account, reports and logs for good.</p>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default function Page() {
  return (
    <ClientOnly>
      <MePage />
    </ClientOnly>
  );
}
