"use client";

import ClientOnly from "@/components/ClientOnly";
import Link from "next/link";
import { useState } from "react";
import WeekFlower, { WeekDots } from "@/components/WeekFlower";
import { Card, Chip, Eyebrow, SourceTag } from "@/components/ui";
import { ArrowIcon, BellIcon, ChatIcon } from "@/components/Icons";
import { CHECKIN_GROUPS } from "@/lib/kb";
import { matchGroups } from "@/lib/meal-words";
import { profile, reminders, weekPlan } from "@/lib/data";
import { dayKey, useStored, weekIndex, weekKeys } from "@/lib/store";
import { NUMBER_WORDS, reflect, type CheckIn, type Eating } from "@/lib/reflect";

const EATING: { id: Eating; label: string }[] = [
  { id: "enough", label: "Enough" },
  { id: "less", label: "Less than usual" },
  { id: "hard", label: "Hard day" },
];

function TodayPage() {
  const [checkins, setCheckins] = useStored<Record<string, CheckIn>>("petal.checkins", {});
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<CheckIn>({ groups: [] });
  const [justBloomed, setJustBloomed] = useState<number | null>(null);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const now = new Date();
  const today = dayKey(now);
  const todayIdx = weekIndex(now);
  const week = weekKeys(now);
  const done = week.map((k) => Boolean(checkins[k]));
  const openCount = done.filter(Boolean).length;
  const todays = checkins[today];
  const showForm = !todays || editing;

  const hardDays = week.filter((k) => checkins[k]?.eating === "less" || checkins[k]?.eating === "hard").length;

  const groups = CHECKIN_GROUPS.filter((g) => g.styles.includes(profile.foodStyle));
  const visible = new Set(groups.map((g) => g.id));

  // Groups picked up from the person's own words, as they type.
  const fromWords = matchGroups(draft.note ?? "").filter((id) => visible.has(id) && !dismissed.includes(id));
  const selected = [...new Set([...draft.groups, ...fromWords])];

  function toggle(id: string) {
    if (selected.includes(id)) {
      setDraft((d) => ({ ...d, groups: d.groups.filter((g) => g !== id) }));
      setDismissed((x) => [...x, id]);
    } else {
      setDraft((d) => ({ ...d, groups: [...d.groups, id] }));
      setDismissed((x) => x.filter((g) => g !== id));
    }
  }

  async function save() {
    const wasOpen = Boolean(todays);
    let entry: CheckIn = { ...draft, groups: selected };
    const note = draft.note?.trim();
    if (note && note !== todays?.note) {
      setSaving(true);
      try {
        const res = await fetch("/api/meal", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: note }),
          signal: AbortSignal.timeout(20_000),
        });
        const read = (await res.json()) as { foods: { name: string }[]; groups: string[]; safety: CheckIn["care"] | null };
        const found = read.groups.filter((id) => visible.has(id) && !dismissed.includes(id));
        entry = {
          ...entry,
          groups: [...new Set([...entry.groups, ...found])],
          foods: read.foods.map((f) => f.name),
          care: read.safety ?? undefined,
        };
      } catch {
        // Offline or Gemini busy: keep what the word match found.
      } finally {
        setSaving(false);
      }
    }
    setCheckins({ ...checkins, [today]: entry });
    setEditing(false);
    if (!wasOpen) setJustBloomed(todayIdx);
  }

  function edit() {
    setDraft(todays ? { ...todays, groups: todays.groups } : { groups: [] });
    setDismissed([]);
    setEditing(true);
  }

  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const hm = `${String(hour).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const next = reminders.find((r) => r.time > hm) ?? reminders[0];
  const moment = hour < 11 ? "Breakfast" : hour < 16 ? "Lunch" : hour < 19 ? "Evening" : "Dinner";
  const nudge = weekPlan.find((p) => p.moment === moment) ?? weekPlan[0];
  const reflection = todays ? reflect(todays, profile.focus) : null;


  return (
    <div className="animate-rise space-y-4">
      <header className="mb-2 mt-2 flex items-start justify-between">
        <div>
          <Eyebrow>{now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</Eyebrow>
          <h1 className="mt-1 font-display text-[34px] font-medium leading-[1.05] tracking-[-0.01em] [font-variation-settings:'SOFT'_100,'opsz'_72]">
            {greeting},
            <br />
            {profile.name}
          </h1>
        </div>
        <Link
          href="/me"
          aria-label="Your profile"
          className="mt-1 grid h-11 w-11 place-items-center rounded-full bg-petal-soft font-display text-lg text-[#8f3f2b]"
        >
          {profile.name[0]}
        </Link>
      </header>

      {/* Week flower */}
      <Card className="flex items-center gap-4 !p-4">
        <WeekFlower done={done} today={todayIdx} justBloomed={justBloomed} size={112} />
        <div className="min-w-0">
          <p className="font-display text-[19px] leading-snug">
            {openCount === 0
              ? "A new flower for a new week."
              : `${NUMBER_WORDS[openCount]} petal${openCount === 1 ? "" : "s"} open this week.`}
          </p>
          <p className="mt-1 text-[13.5px] leading-snug text-ink-2">
            {todays ? "Today's petal is open." : "Check in today to open a petal."} Nothing ever wilts.
          </p>
          <div className="mt-3">
            <WeekDots done={done} today={todayIdx} />
          </div>
        </div>
      </Card>

      {/* Check-in */}
      {showForm ? (
        <Card>
          <Eyebrow>Today&apos;s check-in</Eyebrow>
          <h2 className="mt-1 font-display text-[22px] leading-tight">What did you have today?</h2>
          <p className="mt-1 text-[14px] text-ink-2">Tap anything that fits. Any amount counts.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {groups.map((g) => (
              <Chip key={g.id} selected={selected.includes(g.id)} onClick={() => toggle(g.id)}>
                {g.label}
              </Chip>
            ))}
          </div>

          <label htmlFor="ate" className="mt-6 block text-[15px] font-medium">
            Or tell Petal in your own words
          </label>
          <textarea
            id="ate"
            rows={2}
            maxLength={500}
            value={draft.note ?? ""}
            onChange={(e) => setDraft((d) => ({ ...d, note: e.target.value }))}
            placeholder="Aloo paratha with dahi, maggi at night…"
            className="mt-2 w-full resize-none rounded-2xl border border-line bg-paper px-4 py-3 text-[16px] leading-relaxed outline-none placeholder:text-ink-3 focus:border-marigold"
          />
          {fromWords.length > 0 && (
            <p className="mt-1.5 text-[13px] text-ink-3">Petal picked up a few things from your words above.</p>
          )}

          <p className="mt-6 text-[15px] font-medium">How was eating today?</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {EATING.map((e) => (
              <Chip key={e.id} tone="leaf" selected={draft.eating === e.id} onClick={() => setDraft((d) => ({ ...d, eating: e.id }))}>
                {e.label}
              </Chip>
            ))}
          </div>

          <button
            type="button"
            onClick={save}
            disabled={saving || (selected.length === 0 && !draft.eating && !draft.note?.trim())}
            className="mt-6 min-h-12 w-full rounded-2xl bg-ink text-[15.5px] font-semibold text-paper transition active:scale-[0.99] disabled:bg-line disabled:text-ink-3"
          >
            {saving ? "Reading what you had…" : todays ? "Update check-in" : "Open today's petal"}
          </button>
        </Card>
      ) : (
        <Card className="animate-rise bg-leaf-soft/50">
          <Eyebrow>Today&apos;s check-in</Eyebrow>
          <p className="mt-2 font-display text-[21px] leading-snug">{reflection?.line}</p>
          {reflection?.idea && <p className="mt-2 text-[14.5px] text-ink-2">{reflection.idea}</p>}
          {todays?.foods && todays.foods.length > 0 ? (
            <div className="mt-4">
              <p className="text-[13px] font-medium text-ink-2">What you had</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {todays.foods.map((f) => (
                  <span key={f} className="rounded-full bg-card px-3 py-1 text-[13.5px] text-ink">
                    {f}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            todays?.note && <p className="mt-4 text-[14px] italic text-ink-2">&ldquo;{todays.note}&rdquo;</p>
          )}
          {todays?.care && (
            <p
              className={`mt-4 rounded-2xl p-4 text-[14px] leading-relaxed ${
                todays.care.level === "urgent" ? "border-2 border-petal bg-petal-soft text-ink" : "bg-card text-ink-2"
              }`}
            >
              {todays.care.message}
            </p>
          )}
          {(todays?.eating === "hard" || todays?.eating === "less") && (
            <p className="mt-4 rounded-2xl bg-card p-4 text-[14px] leading-relaxed text-ink-2">
              Thank you for telling me. Some days are harder, and that&apos;s okay.
              {hardDays >= 3 &&
                " It's been a few of those this week. Talking to a doctor can really help, and Tele-MANAS (14416) is free to call if food feels hard to think about."}
            </p>
          )}
          <button type="button" onClick={edit} className="mt-4 text-[14px] font-medium text-leaf underline underline-offset-4">
            Change today&apos;s check-in
          </button>
        </Card>
      )}

      {/* One small thing */}
      <Card>
        <Eyebrow>One small thing · {nudge.moment.toLowerCase()}</Eyebrow>
        <p className="mt-2 font-display text-[20px] leading-snug">{nudge.text}</p>
        <p className="mt-2 text-[14px] leading-relaxed text-ink-2">{nudge.why}</p>
        <div className="mt-3 flex items-center justify-between">
          <SourceTag>{nudge.source}</SourceTag>
          <Link href="/plan" className="flex items-center gap-1 text-[14px] font-medium text-marigold-deep">
            Your week <ArrowIcon width={16} height={16} />
          </Link>
        </div>
      </Card>

      {/* Next reminder */}
      <div className="flex items-center gap-3 rounded-card border border-dashed border-line px-4 py-3.5">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-marigold-soft text-marigold-deep">
          <BellIcon width={19} height={19} />
        </span>
        <div className="min-w-0">
          <p className="text-[14.5px] font-medium">
            {fmtTime(next.time)} · {next.title}
          </p>
          <p className="truncate text-[13.5px] text-ink-2">{next.body}</p>
        </div>
      </div>

      {/* Ask Petal */}
      <Link
        href="/ask"
        className="flex min-h-14 items-center gap-3 rounded-full border border-line bg-card px-5 text-[15px] text-ink-3 transition hover:border-ink-3"
      >
        <ChatIcon width={20} height={20} className="text-ink-2" />
        Ask Petal about food or your reports
      </Link>
    </div>
  );
}

function fmtTime(t: string) {
  const [h, m] = t.split(":").map(Number);
  const d = new Date();
  d.setHours(h, m);
  return d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

export default function Page() {
  return (
    <ClientOnly>
      <TodayPage />
    </ClientOnly>
  );
}
