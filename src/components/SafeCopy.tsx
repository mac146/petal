"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Sheet from "@/components/Sheet";
import RestoreBackup from "@/components/RestoreBackup";
import { Card, Eyebrow } from "@/components/ui";
import { fmtWhen, LAST_BACKUP_KEY, makeBackup, restoreBackup, saveBackup, type Backup, type BackupSummary } from "@/lib/backup";
import { readProfile } from "@/lib/profile";
import { notifyStored, useStored } from "@/lib/store";
import {
  canRememberCode,
  deleteSafeCopy,
  fetchSafeCopy,
  newCode,
  recallCode,
  rememberCode,
  safeCopyAvailable,
  SYNC_KEY,
  uploadSafeCopy,
  type SyncState,
} from "@/lib/sync";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const primary = "min-h-12 w-full rounded-2xl bg-ink text-[15.5px] font-semibold text-paper disabled:bg-line disabled:text-ink-3";
const secondary = "min-h-12 w-full rounded-2xl border border-line bg-card text-[15px] font-medium";

/** True once we know the server can keep safe copies. */
export function useSafeCopyAvailable() {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    safeCopyAvailable().then(setOk);
  }, []);
  return ok;
}

/** The code, big and readable, with ways to keep it. */
export function CodeSheet({ code, onClose, first }: { code: string; onClose: () => void; first?: boolean }) {
  const [note, setNote] = useState<string | null>(null);
  const name = readProfile().name;
  return (
    <Sheet label="Your Petal code" onClose={onClose}>
      <h2 className="font-display text-[24px] leading-tight">{first ? "Safe copy is on" : "Your Petal code"}</h2>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-2">
        This code unlocks your safe copy on a new phone or if this browser forgets you. Keep it somewhere you won&apos;t lose it.
      </p>
      <p
        data-testid="petal-code"
        className="mt-4 select-all rounded-2xl bg-paper-2 px-4 py-4 text-center font-mono text-[22px] font-semibold tracking-[0.08em]"
      >
        {code}
      </p>
      <div className="mt-4 space-y-2">
        {canRememberCode() && (
          <button
            type="button"
            className={primary}
            onClick={async () =>
              setNote((await rememberCode(code, name)) ? "Saved. Chrome will offer it when you restore." : "Chrome didn't save it. Try Share instead.")
            }
          >
            Save in Google Password Manager
          </button>
        )}
        <button
          type="button"
          className={canRememberCode() ? secondary : primary}
          onClick={async () => {
            const text = `My Petal code: ${code}\nKeep this safe. It unlocks my Petal data on a new phone.`;
            if (navigator.share) {
              try {
                await navigator.share({ title: "Petal code", text });
                return setNote("Shared. Keep that message.");
              } catch (e) {
                if ((e as Error).name === "AbortError") return;
              }
            }
            await navigator.clipboard?.writeText(code).catch(() => undefined);
            setNote("Copied. Paste it somewhere safe, like a note to yourself.");
          }}
        >
          Share it to myself
        </button>
        <button
          type="button"
          className="min-h-12 w-full text-[15px] text-ink-2"
          onClick={async () => {
            await navigator.clipboard?.writeText(code).catch(() => undefined);
            setNote("Copied.");
          }}
        >
          Copy code
        </button>
      </div>
      {note && (
        <p role="status" className="mt-2 text-center text-[13.5px] text-leaf">
          {note}
        </p>
      )}
      <p className="mt-4 text-[13px] leading-relaxed text-ink-3">
        Your data is locked with this code on your phone before it leaves. Petal can&apos;t read it, and can&apos;t get it back if the code is lost.
      </p>
      <button type="button" onClick={onClose} className="mt-4 min-h-12 w-full rounded-2xl bg-ink text-[15.5px] font-semibold text-paper">
        Done
      </button>
    </Sheet>
  );
}

/** Me → Your data: safe copy on or off, and backup files. */
export function SafeCopyCard() {
  const available = useSafeCopyAvailable();
  const [sync, setSync] = useStored<SyncState | null>(SYNC_KEY, null);
  const [last] = useStored<string | null>(LAST_BACKUP_KEY, null);
  const [showCode, setShowCode] = useState<"first" | "again" | null>(null);
  const [confirmOff, setConfirmOff] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [fileNote, setFileNote] = useState<string | null>(null);

  async function turnOn() {
    setBusy(true);
    setStatus(null);
    const code = newCode();
    try {
      await uploadSafeCopy(code, makeBackup());
      setSync({ code, savedAt: new Date().toISOString() });
      setShowCode("first");
    } catch (e) {
      setStatus((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card id="safe-copy" className="scroll-mt-6">
      <Eyebrow>Your data</Eyebrow>
      {sync ? (
        <>
          <p className="mt-2 text-[15px] font-medium">Safe copy is on</p>
          <p className="mt-1 text-[14px] leading-relaxed text-ink-2">
            A locked copy updates by itself. On a new phone, or if this browser forgets you, restore it with your Petal code.
          </p>
          <p className={`mt-2 text-[13.5px] ${sync.error ? "text-marigold-deep" : "text-ink-3"}`}>
            {sync.error ? "Couldn't update the safe copy. Petal will try again when you're online." : sync.savedAt ? `Updated ${fmtWhen(sync.savedAt)}` : "Updating…"}
          </p>
          <button type="button" onClick={() => setShowCode("again")} className={`mt-4 ${primary}`}>
            Show my Petal code
          </button>
          <button type="button" onClick={() => setConfirmOff(true)} className="mt-1 min-h-11 w-full text-[14.5px] text-ink-2">
            Turn off safe copy
          </button>
        </>
      ) : (
        <>
          <p className="mt-2 text-[15px] leading-relaxed">
            Petal keeps everything on this phone. If the browser is cleared or you change phones, it&apos;s gone, unless you keep a copy.
          </p>
          {available && (
            <>
              <button type="button" disabled={busy} onClick={turnOn} className={`mt-4 ${primary}`}>
                {busy ? "Turning on…" : "Turn on safe copy"}
              </button>
              <p className="mt-2 text-[13px] leading-relaxed text-ink-3">
                Locked on your phone with a code only you get. Petal can&apos;t read it. Recommended.
              </p>
            </>
          )}
        </>
      )}
      {status && (
        <p role="status" className="mt-2 text-[13.5px] text-[#a2412c]">
          {status}
        </p>
      )}

      <div className="mt-4 border-t border-line pt-3">
        <p className="text-[13.5px] text-ink-3">{last ? `Last backup file: ${fmtWhen(last)}` : "Or keep a backup file yourself, in Drive or WhatsApp."}</p>
        <button
          type="button"
          onClick={async () => {
            const r = await saveBackup();
            setFileNote(r === "shared" ? "Backup shared. Keep it somewhere safe, like Drive." : r === "downloaded" ? "Backup saved to your Downloads." : null);
          }}
          className="mt-2 min-h-11 w-full rounded-2xl border border-line text-[15px] font-medium"
        >
          Save a backup file
        </button>
        {fileNote && (
          <p role="status" className="mt-2 text-[13.5px] text-leaf">
            {fileNote}
          </p>
        )}
        <RestoreBackup label="Restore from a backup file" className="mt-1 min-h-11 w-full text-[14.5px] text-ink-2" />
      </div>

      {showCode && sync && <CodeSheet code={sync.code} first={showCode === "first"} onClose={() => setShowCode(null)} />}
      {confirmOff && sync && (
        <Sheet label="Turn off safe copy" onClose={() => setConfirmOff(false)}>
          <h2 className="font-display text-[24px] leading-tight">Turn off safe copy?</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-2">
            Petal will delete the locked copy from its server. Your data stays on this phone, but a cleared browser or new phone would lose it.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await deleteSafeCopy(sync.code);
                setSync(null);
                setConfirmOff(false);
              } catch (e) {
                setStatus((e as Error).message);
                setConfirmOff(false);
              } finally {
                setBusy(false);
              }
            }}
            className="mt-6 min-h-12 w-full rounded-2xl bg-[#a2412c] text-[15.5px] font-semibold text-white"
          >
            Turn off and delete the copy
          </button>
          <button type="button" onClick={() => setConfirmOff(false)} className="mt-2 min-h-12 w-full text-[15px] text-ink-2">
            Keep it on
          </button>
        </Sheet>
      )}
    </Card>
  );
}

/** First screen: get your data back, with a Petal code or a backup file. */
export function RestoreChooser({ label, className }: { label: string; className?: string }) {
  const router = useRouter();
  const available = useSafeCopyAvailable();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [found, setFound] = useState<{ code: string; backup: Backup; summary: BackupSummary } | null>(null);

  async function look(input: string) {
    setBusy(true);
    setError(null);
    try {
      setFound(await fetchSafeCopy(input));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!available) return <RestoreBackup label={label} className={className} />;

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        {label}
      </button>
      {open && (
        <Sheet label="Get your data back" onClose={() => setOpen(false)}>
          {found ? (
            <>
              <h2 className="font-display text-[24px] leading-tight">Welcome back{found.summary.name ? `, ${found.summary.name}` : ""}</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-2">
                Your safe copy has {plural(found.summary.mealDays, "day", "days")} of meals, {plural(found.summary.reports, "report", "reports")} and{" "}
                {plural(found.summary.logDays, "day", "days")} of logs.
              </p>
              <button
                type="button"
                onClick={() => {
                  restoreBackup(found.backup);
                  localStorage.setItem(SYNC_KEY, JSON.stringify({ code: found.code, savedAt: new Date().toISOString() }));
                  notifyStored();
                  setOpen(false);
                  router.replace("/");
                }}
                className={`mt-6 ${primary}`}
              >
                Restore my data
              </button>
              <button type="button" onClick={() => setFound(null)} className="mt-2 min-h-12 w-full text-[15px] text-ink-2">
                Back
              </button>
            </>
          ) : (
            <>
              <h2 className="font-display text-[24px] leading-tight">Get your data back</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-2">Type your Petal code. It looks like ABCD-EFGH-JKLM-NPQR.</p>
              {canRememberCode() && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    const c = await recallCode();
                    if (c) {
                      setCode(c);
                      look(c);
                    } else setError("No saved code found. Type it in below.");
                  }}
                  className={`mt-4 ${secondary}`}
                >
                  Use code saved in Google
                </button>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  look(code);
                }}
              >
                <label htmlFor="petal-code" className="mt-4 block text-[14px] font-medium text-ink-2">
                  Petal code
                </label>
                <input
                  id="petal-code"
                  name="password"
                  autoComplete="current-password"
                  autoCapitalize="characters"
                  spellCheck={false}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="XXXX-XXXX-XXXX-XXXX"
                  className="mt-1 min-h-12 w-full rounded-2xl border border-line bg-card px-4 font-mono text-[18px] tracking-[0.06em] uppercase"
                />
                {error && (
                  <p role="alert" className="mt-2 text-[13.5px] text-[#a2412c]">
                    {error}
                  </p>
                )}
                <button type="submit" disabled={busy || code.trim().length < 16} className={`mt-4 ${primary}`}>
                  {busy ? "Looking…" : "Find my data"}
                </button>
              </form>
              <div className="mt-5 border-t border-line pt-3">
                <RestoreBackup label="I have a backup file instead" className="min-h-11 w-full text-[14.5px] text-ink-2" />
              </div>
            </>
          )}
        </Sheet>
      )}
    </>
  );
}
