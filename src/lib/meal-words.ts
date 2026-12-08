/**
 * Instant, offline matching of everyday food words (English, Hindi, Hinglish)
 * to check-in food groups. Used while the person types; the meal-reader agent
 * refines it on save when Gemini is available.
 */
const WORDS: Record<string, string[]> = {
  dal: ["dal", "daal", "rajma", "chole", "chhole", "chana dal", "sambar", "sambhar", "moong", "masoor", "toor", "arhar", "urad", "lentil", "beans", "lobia", "sprouts"],
  dairy: ["curd", "dahi", "raita", "lassi", "chaas", "chhaas", "buttermilk", "milk", "doodh", "paneer", "cheese", "yogurt", "yoghurt", "kadhi", "kheer", "shrikhand"],
  greens: ["palak", "spinach", "methi", "saag", "sarson", "bathua", "greens", "leafy", "moringa", "drumstick leaves", "amaranth", "chaulai"],
  fruit: ["fruit", "apple", "banana", "kela", "orange", "santra", "mosambi", "guava", "amrood", "papaya", "papita", "mango", "aam", "pomegranate", "anaar", "anar", "grapes", "watermelon", "chikoo", "amla", "pear", "kiwi", "berries"],
  egg: ["egg", "eggs", "anda", "ande", "omelette", "omelet", "anda bhurji", "egg bhurji"],
  fishmeat: ["chicken", "fish", "machli", "mutton", "meat", "prawn", "prawns", "keema", "tuna", "salmon"],
  millet: ["ragi", "nachni", "bajra", "jowar", "oats", "millet", "millets", "kodo", "foxtail"],
  nuts: ["peanut", "peanuts", "moongfali", "mungfali", "almond", "almonds", "badam", "walnut", "akhrot", "cashew", "kaju", "roasted chana", "seeds", "til", "flaxseed", "alsi", "chikki", "dates", "khajoor"],
  sun: ["sun", "sunlight", "sunshine", "dhoop", "walk outside", "went outside"],
};

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const PATTERNS = Object.entries(WORDS).map(
  ([id, words]) => [id, new RegExp(`\\b(${words.map(escape).join("|")})\\b`, "i")] as const,
);

/** Group ids whose words appear in the text. */
export function matchGroups(text: string): string[] {
  if (!text.trim()) return [];
  return PATTERNS.filter(([, re]) => re.test(text)).map(([id]) => id);
}
