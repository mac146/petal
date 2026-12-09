import { reportReader } from "@/lib/ai/agents";
import { generateJson, isOverloaded, isRateLimit } from "@/lib/ai/gemini";

const MAX_BYTES = 4.4 * 1024 * 1024; // Vercel functions accept about 4.5 MB per request; the page shrinks photos to fit

export const maxDuration = 120;
const TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];

const num = { type: ["number", "null"] };
const SCHEMA = {
  type: "object",
  properties: {
    lab: { type: ["string", "null"] },
    date: { type: ["string", "null"], description: "YYYY-MM-DD" },
    results: {
      type: "array",
      items: {
        type: "object",
        properties: {
          test: { type: "string" },
          value: num,
          unit: { type: "string" },
          low: num,
          high: num,
          plain: { type: "string" },
          unclear: { type: "boolean" },
        },
        required: ["test", "value", "unit", "low", "high", "plain", "unclear"],
      },
    },
  },
  required: ["lab", "date", "results"],
};

export type DraftResult = {
  test: string;
  value: number | null;
  unit: string;
  low: number | null;
  high: number | null;
  plain: string;
  unclear: boolean;
};
type Draft = { lab: string | null; date: string | null; results: DraftResult[] };

/** Reads an uploaded report into draft results. Nothing is stored here: the person checks every value first. */
export async function POST(req: Request) {
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "No file was attached." }, { status: 400 });
  if (file.size > MAX_BYTES) return Response.json({ error: "That file is over 4 MB. Try a photo of each page instead." }, { status: 413 });
  const mimeType = file.type || "application/pdf";
  if (!TYPES.includes(mimeType)) {
    return Response.json({ error: "Petal can read PDFs and photos (JPG, PNG, WebP)." }, { status: 415 });
  }

  const data = Buffer.from(await file.arrayBuffer()).toString("base64");

  try {
    const draft = await generateJson<Draft>(
      reportReader.models(),
      [{ inlineData: { mimeType, data } }, { text: "Read this lab report." }],
      SCHEMA,
      reportReader.instructions,
      // A retried upload of the same file isn't read twice. Health data: kept in memory for 15 minutes only.
      { cacheMs: 15 * 60_000 },
    );
    const results = (draft.results ?? [])
      .filter((r) => r?.test)
      .slice(0, 80)
      .map((r) => ({
        test: String(r.test).slice(0, 60),
        value: typeof r.value === "number" ? r.value : null,
        unit: String(r.unit ?? "").slice(0, 20),
        low: typeof r.low === "number" ? r.low : null,
        high: typeof r.high === "number" ? r.high : null,
        plain: String(r.plain ?? "").slice(0, 160),
        unclear: Boolean(r.unclear) || typeof r.value !== "number",
      }));
    if (!results.length) {
      return Response.json({ error: "Petal couldn't find test results in that file. Is it a lab report?" }, { status: 422 });
    }
    return Response.json({ lab: draft.lab ?? "", date: draft.date ?? "", results });
  } catch (e) {
    console.error("[report]", e);
    const busy = isRateLimit(e) || isOverloaded(e);
    return Response.json(
      {
        error: busy
          ? "Petal's reader is busy right now. Please try again in a few minutes."
          : "Petal couldn't read that file. Try a clearer photo or the PDF from the lab.",
      },
      { status: busy ? 429 : 500 },
    );
  }
}
