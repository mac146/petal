"use client";

import ClientOnly from "@/components/ClientOnly";
import Link from "next/link";
import { useState } from "react";
import WeekFlower, { WeekDots } from "@/components/WeekFlower";
import { Card, Chip, Eyebrow, SourceTag } from "@/components/ui";
import { ArrowIcon, BellIcon, ChatIcon } from "@/components/Icons";
import MealsCard from "@/components/MealsCard";
import { FEEL_KEY, MEALS, MEALS_KEY, alreadyHad, coveredToday, currentMeal, eatenToday, nextMealToLog, reflectDay, type DayMeals, type Eating, type Meal, type MealId } from "@/lib/meals";
import { planFor } from "@/lib/data";
import { allReminders, fmtTime, MEAL_OFF_KEY, nextReminder, REMINDERS_KEY, type Reminder } from "@/lib/reminders";
import { useProfile } from "@/lib/profile";
import { canTrackCycle, CYCLE_SETTINGS_KEY, cycleInfo, PHASE_COLOR, PHASES, type CycleSettings } from "@/lib/cycle";
import { cycleAdvice, mealWord } from "@/lib/cycle-advice";
import { LOGS_KEY, type DayLog } from "@/lib/logs";
import { currentReport, REPORTS_KEY, reportFocus, type SavedReport } from "@/lib/reports";
import { dayKey, useStored, weekIndex, weekKeys } from "@/lib/store";
import { NUMBER_WORDS } from "@/lib/reflect";
import { LAST_BACKUP_KEY } from "@/lib/backup";
import { SYNC_KEY, type SyncState } from "@/lib/sync";
import { useSafeCopyAvailable } from "@/components/SafeCopy";
import { AdviceCheckIn, useAdviceMemory } from "@/components/AdviceParts";

const EATING: { id: Eating; label: string }[] = [
  { id: "enough", label: "Enough" },
  { id: "less", label: "Less than usual" },
  { id: "hard", label: "Hard day" },
];

const MOMENT: Record<MealId, string> = { breakfast: "Breakfast", lunch: "Lunch", snack: "Evening", dinner: "Dinner" };

function TodayPage() {
  const [profile] = useProfile();
  const [reports] = useStored<SavedReport[]>(REPORTS_KEY, []);
  const [customReminders] = useStored<Reminder[]>(REMINDERS_KEY, []);
  const [mealOff] = useStored<string[]>(MEAL_OFF_KEY, []);
  const [discreet] = useStored<boolean>("petal.discreet", false);
  const [cycleSetting] = useStored<boolean>("petal.cycle", profile.cycleTracking);
  const [cycleSettings] = useStored<CycleSettings>(CYCLE_SETTINGS_KEY, {});
  const [sync] = useStored<SyncState | null>(SYNC_KEY, null);
  const adviceMemory = useAdviceMemory();
  const [lastBackup] = useStored<string | null>(LAST_BACKUP_KEY, null);
  const [safeSnooze, setSafeSnooze] = useStored<string | null>("petal.safeSnooze", null);
  const cloud = useSafeCopyAvailable();
  const [logs] = useStored<Record<string, DayLog>>(LOGS_KEY, {});
  const [meals, setMeals] = useStored<Record<string, DayMeals>>(MEALS_KEY, {});
  const [feel, setFeel] = useStored<Record<string, Eating>>(FEEL_KEY, {});
  const [oldCheckins] = useStored<Record<string, unknown>>("petal.checkins", {});
  const [justBloomed, setJustBloomed] = useState<number | null>(null);
  const [guideSeen, setGuideSeen] = useStored<boolean>("petal.guideSeen", false);

  const now = new Date();
  const today = dayKey(now);
  const todayIdx = weekIndex(now);
  const week = weekKeys(now);
  const logged = (k: string) => Object.keys(meals[k] ?? {}).length > 0 || Boolean(oldCheckins[k]);
  const done = week.map(logged);
  const openCount = done.filter(Boolean).length;
  const todayMeals = meals[today] ?? {};
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const hardDays = week.filter((k) => feel[k] === "less" || feel[k] === "hard").length;

  // Read fresh from storage: a background refine can land after other meals were saved.
  const freshMeals = (): Record<string, DayMeals> => {
    try {
      return JSON.parse(localStorage.getItem(MEALS_KEY) ?? "{}");
    } catch {
      return {};
    }
  };

  function saveMeal(id: MealId, meal: Meal | null) {
    const wasOpen = logged(today);
    const all = freshMeals();
    const next: DayMeals = { ...all[today] };
    if (meal) next[id] = meal;
    else delete next[id];
    setMeals({ ...all, [today]: next });
    if (!wasOpen && meal) setJustBloomed(todayIdx);
  }

  function refineMeal(id: MealId, note: string, items: Meal["items"]) {
    const all = freshMeals();
    const m = all[today]?.[id];
    if (!m || m.note !== note) return;
    setMeals({ ...all, [today]: { ...all[today], [id]: { ...m, items } } });
  }

  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const hm = `${String(hour).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const next = nextReminder(allReminders(profile, customReminders, mealOff, discreet), hm);
  const current = currentMeal(profile.routine, hm);
  const nextMeal = nextMealToLog(profile.routine, hm, todayMeals);
  const mine = currentReport(reports);
  const focus = [...new Set([...(mine.sample ? [] : reportFocus(mine.results)), ...profile.focus])];

  // One small thing: for the next meal not logged yet, and never something already eaten or covered today.
  const eaten = eatenToday(todayMeals);
  const covered = coveredToday(todayMeals);
  const fromMoment = nextMeal ? MOMENT[nextMeal] : null;
  const order = ["Breakfast", "Lunch", "Evening", "Dinner"];
  const nudge = fromMoment
    ? planFor(profile.foodStyle)
        .filter((p) => order.indexOf(p.moment) >= order.indexOf(fromMoment))
        .sort((a, b) => order.indexOf(a.moment) - order.indexOf(b.moment))
        .find((p) => !alreadyHad(p.text, eaten) && !(p.gives?.length && p.gives.every((n) => covered.has(n))))
    : undefined;
  const reflection = reflectDay(todayMeals, focus, profile.foodStyle, nextMeal);
  const cares = MEALS.map((m) => todayMeals[m.id]?.care).filter(Boolean) as NonNullable<Meal["care"]>[];
  const todayFeel = feel[today];
  const cycle = canTrackCycle(profile) && cycleSetting ? cycleInfo(logs, today, cycleSettings) : null;
  const cycleTip = cycle
    ? cycleAdvice({
        info: cycle,
        logs,
        today,
        style: profile.foodStyle,
        focus,
        eaten,
        nextMeal,
        avoid: [...profile.dislikes, ...profile.allergies],
        memory: adviceMemory,
      })?.foods[0]
    : undefined;
  const weekAgo = new Date(now);
  weekAgo.setDate(weekAgo.getDate() - 7);
  const recentFile = Boolean(lastBackup && new Date(lastBackup) > weekAgo);
  const snoozed = Boolean(safeSnooze && new Date(safeSnooze) > weekAgo);
  const askToKeepSafe = !sync && !recentFile && !snoozed;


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

      {/* First-run guide */}
      {!guideSeen && (
        <Card className="!border-transparent !bg-marigold-soft">
          <p className="font-display text-[19px] leading-snug">New to Petal?</p>
          <p className="mt-1 text-[14.5px] leading-relaxed text-ink-2">
            A two-minute guide to what each tab does and what to do each day.
          </p>
          <div className="mt-3 flex items-center gap-2">
            <Link
              href="/guide"
              onClick={() => setGuideSeen(true)}
              className="flex min-h-11 items-center gap-1.5 rounded-full bg-ink px-4 text-[14.5px] font-medium text-paper"
            >
              Show me how <ArrowIcon width={16} height={16} />
            </Link>
            <button type="button" onClick={() => setGuideSeen(true)} className="min-h-11 px-3 text-[14.5px] text-ink-2">
              Not now
            </button>
          </div>
        </Card>
      )}

      {/* Keep data safe: Petal lives in this browser only until a safe copy or backup exists */}
      {askToKeepSafe && (
        <Card className="!border-transparent !bg-petal-soft/70">
          <p className="font-display text-[19px] leading-snug">Don&apos;t lose your Petal</p>
          <p className="mt-1 text-[14.5px] leading-relaxed text-ink-2">
            {cloud
              ? "Everything is saved only in this browser. Turn on safe copy so a cleared browser or a new phone can't wipe it."
              : "Everything is saved only in this browser. Save a backup file so a cleared browser or a new phone can't wipe it."}
          </p>
          <div className="mt-3 flex items-center gap-2">
            <Link href="/me#safe-copy" className="flex min-h-11 items-center gap-1.5 rounded-full bg-ink px-4 text-[14.5px] font-medium text-paper">
              Keep it safe <ArrowIcon width={16} height={16} />
            </Link>
            <button type="button" onClick={() => setSafeSnooze(now.toISOString())} className="min-h-11 px-3 text-[14.5px] text-ink-2">
              Not now
            </button>
          </div>
        </Card>
      )}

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
            {logged(today) ? "Today's petal is open." : "Log any meal to open today's petal."} Nothing ever wilts.
          </p>
          <div className="mt-3">
            <WeekDots done={done} today={todayIdx} />
          </div>
        </div>
      </Card>

      {/* Meals */}
      <MealsCard
        day={todayMeals}
        yesterday={meals[dayKey(yesterday)] ?? {}}
        history={meals}
        style={profile.foodStyle}
        routine={profile.routine}
        current={current}
        onSave={saveMeal}
        onRefine={refineMeal}
      />

      {cares.map((c, i) => (
        <p
          key={i}
          className={`rounded-2xl p-4 text-[14px] leading-relaxed ${c.level === "urgent" ? "border-2 border-petal bg-petal-soft text-ink" : "border border-line bg-card text-ink-2"}`}
        >
          {c.message}
        </p>
      ))}

      {/* What today looks like so far */}
      {reflection && (
        <Card className="animate-rise bg-leaf-soft/50">
          <Eyebrow>{nextMeal ? "So far today" : "Your day"}</Eyebrow>
          <p className="mt-2 font-display text-[20px] leading-snug">{reflection.line}</p>
          {reflection.idea && <p className="mt-2 text-[14.5px] leading-relaxed text-ink-2">{reflection.idea}</p>}

          <p className="mt-5 text-[14px] font-medium">How was eating today?</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {EATING.map((e) => (
              <Chip key={e.id} tone="leaf" selected={todayFeel === e.id} onClick={() => setFeel({ ...feel, [today]: e.id })}>
                {e.label}
              </Chip>
            ))}
          </div>
          {(todayFeel === "hard" || todayFeel === "less") && (
            <p className="mt-4 rounded-2xl bg-card p-4 text-[14px] leading-relaxed text-ink-2">
              Thank you for telling me. Some days are harder, and that&apos;s okay.
              {hardDays >= 3 &&
                " It's been a few of those this week. Talking to a doctor can really help, and Tele-MANAS (14416) is free to call if food feels hard to think about."}
            </p>
          )}
        </Card>
      )}

      {/* Cycle, for women who track it */}
      {cycle && (
        <Link href="/cycle" className="flex items-center gap-3 rounded-card border border-line bg-card px-4 py-3.5">
          <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full font-display text-[15px] ${cycle.phase ? PHASE_COLOR[cycle.phase] : "bg-petal-soft text-[#8f3f2b]"}`}>
            {discreet ? "·" : (cycle.cycleDay ?? "·")}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[14.5px] font-medium">
              {discreet
                ? "Your calendar"
                : cycle.phase && (cycle.cycleDay ?? 0) <= 60
                  ? `Day ${cycle.cycleDay} · ${PHASES[cycle.phase].name}`
                  : cycle.phase
                    ? PHASES[cycle.phase].name
                    : "Track your cycle"}
            </span>
            <span className="block truncate text-[13.5px] text-ink-2">
              {discreet
                ? "Tap to open."
                : !cycle.phase
                ? "Mark your last period to see your phases."
                : cycleTip
                  ? `For ${mealWord(cycleTip.meal)}: ${cycleTip.text.charAt(0).toLowerCase()}${cycleTip.text.slice(1)}`
                  : cycle.phase === "late" || cycle.phase === "due"
                    ? "Your period could come any day."
                    : cycle.phase === "period"
                      ? "Go gently today. Tap to log flow and pain."
                      : `Next period in about ${cycle.daysUntilNext} ${cycle.daysUntilNext === 1 ? "day" : "days"}.`}
            </span>
          </span>
          <ArrowIcon width={18} height={18} className="shrink-0 text-ink-3" />
        </Link>
      )}
      {cycle && !discreet && <AdviceCheckIn today={today} memory={adviceMemory} />}

      {/* One small thing */}
      <Card>
        {nudge ? (
          <>
            <Eyebrow>One small thing · {nudge.moment.toLowerCase()}</Eyebrow>
            <p className="mt-2 font-display text-[20px] leading-snug">{nudge.text}</p>
            <p className="mt-2 text-[14px] leading-relaxed text-ink-2">{nudge.why}</p>
          </>
        ) : (
          <>
            <Eyebrow>One small thing</Eyebrow>
            <p className="mt-2 font-display text-[20px] leading-snug">Nothing more to add today.</p>
            <p className="mt-2 text-[14px] leading-relaxed text-ink-2">
              {fromMoment ? "Today's meals already bring what this week's ideas were for." : "You've logged today's meals. Rest easy."}
            </p>
          </>
        )}
        <div className="mt-3 flex items-center justify-between">
          {nudge ? <SourceTag>{nudge.source}</SourceTag> : <span />}
          <Link href="/plan" className="flex items-center gap-1 text-[14px] font-medium text-marigold-deep">
            Your week <ArrowIcon width={16} height={16} />
          </Link>
        </div>
      </Card>

      {/* Next reminder */}
      {next && (
        <Link href="/me#reminders" className="flex items-center gap-3 rounded-card border border-dashed border-line px-4 py-3.5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-marigold-soft text-marigold-deep">
            <BellIcon width={19} height={19} />
          </span>
          <div className="min-w-0">
            <p className="text-[14.5px] font-medium">
              {fmtTime(next.time)} · {next.title}
            </p>
            <p className="truncate text-[13.5px] text-ink-2">{next.body}</p>
          </div>
        </Link>
      )}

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

export default function Page() {
  return (
    <ClientOnly>
      <TodayPage />
    </ClientOnly>
  );
}
