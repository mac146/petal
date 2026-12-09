import "server-only";

/**
 * Safe copy: keeps a locked (encrypted on the phone) copy of a person's Petal data.
 * The server never sees the Petal code or anything readable: only an id derived from the code
 * and a blob it can't open. Stored in Upstash Redis (Vercel → Storage → Upstash for Redis).
 */

const URL_ = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;

const KEEP_SECONDS = 400 * 24 * 60 * 60; // kept 400 days after the last save
const MAX_BLOB = 3_000_000; // characters of base64, about 2.2 MB
const PER_MINUTE = 40;

const ID = /^[0-9a-f]{64}$/;
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

async function redis<T>(...command: (string | number)[]): Promise<T> {
  const res = await fetch(URL_!, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(command),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`storage ${res.status}`);
  return ((await res.json()) as { result: T }).result;
}

async function tooMany(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim();
  const key = `petal:rate:${ip}:${Math.floor(Date.now() / 60_000)}`;
  const n = await redis<number>("INCR", key);
  if (n === 1) await redis("EXPIRE", key, 120);
  return n > PER_MINUTE;
}

const fail = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(req: Request) {
  if (!URL_ || !TOKEN) return Response.json({ enabled: false });

  let body: { op?: string; id?: string; blob?: string };
  try {
    body = await req.json();
  } catch {
    return fail(400, "bad request");
  }
  if (body.op === "status") return Response.json({ enabled: true });

  const id = String(body.id ?? "");
  if (!ID.test(id)) return fail(400, "bad id");
  const key = `petal:safe:${id}`;

  try {
    if (await tooMany(req)) return fail(429, "too many");
    if (body.op === "put") {
      const blob = String(body.blob ?? "");
      if (!blob || blob.length > MAX_BLOB || !BASE64.test(blob)) return fail(400, "bad blob");
      await redis("SET", key, blob, "EX", KEEP_SECONDS);
      return Response.json({ ok: true });
    }
    if (body.op === "get") {
      const blob = await redis<string | null>("GET", key);
      if (blob) await redis("EXPIRE", key, KEEP_SECONDS);
      return Response.json({ blob });
    }
    if (body.op === "delete") {
      await redis("DEL", key);
      return Response.json({ ok: true });
    }
    return fail(400, "bad op");
  } catch {
    return fail(503, "storage unavailable");
  }
}
