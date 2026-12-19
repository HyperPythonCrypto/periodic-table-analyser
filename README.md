# Periodic Table Exception Analyser

Static chemistry reference with an interactive periodic table, configuration inspector, trend anomalies and optional AI explanations.

## Cloudflare Pages
1. Connect this repository in Cloudflare Pages and select `main` as production branch.
2. Framework preset: None. Build command: leave empty. Build output directory: `public`. Root directory: `/`.
3. Deploy. Cloudflare Pages automatically detects `functions/api/ask.js`.
4. In Settings → Variables and Secrets, add encrypted `GROQ_API_KEY` and/or `GEMINI_API_KEY`. At least one is required for AI.
5. Retry deployment.

## Local preview
Install Wrangler, then run `wrangler pages dev public`.

## AI endpoint
POST `/api/ask` with `mode` (`deep_dive` or `doubt`), `elementData`, optional `userDoubt`, and optional `chatHistory`. Provider keys remain server-side. Groq is attempted first; Gemini is fallback.

## Data notes
Expected configurations are generated from the simple Madelung filling sequence. Actual configurations use the source dataset's semantic configuration strings with a curated set of commonly taught transition/f-block cases. The simple Aufbau sequence is a teaching baseline, not a full many-electron calculation. Heavy-element configurations and energy-close cases can vary by reference; verify exam-specific treatment against the prescribed text. Trend notes are qualitative.

## Source
Element properties and semantic configurations are based on Bowserinator/Periodic-Table-JSON (https://github.com/Bowserinator/Periodic-Table-JSON).