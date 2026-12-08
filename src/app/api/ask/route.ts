import type { Content } from "@google/genai";
import { companion } from "@/lib/ai/agents";
import { isOverloaded, isRateLimit, runAgent } from "@/lib/ai/gemini";
import type { ReportData } from "@/lib/ai/tools";
import { checkInput, checkOutput, SAFE_DEFAULT } from "@/lib/ai/safety";

type Msg = { role: "user" | "petal"; text: string };

export const maxDuration = 60;

export async function POST(req: Request) {
  const { messages, report } = (await req.json()) as { messages: Msg[]; report?: ReportData };
  const last = messages.at(-1);
  if (!last || last.role !== "user" || !last.text.trim()) {
    return Response.json({ error: "Empty message" }, { status: 400 });
  }

  // 1. Fixed safety rules first. A warning sign stops here.
  const hit = checkInput(last.text);
  if (hit?.level === "urgent") return Response.json({ reply: hit.message, safety: hit.level, actions: [] });

  // 2. Companion agent with its tools. Only the recent conversation is sent.
  const history: Content[] = messages.slice(-10).map((m) => ({
    role: m.role === "user" ? "user" : "model",
    parts: [{ text: m.text }],
  }));

  try {
    let out = await runAgent(companion, history, { report: validReport(report) });
    // 3. Output check; one retry, then a safe default.
    if (!out.text || !checkOutput(out.text)) {
      out = await runAgent(companion, [
        ...history,
        { role: "user", parts: [{ text: "(Please answer again in Petal's voice, about adding foods, with no numbers about food or body.)" }] },
      ], { report: validReport(report) });
      if (!out.text || !checkOutput(out.text)) out = { text: SAFE_DEFAULT, actions: out.actions };
    }
    const reply = hit?.level === "support" ? `${hit.message}\n\n${out.text}` : out.text;
    return Response.json({ reply, actions: out.actions, safety: hit?.level ?? null });
  } catch (e) {
    console.error("[ask]", e);
    const busy = isRateLimit(e) || isOverloaded(e);
    return Response.json(
      {
        reply: busy
          ? "I'm a little busy right now. Try again in a minute; your message is still here."
          : "I couldn't reach my helper just now. Please try again.",
        actions: [],
        error: true,
      },
      { status: busy ? 429 : 500 },
    );
  }
}

/** Accept only a well-formed report from the phone. */
function validReport(r: unknown): ReportData | undefined {
  if (!r || typeof r !== "object") return undefined;
  const rep = r as ReportData;
  if (typeof rep.lab !== "string" || typeof rep.date !== "string" || !Array.isArray(rep.results)) return undefined;
  const results = rep.results
    .filter((x) => x && typeof x.test === "string" && typeof x.value === "number")
    .slice(0, 80)
    .map((x) => ({
      test: x.test.slice(0, 60),
      value: x.value,
      unit: String(x.unit ?? "").slice(0, 20),
      low: typeof x.low === "number" ? x.low : null,
      high: typeof x.high === "number" ? x.high : null,
      plain: typeof x.plain === "string" ? x.plain.slice(0, 160) : undefined,
    }));
  return results.length ? { lab: rep.lab.slice(0, 80), date: rep.date.slice(0, 10), results } : undefined;
}
