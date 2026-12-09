import type { Profile } from "./data";
import type { FoodStyle } from "./kb";
import { fitsStyle } from "./diet";
import type { DayLog } from "./logs";

/** Cycle tracking is offered to women only. */
export const canTrackCycle = (p: Pick<Profile, "gender">) => p.gender === "woman";

// ---- Dates as "YYYY-MM-DD" keys (local days; no time zones involved)

const toUTC = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
const fromUTC = (t: number) => {
  const d = new Date(t);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
};
export const addDays = (key: string, n: number) => fromUTC(toUTC(key) + n * 86_400_000);
export const diffDays = (a: string, b: string) => Math.round((toUTC(a) - toUTC(b)) / 86_400_000);

// ---- Pain on a 0–10 scale

export function painWord(n: number) {
  if (n === 0) return "No pain";
  if (n <= 3) return "Mild";
  if (n <= 6) return "Moderate";
  if (n <= 8) return "Severe";
  return "Very severe";
}

/** Older logs used words; read them as numbers. */
export function painLevel(l: DayLog | undefined): number | undefined {
  if (!l) return undefined;
  if (typeof l.painLevel === "number") return l.painLevel;
  return l.pain === "None" ? 0 : l.pain === "Mild" ? 3 : l.pain === "Strong" ? 7 : undefined;
}

// ---- Cycle maths

export type Phase = "period" | "follicular" | "ovulation" | "luteal" | "late";

export type CycleInfo = {
  starts: string[];
  avgCycle: number;
  avgPeriod: number;
  /** True when the averages come from her own dates, not the default 28/5. */
  personal: boolean;
  lastStart?: string;
  cycleDay?: number;
  phase?: Phase;
  nextStart?: string;
  ovulation?: string;
  daysUntilNext?: number;
};

/** Ovulation is usually about 14 days before the next period: the cycle day it falls on, counted from 1. */
const ovulationDay = (avgCycle: number) => Math.max(8, avgCycle - 14);

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

export function cycleInfo(logs: Record<string, DayLog>, today: string): CycleInfo {
  const days = Object.keys(logs)
    .filter((k) => logs[k]?.period && k <= today)
    .sort();
  const set = new Set(days);
  const starts = days.filter((k) => !set.has(addDays(k, -1)));
  const runs = starts.map((s) => {
    let n = 1;
    while (set.has(addDays(s, n))) n++;
    return n;
  });
  const gaps = starts.slice(1).map((s, i) => diffDays(s, starts[i])).filter((g) => g >= 15 && g <= 60);
  const personal = gaps.length > 0;
  const avgCycle = personal ? Math.round(mean(gaps.slice(-6))) : 28;
  const avgPeriod = runs.length ? Math.max(2, Math.min(10, Math.round(mean(runs.slice(-6))))) : 5;
  const lastStart = starts.at(-1);
  if (!lastStart) return { starts, avgCycle, avgPeriod, personal };

  const cycleDay = diffDays(today, lastStart) + 1;
  const nextStart = addDays(lastStart, avgCycle);
  const ovDay = ovulationDay(avgCycle);
  let phase: Phase;
  if (set.has(today)) phase = "period";
  else if (cycleDay > avgCycle) phase = "late";
  else if (Math.abs(cycleDay - ovDay) <= 1) phase = "ovulation";
  else if (cycleDay < ovDay) phase = "follicular";
  else phase = "luteal";

  return {
    starts,
    avgCycle,
    avgPeriod,
    personal,
    lastStart,
    cycleDay,
    phase,
    nextStart,
    ovulation: addDays(lastStart, ovDay - 1),
    daysUntilNext: diffDays(nextStart, today),
  };
}

/** Days to show as expected periods and estimated ovulation in the calendar (next two cycles). */
export function predictions(info: CycleInfo) {
  const period = new Set<string>();
  const ovulation = new Set<string>();
  if (!info.lastStart) return { period, ovulation };
  for (let c = 1; c <= 2; c++) {
    const start = addDays(info.lastStart, info.avgCycle * c);
    for (let d = 0; d < info.avgPeriod; d++) period.add(addDays(start, d));
    ovulation.add(addDays(info.lastStart, info.avgCycle * (c - 1) + ovulationDay(info.avgCycle) - 1));
  }
  return { period, ovulation };
}

// ---- What each phase can feel like, in a warm, woman-to-woman voice.
// Written for Petal; please have women review and rewrite these in their own words.

type PhaseText = { name: string; feel: string; care: string[]; foods: string[]; note?: string };

export const PHASES: Record<Phase, PhaseText> = {
  period: {
    name: "Your period",
    feel: "Feeling tired, crampy or a little low these days is normal. Slowing down isn't lazy; it's what your body is asking for.",
    care: [
      "A hot water bag on your tummy or lower back really helps with cramps.",
      "Rest when you can, and say no to things that can wait.",
      "Change pads or cups regularly, and keep a spare in your bag.",
    ],
    foods: [
      "Warm, simple food is comforting: dal-chawal or khichdi.",
      "Palak, rajma or chana help refill the iron you lose.",
      "A squeeze of lemon on your dal helps your body take in that iron.",
      "A bowl of curd can feel soothing on the stomach.",
    ],
    note: "If the pain stops you from your day, or you soak a pad in an hour or less, please see a doctor. Strong pain isn't something you just have to live with.",
  },
  follicular: {
    name: "After your period",
    feel: "Energy usually comes back now. Many of us feel lighter, clearer and more like ourselves.",
    care: ["A good week for a walk outside, or for starting something new.", "Your skin and mood often feel calmer in these days."],
    foods: [
      "Sprouts, chana or a bowl of dal help you build back up.",
      "An egg at breakfast is an easy way to add protein and B12.",
      "Keep some palak or methi in your week; iron stores take time to refill.",
    ],
  },
  ovulation: {
    name: "Around ovulation",
    feel: "Some women feel their most confident now. A few notice a mild twinge on one side, or more clear, stretchy discharge. Both are usually normal.",
    care: ["Drink a little more water than usual.", "If the one-sided pain is strong or doesn't settle, see a doctor."],
    foods: ["Fruit like guava, orange or amla brings vitamin C.", "Seeds like til or flaxseed are an easy add to roti or chutney."],
    note: "This day is an estimate from your dates. Please don't use it for birth control.",
  },
  luteal: {
    name: "Before your period",
    feel: "Cravings, bloating, sore breasts or a shorter temper are common in the days before a period. You're not imagining it, and you're not being difficult.",
    care: [
      "Small, regular meals can help keep your mood steadier.",
      "Gentle stretching or a short walk can ease bloating.",
      "Be kind to yourself; it's okay to do a little less.",
    ],
    foods: [
      "Craving something sweet? Dates, a banana or roasted chana with a little gur can hit the spot.",
      "A bowl of curd or a glass of milk brings calcium, which may ease PMS for some women.",
      "Roasted chana or peanuts make an easy, filling snack.",
    ],
  },
  late: {
    name: "Period expected",
    feel: "Your period may be a few days late. Stress, travel, illness, exams and poor sleep can all shift it.",
    care: [
      "A late period now and then is common.",
      "If it's very late, or you might be pregnant, a home test or a doctor can tell you for sure.",
    ],
    foods: ["Keep eating regular meals; skipping meals can shift your cycle too."],
  },
};

/** The phase's food ideas that fit her food style. */
export const phaseFoods = (phase: Phase, style: FoodStyle) => PHASES[phase].foods.filter((f) => fitsStyle(f, style));

export const PHASE_COLOR: Record<Phase, string> = {
  period: "bg-petal text-white",
  follicular: "bg-leaf-soft text-leaf",
  ovulation: "bg-marigold-soft text-marigold-deep",
  luteal: "bg-paper-2 text-ink-2",
  late: "bg-petal-soft text-[#8f3f2b]",
};
