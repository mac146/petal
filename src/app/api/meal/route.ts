import { mealReader } from "@/lib/ai/agents";
import { generateJson } from "@/lib/ai/gemini";
import { checkInput } from "@/lib/ai/safety";
import { CHECKIN_GROUPS } from "@/lib/kb";
import { matchGroups } from "@/lib/meal-words";

const IDS = CHECKIN_GROUPS.map((g) => g.id);

const SCHEMA = {
  type: "object",
  properties: {
    foods: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          groups: { type: "array", items: { type: "string", enum: IDS } },
        },
        required: ["name", "groups"],
      },
    },
  },
  required: ["foods"],
};

type Read = { foods: { name: string; groups: string[] }[] };

export const maxDuration = 60;

/** Reads "what I ate" in the person's own words. Falls back to word matching if Gemini is unavailable. */
export async function POST(req: Request) {
  const { text } = (await req.json()) as { text?: string };
  const note = String(text ?? "").slice(0, 500).trim();
  if (!note) return Response.json({ foods: [], groups: [], safety: null });

  const safety = checkInput(note);
  const offline = matchGroups(note);

  try {
    // Same words, same reading: "poha and chai" is read once per server, not every morning.
    const out = await generateJson<Read>(mealReader.models(), note.toLowerCase().replace(/\s+/g, " "), SCHEMA, mealReader.instructions, {
      cacheMs: 24 * 3600_000,
    });
    const foods = (out.foods ?? [])
      .filter((f) => f?.name)
      .slice(0, 12)
      .map((f) => ({ name: String(f.name).slice(0, 40), groups: (f.groups ?? []).filter((g) => IDS.includes(g)) }));
    const groups = [...new Set([...offline, ...foods.flatMap((f) => f.groups)])];
    return Response.json({ foods, groups, safety, source: "gemini" });
  } catch (e) {
    console.error("[meal]", e);
    return Response.json({ foods: [], groups: offline, safety, source: "words" });
  }
}
