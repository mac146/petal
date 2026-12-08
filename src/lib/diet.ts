import type { FoodStyle } from "./kb";

/**
 * What each food style leaves out, as words to look for in a suggestion.
 * Jain: no meat, fish or egg, and no root vegetables, onion or garlic.
 * Vegan: no meat, fish, egg, or dairy.
 */
const MEAT = ["egg", "eggs", "anda", "omelette", "omelet", "bhurji", "chicken", "fish", "machli", "mutton", "meat", "keema", "prawn", "prawns", "tuna", "salmon"];
const ROOTS = ["aloo", "potato", "potatoes", "onion", "onions", "pyaz", "pyaaz", "garlic", "lahsun", "carrot", "carrots", "gajar", "beetroot", "chukandar", "mooli", "radish", "shakarkandi", "sweet potato", "arbi", "jimikand", "yam", "ginger", "adrak"];
const DAIRY = ["curd", "dahi", "raita", "paneer", "lassi", "buttermilk", "chaas", "chhaas", "ghee", "cheese", "butter", "kheer", "cow milk", "glass of milk", "milk"];

const LEAVES_OUT: Record<FoodStyle, string[]> = {
  nonveg: [],
  egg: MEAT.filter((w) => !["egg", "eggs", "anda", "omelette", "omelet", "bhurji"].includes(w)),
  veg: MEAT,
  jain: [...MEAT, ...ROOTS],
  vegan: [...MEAT, ...DAIRY],
};

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const PATTERNS = Object.fromEntries(
  (Object.keys(LEAVES_OUT) as FoodStyle[]).map((k) => [
    k,
    LEAVES_OUT[k].length
      ? new RegExp(`(?<!(soy|oat|almond|coconut|peanut|cashew)\\s)\\b(${LEAVES_OUT[k].map(escape).join("|")})\\b`, "i")
      : null,
  ]),
) as Record<FoodStyle, RegExp | null>;

/** True if this food or dish name fits the person's food style. */
export function fitsStyle(text: string, style: FoodStyle) {
  return !PATTERNS[style]?.test(text);
}

/** Saying what someone doesn't eat is fine ("you don't eat eggs"); suggesting it is not. */
const NEGATED = /\b(don'?t|do not|doesn'?t|no|not|without|instead of|skip|leave out|isn'?t|aren'?t|never)\b/i;

/** The first sentence that suggests a food outside the person's style, if any. */
export function styleClash(reply: string, style: FoodStyle): string | null {
  const re = PATTERNS[style];
  if (!re) return null;
  for (const sentence of reply.split(/(?<=[.!?\n])\s+/)) {
    if (re.test(sentence) && !NEGATED.test(sentence)) return sentence.trim();
  }
  return null;
}

export const STYLE_RULE: Record<FoodStyle, string> = {
  nonveg: "They eat everything: vegetarian food, eggs, chicken, fish and meat.",
  egg: "Vegetarian plus eggs. Never suggest chicken, fish or meat.",
  veg: "Vegetarian. Never suggest egg, chicken, fish or meat.",
  jain: "Jain. Never suggest egg, chicken, fish or meat, or root vegetables: potato (aloo), onion, garlic, carrot, beetroot, radish, ginger, sweet potato. Dairy is fine.",
  vegan: "Vegan. Never suggest egg, chicken, fish or meat, or dairy: milk, curd, paneer, ghee, butter, lassi, buttermilk. Plant milks like soy milk are fine.",
};
