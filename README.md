# Periodic Table Analyser

An interactive, full-screen periodic-table reference for exploring all 118 chemical elements. It combines element data, electronic-configuration analysis, periodic trends, property heatmaps, oxide chemistry, selected ionic properties, element comparison and optional AI-assisted chemistry explanations.

The project is designed as a learning and analysis tool, with particular emphasis on NCERT and JEE-level chemistry. The interface uses **Inter** throughout, with KaTeX for mathematical notation and GSAP for restrained interface motion.

## Contents

- [Overview](#overview)
- [Features](#features)
- [Getting started](#getting-started)
- [Using the application](#using-the-application)
- [Keyboard controls](#keyboard-controls)
- [Data architecture](#data-architecture)
- [Property definitions and conventions](#property-definitions-and-conventions)
- [AI features and API](#ai-features-and-api)
- [Project structure](#project-structure)
- [Local development](#local-development)
- [Deployment](#deployment)
- [Configuration and secrets](#configuration-and-secrets)
- [Troubleshooting](#troubleshooting)
- [Data quality and limitations](#data-quality-and-limitations)
- [Attribution](#attribution)

## Overview

The application is a static front end served from the `public/` directory, with Cloudflare Pages Functions providing server-side endpoints:

- `GET /api/elements` merges the repository's curated element data with local reference data and optional PubChem enrichment.
- `POST /api/ask` provides the optional Element Must-Knows and Ask a Doubt AI features.

The application can still load its core periodic-table data from local JSON files if the element-enrichment endpoint is unavailable. AI features require at least one configured provider API key; the rest of the application does not.

## Features

### 1. Interactive periodic table

- Covers all 118 currently recognised elements.
- Uses the standard periodic-table arrangement, with lanthanides and actinides in separate rows.
- Displays atomic number, symbol and the value or state associated with the active view.
- Distinguishes the s-, p-, d- and f-blocks visually.
- Marks curated electronic-configuration exceptions.
- Supports pointer hover, keyboard focus and click-to-select interactions.
- Positions the element inspector contextually and allows it to be closed and restored.
- Provides element-family highlighting for categories such as alkali metals, alkaline-earth metals, transition metals, post-transition metals, metalloids, reactive nonmetals, halogens, noble gases, lanthanides and actinides.

### 2. Element inspector and electronic-configuration intelligence

The element inspector presents available information for the selected element, including:

- Atomic number, name, symbol, group, period and block.
- Expected Aufbau configuration and tabulated actual ground-state configuration.
- Curated identification of configuration exceptions.
- Complete expanded electron configurations, including noble-gas-core expansion.
- Orbital-box diagrams showing subshell occupancy and unpaired electrons.
- Shell-wise and subshell-wise electron distributions.
- Valence-electron and unpaired-electron counts.
- Predicted configurations for superheavy elements where experimental data are unavailable.
- Paramagnetic or diamagnetic classification for the isolated neutral ground-state atom.
- Explanations of the Aufbau principle, Pauli exclusion principle and Hund's rule.
- Atomic, physical, chemical and ionic-property information where available.
- Oxide summaries and listed oxide classifications.

Available atomic-property fields include atomic mass, electronegativity, atomic radius, first and second ionization enthalpy, electron affinity, electron-gain enthalpy, oxidation states, melting point and boiling point. A missing field is shown as unavailable rather than silently treated as zero.

### 3. Property heatmaps and filters

Use the heatmap heading or its navigation arrows to cycle through the available views. Numerical views colour the table according to the relative value and show the available minimum and maximum. A block selector filters the table by s-, p-, d- or f-block; the All option restores the complete table.

| View | Information |
|---|---|
| All Elements | Standard element overview |
| Aufbau Exceptions | Curated electronic-configuration exceptions |
| Ionization Anomalies | Elements involved in curated ionization-enthalpy anomalies |
| Inert Pair Effect | Elements highlighted for inert-pair behaviour |
| Electronegativity | Pauling electronegativity |
| Electron Affinity | Electron affinity, in kJ mol⁻¹ |
| Electron Gain Enthalpy | Electron-gain enthalpy, in kJ mol⁻¹ |
| Atomic Radius | Selected atomic-radius convention, in pm |
| State at Temperature | Solid, liquid or gas at the selected temperature |
| 1st Ionization Enthalpy | First ionization enthalpy, in kJ mol⁻¹ |
| 2nd Ionization Enthalpy | Second ionization enthalpy, in kJ mol⁻¹ |
| Melting Point | Melting point, in kelvin |
| Boiling Point | Boiling point, in kelvin |
| Atomic Mass | Standard atomic weight, in u |
| Aqueous Ionic Mobility | Limiting aqueous ionic mobility, in 10⁻⁴ cm² V⁻¹ s⁻¹ |
| Lattice Dissociation Enthalpy | Dissociation enthalpy of the listed reference ionic compound, in kJ mol⁻¹ |

Missing numerical values are represented as `N/A`; they are not plotted as zero.

#### Atomic-radius selector

The Atomic Radius view supports the following radius conventions:

- Empirical
- Calculated
- van der Waals
- Covalent single-bond
- Covalent triple-bond
- Metallic

Atomic radius is not a single universally defined measurement. Compare values only when they use the same convention.

#### Temperature view

- The temperature slider updates the displayed phase of each element.
- Melting and boiling points are used where available.
- The initial temperature is 298 K.
- Where transition-temperature data are unavailable, the application uses available standard-state information or displays an unknown state.

### 4. Periodic trends, deviation analysis and definitions

The **Trends** panel contains curated periodic-trend topics, definitions, directional patterns, important orders, explanations and exam traps. Topics include atomic and ionic radius, ionization enthalpy, electron-gain enthalpy, inert-pair effect, lanthanoid contraction and related irregularities.

The element inspector also includes a **Periodic Trend Deviation Analysis** section for supported numerical properties. It compares an element's value with a local, same-period linear interpolation between the nearest available elements to its left and right. It reports the interpolated baseline, actual-minus-baseline deviation and percentage deviation where the data permit. Curated anomaly notes may be shown alongside the calculation. This is a local diagnostic, not a universal physical law or a claim that periodic trends must be linear. Period-edge elements and missing measurements may not have a calculable baseline.

Trend explanations can identify the elements involved. Selecting an element chip opens that element in the inspector.

The separate **Definitions** panel provides topic-by-topic reference material, including effective nuclear charge, electronegativity, oxide acid–base character, oxidation states and contraction effects. The material is intended to support conceptual understanding and NCERT/JEE revision; trend statements are qualified where important exceptions exist.

### 5. Element comparison

Compare mode supports **two to five elements**.

1. Open **Compare** from the Tools menu.
2. Select elements directly from the periodic table.
3. Select at least two elements and choose **Compare selected**.
4. Review the side-by-side comparison.

The comparison includes available values for atomic number, atomic mass, block, period, group, atomic radius, first and second ionization enthalpy, electron affinity, electronegativity, oxidation states, and expected and actual electronic configurations.

Compare mode is a focused selection workflow. Search, menu and heatmap controls are unavailable while selecting elements; the periodic table and element selection remain active. **Cancel** exits the mode. The comparison can be reset to select another set. The Escape key also exits Compare mode.

### 6. Oxide Nature

The **Oxide Nature** panel is an element-wise reference for known oxides and their acid–base character.

- Summarises the listed oxide behaviour for each element.
- Shows oxide formulae, oxidation states and classifications.
- Includes element-specific notes for important behaviour and exceptions.
- Supports filtering by element name, symbol, atomic number or oxide formula.
- Also displays the selected element's oxide summary in the inspector.

Classifications include acidic, basic, amphoteric, neutral and qualified or mixed descriptions. A record saying that no stable oxide is listed, or that information is insufficient, is not proof that no oxide can exist under any conditions.

### 7. Search, block filtering, tools and interface behaviour

- Search by element name, symbol or atomic number.
- Filter the periodic table by s-, p-, d- or f-block using the block selector; choose All to clear the filter.
- Press Enter to select an exact match.
- The **Ask a Doubt** launcher sits beside Search and the Tools menu.
- The Tools menu can be expanded or collapsed and closes after a tool is selected.
- Buttons use GSAP hover, press and focus motion when GSAP is available.
- Motion is disabled when the operating system requests reduced motion.
- Escape closes open overlays, search and the element inspector, and exits Compare mode.
- On desktop, Search and Tools are grouped near the upper-right of the table.

### 8. AI-assisted chemistry features

AI features are optional and require a provider key on the server.

#### Element Must-Knows

The element inspector's **Element Must-Knows** action provides a five-part profile of the selected element:

1. What it looks and feels like, using established facts and appropriate safety context.
2. Where the element or its compounds are encountered in everyday life.
3. Its main practical or industrial advantage.
4. Where it occurs naturally and how it is generally obtained.
5. One unusual but accurate fact.

The explanation distinguishes an element from compounds and alloys containing it, qualifies uncertain claims and avoids unsupported numerical claims or unsafe handling suggestions. A response may be cached locally for reuse.

#### Ask a Doubt

**Ask a Doubt** opens a chemistry question-and-answer interface. It can use the selected element's verified data and a short recent conversation history for follow-up questions. A general chemistry question can also be asked without selecting an element.

AI explanations are supplementary. The tabulated repository data remains the source of record for the application's numerical values and curated configurations. AI-generated statements should be checked against authoritative references when accuracy is critical.

## Getting started

Open the deployed application URL if you have one. The repository itself does not require a front-end package installation or build step: the static site is served from `public/`.

To run the application locally with its Cloudflare Pages Functions, use the Wrangler workflow described in [Local development](#local-development).

## Using the application

1. Hover or keyboard-focus an element tile to preview its information.
2. Click an element tile to keep its inspector open.
3. Use the heatmap heading or arrows to browse property and anomaly views.
4. Adjust the temperature slider in the State at Temperature view.
5. Open **Trends** or **Definitions** for explanations and exam-oriented notes.
6. Open **Compare** to select two to five elements.
7. Open **Oxide Nature** to browse oxide classifications.
8. Use Search to jump to an element by name, symbol or atomic number.
9. Use **Ask a Doubt** or **Element Must-Knows** for optional AI-assisted explanations.

## Keyboard controls

| Key | Action |
|---|---|
| `A` | Show all elements (clear the block filter) |
| `S` | Filter the periodic table to the s-block |
| `P` | Filter the periodic table to the p-block |
| `D` | Filter the periodic table to the d-block |
| `F` | Filter the periodic table to the f-block |
| `M` | Open or close the full-screen Tools menu |
| `C` | Enter Compare mode |
| `T` | Open Periodic Trends |
| `G` | Open Definitions |
| `O` | Open Oxide Nature |
| `R` | Reset filters and return to the default view |
| `Home` | Show the All Elements view |
| `?` | Open or close the keyboard-only shortcut reference |
| `/` | Open element search, when not typing in a field and not in Compare mode |
| `ArrowUp` / `ArrowDown` | Move through element search suggestions |
| `Enter` | Select an exact search match |
| `ArrowRight` | Advance to the next heatmap or filter view |
| `ArrowLeft` | Return to the previous heatmap or filter view |
| `Escape` | Close open overlays/search/inspector and exit Compare mode |

Most global shortcuts are ignored while typing in a field, while a modal is open, or during Compare selection. Search suggestion navigation (`ArrowUp` / `ArrowDown`) is active only while the search field is focused. The shortcut reference has no on-screen launcher and can be opened only with `?`; press Escape to close it.

## Data architecture

The application expects 118 element records and uses a layered data strategy to combine curated chemistry data with public reference datasets.

### Curated element data

`public/data/periodic_table.json` is the repository's curated element dataset. It contains the element records and project-specific chemistry annotations, including JEE-focused configuration analysis and exception metadata. Curated values take precedence over enrichment values.

### Data enrichment

The Cloudflare Pages Function attempts to retrieve the [PubChem PUG REST Periodic Table](https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/JSON) for supported supplementary fields. The repository's `periodic_table.json` remains the primary source for curated values, configurations, radii, successive ionisation enthalpies and oxidation-state data.

### Merge precedence

The browser first requests `/api/elements`. The server-side function preserves repository-curated values and uses PubChem only to fill supported missing fields. If the API endpoint is unavailable, the browser falls back to the local `periodic_table.json` dataset. The fallback does not depend on PubChem.

### Periodic-trend data

`public/data/trends.json` stores trend categories, definitions, anomaly records, element lists, comparison orders, explanations and exam traps.

### Definitions data

`public/data/definitions.json` contains the structured, category-based definitions used by the Definitions drawer. The drawer normalizes the dataset's primary and detailed definitions, mathematical expressions, types, examples, exceptions, notes, trends and references for display.

### Thermodynamic data

`public/data/elements_states.json` stores an element-keyed `elements` object. Each record contains `state_transition_temperatures`, triple-point data, molar enthalpies and entropies, and optional exam notes. The application adapts this schema into the lookup maps used by the temperature heatmap and element inspector. Null values remain missing values; they are not treated as zero. Carbon and arsenic are handled as 1-atm sublimation cases rather than assigned normal melting and boiling points.

### Oxide data

`public/data/oxide_nature.json` stores 118 element records with compound formulae, oxidation states, classifications and notes. The application derives separate Oxides, Peroxides, Superoxides and Oxygen fluorides groups from the compound classification text, so the source records do not need duplicate arrays.

### Ionic-property data

`public/data/ionic_properties.json` contains 118 element-indexed records, secondary-ion records and a separate `polyatomic_ions` collection. It describes limiting aqueous ionic mobility and conductivity at 25 °C, plus lattice dissociation enthalpy for the specific reference compounds named in the data.

Fields include:

- Reference ion
- Aqueous limiting ionic mobility
- Limiting ionic molar conductivity
- Lattice dissociation enthalpy
- Reference ionic compound

The mobility data represent hydrated-ion transport in water at 25 °C and infinite dilution. They are calculated from limiting ionic molar conductivity and ionic charge. The dataset does not provide a second independent unhydrated-ion mobility series.

Lattice enthalpy belongs to the reference compound named in each record; it is not an intrinsic property of an isolated element. Null entries indicate unavailable or unsupported values, not zero.

The JSON includes audit metadata for structural checks, the mobility/conductivity equation check, selected external corrections and reference links. Not every transition-metal, lanthanide, actinide or less-common entry has been independently verified against an external source.

### Element data endpoint

`GET /api/elements` returns a JSON object containing:

- `elements`: the merged 118-element array.
- `meta`: record count, source information, fallback status and the electron-affinity convention.

The endpoint reads local JSON files through the Cloudflare Pages asset binding and attempts to fetch PubChem data. Its response is cacheable at the edge.

## Property definitions and conventions

- **Electron affinity (EA):** represented as the energy released when an electron is added. Under this convention, a positive value indicates exothermic electron attachment.
- **Electron-gain enthalpy (ΔegH):** follows the NCERT thermochemical sign convention. Exothermic electron addition has a negative value. Where EA is stored as positive energy released, ΔegH = −EA.
- **Electronegativity:** a relative measure of an atom's tendency to attract shared electron density in a chemical bond. It is not the same quantity as electron affinity or electron-gain enthalpy.
- **Atomic radius:** depends on the selected empirical, calculated, covalent, metallic or van der Waals convention. Different conventions should not be mixed in a trend comparison.
- **Ionization enthalpy:** values are in kJ mol⁻¹ and refer to removal of electrons from gaseous atoms or ions, as tabulated.
- **Aqueous ionic mobility:** limiting ionic mobility at 25 °C and infinite dilution in water; it describes hydrated ions.
- **Lattice dissociation enthalpy:** positive enthalpy for separating the specified ionic solid into gaseous ions. The reference formula is shown because values depend on the compound and its stoichiometry.
- **Temperature:** expressed in kelvin in the phase heatmap.

## AI features and API

The AI endpoint is `POST /api/ask`.

### Request modes

- `must_knows`
- `doubt`

The request includes selected element data when applicable. Doubt mode can also include a user question, an optional comparison record and recent chat history. The endpoint filters element records to an explicit set of supported fields before sending them to a provider.

### Provider order

1. Groq
2. Gemini, used as fallback if Groq is unavailable or returns an error

The current implementation uses:

- Groq chat-completions API with `qwen/qwen3-32b`.
- Gemini's OpenAI-compatible chat-completions API with `gemini-3.5-flash-lite`.

Provider keys are read from Cloudflare environment secrets and are never sent to browser code. If no provider key is configured, the AI actions return a configuration error. The periodic table and its non-AI features remain usable.

The endpoint validates incoming request modes and element data, limits doubt-question length and recent history, and checks provider responses before returning an answer. It does not guarantee that generated chemistry explanations are error-free.

## Project structure

```text
.
├── functions/
│   └── api/
│       ├── ask.js                  # AI Must-Knows and Ask a Doubt endpoint
│       └── elements.js             # Element data merge/enrichment endpoint
├── public/
│   ├── app.js                      # UI, interactions, data loading and rendering
│   ├── index.html                  # Application markup and external library loading
│   ├── style.css                   # Layout, responsive styling and visual design
│   └── data/
│       ├── periodic_table.json     # Curated 118-element dataset
│       ├── PeriodicTableJSON.json  # Local Bowserinator dataset
│       ├── trends.json             # Periodic trends and anomaly reference
│       ├── oxide_nature.json       # Oxide classifications and notes
│       └── ionic_properties.json   # Ionic mobility/conductivity and lattice data
├── .gitignore
├── wrangler.toml                   # Cloudflare Pages / Wrangler configuration
└── README.md
```

## Local development

### Requirements

- Node.js (a current supported LTS release is recommended).
- npm/npx, included with Node.js.
- Wrangler, invoked through `npx`.

### Run the Pages project

From the repository root:

```bash
npx wrangler pages dev public
```

Wrangler prints a local development URL. Open that URL in a browser. Running a simple static file server is sufficient to preview the front end, but it will not execute the Cloudflare Pages Functions; use Wrangler to test the API routes locally.

For local AI testing, provide provider keys through Wrangler's supported local environment-variable or secrets workflow. Never put API keys in `public/app.js`, `public/index.html`, another browser-delivered file, or a committed configuration file.

## Deployment

The project is configured for Cloudflare Pages.

1. Connect the GitHub repository to Cloudflare Pages.
2. Set the production branch to `main`.
3. Choose the **None** framework preset.
4. Leave the build command empty.
5. Set the build output directory to `public`.
6. Set the root directory to `/`.
7. Add the AI provider secrets described in [Configuration and secrets](#configuration-and-secrets), if AI features are required.
8. Deploy, or trigger a new deployment after changing the Pages configuration.

When automatic deployments are enabled, commits pushed to the connected production branch trigger a Cloudflare Pages deployment.

The repository's `wrangler.toml` sets the Pages build output directory to `./public` and declares the project name and compatibility date.

## Configuration and secrets

Set these as encrypted Cloudflare Pages environment secrets:

| Secret | Required for |
|---|---|
| `GROQ_API_KEY` | Groq AI provider |
| `GEMINI_API_KEY` | Gemini fallback provider |

At least one key is required for AI features. If both are configured, Groq is attempted first and Gemini is used as a fallback. Do not commit real keys or expose them in client-side code.

## Troubleshooting

**The periodic table does not load**

- Check that the `public/data/` JSON files are present and valid.
- Check the browser Network panel for failed requests to `/data/trends.json`, `/data/periodic_table.json` or `/data/PeriodicTableJSON.json`.
- Check the Cloudflare Pages Function logs for errors from `/api/elements`.
- Confirm that the curated dataset contains 118 valid element records.

**Element values are missing**

- Check whether the field is absent or null in the curated and enrichment datasets.
- Check the data-source metadata returned by `/api/elements`.
- Remember that some measurements are unavailable, convention-dependent or predicted rather than experimentally established.

**AI actions return a configuration or provider error**

- Confirm that at least one provider secret is configured in the correct Cloudflare Pages environment.
- Check the secret name for exact spelling: `GROQ_API_KEY` or `GEMINI_API_KEY`.
- Redeploy after changing environment configuration if required by the Pages environment.
- Inspect the `/api/ask` response and Pages Function logs for provider errors. Do not share API keys when reporting an issue.

**A change does not appear after deployment**

- Confirm that the expected commit reached the production branch.
- Check the Cloudflare Pages deployment status and deployed commit.
- Hard-refresh the browser to bypass cached assets.

## Data quality and limitations

- The application distinguishes unavailable data from numerical zero.
- Public datasets can disagree because of measurement conditions, definitions, conventions, rounding and reference choices.
- Some values for superheavy elements are predicted or unavailable rather than experimentally established.
- Radius comparisons require a consistent radius convention.
- Oxide classifications can depend on oxidation state, structure and reaction conditions.
- Ionic mobility values describe hydrated ions in aqueous solution, not isolated bare ions.
- Lattice dissociation enthalpies refer to the listed ionic compounds and must not be interpreted as elemental constants.
- Some less-common ionic-property values have not been independently verified. Consult the audit metadata and cited references before using them as primary research data.
- AI-generated explanations can contain errors. Verify important academic or scientific claims against authoritative references.

## Attribution

- [Bowserinator/Periodic-Table-JSON](https://github.com/Bowserinator/Periodic-Table-JSON) is used as an upstream element-data source. Its dataset is distributed under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/); attribution and ShareAlike terms apply to adapted dataset content. See the upstream [licence file](https://github.com/Bowserinator/Periodic-Table-JSON/blob/master/LICENSE.md).
- [PubChem](https://pubchem.ncbi.nlm.nih.gov/) is used as an enrichment source through its [PUG REST API](https://pubchem.ncbi.nlm.nih.gov/pug_rest/PUG_REST.html). Consult PubChem's documentation for source and usage details.
- Ionic-property reference links and selected corrections are recorded in `public/data/ionic_properties.json`.

---

**Periodic Table Analyser** · An interactive chemistry reference and exploration tool for NCERT and JEE learning.


### Covalency data

`public/data/covalency.json` contains 118 element records. The heatmap uses `ncert_max_covalency` (NCERT maximum covalency) as its numeric value. Element cards show the listed common NCERT covalencies, NCERT maximum, JEE Advanced maximum, classification status and examples/traps notes. Element identity is validated by atomic number and chemical symbol; names may use accepted spelling variants.
