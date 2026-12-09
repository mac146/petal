"use client";

import { writeStored } from "./store";

/**
 * What Petal remembers about this person from Ask: short facts she shared, like
 * "works night shifts" or "doesn't like karela". Kept on her phone (and in her backup
 * and safe copy), sent only with her own Ask questions, and she can remove any of them in Me.
 */

export const MEMORY_KEY = "petal.memory";
export const MAX_MEMORIES = 30;
export const MAX_MEMORY_CHARS = 120;

export type Memory = { id: string; text: string; at: string };

const same = (a: string, b: string) => a.trim().toLowerCase().replace(/[.!]+$/, "") === b.trim().toLowerCase().replace(/[.!]+$/, "");

export function readMemories(): Memory[] {
  try {
    const all = JSON.parse(localStorage.getItem(MEMORY_KEY) ?? "[]");
    return Array.isArray(all) ? all.filter((m) => m && typeof m.text === "string") : [];
  } catch {
    return [];
  }
}

export function addMemory(text: string) {
  const t = text.trim().slice(0, MAX_MEMORY_CHARS);
  if (!t) return;
  writeStored<Memory[]>(MEMORY_KEY, (list) => {
    const all = (list ?? []).filter((m) => !same(m.text, t));
    const next = [...all, { id: `m-${Date.now()}-${all.length}`, text: t, at: new Date().toISOString() }];
    return next.slice(-MAX_MEMORIES); // oldest go first when full
  });
}

/** Forget anything matching what she asked Petal to forget. */
export function forgetMemory(text: string) {
  const t = text.trim().toLowerCase();
  if (!t) return;
  writeStored<Memory[]>(MEMORY_KEY, (list) =>
    (list ?? []).filter((m) => {
      const x = m.text.toLowerCase();
      return !(same(x, t) || x.includes(t) || t.includes(x));
    }),
  );
}
