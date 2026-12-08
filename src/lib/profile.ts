"use client";

import { profile as sample, type Profile } from "./data";
import { useStored } from "./store";

export const PROFILE_KEY = "petal.profile";

/** The person's own details, kept on this phone. Starts from the sample until they edit it. */
export function useProfile(): [Profile, (p: Profile) => void] {
  const [saved, setSaved] = useStored<Partial<Profile> | null>(PROFILE_KEY, null);
  const merged: Profile = saved ? { ...sample, ...saved, routine: { ...sample.routine, ...saved.routine } } : sample;
  return [merged, (p) => setSaved(p)];
}

export function readProfile(): Profile {
  try {
    const saved = JSON.parse(localStorage.getItem(PROFILE_KEY) ?? "null") as Partial<Profile> | null;
    return saved ? { ...sample, ...saved, routine: { ...sample.routine, ...saved.routine } } : sample;
  } catch {
    return sample;
  }
}

/** Every key Petal stores on this phone starts with this. */
export function deleteEverything() {
  for (const k of Object.keys(localStorage)) if (k.startsWith("petal.")) localStorage.removeItem(k);
}
