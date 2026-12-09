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
- **Me**: edit your details and meal times, manage reminders, turn on safe copy or save a backup file, open a printable summary for your doctor, or delete everything.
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

- Everything you enter lives in your phone's browser storage, with a second copy in the browser's IndexedDB that puts it back if only local storage is cleared.
- **Safe copy** (optional, in **Me**): Petal locks all your data on the phone with a 16-character Petal code (AES-256, key derived from the code) and stores only the locked copy on the server. The server never sees the code or anything readable, so a lost code can't be recovered. Restore on any phone from the first screen with **Used Petal before?**. Chrome can keep the code in Google Password Manager.
- Safe copy needs a database connected to the Vercel project: **Supabase** (connect it in Vercel, then run `supabase/safe-copy.sql` once in Supabase's SQL Editor) or Upstash Redis. Without one, Petal offers backup files only.
- Delete everything also deletes the safe copy.
- **What Petal remembers**: Ask keeps short facts you share ("works night shifts", "doesn't like karela") on your phone and sends them only with your own questions. See or remove them in **Me**. Weights, calories and doses are never kept.
- To save Gemini calls, meal notes Petal has already read are kept on the phone and never sent again; the server also reuses a reading for the same meal words (24 h) or the same report file (15 min, in memory only).
- The app opens and logs meals without internet. Ask and reading reports need a connection.
- Report files are sent once to Gemini to be read and are not stored; only the values you confirm are saved.
- On Gemini's free tier, Google may use prompts to improve its models. Use a paid key before real health data goes through it.
- Phone notifications are not built yet; reminders show on Today and in Me.
- The food knowledge base in `src/lib/kb.ts` is a draft and not yet reviewed by a dietitian.
