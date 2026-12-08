/**
 * Diet knowledge base (DRAFT).
 *
 * Every entry must be checked line by line against its source before real use,
 * and ideally reviewed once by a registered dietitian. `reviewed` tracks that.
 * Sources:
 *   NIN-2024  ICMR-NIN, Dietary Guidelines for Indians (2024)
 *   IFCT-2017 NIN, Indian Food Composition Tables (2017)
 */

export type Nutrient = "iron" | "b12" | "vitamin_d" | "calcium" | "folate" | "vitamin_c" | "fibre" | "protein";
export type FoodStyle = "veg" | "egg" | "nonveg" | "jain" | "vegan";

export type Food = {
  id: string;
  name: string;
  aka?: string;
  goodSourceOf: Nutrient[];
  styles: FoodStyle[]; // diets this food fits
  allergens?: string[];
  pairing?: string;
  source: "NIN-2024" | "IFCT-2017";
  reviewed: boolean;
};

const ALL: FoodStyle[] = ["veg", "egg", "nonveg", "jain", "vegan"];
const VEG: FoodStyle[] = ["veg", "egg", "nonveg", "jain"];

export const FOODS: Food[] = [
  { id: "curd", name: "Curd", aka: "dahi", goodSourceOf: ["calcium", "b12", "protein"], styles: VEG, allergens: ["milk"], source: "IFCT-2017", reviewed: false },
  { id: "paneer", name: "Paneer", goodSourceOf: ["calcium", "protein", "b12"], styles: VEG, allergens: ["milk"], source: "IFCT-2017", reviewed: false },
  { id: "milk", name: "Milk or buttermilk", aka: "doodh, chaas", goodSourceOf: ["calcium", "b12"], styles: VEG, allergens: ["milk"], source: "IFCT-2017", reviewed: false },
  { id: "egg", name: "Egg", aka: "anda", goodSourceOf: ["b12", "protein", "vitamin_d"], styles: ["egg", "nonveg"], allergens: ["egg"], source: "IFCT-2017", reviewed: false },
  { id: "fish", name: "Fish", aka: "machli", goodSourceOf: ["b12", "vitamin_d", "protein"], styles: ["nonveg"], allergens: ["fish"], source: "IFCT-2017", reviewed: false },
  { id: "chicken", name: "Chicken", goodSourceOf: ["b12", "protein"], styles: ["nonveg"], source: "IFCT-2017", reviewed: false },
  { id: "palak", name: "Palak (spinach)", goodSourceOf: ["iron", "folate"], styles: ["veg", "egg", "nonveg", "vegan"], pairing: "Add lemon or tomato: vitamin C helps your body take in the iron.", source: "IFCT-2017", reviewed: false },
  { id: "methi", name: "Methi leaves", goodSourceOf: ["iron", "folate", "fibre"], styles: ALL, pairing: "Lovely in roti dough or as methi thepla.", source: "IFCT-2017", reviewed: false },
  { id: "rajma", name: "Rajma", goodSourceOf: ["iron", "protein", "fibre", "folate"], styles: ["veg", "egg", "nonveg", "vegan"], pairing: "With rice and a squeeze of lemon.", source: "IFCT-2017", reviewed: false },
  { id: "chole", name: "Chole (chickpeas)", goodSourceOf: ["iron", "protein", "fibre", "folate"], styles: ALL, source: "IFCT-2017", reviewed: false },
  { id: "dal", name: "Dal (any)", goodSourceOf: ["protein", "iron", "fibre", "folate"], styles: ALL, pairing: "A squeeze of lemon on top helps iron absorption.", source: "NIN-2024", reviewed: false },
  { id: "ragi", name: "Ragi", aka: "nachni", goodSourceOf: ["calcium", "iron", "fibre"], styles: ALL, pairing: "As ragi roti, dosa or porridge.", source: "IFCT-2017", reviewed: false },
  { id: "bajra", name: "Bajra roti", goodSourceOf: ["iron", "fibre"], styles: ALL, source: "IFCT-2017", reviewed: false },
  { id: "besan", name: "Besan chilla or roti", goodSourceOf: ["protein", "iron", "folate"], styles: ALL, source: "IFCT-2017", reviewed: false },
  { id: "oats", name: "Oats", goodSourceOf: ["fibre"], styles: ALL, pairing: "Masala oats or oats porridge.", source: "NIN-2024", reviewed: false },
  { id: "til", name: "Til (sesame) chutney or laddoo", goodSourceOf: ["calcium", "iron"], styles: ALL, allergens: ["sesame"], source: "IFCT-2017", reviewed: false },
  { id: "peanuts", name: "Peanuts or peanut chutney", goodSourceOf: ["protein", "folate"], styles: ALL, allergens: ["peanut"], source: "IFCT-2017", reviewed: false },
  { id: "chana", name: "Roasted chana", goodSourceOf: ["iron", "protein", "fibre"], styles: ALL, source: "IFCT-2017", reviewed: false },
  { id: "amla", name: "Amla", goodSourceOf: ["vitamin_c"], styles: ALL, source: "IFCT-2017", reviewed: false },
  { id: "guava", name: "Guava", aka: "amrood", goodSourceOf: ["vitamin_c", "fibre"], styles: ALL, source: "IFCT-2017", reviewed: false },
  { id: "orange", name: "Orange or mosambi", goodSourceOf: ["vitamin_c"], styles: ALL, source: "IFCT-2017", reviewed: false },
  { id: "dates", name: "Dates", aka: "khajoor", goodSourceOf: ["fibre"], styles: ALL, source: "IFCT-2017", reviewed: false },
  { id: "sambar", name: "Sambar with vegetables", goodSourceOf: ["protein", "fibre", "iron"], styles: ALL, source: "NIN-2024", reviewed: false },
  { id: "mushroom", name: "Mushrooms (sun-dried)", goodSourceOf: ["vitamin_d"], styles: ["veg", "egg", "nonveg", "vegan"], source: "NIN-2024", reviewed: false },
];

/** Meal add-ons built around what people already eat. */
export const ADD_ONS: { meal: string; addOn: string; foods: string[]; styles?: FoodStyle[] }[] = [
  { meal: "Roti, sabzi, dal", addOn: "a bowl of curd", foods: ["curd"] },
  { meal: "Dal-chawal", addOn: "a squeeze of lemon on the dal", foods: ["dal", "orange"] },
  { meal: "Rice with rajma or chole", addOn: "a side of palak or methi", foods: ["palak", "methi"] },
  { meal: "Roti", addOn: "a bajra, ragi or besan roti now and then", foods: ["bajra", "ragi", "besan"] },
  { meal: "Dosa or idli", addOn: "sambar with vegetables and peanut or til chutney", foods: ["sambar", "peanuts", "til"] },
  { meal: "Noodles or fried rice", addOn: "an egg tossed in", foods: ["egg"] },
  { meal: "Noodles or fried rice", addOn: "paneer or extra vegetables tossed in", foods: ["paneer"] },
  { meal: "Noodles or fried rice", addOn: "tofu or extra vegetables tossed in", foods: [], styles: ["vegan"] as FoodStyle[] },
  { meal: "Fast food", addOn: "a glass of lassi or buttermilk alongside", foods: ["milk"] },
  { meal: "Fast food", addOn: "a fruit alongside, like guava or an orange", foods: ["guava", "orange"] },
  { meal: "Evening snack", addOn: "roasted chana, peanuts or a few dates", foods: ["chana", "peanuts", "dates"] },
];

/** Plain-words explanations of common report terms. Draft: check before use. */
export const TERMS: Record<string, string> = {
  "vitamin b12": "A vitamin your body needs to make healthy blood cells and keep nerves working. It comes mainly from milk, curd, paneer, eggs, fish and meat.",
  "vitamin d": "A vitamin that helps your body use calcium for strong bones. Your skin makes it in sunlight; a few foods have some.",
  haemoglobin: "The part of red blood cells that carries oxygen around your body. When it is low, people often feel tired or dizzy.",
  ferritin: "A measure of how much iron your body has stored for later.",
  "total cholesterol": "The total amount of cholesterol, a fat-like substance, in your blood.",
  ldl: "The kind of cholesterol that can build up in blood vessels when it is high.",
  hdl: "The kind of cholesterol that helps carry extra cholesterol away. Higher is usually better.",
  tsh: "A hormone that shows how hard your thyroid gland is being asked to work.",
};

/** Daily check-in food groups (tap chips). */
export const CHECKIN_GROUPS: { id: string; label: string; short: string; gives: Nutrient[]; styles: FoodStyle[] }[] = [
  { id: "dal", label: "Dal, rajma or chole", short: "dal", gives: ["iron", "protein"], styles: ALL },
  { id: "dairy", label: "Curd, milk or paneer", short: "curd or milk", gives: ["calcium", "b12"], styles: VEG },
  { id: "greens", label: "Leafy greens", short: "greens", gives: ["iron", "folate"], styles: ALL },
  { id: "fruit", label: "A fruit", short: "fruit", gives: ["vitamin_c"], styles: ALL },
  { id: "egg", label: "Egg", short: "egg", gives: ["b12", "protein"], styles: ["egg", "nonveg"] },
  { id: "fishmeat", label: "Fish or chicken", short: "fish or chicken", gives: ["b12", "protein"], styles: ["nonveg"] },
  { id: "millet", label: "Ragi, bajra or oats", short: "millets", gives: ["iron", "calcium", "fibre"], styles: ALL },
  { id: "nuts", label: "Nuts, seeds or chana", short: "nuts or chana", gives: ["iron", "protein"], styles: ALL },
  { id: "sun", label: "Some sunlight", short: "sunlight", gives: ["vitamin_d"], styles: ALL },
];

export const NUTRIENT_WORDS: Record<Nutrient, string> = {
  iron: "iron",
  b12: "B12",
  vitamin_d: "vitamin D",
  calcium: "calcium",
  folate: "folate",
  vitamin_c: "vitamin C",
  fibre: "fibre",
  protein: "protein",
};

export function searchFoods(opts: { nutrient?: Nutrient; style?: FoodStyle; exclude?: string[] }) {
  return FOODS.filter(
    (f) =>
      (!opts.nutrient || f.goodSourceOf.includes(opts.nutrient)) &&
      (!opts.style || f.styles.includes(opts.style)) &&
      !(f.allergens ?? []).some((a) => opts.exclude?.includes(a)) &&
      !opts.exclude?.includes(f.id),
  );
}
