import { dayKey, writeStored } from "./store";

export type DayLog = {
  energy?: string;
  feel: string[];
  sleep?: string;
  period?: boolean;
  flow?: string;
  /** Old word scale (None/Mild/Strong); new logs use painLevel. */
  pain?: string;
  /** Period pain, 0 (none) to 10 (worst). */
  painLevel?: number;
  /** Body signs around the cycle: cramps, bloating, a positive ovulation test… */
  cycleSigns?: string[];
  /** Anything else the person mentioned, e.g. through Ask. */
  notes?: string[];
};

export const LOGS_KEY = "petal.logs";
export const ENERGY = ["Good", "Okay", "Tired"];
export const FEEL = ["Calm", "Happy", "Low", "Anxious", "Irritable", "Dizzy", "Headache", "Cramps"];
export const SLEEP = ["Slept well", "Restless", "Poor"];
export const FLOW = ["Light", "Medium", "Heavy"];
export const PAIN = ["None", "Mild", "Strong"];

/** Add something the person mentioned to today's log: a known button if it matches, else a note. */
export function addToTodaysLog(symptom: string) {
  const s = symptom.trim();
  if (!s) return;
  const today = dayKey();
  writeStored<Record<string, DayLog>>(LOGS_KEY, (all) => {
    const logs = all ?? {};
    const log: DayLog = { ...logs[today], feel: logs[today]?.feel ?? [] };
    const feel = FEEL.find((f) => f.toLowerCase() === s.toLowerCase() || (f === "Headache" && /head ?ache/i.test(s)));
    if (/^(tired|exhausted|fatigue|fatigued|low energy|sleepy)$/i.test(s)) log.energy = "Tired";
    else if (feel) log.feel = log.feel.includes(feel) ? log.feel : [...log.feel, feel];
    else {
      const notes = log.notes ?? [];
      log.notes = notes.some((n) => n.toLowerCase() === s.toLowerCase()) ? notes : [...notes, s];
    }
    return { ...logs, [today]: log };
  });
}
