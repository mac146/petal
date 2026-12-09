"use client";

import type { Backup } from "./backup";
import type { SyncState } from "./sync";

export type Mirror = Backup & { sync?: SyncState | null };

/**
 * A second copy of Petal's data on the phone, in IndexedDB. Some cleaners and browser settings clear
 * localStorage but leave IndexedDB; then Petal brings everything back by itself.
 */

const DB = "petal";
const STORE = "mirror";
const KEY = "latest";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const req = fn(db.transaction(STORE, mode).objectStore(STORE));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

export const saveMirror = (b: Mirror) => run("readwrite", (s) => s.put(b, KEY)).catch(() => undefined);
export const loadMirror = () => run<Mirror | undefined>("readonly", (s) => s.get(KEY)).catch(() => undefined);
export const clearMirror = () => run("readwrite", (s) => s.delete(KEY)).catch(() => undefined);
