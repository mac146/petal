"use client";

import ClientOnly from "@/components/ClientOnly";
import { readProfile } from "@/lib/profile";
import { addToTodaysLog } from "@/lib/logs";
import { addMemory, forgetMemory, readMemories } from "@/lib/memory";
import { REMINDERS_KEY, type Reminder } from "@/lib/reminders";
import { writeStored } from "@/lib/store";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowIcon, BackIcon, CheckIcon } from "@/components/Icons";
import { REPORTS_KEY, type SavedReport } from "@/lib/reports";

type Msg = { role: "user" | "petal"; text: string; actions?: { tool: string; summary: string }[]; safety?: string | null };

const STARTERS = [
  "What can I add to dal-chawal for iron?",
  "Explain my B12 result",
  "I'm having noodles tonight. Any easy add-on?",
  "Remind me to step outside after lunch",
];

/** Renders the small amount of markdown Gemini uses: **bold**, bullet and numbered lines. */
function Rich({ text }: { text: string }) {
  const inline = (s: string) =>
    s.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith("**") && part.endsWith("**") ? (
        <strong key={i} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      ) : (
        part
      ),
    );
  const blocks = text.split(/\n\s*\n/).filter((b) => b.trim());
  return (
    <>
      {blocks.map((block, i) => {
        const lines = block.split("\n").filter((l) => l.trim());
        const isList = lines.every((l) => /^\s*([*-]|\d+\.)\s+/.test(l));
        if (isList) {
          return (
            <ul key={i} className="space-y-1.5">
              {lines.map((l, j) => (
                <li key={j} className="flex gap-2">
                  <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-petal" />
                  <span>{inline(l.replace(/^\s*([*-]|\d+\.)\s+/, ""))}</span>
                </li>
              ))}
            </ul>
          );
        }
        return <p key={i}>{lines.map((l, j) => <span key={j} className="block">{inline(l)}</span>)}</p>;
      })}
    </>
  );
}

/** Keep what Petal did in the chat on this phone: reminders and log entries. */
function saveActions(actions: { tool: string; data?: Record<string, string> }[]) {
  for (const a of actions) {
    if (a.tool === "create_reminder" && a.data?.time) {
      const { time, title = "Reminder", body = "" } = a.data;
      writeStored<Reminder[]>(REMINDERS_KEY, (list) => {
        const all = list ?? [];
        if (all.some((r) => r.time === time && r.title.toLowerCase() === title.toLowerCase())) return all;
        return [...all, { id: `custom-${Date.now()}-${all.length}`, time, title, body, kind: "custom" }];
      });
    }
    if (a.tool === "log_symptom" && a.data?.symptom) addToTodaysLog(a.data.symptom);
    if (a.tool === "remember" && a.data?.fact) addMemory(a.data.fact);
    if (a.tool === "forget" && a.data?.fact) forgetMemory(a.data.fact);
  }
}

/** The current chat survives leaving the page, for two days. Older chats start fresh. */
const CHAT_KEY = "petal.chat";
const CHAT_KEEP_MS = 2 * 24 * 3600_000;
function loadChat(): Msg[] {
  try {
    const c = JSON.parse(localStorage.getItem(CHAT_KEY) ?? "null") as { at: string; messages: Msg[] } | null;
    if (!c || Date.now() - new Date(c.at).getTime() > CHAT_KEEP_MS || !Array.isArray(c.messages)) return [];
    return c.messages;
  } catch {
    return [];
  }
}
function saveChat(messages: Msg[]) {
  try {
    if (messages.length) localStorage.setItem(CHAT_KEY, JSON.stringify({ at: new Date().toISOString(), messages: messages.slice(-20) }));
    else localStorage.removeItem(CHAT_KEY);
  } catch {
    // Storage blocked: the chat just isn't kept.
  }
}

/** The newest report the person checked and saved on this phone, if any. */
function latestSaved(): SavedReport | undefined {
  try {
    const all = JSON.parse(localStorage.getItem(REPORTS_KEY) ?? "[]") as SavedReport[];
    return [...all].sort((a, b) => b.date.localeCompare(a.date))[0];
  } catch {
    return undefined;
  }
}

function AskPage() {
  const [messages, setMessagesState] = useState<Msg[]>(loadChat);
  const setMessages = (m: Msg[]) => {
    setMessagesState(m);
    saveChat(m);
  };
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);

  async function send(text: string) {
    const t = text.trim();
    if (!t || busy) return;
    const next: Msg[] = [...messages, { role: "user", text: t }];
    setMessages(next);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: next.map(({ role, text }) => ({ role, text })),
          report: latestSaved(),
          profile: readProfile(),
          memory: readMemories().map((m) => m.text),
        }),
      });
      const data = await res.json();
      saveActions(data.actions ?? []);
      setMessages([...next, { role: "petal", text: data.reply, actions: data.actions, safety: data.safety }]);
      if (data.error) setInput(t);
    } catch {
      setMessages([...next, { role: "petal", text: "I couldn't connect just now. Please try again." }]);
      setInput(t);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="-mb-28 flex min-h-[calc(100dvh-24px)] flex-col">
      <header className="sticky top-0 z-10 -mx-5 flex items-center gap-3 bg-paper/90 px-5 pb-3 pt-1 backdrop-blur">
        <Link href="/" aria-label="Back to Today" className="grid h-11 w-11 place-items-center rounded-full hover:bg-paper-2">
          <BackIcon width={22} height={22} />
        </Link>
        <div>
          <p className="font-display text-[20px] leading-none">Ask Petal</p>
          <p className="mt-1 text-[12px] text-ink-3">Food ideas and plain-words explanations</p>
        </div>
        {messages.length > 0 && (
          <button type="button" onClick={() => setMessages([])} disabled={busy} className="ml-auto min-h-11 px-2 text-[14px] font-medium text-ink-2">
            New chat
          </button>
        )}
      </header>

      <div className="flex-1 space-y-4 py-4">
        {messages.length === 0 && (
          <div className="animate-rise">
            <p className="font-display text-[26px] leading-tight">What&apos;s on your plate today?</p>
            <p className="mt-2 text-[14.5px] text-ink-2">Ask about food, your reports, or set a reminder.</p>
            <div className="mt-5 flex flex-col items-start gap-2">
              {STARTERS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => send(s)}
                  className="rounded-2xl border border-line bg-card px-4 py-3 text-left text-[14.5px] transition hover:border-marigold"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="flex justify-end">
              <p className="max-w-[82%] rounded-[20px] rounded-br-md bg-ink px-4 py-3 text-[15px] leading-relaxed text-paper">{m.text}</p>
            </div>
          ) : (
            <div key={i} className="animate-rise max-w-[92%]">
              <div
                data-reply
                className={`space-y-2 rounded-[20px] rounded-bl-md px-4 py-3 text-[15px] leading-relaxed ${
                  m.safety === "urgent" ? "border-2 border-petal bg-petal-soft" : "border border-line bg-card"
                }`}
              >
                <Rich text={m.text} />
              </div>
              {m.actions && m.actions.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {m.actions.map((a, j) => (
                    <li key={j} className="flex items-center gap-1.5 text-[12.5px] text-leaf">
                      <CheckIcon width={14} height={14} /> {a.summary}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ),
        )}

        {busy && (
          <div className="flex gap-1.5 px-2 py-3" aria-label="Petal is thinking">
            {[0, 1, 2].map((i) => (
              <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-petal" style={{ animationDelay: `${i * 140}ms` }} />
            ))}
          </div>
        )}
        <div ref={end} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="sticky bottom-0 -mx-5 bg-paper px-5 pb-[max(env(safe-area-inset-bottom),14px)] pt-2"
      >
        <div className="flex items-center gap-2 rounded-full border border-line bg-card p-1.5 pl-5 focus-within:border-marigold">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a question…"
            aria-label="Your question"
            className="min-h-11 flex-1 bg-transparent text-[15.5px] outline-none placeholder:text-ink-3"
          />
          <button
            type="submit"
            disabled={!input.trim() || busy}
            aria-label="Send"
            className="grid h-11 w-11 place-items-center rounded-full bg-ink text-paper disabled:bg-line disabled:text-ink-3"
          >
            <ArrowIcon width={19} height={19} />
          </button>
        </div>
        <p className="mt-2 text-center text-[11.5px] text-ink-3">Petal is not a doctor. Ambulance: 108 · Emergency: 112.</p>
      </form>
    </div>
  );
}

export default function Page() {
  return (
    <ClientOnly>
      <AskPage />
    </ClientOnly>
  );
}
