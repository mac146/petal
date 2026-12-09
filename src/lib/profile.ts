"use client";

import type { Profile } from "./data";
import { clearMirror } from "./mirror";
import { useStored } from "./store";

export const PROFILE_KEY = "petal.profile";

/** A new person before setup: nothing about them assumed. */
export const BLANK: Profile = {
  name: "",
  age: 0,
  concerns: [],
  focus: [],
  foodStyle: "veg",
  allergies: [],
  dislikes: [],
  usualFoods: [],
  routine: { wake: "07:00", breakfast: "08:30", lunch: "13:30", snack: "17:30", dinner: "20:30", sleep: "23:00" },
  medicines: [],
  adviceGiven: [],
  cycleTracking: false,
};

const merge = (saved: Partial<Profile> | null): Profile =>
  saved ? { ...BLANK, ...saved, routine: { ...BLANK.routine, ...saved.routine } } : BLANK;

/** The person's own details, kept on this phone. */
export function useProfile(): [Profile, (p: Profile) => void] {
  const [saved, setSaved] = useStored<Partial<Profile> | null>(PROFILE_KEY, null);
  return [merge(saved), (p) => setSaved(p)];
}

/** False until the person has finished setup. */
export function useOnboarded() {
  const [saved] = useStored<Partial<Profile> | null>(PROFILE_KEY, null);
  return Boolean(saved?.name);
}

export function readProfile(): Profile {
  try {
    return merge(JSON.parse(localStorage.getItem(PROFILE_KEY) ?? "null"));
  } catch {
    return BLANK;
  }
}

/** Every key Petal stores on this phone starts with this. */
export async function deleteEverything() {
  for (const k of Object.keys(localStorage)) if (k.startsWith("petal.")) localStorage.removeItem(k);
  await clearMirror();
}
