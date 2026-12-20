# Periodic Table Analyser

An interactive, full-screen periodic-table reference for exploring all 118 elements, electron configurations, periodic trends, physical properties, oxide chemistry and selected ionic properties. Designed as a chemistry learning and analysis tool with NCERT and JEE-focused explanations.

The interface uses the Inter typeface throughout.

The application is a static front end with Cloudflare Pages Functions for merged element data and optional AI-assisted explanations.

## Contents

- [Features](#features)
- [Using the application](#using-the-application)
- [Keyboard controls](#keyboard-controls)
- [Element data and sources](#element-data-and-sources)
- [Property definitions and conventions](#property-definitions-and-conventions)
- [AI explanations](#ai-explanations)
- [Project structure](#project-structure)
- [Run locally](#run-locally)
- [Deploy to Cloudflare Pages](#deploy-to-cloudflare-pages)
- [Data limitations](#data-limitations)
- [Attribution](#attribution)

## Features

### 1. Interactive periodic table

- Complete table covering elements 1–118.
- Standard periodic-table layout, with lanthanides and actinides displayed in separate rows.
- Element tiles show atomic number, symbol and the currently selected value or state.
- Element tiles are colour-coded by s-, p-, d- and f-block styling.
- Configuration exceptions are marked with a visual indicator.
- Hover or keyboard-focus an element to preview its information card; click a tile to pin/select the card.
- The information card is positioned on the opposite side of the hovered element to reduce obstruction of the table.
- The card can be closed and restored.
- Category controls can highlight element families, including alkali metals, alkaline-earth metals, transition metals, post-transition metals, metalloids, reactive nonmetals, halogens, noble gases, lanthanides and actinides.

### 2. Element information and electron configurations

The element inspector presents the available data for the selected element, including:

- Atomic number, name, symbol, group, period and block.
- Expected Aufbau configuration and tabulated actual ground-state configuration.
- A distinction between genuine configuration exceptions and configurations that follow the standard Aufbau assignment.
- Orbital-box diagrams for configuration exceptions, showing the expected and actual orbital occupancy.
- Atomic and physical properties available in the merged dataset.
- Oxide information and ionic-property information where supplied.

The inspector's atomic-property section includes available values such as atomic mass, electronegativity, atomic radius, first and second ionization enthalpy, electron affinity, electron-gain enthalpy, oxidation states, melting point and boiling point.

### 3. Property heatmaps and filters

Use the heatmap title or the navigation arrows to cycle through the available views. The current view changes the value shown on every element tile and, for numerical properties, colours the table according to the relative value.

Available views:

| View | What it displays |
|---|---|
| All Elements | Standard element overview |
| Aufbau Exceptions | Elements marked as configuration exceptions |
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
| Aqueous Ionic Mobility | Aqueous limiting ionic mobility, in 10⁻⁴ cm² V⁻¹ s⁻¹ |
| Lattice Dissociation Enthalpy | Dissociation enthalpy for the listed reference ionic compound, in kJ mol⁻¹ |

Numerical heatmaps show the available minimum and maximum values. Missing values are shown as `N/A`; they are not treated as zero.

#### Atomic-radius conventions

The Atomic Radius view provides a selector for:

- Empirical
- Calculated
- van der Waals
- Covalent single-bond
- Covalent triple-bond
- Metallic

Radius values are convention-dependent. Compare values using the same radius definition.

#### State at temperature

- The temperature slider changes the displayed phase of each element.
- The display uses melting and boiling points where available.
- The initial temperature is 298 K.
- Where transition temperatures are unavailable, the standard-state information or an unknown state is used as a fallback.

### 4. Periodic trends and anomaly explanations

The Trends panel contains curated periodic-trend topics, their general definitions, important orders, explanations and exam traps. It includes topics such as:

- Atomic and ionic radius
- Ionization enthalpy
- Electron-gain enthalpy
- Inert-pair effect
- Lanthanoid contraction and related irregularities

Trend entries can identify the elements involved. Selecting an element chip in a trend explanation opens that element in the inspector.

The Definitions panel provides a separate topic-by-topic reference with definitions, directional trends, standard orders, explanations and NCERT/JEE exam traps. Its additional definition topics include effective nuclear charge, electronegativity, oxide acid–base character, oxidation states and contraction effects.

### 5. Element comparison

Compare mode supports **2–5 elements**.

1. Open Compare from the Tools menu.
2. Select elements directly from the periodic table.
3. Select at least two elements and choose Compare selected, or select five to reach the maximum.
4. Review the side-by-side comparison table.

The comparison includes:

- Atomic number and atomic mass
- Block, period and group
- Atomic radius
- First and second ionization enthalpy
- Electron affinity
- Electronegativity
- Oxidation states
- Expected and actual electronic configurations

Compare mode is designed as a focused selection workflow. Normal search and analysis controls are disabled while selecting elements. Cancel exits the mode; the comparison can also be reset to choose another set.

### 6. Oxide Nature

The Oxide Nature panel provides an element-wise reference for known oxides and their acid–base character.

- Summarises the oxide nature for each element.
- Lists oxide formulae, oxidation states and classifications.
- Includes notes for important chemical behaviour and exceptions.
- Supports searching by element name, symbol, atomic number or oxide formula.
- The element inspector also includes the selected element's oxide summary and listed oxides.

Classifications in the dataset include acidic, basic, amphoteric, neutral and mixed/qualified descriptions. An entry stating that no stable oxide is listed, or that data are insufficient, should not be interpreted as proof that no compound can exist under any conditions.

### 7. Search and navigation

- Search by element name, symbol or atomic number.
- Use the glass-style Ask a doubt control between Search and the Tools menu to ask about the currently selected element.\n- Press Enter to select an exact match.
- The Tools menu can be expanded or collapsed. Buttons use subtle GSAP hover, press and focus motion, respecting reduced-motion preferences.
- The Tools menu closes after a tool is selected.
- The Escape key closes open overlays, search and the element card, and exits Compare mode.
- On desktop, the Search and Tools controls are grouped near the upper-right of the table; the element inspector remains contextual to the selected tile.

### 8. AI element analysis and doubt mode

When an AI provider key is configured, the element inspector offers two AI-assisted actions:

**Element Must-Knows**
- Replaces the former AI Deep Dive action with a five-part, everyday-language profile of the selected element.
- Covers appearance and sensory characteristics, familiar real-world uses, its main industrial advantage, natural sources and extraction, and one memorable unusual fact.
- Distinguishes elemental uses from compounds and alloys, qualifies uncertain claims, and avoids unsupported statistics or unsafe handling suggestions.
- Reuses a locally cached response for the same element when available.

**Ask a Doubt**
- Opens a question-and-answer interface for the selected element.
- Sends the element's verified data with the question.
- Retains a short recent conversation history for follow-up questions.

AI explanations are supplementary. The tabulated dataset remains the source of record for numerical values and configurations. The application does not intentionally fill missing measurements with guesses.

## Using the application

1. Open the periodic table.
2. Hover or focus a tile to preview an element, or click it to keep its information card open.
3. Use the heatmap title or arrow controls to cycle through properties and anomaly filters.
4. Use the temperature slider when viewing State at Temperature.
5. Open Trends or Definitions for explanations and exam-oriented notes.
6. Use Compare to select two to five elements.
7. Use Oxide Nature to search oxide classifications.
8. Use Search to jump to an element by name, symbol or atomic number.

## Keyboard controls

| Key | Action |
|---|---|
| `/` | Open element search (when not typing in a field and not in Compare mode) |
| `Enter` | Select an exact search match |
| `ArrowRight` | Advance to the next heatmap/filter view |
| `ArrowLeft` | Return to the previous heatmap/filter view |
| `Escape` | Close open panels/search/card and exit Compare mode |

The left/right arrow shortcuts are ignored while typing, while Search is expanded, while a modal is open, or during Compare selection.

## Element data and sources

The app expects exactly 118 element records. It uses a layered data strategy to combine repository-curated chemistry data with public reference datasets.

### Primary curated dataset

`public/data/periodic_table.json` contains the repository's curated element records, including JEE-specific configuration analysis and exception annotations. Existing curated values take precedence over enrichment data.

### Bowserinator Periodic Table JSON

The project also uses a local copy of [Bowserinator/Periodic-Table-JSON](https://github.com/Bowserinator/Periodic-Table-JSON) at `public/data/PeriodicTableJSON.json`.

It supplies or enriches fields such as:

- Atomic mass and element classification
- Electron configurations and shell distributions
- Electronegativity and atomic radii
- Ionization-energy series and electron affinity
- Melting point, boiling point and density

### PubChem Periodic Table

The Cloudflare Pages Function attempts to retrieve the [PubChem PUG REST Periodic Table](https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/JSON) for additional enrichment and fallback values.

### Merge precedence

The browser first requests `/api/elements`. The server-side function merges the curated dataset, Bowserinator data and PubChem data using a non-destructive strategy:

1. Repository-curated values and JEE-specific fields remain authoritative.
2. Bowserinator fills missing fields.
3. PubChem fills remaining supported gaps.

If the API endpoint is unavailable, the browser falls back to the local curated and Bowserinator JSON files. This fallback does not depend on PubChem.

### Periodic-trend dataset

`public/data/trends.json` stores trend definitions, anomaly records, element lists, comparison orders, explanations and exam traps. The Definitions panel also contains additional curated topics in the application code.

### Oxide dataset

`public/data/oxide_nature.json` stores oxide formulae, oxidation states, acid–base classifications and element-specific notes.

### Ionic-property dataset

`public/data/ionic_properties.json` contains 118 element-indexed records and metadata describing the dataset's scope and validation.

Fields include:

- Reference ion
- Aqueous limiting ionic mobility
- Limiting ionic molar conductivity
- Lattice dissociation enthalpy
- Reference ionic compound

The mobility data represent hydrated-ion transport in water at 25 °C and infinite dilution. They are calculated from limiting ionic molar conductivity and ionic charge. This dataset does **not** provide a second independent unhydrated-ion mobility series.

Lattice enthalpy is associated with the reference compound named in the record. It is not an intrinsic property of an isolated element. Null entries indicate unavailable or unsupported values, not zero.

The JSON includes an audit section recording structural checks, the mobility/conductivity equation check, selected external corrections and reference links. Not every transition-metal, lanthanide, actinide or less-common entry has been independently verified against an external source.

### Data endpoint

`GET /api/elements` returns a JSON object containing:

- `elements`: the merged 118-element array.
- `meta`: record count, source information, fallback status and the electron-affinity convention.

The endpoint uses Cloudflare's asset binding to read local JSON files and attempts to fetch PubChem data. Its response is edge-cacheable.

## Property definitions and conventions

- **Electron affinity (EA):** represented as the energy released when an electron is added; positive values therefore indicate an exothermic electron attachment under this convention.
- **Electron-gain enthalpy (ΔegH):** uses the NCERT thermochemical sign convention. Exothermic electron addition has a negative value. Where EA is stored as positive energy released, ΔegH = −EA.
- **Atomic radius:** depends on the selected empirical, calculated, covalent, metallic or van der Waals convention. Different conventions should not be mixed in a trend comparison.
- **Ionization enthalpy:** values are in kJ mol⁻¹ and refer to removal of electrons from gaseous atoms/ions as tabulated.
- **Aqueous ionic mobility:** limiting ionic mobility at 25 °C and infinite dilution in water; it describes hydrated ions.
- **Lattice dissociation enthalpy:** positive enthalpy for separating the specified ionic solid into gaseous ions. The reference formula is shown because values depend on the compound and its stoichiometry.
- **Temperature:** expressed in kelvin in the phase heatmap.

## AI explanations

The AI endpoint is `POST /api/ask`.

Supported request modes:

- `must_knows`
- `doubt`

The request includes the selected element data. Doubt mode can also include a user question and recent chat history. The endpoint filters the element record to a known set of fields before sending it to a provider.

Provider order:

1. Groq
2. Gemini, as fallback if Groq is unavailable or returns an error

Provider API keys are read from Cloudflare environment secrets and are never sent to the browser.

The current implementation uses the Groq chat-completions endpoint with `qwen/qwen3-32b`, and the Gemini OpenAI-compatible chat-completions endpoint with `gemini-3.5-flash-lite`.

If no provider key is configured, the AI actions return a configuration error. The rest of the periodic-table application remains usable.

## Project structure

```text
.
├── functions/
│   └── api/
│       ├── ask.js                 # AI deep-dive and doubt endpoint
│       └── elements.js            # Element data merge/enrichment endpoint
├── public/
│   ├── app.js                     # UI, interactions, rendering and application logic
│   ├── index.html                 # Application markup
│   ├── style.css                  # Layout, responsive styling and visual design
│   └── data/
│       ├── periodic_table.json    # Curated 118-element dataset
│       ├── PeriodicTableJSON.json # Local Bowserinator dataset
│       ├── trends.json            # Periodic trends and anomaly reference
│       ├── oxide_nature.json      # Oxide classifications and notes
│       └── ionic_properties.json  # Ionic mobility/conductivity and lattice data
└── README.md
```

## Run locally

The site is a static front end with Cloudflare Pages Functions. The recommended local preview uses Wrangler.

1. Install Node.js and Wrangler.
2. From the repository root, run:

```bash
npx wrangler pages dev public
```

Open the local URL printed by Wrangler.

For AI features in the local Pages environment, provide the relevant secrets through Wrangler's supported local environment-variable/secrets workflow. Do not place provider keys in client-side JavaScript or commit them to the repository.

## Deploy to Cloudflare Pages

1. Connect this GitHub repository to Cloudflare Pages.
2. Set the production branch to `main`.
3. Set the framework preset to **None**.
4. Leave the build command empty.
5. Set the build output directory to `public`.
6. Set the root directory to `/`.
7. Add the following encrypted environment secrets if AI features are required:
   - `GROQ_API_KEY`
   - `GEMINI_API_KEY`
8. Configure at least one provider key. If both are configured, Groq is attempted first and Gemini is the fallback.
9. Deploy or trigger a new deployment after changing Pages settings.

GitHub commits to the connected production branch should trigger Cloudflare Pages deployments automatically when automatic deployments are enabled.

## Data limitations

- The app distinguishes unavailable data from numerical zero.
- Public datasets can disagree because of measurement conditions, conventions, rounding and reference choices.
- Some superheavy-element values are predicted or unavailable rather than experimentally established.
- Radius comparisons require a consistent radius convention.
- The oxide dataset is a curated educational reference; classifications can depend on oxidation state, structure and reaction conditions.
- The ionic mobility dataset contains aqueous limiting mobility values, not separate hydrated and bare-ion mobility datasets.
- Lattice dissociation enthalpy values refer to the listed ionic compounds and must not be interpreted as elemental constants.
- Some less-common ionic-property values have not been independently verified. Consult the audit metadata and cited references before using them as primary research data.
- AI-generated explanations can contain errors. Verify high-stakes academic or scientific claims against authoritative references.

## Attribution

- [Bowserinator/Periodic-Table-JSON](https://github.com/Bowserinator/Periodic-Table-JSON) is used as an upstream element-data source. Its dataset is distributed under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/); attribution and ShareAlike terms apply to adapted dataset content. See the upstream [license file](https://github.com/Bowserinator/Periodic-Table-JSON/blob/master/LICENSE.md).
- [PubChem](https://pubchem.ncbi.nlm.nih.gov/) is used as an enrichment source through its [PUG REST API](https://pubchem.ncbi.nlm.nih.gov/pug_rest/PUG_REST.html). Consult PubChem's documentation for source and usage details.
- Ionic-property reference links and selected corrections are recorded in `public/data/ionic_properties.json`.

---

**Periodic Table Analyser** · Chemistry reference and exploration tool for NCERT / JEE learning.
