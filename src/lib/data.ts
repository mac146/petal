/**
 * Sample data for the prototype. Replaced by Supabase tables later.
 * Names and values are made up.
 */
import type { FoodStyle, Nutrient } from "./kb";
import { fitsStyle } from "./diet";

export type Profile = {
  name: string;
  age: number;
  sexAtBirth?: "female" | "male" | "intersex";
  /** How they describe themselves, if they chose to say. Only used to offer cycle tracking. */
  gender?: "woman" | "man" | "nonbinary" | "unsaid";
  concerns: string[];
  focus: Nutrient[]; // nutrients flagged by reports
  foodStyle: FoodStyle;
  allergies: string[];
  dislikes: string[];
  usualFoods: string[];
  routine: { wake: string; breakfast: string; lunch: string; snack: string; dinner: string; sleep: string };
  medicines: { name: string; when: string }[];
  adviceGiven: string[];
  cycleTracking: boolean;
};

export const profile: Profile = {
  name: "Riya",
  age: 18,
  sexAtBirth: "female",
  concerns: ["Low vitamins", "Period concerns", "Cholesterol"],
  focus: ["b12", "vitamin_d", "iron"],
  foodStyle: "egg",
  allergies: [],
  dislikes: ["karela"],
  usualFoods: ["Roti", "Rice", "Dal", "Sabzi", "Dosa", "Indo-Chinese", "Fast food"],
  routine: { wake: "07:30", breakfast: "08:30", lunch: "13:30", snack: "17:30", dinner: "20:30", sleep: "23:30" },
  medicines: [],
  adviceGiven: [],
  cycleTracking: true,
};

export type LabResult = {
  test: string;
  plain: string;
  value: number;
  unit: string;
  low: number | null;
  high: number | null;
  previous?: { value: number; date: string };
};

export const latestReport = {
  lab: "City Diagnostics",
  date: "2026-11-24",
  results: [
    { test: "Vitamin B12", plain: "Helps make blood and keeps nerves healthy", value: 182, unit: "pg/mL", low: 211, high: 911, previous: { value: 165, date: "Aug" } },
    { test: "Vitamin D", plain: "Helps your body use calcium", value: 14, unit: "ng/mL", low: 30, high: 100 },
    { test: "Haemoglobin", plain: "Carries oxygen in your blood", value: 11.2, unit: "g/dL", low: 12, high: 15, previous: { value: 10.9, date: "Aug" } },
    { test: "Ferritin", plain: "Your body's iron store", value: 9, unit: "ng/mL", low: 13, high: 150 },
    { test: "Total cholesterol", plain: "All the cholesterol in your blood", value: 212, unit: "mg/dL", low: null, high: 200 },
    { test: "LDL", plain: "The kind that can build up in blood vessels", value: 138, unit: "mg/dL", low: null, high: 100 },
    { test: "HDL", plain: "The helpful kind of cholesterol", value: 52, unit: "mg/dL", low: 40, high: null },
    { test: "TSH", plain: "Shows how your thyroid is working", value: 2.1, unit: "µIU/mL", low: 0.4, high: 4.0 },
  ] satisfies LabResult[],
};

export type PlanItem = {
  id: string;
  moment: "Breakfast" | "Lunch" | "Evening" | "Dinner" | "Anytime";
  text: string;
  why: string;
  source: string;
  /** Only for these food styles. Items are also checked against what each style leaves out. */
  styles?: FoodStyle[];
  /** What it mainly brings. Skipped on days these are already covered. */
  gives?: Nutrient[];
};

export const weekPlan: PlanItem[] = [
  { id: "p1", moment: "Breakfast", text: "An egg, any way you like", why: "Eggs are one of the easiest sources of B12.", source: "IFCT 2017", gives: ["b12", "protein"] },
  { id: "p1b", moment: "Breakfast", text: "A glass of milk or a bowl of curd with breakfast", why: "Milk and curd bring calcium and some B12.", source: "IFCT 2017", styles: ["veg", "jain"], gives: ["b12", "calcium"] },
  { id: "p1c", moment: "Breakfast", text: "Fortified soy milk with breakfast", why: "Many soy milks have B12 and calcium added. Check the label.", source: "ICMR-NIN 2024", styles: ["vegan"], gives: ["b12", "calcium"] },
  { id: "p2", moment: "Lunch", text: "Add a bowl of curd to roti-sabzi or dal-chawal", why: "Curd brings calcium and some B12 to a meal you already have.", source: "IFCT 2017", gives: ["calcium", "b12"] },
  { id: "p2b", moment: "Lunch", text: "Til or peanut chutney with roti-sabzi", why: "Til (sesame) adds calcium and iron to a meal you already have.", source: "IFCT 2017", styles: ["vegan"], gives: ["calcium", "iron"] },
  { id: "p3", moment: "Lunch", text: "A squeeze of lemon on your dal", why: "Vitamin C helps your body take in the iron from dal.", source: "ICMR-NIN 2024" },
  { id: "p4", moment: "Evening", text: "15–20 minutes outside in daylight", why: "Your skin makes vitamin D in sunlight.", source: "ICMR-NIN 2024", gives: ["vitamin_d"] },
  { id: "p5", moment: "Evening", text: "Roasted chana or a few dates with your evening tea", why: "An easy snack that adds iron and keeps you going till dinner.", source: "IFCT 2017", gives: ["iron"] },
  { id: "p6", moment: "Dinner", text: "A ragi or bajra roti once or twice this week", why: "Millets add iron, calcium and fibre. Fibre is kind to cholesterol.", source: "IFCT 2017", gives: ["iron", "calcium", "fibre"] },
];

/** The plan items that fit someone's food style. */
export function planFor(style: FoodStyle) {
  return weekPlan.filter((p) => (!p.styles || p.styles.includes(style)) && fitsStyle(`${p.text} ${p.why}`, style));
}

export const reminders = [
  { time: "13:30", title: "Lunch time", body: "Anything you like. Some dal or a fruit alongside would be lovely." },
  { time: "17:30", title: "Tea break", body: "A short walk outside in the daylight?" },
  { time: "20:30", title: "Dinner", body: "Whatever's cooking at home is perfect." },
];
