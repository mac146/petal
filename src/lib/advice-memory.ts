import { addDays } from "./cycle";
import { writeStored } from "./store";

/**
 * What she told Petal about its food ideas, so they get more hers over time:
 * ideas she hid, ideas she tried (and for what), whether they helped, and what was shown on recent days.
 * Lives in her browser with the rest of her data (and in her safe copy).
 */
export const ADVICE_KEY = "petal.advice";

export type Tried = { day: string; id: string; text: string; /** What it was for, e.g. ["cramps"]. */ for: string[]; answered?: boolean };

export type AdviceMemory = {
  hidden?: string[];
  tried?: Tried[];
  /** +1 for every "it helped", −1 for every "not really". */
  rated?: Record<string, number>;
  /** Food ids shown each day, for the last week. */
  shown?: Record<string, string[]>;
};

const update = (fn: (m: AdviceMemory) => AdviceMemory) => writeStored<AdviceMemory>(ADVICE_KEY, (m) => fn(m ?? {}));

export function hideIdea(id: string) {
  update((m) => ({ ...m, hidden: [...new Set([...(m.hidden ?? []), id])] }));
}

export function showHiddenAgain() {
  update((m) => ({ ...m, hidden: [] }));
}

export function tryIdea(day: string, id: string, text: string, reasons: string[]) {
  update((m) => {
    const rest = (m.tried ?? []).filter((t) => !(t.day === day && t.id === id));
    return { ...m, tried: [...rest, { day, id, text, for: reasons }].slice(-60) };
  });
}

export function untryIdea(day: string, id: string) {
  update((m) => ({ ...m, tried: (m.tried ?? []).filter((t) => !(t.day === day && t.id === id)) }));
}

export function answerTried(t: Tried, helped: boolean | null) {
  update((m) => {
    const rated = { ...m.rated };
    if (helped !== null) rated[t.id] = Math.max(-3, Math.min(5, (rated[t.id] ?? 0) + (helped ? 1 : -1)));
    const tried = (m.tried ?? []).map((x) => (x.day === t.day && x.id === t.id ? { ...x, answered: true } : x));
    return { ...m, rated, tried };
  });
}

/** Something she tried in the last two days that Petal hasn't asked about yet. */
export function pendingQuestion(m: AdviceMemory, today: string): Tried | undefined {
  const from = addDays(today, -2);
  return (m.tried ?? [])
    .filter((t) => !t.answered && t.day < today && t.day >= from)
    .sort((a, b) => b.day.localeCompare(a.day))[0];
}

/** Remember what was shown today. Returns the same object when nothing changed, so callers can skip the write. */
export function recordShown(m: AdviceMemory, today: string, ids: string[]): AdviceMemory {
  if ((m.shown?.[today] ?? []).join() === ids.join()) return m;
  const keep = addDays(today, -7);
  const shown = Object.fromEntries(Object.entries(m.shown ?? {}).filter(([d]) => d >= keep));
  return { ...m, shown: { ...shown, [today]: ids } };
}

export function saveShown(today: string, ids: string[]) {
  update((m) => recordShown(m, today, ids));
}
