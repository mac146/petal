import { fitsStyle } from "./diet";
import type { FoodStyle, Nutrient } from "./kb";
import type { DayLog } from "./logs";
import { alreadyHad, type MealId } from "./meals";
import { addDays, painLevel, type CycleInfo, type Phase } from "./cycle";

/**
 * Food and care for her day, from what she logged: phase, day of period, pain, flow, signs,
 * her report, her food style and what she already ate. Plain rules, so every suggestion has a reason
 * and nothing unsafe can slip in. Written for Petal; please have a dietitian and women review it.
 */

type Tag = "iron" | "vitc" | "warm" | "cramps" | "bloating" | "cravings" | "calcium" | "protein" | "b12" | "magnesium" | "energy" | "hydration" | "light";

type FoodIdea = { id: string; text: string; meals: MealId[]; tags: Tag[] };

// Everyday North and South Indian home food. Text is checked against her food style before it's shown.
const FOODS: FoodIdea[] = [
  // Breakfast
  { id: "chilla", text: "Besan chilla with grated palak or methi", meals: ["breakfast"], tags: ["iron", "protein"] },
  { id: "moong-chilla", text: "Moong dal chilla with green chutney", meals: ["breakfast"], tags: ["protein", "iron"] },
  { id: "poha", text: "Poha with peanuts and a squeeze of lemon", meals: ["breakfast"], tags: ["iron", "vitc", "energy"] },
  { id: "ragi", text: "Ragi porridge or ragi dosa", meals: ["breakfast"], tags: ["calcium", "iron", "warm"] },
  { id: "egg", text: "Two boiled eggs or an omelette with your roti or toast", meals: ["breakfast"], tags: ["protein", "b12"] },
  { id: "daliya", text: "Warm vegetable daliya", meals: ["breakfast", "dinner"], tags: ["warm", "light", "energy"] },
  { id: "idli", text: "Idli with sambar", meals: ["breakfast", "dinner"], tags: ["light", "protein", "warm"] },
  // Lunch and dinner
  { id: "palak-dal", text: "Palak dal with a squeeze of lemon", meals: ["lunch", "dinner"], tags: ["iron", "vitc", "warm"] },
  { id: "rajma", text: "Rajma or chole with rice, and lemon on top", meals: ["lunch"], tags: ["iron", "protein", "vitc"] },
  { id: "khichdi", text: "Moong dal khichdi with a spoon of ghee", meals: ["lunch", "dinner"], tags: ["warm", "light", "protein"] },
  { id: "thepla", text: "Methi thepla or methi paratha with curd", meals: ["breakfast", "lunch", "dinner"], tags: ["iron", "calcium"] },
  { id: "bajra", text: "Bajra or jowar roti with your sabzi", meals: ["lunch", "dinner"], tags: ["iron", "magnesium"] },
  { id: "lauki", text: "Lauki or tori sabzi with dal and roti", meals: ["lunch", "dinner"], tags: ["light", "bloating", "hydration"] },
  { id: "paneer", text: "Palak paneer or paneer sabzi with roti", meals: ["lunch", "dinner"], tags: ["protein", "calcium", "iron"] },
  { id: "soya", text: "Soya chunks or tofu sabzi with roti", meals: ["lunch", "dinner"], tags: ["protein", "iron"] },
  { id: "egg-curry", text: "Egg curry with roti or rice", meals: ["lunch", "dinner"], tags: ["protein", "b12", "warm"] },
  { id: "fish", text: "Fish or chicken curry with rice", meals: ["lunch", "dinner"], tags: ["protein", "iron", "b12", "warm"] },
  { id: "sambar-rice", text: "Sambar rice with a vegetable poriyal", meals: ["lunch", "dinner"], tags: ["warm", "protein", "light"] },
  { id: "curd-rice", text: "Curd rice, plain or with a little tempering", meals: ["lunch", "dinner"], tags: ["calcium", "light", "b12"] },
  // Snacks and drinks
  { id: "chana-gur", text: "A handful of roasted chana with a small piece of gur", meals: ["snack"], tags: ["iron", "cravings", "protein"] },
  { id: "dates", text: "2 or 3 dates and a few almonds", meals: ["snack", "breakfast"], tags: ["iron", "cravings", "energy", "magnesium"] },
  { id: "banana", text: "A banana with a few peanuts", meals: ["snack", "breakfast"], tags: ["cravings", "magnesium", "energy"] },
  { id: "til", text: "A til-gur laddoo or chikki", meals: ["snack"], tags: ["calcium", "iron", "cravings"] },
  { id: "fruit", text: "Guava, orange or amla", meals: ["snack"], tags: ["vitc"] },
  { id: "ajwain", text: "A cup of warm ajwain-jeera water", meals: ["snack", "breakfast"], tags: ["cramps", "bloating", "warm"] },
  { id: "ginger", text: "A cup of ginger tea", meals: ["snack", "breakfast"], tags: ["cramps", "warm"] },
  { id: "saunf", text: "A little saunf after meals, or saunf water", meals: ["lunch", "dinner"], tags: ["bloating"] },
  { id: "chaas", text: "A glass of chaas with roasted jeera", meals: ["lunch", "snack"], tags: ["bloating", "hydration", "calcium"] },
  { id: "coconut", text: "A glass of coconut water", meals: ["snack"], tags: ["hydration", "energy"] },
  { id: "makhana", text: "A bowl of roasted makhana", meals: ["snack"], tags: ["magnesium", "cravings", "light"] },
  { id: "seeds", text: "A spoon of pumpkin or flax seeds on your poha or in your roti dough", meals: ["breakfast", "snack"], tags: ["magnesium", "iron"] },
  { id: "chocolate", text: "A small piece of dark chocolate", meals: ["snack"], tags: ["cravings", "magnesium"] },
  { id: "sprouts", text: "Sprouts chaat with lemon and tomato", meals: ["snack", "breakfast"], tags: ["protein", "iron", "vitc"] },
  { id: "haldi-milk", text: "A cup of warm haldi milk at night", meals: ["dinner"], tags: ["warm", "calcium", "cramps"] },
];

type Care = { id: string; text: string };

export type Advice = {
  /** One short line that sums up today. */
  title: string;
  /** What Petal noticed, in her words: "Day 2 of your period", "cramps 7/10". */
  because: string[];
  foods: { text: string; meal: MealId }[];
  care: string[];
  /** Shown when something she logged is worth a doctor's look. */
  doctor?: string;
};

type Ctx = {
  info: CycleInfo;
  logs: Record<string, DayLog>;
  today: string;
  style: FoodStyle;
  focus: Nutrient[];
  /** Everything eaten so far today, as text. */
  eaten: string;
  nextMeal: MealId | null;
  /** Foods she never wants suggested, and allergies. */
  avoid: string[];
};

const MEAL_WORD: Record<MealId, string> = { breakfast: "breakfast", lunch: "lunch", snack: "evening snack", dinner: "dinner" };
const ORDER: MealId[] = ["breakfast", "lunch", "snack", "dinner"];

/** Same order on the same day, different on the next: variety without randomness on every render. */
function dayHash(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

export function cycleAdvice(ctx: Ctx): Advice | null {
  const { info, logs, today, style, focus, eaten, nextMeal, avoid } = ctx;
  if (!info.phase) return null;
  const phase: Phase = info.phase;
  const t = logs[today];
  const y = logs[addDays(today, -1)];
  const onPeriod = phase === "period";

  // What she logged today (and yesterday, during a period, when today isn't logged yet).
  const signs = new Set<string>([...(t?.cycleSigns ?? []), ...(t?.feel ?? []), ...(!t && onPeriod ? (y?.cycleSigns ?? []) : [])]);
  if (t?.energy === "Tired") signs.add("Tired");
  const pain = onPeriod ? (painLevel(t) ?? painLevel(y)) : undefined;
  const heavy = onPeriod && (t?.flow === "Heavy" || (!t?.flow && y?.flow === "Heavy"));
  const heavyDays = onPeriod && info.lastStart ? Object.keys(logs).filter((k) => k >= info.lastStart! && k <= today && logs[k]?.flow === "Heavy").length : 0;
  const cramps = signs.has("Cramps") || (pain ?? 0) >= 4;
  const moody = ["Low", "Anxious", "Irritable", "Mood swings"].some((s) => signs.has(s));
  const ironLow = focus.includes("iron");

  // ---- Weigh what her body could use today
  const w = new Map<Tag, number>();
  const add = (tag: Tag, n: number) => w.set(tag, (w.get(tag) ?? 0) + n);
  const because: string[] = [];

  if (onPeriod) {
    because.push(`Day ${info.periodDay} of your period`);
    add("iron", 2);
    add("warm", 2);
    if ((info.periodDay ?? 0) <= 2) add("light", 1);
  }
  if (pain !== undefined && pain > 0) because.push(`pain ${pain}/10`);
  if (cramps) {
    if (pain === undefined || pain === 0) because.push("cramps");
    add("cramps", 3);
    add("warm", 1);
    add("magnesium", 1);
  }
  if (heavy) {
    because.push("heavy flow");
    add("iron", 3);
    add("vitc", 2);
  }
  if (signs.has("Bloating")) {
    because.push("bloating");
    add("bloating", 3);
    add("light", 1);
  }
  if (signs.has("Cravings")) {
    because.push("cravings");
    add("cravings", 3);
  }
  if (signs.has("Tired") || signs.has("Dizzy")) {
    because.push(signs.has("Dizzy") ? "feeling dizzy" : "feeling tired");
    add("iron", 2);
    add("energy", 2);
  }
  if (signs.has("Headache")) {
    because.push("headache");
    add("hydration", 2);
  }
  if (moody) {
    because.push("mood");
    add("magnesium", 1);
    add("energy", 1);
  }
  if (phase === "follicular") {
    add("protein", 2);
    add("iron", 1);
  }
  if (phase === "ovulation") {
    add("vitc", 2);
    add("hydration", 1);
  }
  if (phase === "luteal" || phase === "due") {
    add("magnesium", 2);
    add("calcium", 2);
    add("cravings", 1);
  }
  if (phase === "late") add("energy", 1);
  if (ironLow) {
    because.push("low iron in your report");
    add("iron", 2);
    add("vitc", 1);
  }
  if (focus.includes("calcium")) add("calcium", 2);
  if (focus.includes("b12")) add("b12", 2);
  if (focus.includes("protein")) add("protein", 2);

  // ---- Foods: fit her style, not eaten today, not on her never list, best for the next meal
  const upcoming = nextMeal ? ORDER.slice(ORDER.indexOf(nextMeal)) : [];
  const avoidRe = avoid.map((a) => a.trim().toLowerCase()).filter(Boolean);
  const seed = dayHash(today);
  const scored = FOODS.filter(
    (f) => fitsStyle(f.text, style) && !alreadyHad(f.text, eaten) && !avoidRe.some((a) => f.text.toLowerCase().includes(a)),
  )
    .map((f) => {
      const meal = upcoming.find((m) => f.meals.includes(m));
      const score =
        f.tags.reduce((s, tag) => s + (w.get(tag) ?? 0), 0) +
        (meal === nextMeal ? 2 : meal ? 1 : 0) + // sooner is more useful
        ((dayHash(f.id) ^ seed) % 100) / 1000; // tie-break, changes daily
      return { f, meal: meal ?? f.meals[0], score, usable: Boolean(meal) || !nextMeal };
    })
    .filter((x) => x.usable)
    .sort((a, b) => b.score - a.score);

  // Three ideas that don't all say the same thing, at most one per meal where possible.
  const foods: Advice["foods"] = [];
  const usedTags = new Set<Tag>();
  const usedMeals = new Set<MealId>();
  for (const x of scored) {
    if (foods.length === 3) break;
    const top = [...x.f.tags].sort((a, b) => (w.get(b) ?? 0) - (w.get(a) ?? 0))[0];
    if (usedTags.has(top) && foods.length < 2) continue;
    if (usedMeals.has(x.meal) && scored.length > 6 && foods.length < 2) continue;
    foods.push({ text: x.f.text, meal: x.meal });
    usedTags.add(top);
    usedMeals.add(x.meal);
  }

  // ---- Care
  const care: Care[] = [];
  const say = (id: string, text: string) => care.push({ id, text });
  if (cramps) {
    say("heat", "A hot water bag on your lower tummy or back for 15 to 20 minutes.");
    say("curl", "Lie on your side with your knees pulled up, or try child's pose for a few minutes.");
    if ((pain ?? 0) < 7) say("walk", "A slow 10-minute walk can ease cramps more than lying still.");
  }
  if (onPeriod && (info.periodDay ?? 9) <= 2 && !cramps) say("rest", "The first two days are often the hardest. It's okay to do less today.");
  if (heavy) say("spare", "Keep an extra pad and a change of clothes in your bag today.");
  if (signs.has("Bloating")) say("salt", "Go easy on pickle, papad and namkeen today; extra salt adds to bloating.");
  if (signs.has("Headache")) say("water", "Drink a glass of water now, and don't skip your next meal.");
  if (signs.has("Cravings")) say("regular", "Eat at your usual times so you're not too hungry by evening; cravings hit hardest then.");
  if (moody) say("mood", "A short walk outside or a chat with someone you trust can help. This often lifts once your period starts.");
  if (signs.has("Tired")) say("sleep", "An early night will help more than another cup of chai.");
  if (signs.has("Tender breasts")) say("bra", "A soft, well-fitting bra (or none at home) can ease tender breasts.");
  if (phase === "follicular" && care.length === 0) say("move", "Energy is usually higher now: a good week for a walk, yoga or dancing.");
  if (phase === "ovulation") say("twinge", "A mild one-sided twinge is common now. If it's strong or doesn't settle, see a doctor.");
  if ((phase === "luteal" || phase === "due") && care.length === 0) say("steady", "Small, regular meals and enough sleep help keep PMS mood steadier.");
  if (phase === "due") say("ready", "Keep a pad in your bag; it could start any day.");
  if (phase === "late" && (info.daysLate ?? 0) >= 7)
    say("test", "If there's any chance you could be pregnant, a home pregnancy test now will tell you.");
  else if (phase === "late") say("late", "A few days late is common. Stress and poor sleep can shift it.");

  // ---- When to see a doctor
  let doctor: string | undefined;
  if ((pain ?? 0) >= 8) doctor = "Pain at 8 or more isn't something to just put up with. A gynaecologist can find the cause and help.";
  else if (heavyDays >= 3) doctor = "Heavy bleeding for 3 days or more is worth showing a doctor. It can bring your iron down.";
  else if (onPeriod && (info.periodDay ?? 0) > 8) doctor = "A period longer than 8 days is worth checking with a doctor.";
  else if (phase === "late" && (info.daysLate ?? 0) >= 30)
    doctor = "Your period is more than a month late. Please see a doctor; it's usually simple to find out why.";
  else if (info.range && (info.range[0] < 21 || info.range[1] > 35))
    doctor = "Some of your cycles are shorter than 21 or longer than 35 days. Worth mentioning to a doctor; your summary page has your dates.";

  const title = onPeriod
    ? (pain ?? 0) >= 6 || cramps
      ? "Go gentle today"
      : heavy
        ? "Refill your iron"
        : "Warm, simple food helps"
    : phase === "follicular"
      ? "Build back up"
      : phase === "ovulation"
        ? "Water and something fresh"
        : phase === "luteal"
          ? signs.has("Cravings")
            ? "Feed the cravings kindly"
            : "Steady meals, steady mood"
          : phase === "due"
            ? "Get ready, gently"
            : "Keep to regular meals";

  return {
    title,
    because: because.slice(0, 4),
    foods: foods.map((f) => ({ ...f })),
    care: care.slice(0, 3).map((c) => c.text),
    doctor,
  };
}

export const mealWord = (m: MealId) => MEAL_WORD[m];
