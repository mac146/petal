# Petal

A personal health companion web app (installable PWA) built around Indian home food. It turns lab reports into plain words, plans everyday meals from a reviewed food knowledge base, and offers gentle daily check-ins. It does not diagnose or prescribe.

## What it does

- **Today**: a week flower of daily check-ins. Tap food groups, or tell Petal what you ate in your own words ("2 roti, dal, bhindi").
- **Plan**: a week of meals built from roti, rice, dal, sabzi, dosa and the occasional fast food, with sources shown.
- **Reports**: upload a lab report (PDF or photo). Petal reads it and you check every value before it is saved. Results are shown against the lab's own ranges.
- **Ask**: a chat companion that can look up your profile, results, plan and foods, and set reminders.
- **Log** and **Me**: symptoms, routine, reminders and privacy settings.

Safety rules (urgent symptoms, no doses or calorie targets) are plain code in `src/lib/ai/safety.ts`, not a model.

## Run it

```bash
npm install
cp .env.example .env.local   # add your Gemini API key
npm run dev
```

Open http://localhost:3000 on your phone or in a mobile-sized window.

## Stack

Next.js 16 (App Router), React 19, Tailwind CSS v4, TypeScript, and Gemini through `@google/genai`. Data is stored in the browser (localStorage) for now.

## Notes

- The food knowledge base in `src/lib/kb.ts` is a draft and not yet reviewed by a dietitian.
- On Gemini's free tier, Google may use your prompts to improve its models. Don't send real health data through a free key.
