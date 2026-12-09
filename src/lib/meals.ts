import { CHECKIN_GROUPS, NUTRIENT_WORDS, type FoodStyle, type Nutrient } from "./kb";
import { fitsStyle } from "./diet";

export type MealId = "breakfast" | "lunch" | "snack" | "dinner";
export type Item = { name: string; groups: string[] };
export type Meal = {
  /** What the person wrote, in their words. */
  note: string;
  items: Item[];
  skipped?: boolean;
  care?: { level: "urgent" | "support"; message: string };
};
export type DayMeals = Partial<Record<MealId, Meal>>;
export type Eating = "enough" | "less" | "hard";

export const MEALS_KEY = "petal.meals";
export const FEEL_KEY = "petal.dayfeel";
/** Meal notes the reader already understood, so the same words are never sent twice. */
export const MEAL_READS_KEY = "petal.mealReads";
const MAX_READS = 150;
export const readKey = (note: string) => note.toLowerCase().replace(/\s+/g, " ").trim();

export function knownRead(note: string): Item[] | undefined {
  try {
    const all = JSON.parse(localStorage.getItem(MEAL_READS_KEY) ?? "{}") as Record<string, Item[]>;
    return all[readKey(note)];
  } catch {
    return undefined;
  }
}

export function rememberRead(note: string, items: Item[]) {
  try {
    const all = JSON.parse(localStorage.getItem(MEAL_READS_KEY) ?? "{}") as Record<string, Item[]>;
    const k = readKey(note);
    delete all[k];
    all[k] = items; // newest last
    const keys = Object.keys(all);
    for (const old of keys.slice(0, Math.max(0, keys.length - MAX_READS))) delete all[old];
    localStorage.setItem(MEAL_READS_KEY, JSON.stringify(all));
  } catch {
    // Storage full or blocked: just read it again next time.
  }
}

export const MEALS: { id: MealId; label: string; routine: "breakfast" | "lunch" | "snack" | "dinner"; placeholder: string }[] = [
  { id: "breakfast", label: "Breakfast", routine: "breakfast", placeholder: "Poha and chai" },
  { id: "lunch", label: "Lunch", routine: "lunch", placeholder: "2 roti, dal, bhindi" },
  { id: "snack", label: "Evening snack", routine: "snack", placeholder: "Chai and biscuits" },
  { id: "dinner", label: "Dinner", routine: "dinner", placeholder: "Rajma chawal" },
];

const EGG: FoodStyle[] = ["egg", "nonveg"];
const NOT_JAIN: FoodStyle[] = ["veg", "egg", "nonveg", "vegan"];
const NOT_VEGAN: FoodStyle[] = ["veg", "egg", "nonveg", "jain"];
/** Everyday dishes to tap instead of typing. Most-eaten dishes from the person's own history come first. */
const COMMON: Record<MealId, { name: string; styles?: FoodStyle[] }[]> = {
  breakfast: [
    { name: "Poha" }, { name: "Aloo paratha" }, { name: "Bread omelette", styles: EGG }, { name: "Boiled eggs", styles: EGG },
    { name: "Idli sambar" }, { name: "Upma" }, { name: "Oats" }, { name: "Chai", styles: NOT_VEGAN }, { name: "Bread butter" },
  ],
  lunch: [
    { name: "Roti dal sabzi" }, { name: "Dal chawal" }, { name: "Rajma chawal" }, { name: "Chole" }, { name: "Curd" },
    { name: "Salad" }, { name: "Khichdi" }, { name: "Thali" },
  ],
  snack: [
    { name: "Chai", styles: NOT_VEGAN }, { name: "Biscuits" }, { name: "A fruit" }, { name: "Roasted chana" }, { name: "Samosa", styles: NOT_JAIN },
    { name: "Maggi" }, { name: "Sprouts chaat" },
  ],
  dinner: [
    { name: "Roti sabzi" }, { name: "Dal chawal" }, { name: "Paneer sabzi" }, { name: "Egg curry", styles: EGG },
    { name: "Chicken curry", styles: ["nonveg"] }, { name: "Dosa" }, { name: "Noodles" }, { name: "Pizza", styles: NOT_VEGAN }, { name: "Khichdi" },
  ],
};

export function quickPicks(meal: MealId, style: FoodStyle, history: Record<string, DayMeals>, max = 8) {
  const counts = new Map<string, number>();
  for (const day of Object.values(history)) {
    for (const it of day[meal]?.items ?? []) {
      const n = cap(it.name.trim());
      if (n) counts.set(n, (counts.get(n) ?? 0) + 1);
    }
  }
  const mine = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([n]) => n);
  const common = COMMON[meal].filter((c) => (!c.styles || c.styles.includes(style)) && fitsStyle(c.name, style)).map((c) => c.name);
  const seen = new Set<string>();
  return [...mine, ...common].filter((n) => !seen.has(n.toLowerCase()) && seen.add(n.toLowerCase())).slice(0, max);
}

/** The meal to ask about now, from the person's own meal times. */
export function currentMeal(routine: Record<string, string>, hm: string): MealId {
  let cur: MealId = "breakfast";
  for (const m of MEALS) if (hm >= shift(routine[m.routine], -60)) cur = m.id;
  return cur;
}
/** The meal it's time for if not logged yet, else the next one not logged; null once the day is done. */
export function nextMealToLog(routine: Record<string, string>, hm: string, day: DayMeals): MealId | null {
  const current = currentMeal(routine, hm);
  const idx = MEALS.findIndex((m) => m.id === current);
  return !day[current] ? current : (MEALS.find((m, i) => i > idx && !day[m.id])?.id ?? null);
}
const shift = (t: string, mins: number) => {
  const [h, m] = t.split(":").map(Number);
  const v = Math.max(0, h * 60 + m + mins);
  return `${String(Math.floor(v / 60)).padStart(2, "0")}:${String(v % 60).padStart(2, "0")}`;
};

/** Foods named in suggestions, with the other names people use for them. */
const SAME_FOOD: string[][] = [
  ["milk", "doodh", "glass of milk"],
  ["curd", "dahi", "yogurt", "yoghurt", "raita"],
  ["buttermilk", "chaas", "chhaas", "lassi"],
  ["egg", "eggs", "anda", "ande", "omelette", "omelet", "bhurji"],
  ["paneer"],
  ["soy milk"],
  ["tofu"],
  ["peas", "matar", "mutter"],
  ["dal", "daal", "sambar", "rajma", "chole"],
  ["lemon", "nimbu"],
  ["chana", "roasted chana"],
  ["dates", "khajoor"],
  ["ragi", "nachni"],
  ["bajra"],
  ["til", "sesame"],
  ["peanut", "peanuts", "moongfali"],
  ["fruit", "guava", "amrood", "orange", "santra", "apple", "banana", "kela", "papaya"],
  ["soup"],
  ["palak", "spinach"],
  ["methi"],
  ["daylight", "sunlight", "dhoop", "walk outside", "went outside"],
];
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const word = (w: string) => new RegExp(`\\b${escapeRe(w)}\\b`, "i");

/** True if a suggestion names a food the person already had today (in any of its names). */
export function alreadyHad(suggestion: string, eatenText: string) {
  return SAME_FOOD.some((names) => names.some((n) => word(n).test(suggestion)) && names.some((n) => word(n).test(eatenText)));
}

/** Everything the person wrote or Petal read for today's meals, as one text. */
export function eatenToday(day: DayMeals) {
  return MEALS.map((m) => day[m.id])
    .filter((m): m is Meal => Boolean(m) && !m!.skipped)
    .map((m) => `${m.items.map((i) => i.name).join(", ")} ${m.note}`)
    .join(" | ");
}

/** Nutrients today's meals already brought, from the food groups Petal recognised. */
export function coveredToday(day: DayMeals): Set<Nutrient> {
  const out = new Set<Nutrient>();
  for (const m of MEALS) {
    for (const it of day[m.id]?.skipped ? [] : (day[m.id]?.items ?? [])) {
      for (const g of it.groups) for (const n of CHECKIN_GROUPS.find((c) => c.id === g)?.gives ?? []) out.add(n);
    }
  }
  return out;
}

/** Something to add to a quick or fast-food meal. Never "eat less of". */
const ADD_TO: { re: RegExp; idea: string; styles?: FoodStyle[] }[] = [
  { re: /maggi|noodle|chowmein|hakka/i, idea: "an egg or a handful of peas cooked into the noodles", styles: EGG },
  { re: /maggi|noodle|chowmein|hakka/i, idea: "a handful of peas or some paneer cooked into the noodles" },
  { re: /maggi|noodle|chowmein|hakka/i, idea: "a handful of peas or some tofu cooked into the noodles", styles: ["vegan"] },
  { re: /pizza|burger|sandwich/i, idea: "a glass of buttermilk or a fruit alongside" },
  { re: /pizza|burger|sandwich/i, idea: "a fruit alongside, like guava or an orange" },
  { re: /momo/i, idea: "a bowl of clear soup or a fruit alongside" },
  { re: /samosa|pakora|kachori|chips|biscuit/i, idea: "a fruit or a handful of roasted chana alongside" },
  { re: /dosa|idli|uttapam/i, idea: "an extra bowl of sambar, which brings dal" },
  { re: /paratha/i, idea: "a bowl of curd with the paratha" },
  { re: /paratha/i, idea: "some peanut or til chutney with the paratha" },
];

const MEAL_WORD: Record<MealId, string> = { breakfast: "breakfast", lunch: "lunch", snack: "your evening snack", dinner: "dinner" };

/**
 * A short, honest note about the day so far. It only credits foods the person actually named.
 * Never mentions amounts or judges a meal.
 */
export function reflectDay(day: DayMeals, focus: Nutrient[], style: FoodStyle, nextMeal: MealId | null) {
  const eaten = MEALS.filter((m) => day[m.id] && !day[m.id]!.skipped);
  if (eaten.length === 0) return null;

  const credits: string[] = [];
  const covered = new Set<Nutrient>();
  for (const n of focus) {
    for (const m of eaten) {
      const item = day[m.id]!.items.find((it) =>
        it.groups.some((g) => CHECKIN_GROUPS.find((c) => c.id === g)?.gives.includes(n)),
      );
      if (item) {
        covered.add(n);
        credits.push(`${item.name.toLowerCase()} at ${m.id === "snack" ? "snack time" : m.label.toLowerCase()} brought ${NUTRIENT_WORDS[n]}`);
        break;
      }
    }
  }

  const line = credits.length
    ? `${cap(joinAnd(credits.slice(0, 2)))}.`
    : eaten.length === 1
      ? "Logged. Every meal counts, quick ones too."
      : "Logged. Every meal counts.";

  // An idea for the next meal: first an add-on to a quick meal they had, else a focus nutrient still missing.
  const when = nextMeal ? `At ${MEAL_WORD[nextMeal]}` : "Tomorrow";
  const allText = eatenToday(day);
  const addOn = ADD_TO.find(
    (a) => a.re.test(allText) && (!a.styles || a.styles.includes(style)) && fitsStyle(a.idea, style) && !alreadyHad(a.idea, allText),
  );
  const missing = focus.find((n) => !covered.has(n));
  const idea = addOn
    ? `Next time, try ${addOn.idea}.`
    : missing && nextIdea(missing, style, allText)
      ? `${when}, ${nextIdea(missing, style, allText)}.`
      : undefined;
  return { line, idea };
}

/** Ideas for a nutrient still missing today, in order; the first that fits their food style is used. */
const NEXT_IDEAS: Partial<Record<Nutrient, string[]>> = {
  b12: ["an egg or a bowl of curd would bring some B12", "a bowl of curd or a glass of milk would bring some B12", "a glass of fortified soy milk would bring some B12"],
  iron: ["a bowl of dal with a squeeze of lemon helps with iron"],
  vitamin_d: ["a few minutes in the daylight helps with vitamin D"],
  calcium: ["a glass of buttermilk adds calcium", "some til chutney or a ragi roti adds calcium"],
  fibre: ["a bajra or ragi roti adds fibre"],
  folate: ["some palak or methi brings folate"],
};
const nextIdea = (n: Nutrient, style: FoodStyle, eaten = "") => NEXT_IDEAS[n]?.find((i) => fitsStyle(i, style) && !alreadyHad(i, eaten));

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const joinAnd = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
