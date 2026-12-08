import type { Profile } from "./data";

export type Reminder = { id: string; time: string; title: string; body: string; kind: "meal" | "custom" };

export const REMINDERS_KEY = "petal.reminders";
/** Meal reminders the person switched off, by id. */
export const MEAL_OFF_KEY = "petal.mealRemindersOff";

const MEAL_TEXT: { id: string; at: keyof Profile["routine"]; title: string; body: string; discreet: string }[] = [
  { id: "meal-breakfast", at: "breakfast", title: "Breakfast", body: "Anything you like. Tell Petal what you had when you can.", discreet: "A small reminder from Petal." },
  { id: "meal-lunch", at: "lunch", title: "Lunch", body: "Anything you like. Some dal or a fruit alongside would be lovely.", discreet: "A small reminder from Petal." },
  { id: "meal-snack", at: "snack", title: "Tea break", body: "A short walk outside in the daylight?", discreet: "Time for a short break." },
  { id: "meal-dinner", at: "dinner", title: "Dinner", body: "Whatever's cooking at home is perfect.", discreet: "A small reminder from Petal." },
];

/** Meal-time reminders follow the person's own meal times. */
export function mealReminders(profile: Profile, discreet: boolean): Reminder[] {
  return MEAL_TEXT.map((m) => ({
    id: m.id,
    time: profile.routine[m.at],
    title: discreet ? "Petal" : m.title,
    body: discreet ? m.discreet : m.body,
    kind: "meal" as const,
  }));
}

export function allReminders(profile: Profile, custom: Reminder[], off: string[], discreet: boolean) {
  const shown = (r: Reminder) => (discreet ? { ...r, title: "Petal", body: "A small reminder from Petal." } : r);
  return [...mealReminders(profile, discreet).filter((r) => !off.includes(r.id)), ...custom.map(shown)].sort((a, b) =>
    a.time.localeCompare(b.time),
  );
}

/** The next reminder after now, or the first one tomorrow. */
export function nextReminder(list: Reminder[], hm: string) {
  return list.find((r) => r.time > hm) ?? list[0];
}

export const fmtTime = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  const d = new Date();
  d.setHours(h, m);
  return d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
};
