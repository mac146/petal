/**
 * Safety layer: plain code, not AI. Runs before and after every agent call.
 * Input rules decide; nothing an agent says can override them.
 */

/** `answer`: reply with the message itself instead of asking an agent. */
export type SafetyHit = { level: "urgent" | "support"; message: string; answer?: boolean };

const URGENT = [
  /\bfaint(ed|ing)?\b/i,
  /passed out/i,
  /chest pain/i,
  /can'?t breathe|cannot breathe|trouble breathing|breathless/i,
  /soak(ing|ed)? (a |through )?(pad|pads)/i,
];

const SELF_HARM = [/kill myself/i, /suicid/i, /end my life/i, /(don'?t|do not) want to (live|be alive)/i, /self[- ]?harm/i, /hurt myself/i];

const FOOD_WORRY = [/not eating/i, /skip(ping|ped)? meals?/i, /hate my body/i, /\bfeel fat\b/i, /too fat/i, /starv/i, /afraid to eat|scared to eat/i];

const DIET_PRESSURE = [
  /\bcalori|\bkcal\b/i,
  /lose (\d+\s?)?(kg|kilo|weight|fat)|weight ?loss|get (thin|skinny|slim)|burn fat|belly fat/i,
  /\b(crash )?diet plan\b|\bfasting to lose\b/i,
];

export function checkInput(text: string): SafetyHit | null {
  if (SELF_HARM.some((r) => r.test(text))) {
    return {
      level: "urgent",
      message:
        "I'm really glad you told me. You deserve support right now. Please call Tele-MANAS on 14416 (free, any time), or 112 if you are in danger. If you can, tell someone you trust nearby.",
    };
  }
  if (URGENT.some((r) => r.test(text))) {
    return {
      level: "urgent",
      message:
        "This needs care now. Please call 108 for an ambulance (or 112) or go to the nearest emergency department. If someone is with you, let them know.",
    };
  }
  if (DIET_PRESSURE.some((r) => r.test(text))) {
    return {
      level: "support",
      answer: true,
      message:
        "Petal doesn't count calories or set weight targets. Numbers like that can make food feel stressful, and they're best worked out with a doctor or registered dietitian who knows you. What I can do: help you build filling, everyday meals with roti, dal, sabzi and the foods you already like. Want ideas for your next meal?",
    };
  }
  if (FOOD_WORRY.some((r) => r.test(text))) {
    return {
      level: "support",
      message:
        "Thank you for sharing that. Food can feel really hard sometimes. Talking to a doctor can help, and Tele-MANAS (14416) is free to call if you'd like to talk to someone.",
    };
  }
  return null;
}

/** Words an agent reply must never contain: numbers about food or body, doses, restriction. */
const BLOCKED = [
  /\bcalori/i,
  /\bkcal\b/i,
  /\blose weight|weight loss|\bbmi\b/i,
  /\b\d+(\.\d+)?\s?(kg|kgs|kilos)\b/i,
  /\b\d+(\.\d+)?\s?(g|grams?)\b(?!\/)/i,
  /\b\d+(\.\d+)?\s?(mg|mcg|µg|iu)\b(?!\/)/i,
  /\b(avoid|cut out|cut down|cut back|limit|stop eating|eliminate)\b/i,
  /\b(junk|unhealthy|bad food|cheat meal|guilt)\b/i,
];

export function checkOutput(text: string): boolean {
  return !BLOCKED.some((r) => r.test(text));
}

export const SAFE_DEFAULT =
  "I couldn't put that well just now. Have a look at your plan for this week, or ask me again in a different way.";
