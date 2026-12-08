import { CHECKIN_GROUPS, NUTRIENT_WORDS, type Nutrient } from "./kb";

export type Eating = "enough" | "less" | "hard";
export type CheckIn = {
  groups: string[];
  eating?: Eating;
  /** What the person wrote in their own words. */
  note?: string;
  /** Foods the meal reader found in the note (names only, never amounts). */
  foods?: string[];
  /** A safety message for something in the note. */
  care?: { level: "urgent" | "support"; message: string };
};

const NEXT_IDEA: Partial<Record<Nutrient, string>> = {
  b12: "an egg or a bowl of curd would bring some B12",
  iron: "a squeeze of lemon on your dal helps with iron",
  vitamin_d: "a few minutes in the daylight helps with vitamin D",
  calcium: "a glass of buttermilk adds calcium",
};

/** One warm, specific sentence about today's variety. Never about amounts. */
export function reflect(c: CheckIn, focus: Nutrient[]) {
  const picked = CHECKIN_GROUPS.filter((g) => c.groups.includes(g.id));
  const covered: { n: Nutrient; by: string }[] = [];
  for (const n of focus) {
    const g = picked.find((p) => p.gives.includes(n));
    if (g) covered.push({ n, by: g.short });
  }
  const missing = focus.find((n) => !covered.some((x) => x.n === n));
  const idea = missing ? NEXT_IDEA[missing] : undefined;

  let line: string;
  if (covered.length === 0) {
    line = picked.length
      ? "Every bit of variety counts, and you added some today."
      : c.note?.trim() || c.foods?.length
        ? "Thanks for telling me what you had. Every meal counts."
        : "Thanks for checking in. Every day counts, even quiet ones.";
  } else {
    const parts = covered.map((x) => `${x.by} brought ${NUTRIENT_WORDS[x.n]}`);
    line = `${cap(joinAnd(parts))} today.`;
  }
  return { line, idea: idea ? `Tomorrow, ${idea}.` : undefined };
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const joinAnd = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

export const NUMBER_WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven"];
