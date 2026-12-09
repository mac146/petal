"use client";

import { makeBackup, parseBackup, type Backup, type BackupSummary } from "./backup";

/**
 * Safe copy. Petal locks a copy of everything with the person's Petal code, on the phone,
 * and keeps only the locked copy on the server. Without the code nobody, including Petal, can read it.
 * Lose the code and the safe copy can't be opened: that is the price of nobody else being able to.
 */

export const SYNC_KEY = "petal.sync";
export type SyncState = { code: string; savedAt?: string; error?: boolean };

// 32 letters and digits, leaving out look-alikes I, O, 0 and 1. 16 of them ≈ 80 bits.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function newCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const chars = [...bytes].map((b) => ALPHABET[b % 32]).join("");
  return chars.match(/.{4}/g)!.join("-");
}

/** Accepts the code however it's typed or pasted: any case, spaces, dashes. Null if it can't be a code. */
export function cleanCode(input: string) {
  const s = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (s.length !== 16 || [...s].some((c) => !ALPHABET.includes(c))) return null;
  return s.match(/.{4}/g)!.join("-");
}

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

async function idFor(code: string) {
  return hex(await crypto.subtle.digest("SHA-256", enc.encode(`petal-safe-copy-id:${code}`)));
}

async function keyFor(code: string) {
  const base = await crypto.subtle.importKey("raw", enc.encode(code), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: enc.encode("petal-safe-copy-key"), iterations: 150_000, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

async function pipe(data: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const out = new Blob([data as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

const toB64 = (u: Uint8Array) => {
  let s = "";
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
};
const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function lock(text: string, code: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const packed = await pipe(enc.encode(text), new CompressionStream("gzip"));
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await keyFor(code), packed as BufferSource));
  const all = new Uint8Array(12 + sealed.length);
  all.set(iv);
  all.set(sealed, 12);
  return toB64(all);
}

async function unlock(blob: string, code: string) {
  const all = fromB64(blob);
  const opened = await crypto.subtle.decrypt({ name: "AES-GCM", iv: all.subarray(0, 12) }, await keyFor(code), all.subarray(12));
  return new TextDecoder().decode(await pipe(new Uint8Array(opened), new DecompressionStream("gzip")));
}

async function call<T>(body: Record<string, unknown>): Promise<T> {
  const res = await fetch("/api/sync", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(res.status === 429 ? "Too many tries. Wait a minute and try again." : "Couldn't reach Petal. Check your internet and try again.");
  return res.json() as Promise<T>;
}

let enabled: Promise<boolean> | null = null;
/** False when the server has no storage set up. Only a "yes" is remembered; a "no" is asked again next time. */
export function safeCopyAvailable() {
  enabled ??= call<{ enabled: boolean }>({ op: "status" })
    .then((r) => {
      if (!r.enabled) enabled = null;
      return r.enabled;
    })
    .catch(() => {
      enabled = null;
      return false;
    });
  return enabled;
}

export function readSync(): SyncState | null {
  try {
    return JSON.parse(localStorage.getItem(SYNC_KEY) ?? "null");
  } catch {
    return null;
  }
}

/** The text that gets locked: everything Petal keeps, minus the code itself. */
export const snapshot = (backup: Backup = makeBackup()) => JSON.stringify({ ...backup, savedAt: "" });

export async function uploadSafeCopy(code: string, backup: Backup = makeBackup()) {
  await call({ op: "put", id: await idFor(code), blob: await lock(JSON.stringify(backup), code) });
}

/** Fetch and open the safe copy for a code. Throws a message a person can understand. */
export async function fetchSafeCopy(input: string): Promise<{ code: string; backup: Backup; summary: BackupSummary }> {
  const code = cleanCode(input);
  if (!code) throw new Error("A Petal code has 16 letters and numbers, like ABCD-EFGH-JKLM-NPQR.");
  const res = await call<{ blob?: string | null; enabled?: boolean }>({ op: "get", id: await idFor(code) });
  if (res.enabled === false) throw new Error("Restoring with a Petal code isn't available right now. If you have a backup file, use that below.");
  const blob = res.blob;
  if (!blob) throw new Error("No safe copy found for that code. Check each letter and try again.");
  let text: string;
  try {
    text = await unlock(blob, code);
  } catch {
    throw new Error("That safe copy couldn't be opened with this code.");
  }
  return { code, ...parseBackup(text) };
}

export async function deleteSafeCopy(code: string) {
  await call({ op: "delete", id: await idFor(code) });
}

// ---- Keeping the code: Google Password Manager (Chrome on Android syncs it to the person's Google account)

type PasswordCredentialCtor = new (d: { id: string; password: string; name?: string }) => Credential;
const PasswordCred = () => (globalThis as unknown as { PasswordCredential?: PasswordCredentialCtor }).PasswordCredential;

export const canRememberCode = () => typeof window !== "undefined" && Boolean(PasswordCred()) && Boolean(navigator.credentials?.store);

/** Asks Chrome to save the code like a password. Returns false if the browser can't. */
export async function rememberCode(code: string, name: string) {
  const Ctor = PasswordCred();
  if (!Ctor || !navigator.credentials?.store) return false;
  try {
    await navigator.credentials.store(new Ctor({ id: `Petal code${name ? ` · ${name}` : ""}`, password: code, name: "Petal code" }));
    return true;
  } catch {
    return false;
  }
}

/** A code saved earlier in the password manager, if the person picks one. */
export async function recallCode(): Promise<string | null> {
  if (!PasswordCred() || !navigator.credentials?.get) return null;
  try {
    const c = (await navigator.credentials.get({ password: true, mediation: "optional" } as CredentialRequestOptions)) as
      | (Credential & { password?: string })
      | null;
    return c?.password ? cleanCode(c.password) : null;
  } catch {
    return null;
  }
}
