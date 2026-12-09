"use client";

import { useCallback, useSyncExternalStore } from "react";

/** Tiny localStorage-backed state for the prototype (Supabase later). */

const listeners = new Set<() => void>();
const cache = new Map<string, { raw: string | null; val: unknown }>();
const initials = new Map<string, unknown>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

export function useStored<T>(key: string, initial: T): [T, (v: T) => void] {
  if (!initials.has(key)) initials.set(key, initial);
  const init = initials.get(key) as T;

  const getSnapshot = () => {
    const raw = window.localStorage.getItem(key);
    const hit = cache.get(key);
    if (hit && hit.raw === raw) return hit.val as T;
    let val: T = init;
    if (raw) {
      try {
        val = JSON.parse(raw) as T;
      } catch {
        val = init;
      }
    }
    cache.set(key, { raw, val });
    return val;
  };

  const value = useSyncExternalStore(subscribe, getSnapshot, () => init);

  const set = useCallback(
    (v: T) => {
      window.localStorage.setItem(key, JSON.stringify(v));
      listeners.forEach((l) => l());
    },
    [key],
  );

  return [value, set];
}

const noop = () => () => {};
/** True only after hydration, for anything that depends on the device clock. */
export function useMounted() {
  return useSyncExternalStore(noop, () => true, () => false);
}

export function dayKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Monday = 0 … Sunday = 6 */
export function weekIndex(d = new Date()) {
  return (d.getDay() + 6) % 7;
}

/** Date keys for Monday … Sunday of this week. */
export function weekKeys(d = new Date()) {
  const monday = new Date(d);
  monday.setDate(d.getDate() - weekIndex(d));
  return Array.from({ length: 7 }, (_, i) => {
    const x = new Date(monday);
    x.setDate(monday.getDate() + i);
    return dayKey(x);
  });
}

/** Write outside a component (e.g. after a chat action) and update every page showing it. */
export function writeStored<T>(key: string, update: (current: T | null) => T) {
  let current: T | null = null;
  try {
    current = JSON.parse(window.localStorage.getItem(key) ?? "null") as T | null;
  } catch {
    current = null;
  }
  window.localStorage.setItem(key, JSON.stringify(update(current)));
  listeners.forEach((l) => l());
}

/** Tell every page that stored data changed (e.g. after restoring a backup). */
export function notifyStored() {
  listeners.forEach((l) => l());
}

/** Browsers built into other apps (Instagram, Facebook, Android web views) often lose saved data. */
export function inAppBrowser() {
  return /FBAN|FBAV|Instagram|Line\/|Snapchat|; wv\)/i.test(navigator.userAgent);
}
