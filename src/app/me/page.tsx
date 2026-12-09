"use client";

import ClientOnly from "@/components/ClientOnly";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import Sheet from "@/components/Sheet";
import { Card, Chip, Eyebrow, PageTitle, Toggle } from "@/components/ui";
import { ArrowIcon, LockIcon } from "@/components/Icons";
import type { Profile } from "@/lib/data";
import type { FoodStyle } from "@/lib/kb";
import { deleteEverything, useProfile } from "@/lib/profile";
import { canTrackCycle } from "@/lib/cycle";
import { useStored } from "@/lib/store";
import { SafeCopyCard } from "@/components/SafeCopy";
import { MEMORY_KEY, type Memory } from "@/lib/memory";
import { deleteSafeCopy, SYNC_KEY, type SyncState } from "@/lib/sync";
import { fmtTime, MEAL_OFF_KEY, mealReminders, REMINDERS_KEY, type Reminder } from "@/lib/reminders";

const GENDERS: { id: NonNullable<Profile["gender"]>; label: string }[] = [
  { id: "woman", label: "Woman" },
  { id: "man", label: "Man" },
  { id: "nonbinary", label: "Non-binary" },
  { id: "unsaid", label: "Prefer not to say" },
];

const STYLE_LABEL: Record<FoodStyle, string> = {
  veg: "Vegetarian",
  egg: "Vegetarian + egg",
  nonveg: "Non-vegetarian",
  jain: "Jain",
  vegan: "Vegan",
};

const MEAL_TIMES: { key: keyof Profile["routine"]; label: string }[] = [
  { key: "wake", label: "Wake up" },
  { key: "breakfast", label: "Breakfast" },
  { key: "lunch", label: "Lunch" },
  { key: "snack", label: "Evening snack" },
  { key: "dinner", label: "Dinner" },
  { key: "sleep", label: "Sleep" },
];

function Row({ label, value, children }: { label: string; value?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-4 py-3">
      <span className="text-[15px]">{label}</span>
      {children ?? <span className="text-right text-[14px] text-ink-2">{value}</span>}
    </div>
  );
}

function EditLink({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="min-h-11 px-1 text-[14px] font-medium text-marigold-deep">
      Edit
    </button>
  );
}

const t = (s: string) => {
  const [h, m] = s.split(":").map(Number);
  const d = new Date();
  d.setHours(h, m);
  return d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
};
const joinList = (xs: string[], none: string) => (xs.length ? xs.join(", ") : none);

function MePage() {
  const router = useRouter();
  const [profile, setProfile] = useProfile();
  const [cycleOn, setCycleOn] = useStored<boolean>("petal.cycle", profile.cycleTracking);
  const [sync] = useStored<SyncState | null>(SYNC_KEY, null);
  const [discreet, setDiscreet] = useStored<boolean>("petal.discreet", false);
  const [editing, setEditing] = useState<"details" | "times" | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  function save(p: Profile) {
    setProfile(p);
    setEditing(null);
    setNotice("Saved. Petal will use this from now on.");
  }

  return (
    <div className="animate-rise space-y-4">
      <PageTitle
        eyebrow="Me"
        title={profile.name}
        sub={[profile.age ? `${profile.age}` : "", ...profile.concerns].filter(Boolean).join(" · ") || undefined}
      />

      {notice && (
        <p role="status" className="rounded-2xl bg-leaf-soft px-4 py-3 text-[14px] text-leaf">
          {notice}
        </p>
      )}

      <Card className="!py-2">
        <div className="flex items-center justify-between pt-3">
          <Eyebrow>Your details</Eyebrow>
          <EditLink onClick={() => setEditing("details")} label="Edit your details" />
        </div>
        <div className="divide-y divide-line">
          <Row label="Food style" value={STYLE_LABEL[profile.foodStyle]} />
          <Row label="Usually eats" value={joinList(profile.usualFoods, "Not added")} />
          <Row label="Allergies" value={joinList(profile.allergies, "None")} />
          <Row label="Never suggest" value={joinList(profile.dislikes, "Nothing yet")} />
        </div>
      </Card>

      <Card className="!py-2">
        <div className="flex items-center justify-between pt-3">
          <Eyebrow>Your day</Eyebrow>
          <EditLink onClick={() => setEditing("times")} label="Edit your meal times" />
        </div>
        <div className="divide-y divide-line">
          {MEAL_TIMES.filter((m) => m.key !== "wake" && m.key !== "sleep").map((m) => (
            <Row key={m.key} label={m.label} value={t(profile.routine[m.key])} />
          ))}
        </div>
      </Card>

      <RemindersCard profile={profile} discreet={discreet} />

      <Card className="!py-2">
        <div className="divide-y divide-line">
          <Row label="Discreet reminder wording">
            <Toggle on={discreet} onChange={setDiscreet} label="Discreet wording" />
          </Row>
          {canTrackCycle(profile) && (
            <Row label="Cycle tracking">
              <Toggle on={cycleOn} onChange={setCycleOn} label="Cycle tracking" />
            </Row>
          )}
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
        href="/summary"
        className="flex min-h-14 items-center justify-between rounded-card bg-ink px-5 text-[15.5px] font-medium text-paper"
      >
        Summary for your doctor <ArrowIcon width={18} height={18} />
      </Link>

      <Link
        href="/guide"
        className="flex min-h-14 items-center justify-between rounded-card border border-line bg-card px-5 text-[15.5px] font-medium"
      >
        How to use Petal <ArrowIcon width={18} height={18} />
      </Link>

      <MemoryCard />

      <SafeCopyCard />

      <Card className="!py-2">
        <div className="divide-y divide-line">
          <Row label="Where your data is kept" value={sync ? "This phone, plus a locked safe copy" : "On this phone only"} />
          <Row label="What Petal sends to AI" value="Only what a question needs" />
          <div className="py-3">
            <button type="button" onClick={() => setConfirmDelete(true)} className="min-h-11 text-[15px] font-medium text-[#a2412c]">
              Delete everything
            </button>
            <p className="mt-1 text-[13px] text-ink-3">Removes your meals, reports, logs and details from this phone.</p>
          </div>
        </div>
      </Card>

      {editing === "details" && <DetailsSheet profile={profile} onSave={save} onClose={() => setEditing(null)} />}
      {editing === "times" && <TimesSheet profile={profile} onSave={save} onClose={() => setEditing(null)} />}

      {confirmDelete && (
        <Sheet label="Delete everything" onClose={() => setConfirmDelete(false)}>
          <h2 className="font-display text-[24px] leading-tight">Delete everything?</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-2">
            This removes every meal, report, log, reminder and detail Petal has kept on this phone{sync ? ", and deletes your safe copy" : ""}. It can&apos;t be undone.
          </p>
          <button
            type="button"
            onClick={async () => {
              if (sync) await deleteSafeCopy(sync.code).catch(() => undefined);
              await deleteEverything();
              router.push("/");
            }}
            className="mt-6 min-h-12 w-full rounded-2xl bg-[#a2412c] text-[15.5px] font-semibold text-white"
          >
            Yes, delete everything
          </button>
          <button type="button" onClick={() => setConfirmDelete(false)} className="mt-2 min-h-12 w-full text-[15px] text-ink-2">
            Keep my data
          </button>
        </Sheet>
      )}
    </div>
  );
}

function MemoryCard() {
  const [memories, setMemories] = useStored<Memory[]>(MEMORY_KEY, []);
  const [confirm, setConfirm] = useState(false);
  return (
    <Card id="memory" className="scroll-mt-6">
      <Eyebrow>What Petal remembers</Eyebrow>
      {memories.length === 0 ? (
        <p className="mt-2 text-[14.5px] leading-relaxed text-ink-2">
          Nothing yet. Tell Petal things like &ldquo;I work night shifts&rdquo; or &ldquo;I don&apos;t like karela&rdquo; in Ask, and it will
          keep them in mind next time.
        </p>
      ) : (
        <>
          <p className="mt-2 text-[13.5px] leading-relaxed text-ink-3">
            From your chats in Ask. Kept on this phone and used only to answer you. Remove anything that&apos;s wrong.
          </p>
          <ul className="mt-3 divide-y divide-line">
            {memories.map((m) => (
              <li key={m.id} className="flex items-center gap-3 py-2">
                <span className="min-w-0 flex-1 text-[15px]">{m.text}</span>
                <button
                  type="button"
                  aria-label={`Forget: ${m.text}`}
                  onClick={() => setMemories(memories.filter((x) => x.id !== m.id))}
                  className="min-h-11 shrink-0 px-2 text-[14px] text-ink-2"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
          {confirm ? (
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setMemories([]);
                  setConfirm(false);
                }}
                className="min-h-11 flex-1 rounded-2xl bg-[#a2412c] text-[14.5px] font-semibold text-white"
              >
                Yes, forget all
              </button>
              <button type="button" onClick={() => setConfirm(false)} className="min-h-11 flex-1 rounded-2xl border border-line text-[14.5px]">
                Keep
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirm(true)} className="mt-1 min-h-11 text-[14.5px] font-medium text-[#a2412c]">
              Forget everything
            </button>
          )}
        </>
      )}
    </Card>
  );
}

function RemindersCard({ profile, discreet }: { profile: Profile; discreet: boolean }) {
  const [custom, setCustom] = useStored<Reminder[]>(REMINDERS_KEY, []);
  const [off, setOff] = useStored<string[]>(MEAL_OFF_KEY, []);
  const [adding, setAdding] = useState(false);
  const [time, setTime] = useState("16:00");
  const [what, setWhat] = useState("");
  const meals = mealReminders(profile, discreet);

  return (
    <Card className="!py-2">
      <div id="reminders" className="flex scroll-mt-6 items-center justify-between pt-3">
        <Eyebrow>Reminders</Eyebrow>
        <button type="button" onClick={() => setAdding(true)} className="min-h-11 px-1 text-[14px] font-medium text-marigold-deep">
          Add
        </button>
      </div>
      <p className="text-[13px] leading-relaxed text-ink-3">
        Shown on Today when each one is next. Phone notifications aren&apos;t switched on yet.
      </p>
      <div className="divide-y divide-line">
        {meals.map((r) => (
          <Row key={r.id} label={`${fmtTime(r.time)} · ${r.title}`}>
            <Toggle
              on={!off.includes(r.id)}
              onChange={(v) => setOff(v ? off.filter((x) => x !== r.id) : [...off, r.id])}
              label={`${r.title} reminder`}
            />
          </Row>
        ))}
        {[...custom].sort((a, b) => a.time.localeCompare(b.time)).map((r) => (
          <div key={r.id} className="flex min-h-14 items-center justify-between gap-4 py-3">
            <span className="min-w-0">
              <span className="block text-[15px]">
                {fmtTime(r.time)} · {r.title}
              </span>
              {r.body && <span className="block truncate text-[13px] text-ink-3">{r.body}</span>}
            </span>
            <button
              type="button"
              onClick={() => setCustom(custom.filter((x) => x.id !== r.id))}
              aria-label={`Remove ${r.title} reminder`}
              className="min-h-11 shrink-0 px-1 text-[13.5px] text-[#a2412c]"
            >
              Remove
            </button>
          </div>
        ))}
      </div>
      {adding && (
        <Sheet label="Add a reminder" onClose={() => setAdding(false)}>
          <h2 className="font-display text-[24px] leading-tight">Add a reminder</h2>
          <div className="mt-5 space-y-4">
            <TextField id="rem-what" label="What for?" hint="e.g. Drink water, take a walk" value={what} onChange={(v) => setWhat(v.slice(0, 40))} />
            <div>
              <label htmlFor="rem-time" className="block text-[14px] font-medium">
                Time, every day
              </label>
              <input
                id="rem-time"
                type="time"
                value={time}
                onChange={(e) => e.target.value && setTime(e.target.value)}
                className="mt-1.5 min-h-12 w-full rounded-2xl border border-line bg-card px-3 text-[16px] outline-none focus:border-marigold"
              />
            </div>
          </div>
          <button
            type="button"
            disabled={!what.trim()}
            onClick={() => {
              setCustom([...custom, { id: `custom-${Date.now()}`, time, title: what.trim(), body: "", kind: "custom" }]);
              setWhat("");
              setAdding(false);
            }}
            className="mt-6 min-h-12 w-full rounded-2xl bg-ink text-[15.5px] font-semibold text-paper disabled:bg-line disabled:text-ink-3"
          >
            Save reminder
          </button>
          <button type="button" onClick={() => setAdding(false)} className="mt-2 min-h-12 w-full text-[15px] text-ink-2">
            Cancel
          </button>
        </Sheet>
      )}
    </Card>
  );
}

const split = (s: string) =>
  s
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

function TextField({ id, label, hint, value, onChange, mode }: { id: string; label: string; hint?: string; value: string; onChange: (v: string) => void; mode?: "numeric" }) {
  return (
    <div>
      <label htmlFor={id} className="block text-[14px] font-medium">
        {label}
      </label>
      {hint && <p className="text-[12.5px] text-ink-3">{hint}</p>}
      <input
        id={id}
        value={value}
        inputMode={mode}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 min-h-12 w-full rounded-2xl border border-line bg-card px-4 text-[16px] outline-none focus:border-marigold"
      />
    </div>
  );
}

function DetailsSheet({ profile, onSave, onClose }: { profile: Profile; onSave: (p: Profile) => void; onClose: () => void }) {
  const [name, setName] = useState(profile.name);
  const [age, setAge] = useState(profile.age ? String(profile.age) : "");
  const [style, setStyle] = useState<FoodStyle>(profile.foodStyle);
  const [usual, setUsual] = useState(profile.usualFoods.join(", "));
  const [allergies, setAllergies] = useState(profile.allergies.join(", "));
  const [dislikes, setDislikes] = useState(profile.dislikes.join(", "));
  const [concerns, setConcerns] = useState(profile.concerns.join(", "));
  const [gender, setGender] = useState<Profile["gender"]>(profile.gender);
  const ageNum = Number(age);
  const valid = name.trim().length > 0 && (age === "" || (ageNum >= 10 && ageNum <= 100));

  return (
    <Sheet label="Edit your details" onClose={onClose} tall>
      <h2 className="font-display text-[24px] leading-tight">Your details</h2>
      <p className="mt-1 text-[14px] text-ink-2">Petal uses these to suggest food that fits you. Separate items with commas.</p>
      <div className="mt-5 space-y-4 pb-6">
        <TextField id="name" label="Name" value={name} onChange={setName} />
        <TextField id="age" label="Age" hint="Optional" mode="numeric" value={age} onChange={(v) => setAge(v.replace(/\D/g, "").slice(0, 3))} />
        <div>
          <p className="text-[14px] font-medium">Food style</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(Object.keys(STYLE_LABEL) as FoodStyle[]).map((s) => (
              <Chip key={s} selected={style === s} onClick={() => setStyle(s)}>
                {STYLE_LABEL[s]}
              </Chip>
            ))}
          </div>
        </div>
        <TextField id="usual" label="Foods you usually eat" hint="e.g. roti, rice, dal, sabzi, dosa" value={usual} onChange={setUsual} />
        <TextField id="allergies" label="Allergies" hint="Leave empty if none" value={allergies} onChange={setAllergies} />
        <TextField id="dislikes" label="Never suggest" hint="Foods you don't want to see, e.g. karela" value={dislikes} onChange={setDislikes} />
        <div>
          <p className="text-[14px] font-medium">Which fits you best?</p>
          <p className="text-[12.5px] text-ink-3">Optional. Petal offers period tracking to women.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {GENDERS.map((g) => (
              <Chip key={g.id} selected={gender === g.id} onClick={() => setGender(gender === g.id ? undefined : g.id)}>
                {g.label}
              </Chip>
            ))}
          </div>
        </div>
        <TextField id="concerns" label="What you'd like help with" hint="e.g. low iron, periods, cholesterol" value={concerns} onChange={setConcerns} />
        {!valid && <p className="text-[13px] text-[#a2412c]">Add your name. Age is optional, between 10 and 100.</p>}
        <button
          type="button"
          disabled={!valid}
          onClick={() =>
            onSave({
              ...profile,
              name: name.trim(),
              age: age === "" ? 0 : ageNum,
              foodStyle: style,
              usualFoods: split(usual),
              allergies: split(allergies),
              dislikes: split(dislikes),
              concerns: split(concerns),
              gender,
              cycleTracking: gender === "woman" ? profile.cycleTracking : false,
            })
          }
          className="min-h-12 w-full rounded-2xl bg-ink text-[15.5px] font-semibold text-paper disabled:bg-line disabled:text-ink-3"
        >
          Save details
        </button>
        <button type="button" onClick={onClose} className="min-h-12 w-full text-[15px] text-ink-2">
          Cancel
        </button>
      </div>
    </Sheet>
  );
}

function TimesSheet({ profile, onSave, onClose }: { profile: Profile; onSave: (p: Profile) => void; onClose: () => void }) {
  const [routine, setRoutine] = useState(profile.routine);
  return (
    <Sheet label="Edit your meal times" onClose={onClose}>
      <h2 className="font-display text-[24px] leading-tight">Your day</h2>
      <p className="mt-1 text-[14px] text-ink-2">Today&apos;s meals and reminders follow these times.</p>
      <div className="mt-5 grid grid-cols-2 gap-3">
        {MEAL_TIMES.map((m) => (
          <div key={m.key}>
            <label htmlFor={`time-${m.key}`} className="block text-[14px] font-medium">
              {m.label}
            </label>
            <input
              id={`time-${m.key}`}
              type="time"
              value={routine[m.key]}
              onChange={(e) => e.target.value && setRoutine({ ...routine, [m.key]: e.target.value })}
              className="mt-1.5 min-h-12 w-full rounded-2xl border border-line bg-card px-3 text-[16px] outline-none focus:border-marigold"
            />
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => onSave({ ...profile, routine })}
        className="mt-6 min-h-12 w-full rounded-2xl bg-ink text-[15.5px] font-semibold text-paper"
      >
        Save times
      </button>
      <button type="button" onClick={onClose} className="mt-2 min-h-12 w-full text-[15px] text-ink-2">
        Cancel
      </button>
    </Sheet>
  );
}

export default function Page() {
  return (
    <ClientOnly>
      <MePage />
    </ClientOnly>
  );
}
