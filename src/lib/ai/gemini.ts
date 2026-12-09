import "server-only";
import { createHash } from "node:crypto";
import { ApiError, GoogleGenAI, type Content, type GenerateContentConfig, type Part } from "@google/genai";
import type { Agent } from "./agents";
import type { Action, ToolCtx } from "./tools";

let client: GoogleGenAI | null = null;
function ai() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set");
  // v1beta serves every model the key lists, including the "-latest" aliases.
  client ??= new GoogleGenAI({ apiKey, apiVersion: "v1beta", httpOptions: { timeout: CALL_TIMEOUT_MS } });
  return client;
}

const MAX_STEPS = 6;
/** A single model call that takes longer than this is abandoned for the next model. */
const CALL_TIMEOUT_MS = 45_000;
const RETRYABLE = [404, 429, 500, 503];

/** Models that recently failed, and until when to skip them (in-memory). */
const coolingUntil = new Map<string, number>();

export type AgentResult = { text: string; actions: Action[]; model?: string };

/**
 * Runs one agent turn with Gemini function calling:
 * model -> tool calls -> tool results -> model … until it answers in text.
 *
 * Free-tier models are often out of quota (429) or overloaded (503), so the
 * agent walks its model chain. A whole turn runs on one model, because
 * Gemini's tool-call history (thought signatures) is tied to the model that
 * wrote it. If that model fails part-way and no tool has changed anything yet,
 * the turn starts again on the next model.
 */
export async function runAgent(agent: Agent, history: Content[], extras: Omit<ToolCtx, "actions"> = {}): Promise<AgentResult> {
  const chain = agent.models();
  const now = Date.now();
  const ready = chain.filter((m) => (coolingUntil.get(m) ?? 0) <= now);
  const order = ready.length ? ready : chain;

  let last: unknown;
  for (const model of order) {
    const ctx: ToolCtx = { ...extras, actions: [] };
    try {
      return await runOnModel(agent, model, history, ctx);
    } catch (e) {
      last = e;
      if (!retryable(e)) throw e;
      coolingUntil.set(model, Date.now() + restFor(e));
      console.warn(`[gemini] ${model} failed (${describe(e)}); trying the next model`);
      // A tool already changed something: don't repeat it on another model.
      if (ctx.actions.length) throw e;
    }
  }
  throw last;
}

async function runOnModel(agent: Agent, model: string, history: Content[], ctx: ToolCtx): Promise<AgentResult> {
  const contents: Content[] = [...history];
  const byName = new Map(agent.tools.map((t) => [t.name, t]));
  const config: GenerateContentConfig = {
    systemInstruction: agent.instructions,
    tools: [
      {
        functionDeclarations: agent.tools.map((t) => ({
          name: t.name,
          description: t.description,
          parametersJsonSchema: t.parameters,
        })),
      },
    ],
  };

  for (let step = 0; step < MAX_STEPS; step++) {
    const res = await withRetry(() => ai().models.generateContent({ model, contents, config }));

    const calls = res.functionCalls ?? [];
    if (calls.length === 0) return { text: (res.text ?? "").trim(), actions: ctx.actions, model };

    const modelTurn = res.candidates?.[0]?.content;
    if (modelTurn) contents.push(modelTurn);

    const parts: Part[] = [];
    for (const call of calls) {
      const tool = call.name ? byName.get(call.name) : undefined;
      let response: Record<string, unknown>;
      try {
        response = tool
          ? { result: await tool.run((call.args ?? {}) as Record<string, unknown>, ctx) }
          : { error: `Unknown tool ${call.name}` };
      } catch (e) {
        response = { error: e instanceof Error ? e.message : "Tool failed" };
      }
      parts.push({ functionResponse: { id: call.id, name: call.name, response } });
    }
    contents.push({ role: "user", parts });
  }
  return { text: "", actions: ctx.actions, model };
}

// ---- A small in-memory cache of structured readings (per server instance).
// The same meal note or the same report file is read once, not once per try.
// Kept in memory only, never written anywhere, and dropped after `cacheMs`.
const CACHE_MAX = 300;
const cache = new Map<string, { until: number; value: unknown }>();

function cacheKey(prompt: string | Part[], schema: Record<string, unknown>, system: string) {
  const h = createHash("sha256");
  h.update(system).update("\0").update(JSON.stringify(schema)).update("\0");
  h.update(typeof prompt === "string" ? prompt : JSON.stringify(prompt));
  return h.digest("hex");
}

function fromCache<T>(key: string): T | undefined {
  const hit = cache.get(key);
  if (!hit) return undefined;
  cache.delete(key);
  if (hit.until < Date.now()) return undefined;
  cache.set(key, hit); // most recently used goes last
  return structuredClone(hit.value) as T;
}

function toCache(key: string, value: unknown, ms: number) {
  cache.set(key, { until: Date.now() + ms, value: structuredClone(value) });
  while (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value!);
}

/** One structured-output call (no tools) that walks a model chain. Pass `cacheMs` to reuse a recent identical reading. */
export async function generateJson<T>(
  models: string[],
  prompt: string | Part[],
  schema: Record<string, unknown>,
  system: string,
  opts: { cacheMs?: number } = {},
): Promise<T> {
  const key = opts.cacheMs ? cacheKey(prompt, schema, system) : "";
  if (key) {
    const hit = fromCache<T>(key);
    if (hit !== undefined) return hit;
  }
  const value = await readJson<T>(models, prompt, schema, system);
  if (key) toCache(key, value, opts.cacheMs!);
  return value;
}

async function readJson<T>(models: string[], prompt: string | Part[], schema: Record<string, unknown>, system: string): Promise<T> {
  const now = Date.now();
  const ready = models.filter((m) => (coolingUntil.get(m) ?? 0) <= now);
  let last: unknown;
  for (const model of ready.length ? ready : models) {
    try {
      const res = await withRetry(() =>
        ai().models.generateContent({
          model,
          contents: typeof prompt === "string" ? prompt : [{ role: "user", parts: prompt }],
          config: { systemInstruction: system, responseMimeType: "application/json", responseJsonSchema: schema },
        }),
      );
      return JSON.parse(res.text ?? "{}") as T;
    } catch (e) {
      last = e;
      if (!retryable(e)) throw e;
      coolingUntil.set(model, Date.now() + restFor(e));
      console.warn(`[gemini] ${model} failed (${describe(e)}); trying the next model`);
    }
  }
  throw last;
}

/** Retry a brief overload (503) on the same model once before giving up on it. */
async function withRetry<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof ApiError && e.status === 503) {
      await new Promise((r) => setTimeout(r, 1200));
      return fn();
    }
    throw e;
  }
}

const isTimeout = (e: unknown) => e instanceof Error && !(e instanceof ApiError) && /abort|timed? ?out/i.test(`${e.name} ${e.message}`);
const retryable = (e: unknown) => (e instanceof ApiError && RETRYABLE.includes(e.status)) || isTimeout(e);
const describe = (e: unknown) => (e instanceof ApiError ? String(e.status) : isTimeout(e) ? "timeout" : "error");

/** Out of quota: the delay Google asks for (or 10 min). Missing model: 6 h. Overloaded or slow: 30 s. */
function restFor(e: unknown) {
  if (!(e instanceof ApiError)) return 30_000;
  if (e.status === 404) return 6 * 3600_000;
  if (e.status === 429) {
    const m = /"retryDelay":\s*"(\d+)s"/.exec(e.message);
    return Math.min(m ? Number(m[1]) * 1000 : 10 * 60_000, 6 * 3600_000);
  }
  return 30_000;
}

export function isRateLimit(e: unknown) {
  return e instanceof ApiError && e.status === 429;
}

export function isOverloaded(e: unknown) {
  return (e instanceof ApiError && (e.status === 503 || e.status === 500)) || isTimeout(e);
}
