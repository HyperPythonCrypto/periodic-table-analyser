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

## Data pipeline

The browser loads the merged element records from `/api/elements`. The Cloudflare Pages Function fetches two public, machine-readable sources and merges them with the repository's curated JEE dataset:

1. **Primary reference — Bowserinator/Periodic-Table-JSON**: atomic masses, group/period/block, element categories, electron configurations, shells, electron affinities, ionization-energy series, electronegativities, melting/boiling points and density. The upstream dataset is licensed [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/); attribution and the ShareAlike terms apply to adapted dataset content. See the [upstream license](https://github.com/Bowserinator/Periodic-Table-JSON/blob/master/LICENSE.md).
2. **Secondary reference — PubChem PUG REST Periodic Table**: independent fallback/enrichment for atomic mass, electronegativity, atomic radius, first ionization energy, electron affinity, oxidation states, standard state, melting/boiling points and density. PubChem is maintained by the U.S. National Library of Medicine; U.S. government-produced data are generally public domain. See the [PubChem periodic-table documentation](https://pubchem.ncbi.nlm.nih.gov/docs/periodic-table-element-pages) and [PUG REST documentation](https://pubchem.ncbi.nlm.nih.gov/pug_rest/PUG_REST.html).

The merge is deliberately non-destructive: existing repository values and JEE-specific fields remain authoritative; Bowserinator fills missing fields first, and PubChem fills remaining gaps. The local `public/data/periodic_table.json` remains the offline fallback if either external source or the API endpoint is unavailable.

**Unit/sign normalization:** Bowserinator ionization energies and electron affinities are in kJ mol⁻¹. PubChem's periodic-table ionization energy and electron affinity are in eV and are converted using 1 eV per particle = 96.4853321233 kJ mol⁻¹. Electron affinity is positive for energy released; NCERT electron-gain enthalpy is stored with the opposite sign, ΔegH = −EA. PubChem's atomic radius is in pm; its periodic-table density values are retained in the source's g cm⁻³ convention.

The endpoint caches upstream responses at the Cloudflare edge to reduce repeated requests. If both sources fail, the app falls back to the committed local dataset.

## Source
Element properties and semantic configurations are based on Bowserinator/Periodic-Table-JSON (https://github.com/Bowserinator/Periodic-Table-JSON).