import "server-only";
import { profile as sampleProfile, type Profile } from "@/lib/data";
import { ADD_ONS, FOODS, TERMS, searchFoods, type FoodStyle, type Nutrient } from "@/lib/kb";
import { planFor } from "@/lib/data";
import { fitsStyle } from "@/lib/diet";
import { checkInput, checkOutput } from "./safety";

/**
 * Tools are the abilities agents have. Each one is a Gemini function declaration
 * (JSON schema) plus the server code that runs it. Tools only touch the
 * signed-in person's data (sample data in this prototype).
 */

/** Something a tool did. `data` is saved on the person's phone by the Ask page. */
export type Action = { tool: string; summary: string; data?: Record<string, string> };
export type ReportData = {
  lab: string;
  date: string;
  results: { test: string; value: number; unit: string; low: number | null; high: number | null; plain?: string }[];
};
/** Per-request context: what tools did, and the person's latest checked report if they have one. */
export type ToolCtx = { actions: Action[]; report?: ReportData; profile?: Profile; memory?: string[] };

export type Tool = {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  run: (args: Record<string, unknown>, ctx: ToolCtx) => unknown | Promise<unknown>;
};

const NUTRIENTS: Nutrient[] = ["iron", "b12", "vitamin_d", "calcium", "folate", "vitamin_c", "fibre", "protein"];


export const TOOLS: Record<string, Tool> = {
  get_profile: {
    name: "get_profile",
    description:
      "Get the person's profile: first name, age, health concerns, nutrients their reports flag, food style, allergies, dislikes, the foods they usually eat, and daily routine times.",
    parameters: { type: "object", properties: {} },
    run: (_a, ctx) => {
      const { name, age, concerns, focus, foodStyle, allergies, dislikes, usualFoods, routine } = ctx.profile ?? sampleProfile;
      return { name, age, concerns, focus, foodStyle, allergies, dislikes, usualFoods, routine };
    },
  },

  get_recent_results: {
    name: "get_recent_results",
    description:
      "Get the person's latest blood report: each test with value, unit, the lab's own low/high range, whether it is below, in or above range, and the previous value if any.",
    parameters: { type: "object", properties: {} },
    run: (_a, ctx) => {
      const rep = ctx.report;
      if (!rep) return { none: true, note: "No blood report added yet. They can add one in the Reports tab." };
      return {
      lab: rep.lab,
      date: rep.date,
      results: rep.results.map((r) => ({
        ...r,
        status: r.low !== null && r.value < r.low ? "below" : r.high !== null && r.value > r.high ? "above" : "in",
      })),
      };
    },
  },

  get_plan: {
    name: "get_plan",
    description: "Get this week's plan: small food add-ons tied to moments of the day, each with its reason and source.",
    parameters: { type: "object", properties: {} },
    run: (_a, ctx) => planFor((ctx.profile ?? sampleProfile).foodStyle),
  },

  search_foods: {
    name: "search_foods",
    description:
      "Search Petal's diet knowledge base for foods that are good sources of a nutrient and fit a food style, leaving out allergens and disliked foods. Also returns add-on ideas for common Indian meals (roti-sabzi, dal-chawal, dosa, Indo-Chinese, fast food). Only suggest foods this tool returns.",
    parameters: {
      type: "object",
      properties: {
        nutrient: { type: "string", enum: NUTRIENTS, description: "Nutrient to find sources of." },
        food_style: { type: "string", enum: ["veg", "egg", "nonveg", "jain", "vegan"] },
        meal: { type: "string", description: "Optional meal the person already eats, e.g. 'dal-chawal' or 'noodles'." },
      },
    },
    run: (a, ctx) => {
      const profile = ctx.profile ?? sampleProfile;
      const exclude = [...profile.allergies, ...profile.dislikes];
      const foods = searchFoods({
        nutrient: a.nutrient as Nutrient | undefined,
        style: (a.food_style as FoodStyle | undefined) ?? profile.foodStyle,
        exclude,
      }).map(({ name, aka, goodSourceOf, pairing, source }) => ({ name, aka, goodSourceOf, pairing, source }));
      const style = (a.food_style as FoodStyle | undefined) ?? profile.foodStyle;
      const fitting = ADD_ONS.filter((x) => (!x.styles || x.styles.includes(style)) && fitsStyle(x.addOn, style));
      const meal = String(a.meal ?? "").toLowerCase();
      const addOns = meal
        ? fitting.filter((x) => x.meal.toLowerCase().split(/[ ,-]+/).some((w) => w.length > 2 && meal.includes(w)))
        : fitting;
      return { foods, addOns };
    },
  },

  explain_term: {
    name: "explain_term",
    description: "Explain a lab report term (e.g. 'ferritin', 'LDL', 'vitamin b12') in plain words.",
    parameters: {
      type: "object",
      properties: { term: { type: "string" } },
      required: ["term"],
    },
    run: (a) => {
      const t = String(a.term).toLowerCase().trim();
      const key = Object.keys(TERMS).find((k) => t.includes(k) || k.includes(t));
      return key ? { term: key, explanation: TERMS[key] } : { term: t, explanation: null };
    },
  },

  create_reminder: {
    name: "create_reminder",
    description:
      "Create a gentle reminder at a time of day. Use the person's routine for timing. Wording is an invitation, never an order. Not for medicines the person has not entered themselves.",
    parameters: {
      type: "object",
      properties: {
        time: { type: "string", description: "24h time HH:MM" },
        title: { type: "string" },
        body: { type: "string" },
      },
      required: ["time", "title", "body"],
    },
    run: (a, ctx) => {
      const time = String(a.time ?? "").trim();
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return { ok: false, error: "time must be 24h HH:MM, e.g. 16:00" };
      const r = { time, title: String(a.title ?? "").slice(0, 40) || "Reminder", body: String(a.body ?? "").slice(0, 120) };
      ctx.actions.push({ tool: "create_reminder", summary: `Daily reminder at ${time}: ${r.title}`, data: r });
      return { ok: true, reminder: r, note: "Saved on their phone. It shows on Today and in Me, every day at this time." };
    },
  },

  remember: {
    name: "remember",
    description:
      "Remember a lasting fact the person shared about themselves that will help future advice: their routine or work shifts, foods they love or avoid, who cooks at home, a health condition they mention (e.g. PCOS, thyroid), fasting days, a goal like 'more energy'. One short fact in their words, third person, e.g. 'Works night shifts'. Not for one-off things (what they ate today), not for anything they ask you not to keep, and never weights, calories or doses.",
    parameters: {
      type: "object",
      properties: { fact: { type: "string", description: "One short fact, under 100 characters." } },
      required: ["fact"],
    },
    run: (a, ctx) => {
      const fact = String(a.fact ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
      if (fact.length < 3) return { ok: false };
      // Diet-pressure numbers and crisis words are never kept.
      if (!checkOutput(fact) || checkInput(fact)?.level === "urgent") return { ok: false, note: "Not something Petal keeps." };
      if ((ctx.memory ?? []).some((m) => m.toLowerCase() === fact.toLowerCase())) return { ok: true, note: "Already remembered." };
      ctx.actions.push({ tool: "remember", summary: `Remembered: ${fact}`, data: { fact } });
      return { ok: true, note: "Saved on their phone. They can see or remove it in Me." };
    },
  },

  forget: {
    name: "forget",
    description: "Forget something Petal remembered, when the person asks (e.g. 'forget that I work nights', 'that's not true any more').",
    parameters: {
      type: "object",
      properties: { fact: { type: "string", description: "The remembered fact to drop, as close to the saved words as you can." } },
      required: ["fact"],
    },
    run: (a, ctx) => {
      const fact = String(a.fact ?? "").trim().slice(0, 120);
      if (!fact) return { ok: false };
      ctx.actions.push({ tool: "forget", summary: `Forgot: ${fact}`, data: { fact } });
      return { ok: true };
    },
  },

  log_symptom: {
    name: "log_symptom",
    description: "Add a symptom the person mentions (e.g. tired, dizzy, headache, cramps) to today's log.",
    parameters: {
      type: "object",
      properties: { symptom: { type: "string" } },
      required: ["symptom"],
    },
    run: (a, ctx) => {
      const s = String(a.symptom ?? "").trim().slice(0, 40);
      if (!s) return { ok: false };
      ctx.actions.push({ tool: "log_symptom", summary: `Added to today's log: ${s}`, data: { symptom: s } });
      return { ok: true, note: "Added to today's log on their phone." };
    },
  },
};

export const KB_SIZE = FOODS.length;
