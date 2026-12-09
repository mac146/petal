"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { makeBackup, restoreBackup } from "@/lib/backup";
import { loadMirror, saveMirror } from "@/lib/mirror";
import { PROFILE_KEY } from "@/lib/profile";
import { notifyStored } from "@/lib/store";
import { readSync, snapshot, SYNC_KEY, uploadSafeCopy, type SyncState } from "@/lib/sync";

const EVERY_MS = 15_000;

/**
 * Quietly keeps Petal's data safe:
 * - if this phone lost its data but the on-phone mirror still has it, puts it back;
 * - after changes, refreshes the mirror and, when safe copy is on, the locked copy on the server.
 */
export default function SyncAgent() {
  const router = useRouter();

  // Bring data back from the mirror if localStorage was cleared but IndexedDB wasn't.
  useEffect(() => {
    if (localStorage.getItem(PROFILE_KEY)) return;
    loadMirror().then((m) => {
      if (!m || !m.data?.[PROFILE_KEY] || localStorage.getItem(PROFILE_KEY)) return;
      restoreBackup(m);
      if (m.sync?.code && !readSync()) localStorage.setItem(SYNC_KEY, JSON.stringify({ code: m.sync.code }));
      notifyStored();
      router.replace("/");
    });
    // Only on first open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let lastMirrored = "";
    let lastUploaded = "";
    let busy = false;

    async function tick() {
      if (busy || !localStorage.getItem(PROFILE_KEY)) return;
      busy = true;
      try {
        const backup = makeBackup();
        const snap = snapshot(backup);
        const sync = readSync();
        const mirrorSnap = snap + (sync?.code ?? "");
        if (mirrorSnap !== lastMirrored) {
          await saveMirror({ ...backup, sync: sync ? { code: sync.code } : null });
          lastMirrored = mirrorSnap;
        }
        if (sync?.code && navigator.onLine && (snap !== lastUploaded || sync.error)) {
          try {
            await uploadSafeCopy(sync.code, backup);
            lastUploaded = snap;
            writeSync({ code: sync.code, savedAt: new Date().toISOString() });
          } catch {
            if (!sync.error) writeSync({ ...sync, error: true });
          }
        }
      } finally {
        busy = false;
      }
    }

    tick();
    const timer = setInterval(tick, EVERY_MS);
    const onHide = () => document.visibilityState === "hidden" && tick();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("online", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("online", tick);
    };
  }, []);

  return null;
}

function writeSync(s: SyncState) {
  // Only if safe copy wasn't turned off meanwhile.
  if (!readSync()) return;
  localStorage.setItem(SYNC_KEY, JSON.stringify(s));
  notifyStored();
}
