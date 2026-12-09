"use client";

import ClientOnly from "@/components/ClientOnly";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Chip } from "@/components/ui";
import { RestoreChooser } from "@/components/SafeCopy";
import { BackIcon, LockIcon } from "@/components/Icons";
import type { Profile } from "@/lib/data";
import type { FoodStyle, Nutrient } from "@/lib/kb";
import { BLANK, useProfile } from "@/lib/profile";
import { dayKey, inAppBrowser, useMounted, useStored } from "@/lib/store";
import { addDays, CYCLE_SETTINGS_KEY, type CycleSettings } from "@/lib/cycle";
import { LOGS_KEY, type DayLog } from "@/lib/logs";

type Gender = NonNullable<Profile["gender"]>;

const GENDERS: { id: Gender; label: string }[] = [
  { id: "woman", label: "Woman" },
  { id: "man", label: "Man" },
  { id: "nonbinary", label: "Non-binary" },
  { id: "unsaid", label: "Prefer not to say" },
];

const CYCLE_LENGTHS: { label: string; settings: CycleSettings }[] = [
  { label: "Shorter, 21–25 days", settings: { usualCycle: 24 } },
  { label: "About 28 days", settings: { usualCycle: 28 } },
  { label: "Longer, 31–35 days", settings: { usualCycle: 33 } },
  { label: "More than 35 days", settings: { usualCycle: 40, irregular: true } },
  { label: "It changes a lot", settings: { irregular: true } },
  { label: "Not sure", settings: {} },
];

const STYLES: { id: FoodStyle; label: string; hint: string }[] = [
  { id: "veg", label: "Vegetarian", hint: "No meat, fish or egg" },
  { id: "egg", label: "Vegetarian + egg", hint: "Eggs, but no meat or fish" },
  { id: "nonveg", label: "Non-vegetarian", hint: "Chicken, fish, meat and eggs" },
  { id: "jain", label: "Jain", hint: "No root vegetables, meat, fish or egg" },
  { id: "vegan", label: "Vegan", hint: "No milk, curd, paneer or egg either" },
];

const FOODS: { name: string; styles?: FoodStyle[] }[] = [
  { name: "Roti" }, { name: "Rice" }, { name: "Dal" }, { name: "Sabzi" }, { name: "Paratha" }, { name: "Poha" },
  { name: "Idli or dosa" }, { name: "Rajma or chole" }, { name: "Paneer", styles: ["veg", "egg", "nonveg", "jain"] },
  { name: "Curd", styles: ["veg", "egg", "nonveg", "jain"] }, { name: "Eggs", styles: ["egg", "nonveg"] },
  { name: "Chicken", styles: ["nonveg"] }, { name: "Fish", styles: ["nonveg"] }, { name: "Chinese" },
  { name: "Fast food" }, { name: "Maggi" }, { name: "Fruit" }, { name: "Chai", styles: ["veg", "egg", "nonveg", "jain"] },
];

const HELP: { label: string; concern: string; focus: Nutrient[]; forWomen?: boolean }[] = [
  { label: "Feeling tired or low iron", concern: "Low iron", focus: ["iron"] },
  { label: "Vitamin B12 or D", concern: "Low vitamins", focus: ["b12", "vitamin_d"] },
  { label: "Periods", concern: "Periods", focus: ["iron"], forWomen: true },
  { label: "Cholesterol", concern: "Cholesterol", focus: ["fibre"] },
  { label: "Thyroid", concern: "Thyroid", focus: [] },
  { label: "Eating more regularly", concern: "Eating regularly", focus: [] },
  { label: "Just eating better", concern: "Eating better", focus: [] },
];

const TIMES: { key: keyof Profile["routine"]; label: string }[] = [
  { key: "breakfast", label: "Breakfast" },
  { key: "lunch", label: "Lunch" },
  { key: "snack", label: "Evening snack" },
  { key: "dinner", label: "Dinner" },
];

const STEPS = 7;
const split = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

function Screen({ step, title, sub, children, next, nextLabel = "Continue", canNext = true, onBack, skip }: {
  step: number;
  title: string;
  sub?: string;
  children?: ReactNode;
  next: () => void;
  nextLabel?: string;
  canNext?: boolean;
  onBack?: () => void;
  skip?: () => void;
}) {
  return (
    <div className="flex min-h-[calc(100dvh-60px)] flex-col">
      <div className="flex min-h-11 items-center justify-between">
        {onBack ? (
          <button type="button" onClick={onBack} aria-label="Back" className="-ml-2 grid h-11 w-11 place-items-center text-ink-2">
            <BackIcon width={20} height={20} />
          </button>
        ) : (
          <span />
        )}
        {skip && (
          <button type="button" onClick={skip} className="min-h-11 px-1 text-[14.5px] text-ink-2">
            Skip
          </button>
        )}
      </div>
      <div className="mt-2 flex gap-1.5" aria-label={`Step ${step} of ${STEPS}`}>
        {Array.from({ length: STEPS }, (_, i) => (
          <span key={i} className={`h-1 flex-1 rounded-full ${i < step ? "bg-marigold" : "bg-line"}`} />
        ))}
      </div>
      <h1 className="mt-8 font-display text-[30px] font-medium leading-[1.1] tracking-[-0.01em]">{title}</h1>
      {sub && <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{sub}</p>}
      <div className="mt-6 flex-1">{children}</div>
      <button
        type="button"
        onClick={next}
        disabled={!canNext}
        className="sticky bottom-4 mt-8 min-h-13 w-full rounded-2xl bg-ink py-3.5 text-[16px] font-semibold text-paper transition active:scale-[0.99] disabled:bg-line disabled:text-ink-3"
      >
        {nextLabel}
      </button>
    </div>
  );
}

function Field({ id, label, hint, value, onChange, mode, placeholder }: { id: string; label: string; hint?: string; value: string; onChange: (v: string) => void; mode?: "numeric"; placeholder?: string }) {
  return (
    <div>
      <label htmlFor={id} className="block text-[15px] font-medium">
        {label}
      </label>
      {hint && <p className="text-[13px] text-ink-3">{hint}</p>}
      <input
        id={id}
        value={value}
        inputMode={mode}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="mt-2 min-h-13 w-full rounded-2xl border border-line bg-card px-4 py-3 text-[17px] outline-none placeholder:text-ink-3 focus:border-marigold"
      />
    </div>
  );
}

function Welcome() {
  const router = useRouter();
  const [, setProfile] = useProfile();
  const [, setCycle] = useStored<boolean>("petal.cycle", false);
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState<Gender | undefined>();
  const [cycle, setCycleChoice] = useState<boolean | undefined>();
  const [cycleLen, setCycleLen] = useState<string | undefined>();
  const [lastPeriod, setLastPeriod] = useState("");
  const [, setCycleSettings] = useStored<CycleSettings>(CYCLE_SETTINGS_KEY, {});
  const [, setLogs] = useStored<Record<string, DayLog>>(LOGS_KEY, {});
  const [style, setStyle] = useState<FoodStyle | undefined>();
  const [foods, setFoods] = useState<string[]>([]);
  const [allergies, setAllergies] = useState("");
  const [dislikes, setDislikes] = useState("");
  const [help, setHelp] = useState<string[]>([]);
  const [routine, setRoutine] = useState(BLANK.routine);

  const back = () => setStep((s) => Math.max(0, s - 1));
  const go = () => setStep((s) => s + 1);
  const ageNum = Number(age);
  const ageOk = age === "" || (ageNum >= 10 && ageNum <= 100);
  const asksCycle = gender === "woman";
  const mounted = useMounted();
  const toggle = (xs: string[], x: string) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]);

  function finish(to: string) {
    const chosen = HELP.filter((h) => help.includes(h.label));
    setProfile({
      ...BLANK,
      name: name.trim(),
      age: age ? ageNum : 0,
      gender,
      foodStyle: style ?? "veg",
      usualFoods: foods,
      allergies: split(allergies),
      dislikes: split(dislikes),
      concerns: chosen.map((h) => h.concern),
      focus: [...new Set(chosen.flatMap((h) => h.focus))],
      routine,
      cycleTracking: asksCycle && Boolean(cycle),
    });
    setCycle(asksCycle && Boolean(cycle));
    if (asksCycle && cycle) {
      const len = CYCLE_LENGTHS.find((c) => c.label === cycleLen);
      if (len) setCycleSettings(len.settings);
      if (lastPeriod && lastPeriod <= dayKey()) {
        // Mark the usual number of period days from the start she gave, up to today.
        const logs: Record<string, DayLog> = {};
        for (let d = 0; d < 5; d++) {
          const k = addDays(lastPeriod, d);
          if (k <= dayKey()) logs[k] = { feel: [], period: true };
        }
        setLogs(logs);
      }
    }
    router.replace(to);
  }

  if (step === 0)
    return (
      <div className="flex min-h-[calc(100dvh-60px)] flex-col">
        <div className="flex-1 pt-10">
          <svg viewBox="0 0 64 64" width="72" height="72" aria-hidden>
            {[0, 72, 144, 216, 288].map((r) => (
              <ellipse key={r} cx="32" cy="17" rx="9" ry="14" fill="var(--color-petal)" opacity="0.85" transform={`rotate(${r} 32 32)`} />
            ))}
            <circle cx="32" cy="32" r="7" fill="var(--color-marigold)" />
          </svg>
          <h1 className="mt-8 font-display text-[38px] font-medium leading-[1.05] tracking-[-0.01em]">Hi, I&apos;m Petal.</h1>
          <p className="mt-4 text-[17px] leading-relaxed text-ink-2">
            I help you eat a little better with the food you already love, explain your blood reports in plain words, and check in gently each day.
          </p>
          <ul className="mt-6 space-y-3 text-[15px] leading-relaxed">
            <li>No calorie counting. No weighing. No streaks.</li>
            <li>A few questions now, about a minute.</li>
            <li className="flex items-start gap-2 text-ink-2">
              <LockIcon width={17} height={17} className="mt-1 shrink-0" /> What you tell me stays on this phone.
            </li>
          </ul>
        </div>
        {mounted && inAppBrowser() && (
          <p className="mb-3 rounded-2xl bg-marigold-soft/60 px-4 py-3 text-[14px] leading-relaxed">
            You&apos;ve opened Petal inside another app. It may forget you here. Tap the menu (⋮) and choose <b>Open in Chrome</b>, then add
            Petal to your home screen.
          </p>
        )}
        <button type="button" onClick={go} className="min-h-13 w-full rounded-2xl bg-ink py-3.5 text-[16px] font-semibold text-paper">
          Let&apos;s start
        </button>
        <RestoreChooser label="Used Petal before? Get your data back" className="mt-2 min-h-12 w-full text-[14.5px] text-ink-2" />
      </div>
    );

  if (step === 1)
    return (
      <Screen step={1} title="What should I call you?" onBack={back} next={go} canNext={name.trim().length > 0 && ageOk}>
        <div className="space-y-5">
          <Field id="name" label="Your first name" value={name} onChange={(v) => setName(v.slice(0, 30))} placeholder="e.g. Aditi" />
          <Field id="age" label="Your age" hint="Optional" mode="numeric" value={age} onChange={(v) => setAge(v.replace(/\D/g, "").slice(0, 3))} />
          {!ageOk && <p className="text-[13.5px] text-[#a2412c]">Petal is made for ages 10 to 100.</p>}
        </div>
      </Screen>
    );

  if (step === 2)
    return (
      <Screen
        step={2}
        title={`Nice to meet you, ${name.trim()}. Which fits you best?`}
        sub="Optional. Petal offers period tracking to women."
        onBack={back}
        skip={() => {
          setGender(undefined);
          setCycleChoice(undefined);
          go();
        }}
        next={go}
        canNext={gender !== undefined && (!asksCycle || cycle !== undefined)}
      >
        <div className="flex flex-wrap gap-2">
          {GENDERS.map((g) => (
            <Chip key={g.id} selected={gender === g.id} onClick={() => setGender(g.id)}>
              {g.label}
            </Chip>
          ))}
        </div>
        {asksCycle && (
          <div className="mt-8">
            <p className="text-[15px] font-medium">Would you like to track your periods?</p>
            <p className="text-[13px] text-ink-3">You can change this any time in Me.</p>
            <div className="mt-3 flex gap-2">
              <Chip tone="leaf" selected={cycle === true} onClick={() => setCycleChoice(true)}>
                Yes
              </Chip>
              <Chip tone="leaf" selected={cycle === false} onClick={() => setCycleChoice(false)}>
                No
              </Chip>
            </div>
            {cycle && (
              <div className="animate-rise">
                <p className="mt-6 text-[15px] font-medium">How long is your cycle usually?</p>
                <p className="text-[13px] text-ink-3">From the first day of one period to the next. Every body is different.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {CYCLE_LENGTHS.map((c) => (
                    <Chip key={c.label} tone="leaf" selected={cycleLen === c.label} onClick={() => setCycleLen(c.label)}>
                      {c.label}
                    </Chip>
                  ))}
                </div>
                <label htmlFor="last-period" className="mt-6 block text-[15px] font-medium">
                  When did your last period start? <span className="font-normal text-ink-3">(optional)</span>
                </label>
                <input
                  id="last-period"
                  type="date"
                  value={lastPeriod}
                  min={addDays(dayKey(), -90)}
                  max={dayKey()}
                  onChange={(e) => setLastPeriod(e.target.value)}
                  className="mt-2 min-h-12 w-full rounded-2xl border border-line bg-card px-4 text-[16px]"
                />
              </div>
            )}
          </div>
        )}
      </Screen>
    );

  if (step === 3)
    return (
      <Screen step={3} title="How do you eat?" sub="Petal will only suggest food that fits." onBack={back} next={go} canNext={style !== undefined}>
        <div className="space-y-2">
          {STYLES.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={style === s.id}
              onClick={() => setStyle(s.id)}
              className={`w-full rounded-2xl border px-4 py-3.5 text-left transition ${style === s.id ? "border-ink bg-card" : "border-line bg-card/60"}`}
            >
              <span className="block text-[16px] font-medium">{s.label}</span>
              <span className="block text-[13.5px] text-ink-3">{s.hint}</span>
            </button>
          ))}
        </div>
      </Screen>
    );

  if (step === 4)
    return (
      <Screen step={4} title="What do you usually eat?" sub="Tap all that you have most weeks." onBack={back} next={go}>
        <div className="flex flex-wrap gap-2">
          {FOODS.filter((f) => !f.styles || (style && f.styles.includes(style))).map((f) => (
            <Chip key={f.name} selected={foods.includes(f.name)} onClick={() => setFoods(toggle(foods, f.name))}>
              {f.name}
            </Chip>
          ))}
        </div>
        <div className="mt-8 space-y-5">
          <Field id="allergies" label="Any food allergies?" hint="Leave empty if none. Separate with commas." value={allergies} onChange={setAllergies} placeholder="e.g. peanuts" />
          <Field id="dislikes" label="Anything you never want suggested?" hint="Optional" value={dislikes} onChange={setDislikes} placeholder="e.g. karela, lauki" />
        </div>
      </Screen>
    );

  if (step === 5)
    return (
      <Screen step={5} title="What would you like help with?" sub="Pick any. Adding a blood report later makes this more personal." onBack={back} next={go} skip={() => { setHelp([]); go(); }}>
        <div className="flex flex-wrap gap-2">
          {HELP.filter((h) => !h.forWomen || gender === "woman").map((h) => (
            <Chip key={h.label} selected={help.includes(h.label)} onClick={() => setHelp(toggle(help, h.label))}>
              {h.label}
            </Chip>
          ))}
        </div>
      </Screen>
    );

  if (step === 6)
    return (
      <Screen step={6} title="When do you usually eat?" sub="Today's meals and reminders follow these. Roughly is fine." onBack={back} next={go}>
        <div className="grid grid-cols-2 gap-3">
          {TIMES.map((t) => (
            <div key={t.key}>
              <label htmlFor={`t-${t.key}`} className="block text-[15px] font-medium">
                {t.label}
              </label>
              <input
                id={`t-${t.key}`}
                type="time"
                value={routine[t.key]}
                onChange={(e) => e.target.value && setRoutine({ ...routine, [t.key]: e.target.value })}
                className="mt-2 min-h-13 w-full rounded-2xl border border-line bg-card px-3 py-3 text-[17px] outline-none focus:border-marigold"
              />
            </div>
          ))}
        </div>
      </Screen>
    );

  return (
    <Screen step={7} title={`You're all set, ${name.trim()}.`} sub="One more thing that helps a lot:" onBack={back} next={() => finish("/reports")} nextLabel="Add a blood report">
      <div className="rounded-card border border-line bg-card p-5">
        <p className="text-[15px] leading-relaxed">
          If you have a recent blood test, add it. Petal explains each result in plain words and plans food around what your body needs.
        </p>
      </div>
      <button type="button" onClick={() => finish("/")} className="mt-4 min-h-12 w-full text-[15.5px] font-medium text-ink-2">
        Maybe later, take me to Today
      </button>
    </Screen>
  );
}

export default function Page() {
  return (
    <ClientOnly>
      <Welcome />
    </ClientOnly>
  );
}
