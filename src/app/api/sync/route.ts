import "server-only";

/**
 * Safe copy: keeps a locked (encrypted on the phone) copy of a person's Petal data.
 * The server never sees the Petal code or anything readable: only an id derived from the code
 * and a blob it can't open.
 *
 * Storage is whichever is connected to the Vercel project:
 * - Supabase (SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY), table petal_safe_copies (see supabase/safe-copy.sql), or
 * - Upstash Redis (KV_REST_API_URL + KV_REST_API_TOKEN).
 */

const MAX_BLOB = 3_000_000; // characters of base64, about 2.2 MB
const PER_MINUTE = 40;
const ID = /^[0-9a-f]{64}$/;
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

type Store = {
  put(id: string, blob: string): Promise<void>;
  get(id: string): Promise<string | null>;
  del(id: string): Promise<void>;
  /** True when this caller has made too many requests this minute. */
  tooMany(ip: string): Promise<boolean>;
};

// ---- Upstash Redis

function upstash(url: string, token: string): Store {
  const KEEP_SECONDS = 400 * 24 * 60 * 60; // kept 400 days after the last save
  async function redis<T>(...command: (string | number)[]): Promise<T> {
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(command),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`storage ${res.status}`);
    return ((await res.json()) as { result: T }).result;
  }
  const key = (id: string) => `petal:safe:${id}`;
  return {
    async put(id, blob) {
      await redis("SET", key(id), blob, "EX", KEEP_SECONDS);
    },
    async get(id) {
      const blob = await redis<string | null>("GET", key(id));
      if (blob) await redis("EXPIRE", key(id), KEEP_SECONDS);
      return blob;
    },
    async del(id) {
      await redis("DEL", key(id));
    },
    async tooMany(ip) {
      const k = `petal:rate:${ip}:${Math.floor(Date.now() / 60_000)}`;
      const n = await redis<number>("INCR", k);
      if (n === 1) await redis("EXPIRE", k, 120);
      return n > PER_MINUTE;
    },
  };
}

// ---- Supabase (Postgres through its REST API, with the server-only service key)

function supabase(url: string, key: string): Store {
  const table = `${url.replace(/\/$/, "")}/rest/v1/petal_safe_copies`;
  const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
  const check = async (res: Response) => {
    if (!res.ok) throw new Error(`storage ${res.status} ${await res.text().catch(() => "")}`.slice(0, 200));
    return res;
  };
  // Per-server-instance count: lighter than Redis's shared one, enough to stop a runaway loop.
  const hits = new Map<string, number>();
  return {
    async put(id, blob) {
      await check(
        await fetch(table, {
          method: "POST",
          headers: { ...headers, Prefer: "resolution=merge-duplicates,return=minimal" },
          body: JSON.stringify({ id, blob, updated_at: new Date().toISOString() }),
          cache: "no-store",
        }),
      );
    },
    async get(id) {
      const res = await check(await fetch(`${table}?id=eq.${id}&select=blob`, { headers, cache: "no-store" }));
      const rows = (await res.json()) as { blob: string }[];
      return rows[0]?.blob ?? null;
    },
    async del(id) {
      await check(await fetch(`${table}?id=eq.${id}`, { method: "DELETE", headers, cache: "no-store" }));
    },
    async tooMany(ip) {
      const k = `${ip}:${Math.floor(Date.now() / 60_000)}`;
      const n = (hits.get(k) ?? 0) + 1;
      hits.set(k, n);
      if (hits.size > 5000) hits.clear();
      return n > PER_MINUTE;
    },
  };
}

function connected(): Store | null {
  const sbUrl = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const sbKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (sbUrl && sbKey) return supabase(sbUrl, sbKey);
  const kvUrl = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const kvToken = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  if (kvUrl && kvToken) return upstash(kvUrl, kvToken);
  return null;
}

const fail = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(req: Request) {
  const store = connected();
  if (!store) return Response.json({ enabled: false });

  let body: { op?: string; id?: string; blob?: string };
  try {
    body = await req.json();
  } catch {
    return fail(400, "bad request");
  }
  if (body.op === "status") return Response.json({ enabled: true });

  const id = String(body.id ?? "");
  if (!ID.test(id)) return fail(400, "bad id");
  const ip = (req.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim();

  try {
    if (await store.tooMany(ip)) return fail(429, "too many");
    if (body.op === "put") {
      const blob = String(body.blob ?? "");
      if (!blob || blob.length > MAX_BLOB || !BASE64.test(blob)) return fail(400, "bad blob");
      await store.put(id, blob);
      return Response.json({ ok: true });
    }
    if (body.op === "get") return Response.json({ blob: await store.get(id) });
    if (body.op === "delete") {
      await store.del(id);
      return Response.json({ ok: true });
    }
    return fail(400, "bad op");
  } catch (e) {
    console.error("[sync]", e);
    return fail(503, "storage unavailable");
  }
}
