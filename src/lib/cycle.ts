import type { Profile } from "./data";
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

/** "11 December" (or any other format) for a "YYYY-MM-DD" key. */
export const fmtDay = (key: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long" }) =>
  new Date(toUTC(key)).toLocaleDateString("en-IN", { ...opts, timeZone: "UTC" });
/** "9–13 December", or "29 November – 3 December". */
export const fmtRange = (a: string, b: string) =>
  a === b ? fmtDay(a) : a.slice(0, 7) === b.slice(0, 7) ? `${Number(a.slice(8))}–${fmtDay(b)}` : `${fmtDay(a)} – ${fmtDay(b)}`;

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
//
// Every body is different. Petal starts from what most cycles look like (28 days, period of 5),
// then uses what she tells it, then her own dates. Predictions are ranges, not single days,
// and the range is wider when her cycles vary.

export const CYCLE_SETTINGS_KEY = "petal.cycleSettings";
/** What she told Petal about her cycle. Her own logged dates win once there are enough of them. */
export type CycleSettings = { usualCycle?: number; usualPeriod?: number; irregular?: boolean };

/** Signs she can log on any day. A positive ovulation test re-times the rest of her cycle. */
export const OVULATION_TEST = "Positive ovulation test";
export const CYCLE_SIGNS = ["Cramps", "Bloating", "Cravings", "Headache", "Back pain", "Tender breasts", "Acne", "Mood swings", "Egg-white discharge", OVULATION_TEST];

export type Phase = "period" | "follicular" | "ovulation" | "luteal" | "due" | "late";

export type CycleInfo = {
  starts: string[];
  avgCycle: number;
  avgPeriod: number;
  /** True when the cycle length comes from her own dates. */
  personal: boolean;
  /** Where the cycle length comes from. */
  basis: "default" | "told" | "history";
  /** How many of her own cycles it's based on. */
  cyclesUsed: number;
  /** Shortest and longest of her recent cycles. */
  range?: [number, number];
  /** The next period can come this many days either side of nextStart. */
  spread: number;
  irregular: boolean;
  lastStart?: string;
  cycleDay?: number;
  /** Which day of bleeding, when she's on her period today. */
  periodDay?: number;
  phase?: Phase;
  nextStart?: string;
  nextEarliest?: string;
  nextLatest?: string;
  daysUntilNext?: number;
  daysLate?: number;
  ovulation?: string;
  ovulationConfirmed?: boolean;
  fertileStart?: string;
  fertileEnd?: string;
};

/** The luteal phase (ovulation to the next period) is the steady part: about 14 days for most women. */
export const LUTEAL = 14;

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

export function cycleInfo(logs: Record<string, DayLog>, today: string, settings: CycleSettings = {}): CycleInfo {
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

  // Cycle length: her own dates first, then what she told Petal, then 28.
  const gaps = starts
    .slice(1)
    .map((s, i) => diffDays(s, starts[i]))
    .filter((g) => g >= 15 && g <= 60)
    .slice(-6);
  const told = settings.usualCycle && settings.usualCycle >= 15 && settings.usualCycle <= 60 ? settings.usualCycle : undefined;
  let avgCycle: number;
  let spread: number;
  let basis: CycleInfo["basis"];
  if (gaps.length >= 2) {
    avgCycle = Math.round(median(gaps));
    spread = clamp(Math.ceil((Math.max(...gaps) - Math.min(...gaps)) / 2), 1, 7);
    basis = "history";
  } else if (gaps.length === 1) {
    avgCycle = told ? Math.round((gaps[0] + told) / 2) : gaps[0];
    spread = 3;
    basis = "history";
  } else {
    avgCycle = told ?? 28;
    spread = told ? 2 : 3;
    basis = told ? "told" : "default";
  }
  const irregular = Boolean(settings.irregular) || spread >= 5;
  if (settings.irregular) spread = Math.max(spread, 5);

  // Period length: finished periods only (today's may still be going).
  const lastRunOngoing = starts.length > 0 && diffDays(today, addDays(starts.at(-1)!, runs.at(-1)! - 1)) <= 1;
  const done = lastRunOngoing ? runs.slice(0, -1) : runs;
  const avgPeriod = done.length ? clamp(Math.round(mean(done.slice(-6))), 2, 10) : clamp(settings.usualPeriod ?? 5, 2, 10);

  const base = { starts, avgCycle, avgPeriod, personal: basis === "history", basis, cyclesUsed: gaps.length, spread, irregular };
  const withRange = gaps.length >= 2 ? { ...base, range: [Math.min(...gaps), Math.max(...gaps)] as [number, number] } : base;
  const lastStart = starts.at(-1);
  if (!lastStart) return withRange;

  const cycleDay = diffDays(today, lastStart) + 1;

  // A positive ovulation test this cycle tells us more than any average: ovulation is usually the next day,
  // and the period about 14 days after that.
  const test = Object.keys(logs)
    .filter((k) => k > lastStart && k <= today && logs[k]?.cycleSigns?.includes(OVULATION_TEST))
    .sort()[0];
  let nextStart = addDays(lastStart, avgCycle);
  let ovulation = addDays(nextStart, -LUTEAL);
  if (diffDays(ovulation, lastStart) < 7) ovulation = addDays(lastStart, 7);
  if (test) {
    ovulation = addDays(test, 1);
    nextStart = addDays(ovulation, LUTEAL);
    spread = Math.min(spread, 2);
  }
  const nextEarliest = addDays(nextStart, -spread);
  const nextLatest = addDays(nextStart, spread);

  let phase: Phase;
  let periodDay: number | undefined;
  if (set.has(today)) {
    phase = "period";
    periodDay = cycleDay;
  } else if (today > nextLatest) phase = "late";
  else if (today >= nextEarliest) phase = "due";
  else if (Math.abs(diffDays(today, ovulation)) <= 1) phase = "ovulation";
  else if (today < ovulation) phase = "follicular";
  else phase = "luteal";

  return {
    ...withRange,
    lastStart,
    cycleDay,
    periodDay,
    phase,
    nextStart,
    nextEarliest,
    nextLatest,
    daysUntilNext: diffDays(nextStart, today),
    daysLate: phase === "late" ? diffDays(today, nextStart) : undefined,
    ovulation,
    ovulationConfirmed: Boolean(test),
    fertileStart: addDays(ovulation, -5),
    fertileEnd: addDays(ovulation, 1),
  };
}

/**
 * What to draw in the calendar for this cycle and the next two:
 * likely period days, possible period days (the range either side), the fertile window and ovulation.
 * Days already past are not predicted; what she logged speaks for itself.
 */
export function predictions(info: CycleInfo, today: string) {
  const likely = new Set<string>();
  const possible = new Set<string>();
  const fertile = new Set<string>();
  const ovulation = new Set<string>();
  if (!info.lastStart || !info.nextStart || !info.ovulation) return { likely, possible, fertile, ovulation };

  const addRange = (target: Set<string>, from: string, to: string) => {
    for (let d = from; d <= to; d = addDays(d, 1)) target.add(d);
  };
  // This cycle's ovulation and fertile window, even if already past: useful to look back on.
  addRange(fertile, info.fertileStart!, info.fertileEnd!);
  ovulation.add(info.ovulation);

  // Late: the period could come any day, so the next cycles count from tomorrow.
  const first = info.phase === "late" ? addDays(today, 1) : info.nextStart;
  for (let c = 0; c < 3; c++) {
    const start = addDays(first, c * info.avgCycle);
    const spread = info.spread + c; // less sure the further ahead
    const end = addDays(start, info.avgPeriod - 1);
    if (!(info.phase === "late" && c === 0)) addRange(likely, start, end);
    addRange(possible, addDays(start, -spread), addDays(end, spread));
    if (c > 0) {
      const ov = addDays(start, -LUTEAL);
      if (ov > info.ovulation) {
        ovulation.add(ov);
        addRange(fertile, addDays(ov, -5), addDays(ov, 1));
      }
    }
  }
  for (const d of likely) possible.delete(d);
  for (const set of [likely, possible]) for (const d of [...set]) if (d < today) set.delete(d);
  return { likely, possible, fertile, ovulation };
}

// ---- What each phase can feel like, in a warm, woman-to-woman voice.
// Written for Petal; please have women review and rewrite these in their own words.
// Food and care for her day come from cycle-advice.ts, which reads what she logged.

type PhaseText = { name: string; feel: string; note?: string };

export const PHASES: Record<Phase, PhaseText> = {
  period: {
    name: "Your period",
    feel: "Feeling tired, crampy or a little low these days is normal. Slowing down isn't lazy; it's what your body is asking for.",
    note: "If the pain stops you from your day, or you soak a pad in an hour or less, please see a doctor. Strong pain isn't something you just have to live with.",
  },
  follicular: {
    name: "After your period",
    feel: "Energy usually comes back now. Many of us feel lighter, clearer and more like ourselves.",
  },
  ovulation: {
    name: "Around ovulation",
    feel: "Some women feel their most confident now. A few notice a mild twinge on one side, or more clear, stretchy discharge. Both are usually normal.",
    note: "This is an estimate from your dates. Please don't use it for birth control.",
  },
  luteal: {
    name: "Before your period",
    feel: "Cravings, bloating, sore breasts or a shorter temper are common in the days before a period. You're not imagining it, and you're not being difficult.",
  },
  due: {
    name: "Period due soon",
    feel: "Your period could start any day now. Cycles shift by a few days for most women, so a day or two early or late is normal.",
  },
  late: {
    name: "Period late",
    feel: "Your period is later than your usual. Stress, travel, illness, exams and poor sleep can all shift it.",
  },
};

export const PHASE_COLOR: Record<Phase, string> = {
  period: "bg-petal text-white",
  follicular: "bg-leaf-soft text-leaf",
  ovulation: "bg-marigold-soft text-marigold-deep",
  luteal: "bg-paper-2 text-ink-2",
  due: "bg-petal-soft text-[#8f3f2b]",
  late: "bg-petal-soft text-[#8f3f2b]",
};
