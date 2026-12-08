# Petal

A gentle health companion for Indian home food. Log meals in your own words, understand blood reports in plain language, and get small food ideas that fit how you eat. It does not diagnose, prescribe, count calories or set weight targets.

**Live app:** https://petal-inky-eight.vercel.app. Open it on an Android phone in Chrome, then use ⋮ → **Add to home screen** to install it.

## What it does

- **Setup**: a one-minute first run asks your name, food style (vegetarian, with egg, non-vegetarian, Jain or vegan), the foods you usually eat, allergies, what you'd like help with, and your meal times.
- **Today**: breakfast, lunch, evening snack and dinner, each logged when it suits you. Type what you had ("2 roti, rajma, salad"), tap a dish you often eat, pick "Same as yesterday", or mark a meal skipped. Petal then says what your day brought and suggests one small thing to add, never something you already had.
- **Plan**: everyday ideas built around roti, rice, dal, sabzi, dosa and the occasional fast food, filtered to your food style, with sources shown.
- **Reports**: add a blood report as a PDF or photo. Petal reads it, you check every value, and results are shown against your lab's own ranges in plain words.
- **Ask**: a chat companion that knows your details, results and plan. It can explain terms, suggest foods, set reminders and add symptoms to your log.
- **Log**: energy, mood, sleep and (if you choose) your cycle, saved with each tap.
- **Me**: edit your details and meal times, manage reminders, save or restore a backup, open a printable summary for your doctor, or delete everything.
- **Guide**: an on-screen user manual at `/guide`.

Safety rules are plain code, not a model (`src/lib/ai/safety.ts`): urgent symptoms get 108 (ambulance) and 112, distress gets Tele-MANAS 14416, and replies with calorie, weight or dose numbers are blocked. Food-style rules (`src/lib/diet.ts`) stop any suggestion outside what you eat, such as egg for Jain or curd for vegan users.

## Run it

```bash
npm install
cp .env.example .env.local   # add your Gemini API key
npm run dev
```

Open http://localhost:3000 in a mobile-sized window.

## Deploy

Import the repository on [Vercel](https://vercel.com/new), add `GEMINI_API_KEY` under Environment Variables, and deploy. Every push to `main` then deploys automatically.

## Stack

Next.js 16 (App Router), React 19, Tailwind CSS v4, TypeScript, and Gemini through `@google/genai`, with a model fallback chain for the free tier.

## Privacy and limits

- Everything you enter stays in your phone's browser storage. Nothing is kept on a server. Clearing Chrome's site data or using Delete everything removes it, so save a backup from **Me** (a file you can keep in Drive) and restore it on a new phone from the first screen.
- The app opens and logs meals without internet. Ask and reading reports need a connection.
- Report files are sent once to Gemini to be read and are not stored; only the values you confirm are saved.
- On Gemini's free tier, Google may use prompts to improve its models. Use a paid key before real health data goes through it.
- Phone notifications are not built yet; reminders show on Today and in Me.
- The food knowledge base in `src/lib/kb.ts` is a draft and not yet reviewed by a dietitian.
