import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";

const read = async path => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
const [periodic, states, ionic, oxides, trends, definitions, covalency] = await Promise.all([
  read("../public/data/periodic_table.json"),
  read("../public/data/elements_states.json"),
  read("../public/data/ionic_properties.json"),
  read("../public/data/oxide_nature.json"),
  read("../public/data/trends.json"),
  read("../public/data/definitions.json"),
  read("../public/data/covalency.json")
]);

assert(Array.isArray(periodic) && periodic.length === 118, "periodic_table.json must contain 118 elements");
const bySymbol = new Map();
periodic.forEach((element, index) => {
  assert.equal(Number(element.atomic_number), index + 1, "Atomic numbers must be ordered 1–118");
  assert(element.symbol && !bySymbol.has(element.symbol), "Element symbols must be unique");
  assert(Number.isFinite(Number(element.atomic_mass)), "Every element needs a numeric atomic_mass");
  assert(Array.isArray(element.ionization_energies_kj_mol), "Ionization energies must be an array");
  bySymbol.set(element.symbol, element);
});

assert(states.elements && Object.keys(states.elements).length === 118, "elements_states.json must contain 118 element records");
for (const [symbol, record] of Object.entries(states.elements)) {
  assert(bySymbol.has(symbol), "Unknown thermodynamic element: " + symbol);
  const transitions = record.state_transition_temperatures;
  assert(transitions && typeof transitions === "object", symbol + " is missing state_transition_temperatures");
  for (const key of ["solid", "liquid", "gas"]) {
    const value = transitions[key];
    assert(value === null || (typeof value === "number" && Number.isFinite(value)), symbol + " has invalid " + key + " transition temperature");
  }
  assert(record.triple_point === null || (record.triple_point && typeof record.triple_point === "object"), symbol + " has invalid triple_point");
}

assert(ionic.elements && Object.keys(ionic.elements).length === 118, "ionic_properties.json must contain 118 element records");
for (let z = 1; z <= 118; z++) {
  const record = ionic.elements[String(z)];
  assert(record && record.atomic_number === z, "Missing ionic record for Z=" + z);
  assert.equal(record.symbol, periodic[z - 1].symbol, "Ionic symbol mismatch at Z=" + z);
}
assert(ionic.polyatomic_ions && Object.keys(ionic.polyatomic_ions).length > 0, "polyatomic_ions must be present");

assert(Object.keys(oxides).length === 118, "oxide_nature.json must contain 118 element records");
for (let z = 1; z <= 118; z++) {
  const record = oxides[String(z)];
  assert(record && record.symbol === periodic[z - 1].symbol, "Oxide symbol mismatch at Z=" + z);
  assert(Array.isArray(record.oxides), "Oxide list missing for Z=" + z);
  const formulas = record.oxides.map(item => item.formula);
  assert.equal(new Set(formulas).size, formulas.length, "Duplicate compound formula for " + record.symbol);
}

assert(Array.isArray(trends.categories) && trends.categories.length > 0, "trends.json categories missing");
for (const category of trends.categories) assert(Array.isArray(category.anomalies), "Trend anomalies missing: " + category.id);

assert(Array.isArray(definitions.categories), "definitions.json categories missing");
const definitionCount = definitions.categories.reduce((sum, category) => sum + (category.definitions?.length || 0), 0);
assert.equal(definitionCount, definitions.metadata.total_definitions, "Definition count does not match metadata");
const ids = definitions.categories.flatMap(category => category.definitions.map(item => item.id));
assert.equal(new Set(ids).size, ids.length, "Definition IDs must be unique");

assert(covalency.metadata?.total_elements === 118, "Covalency metadata must declare 118 elements");
assert(Array.isArray(covalency.elements) && covalency.elements.length === 118, "covalency.json must contain 118 records");
const covalencyStatuses = new Set(Object.keys(covalency.metadata?.status_categories || {}));
const covalencyZ = new Set();
const covalencySymbols = new Set();
for (const record of covalency.elements) {
  const z = Number(record.atomic_number);
  assert(Number.isInteger(z) && z >= 1 && z <= 118, "Invalid covalency atomic number");
  assert(!covalencyZ.has(z), "Duplicate covalency atomic number: " + z);
  assert(!covalencySymbols.has(record.symbol), "Duplicate covalency symbol: " + record.symbol);
  covalencyZ.add(z); covalencySymbols.add(record.symbol);
  const element = periodic[z - 1];
  assert(element && element.symbol === record.symbol && element.name === record.name, "Covalency identity mismatch at Z=" + z);
  assert(Array.isArray(record.ncert_common_covalencies) && record.ncert_common_covalencies.every(Number.isInteger), record.symbol + " has invalid common covalencies");
  assert(Number.isInteger(record.ncert_max_covalency) && record.ncert_max_covalency >= 0, record.symbol + " has invalid NCERT maximum covalency");
  assert(typeof record.jee_advanced_max_covalency === "string", record.symbol + " has invalid JEE Advanced maximum covalency");
  assert(typeof record.jee_ncert_status === "string" && covalencyStatuses.has(record.jee_ncert_status), record.symbol + " has unknown covalency status");
  assert(typeof record.examples_and_traps === "string", record.symbol + " has invalid examples_and_traps");
}
assert.equal(covalencyZ.size, 118, "Covalency atomic-number coverage must be complete");
assert.equal(covalencySymbols.size, 118, "Covalency symbol coverage must be complete");

console.log("Validated seven datasets: 118 elements, thermodynamic records, ionic records and polyatomic ions, oxide records, trend categories, and " + definitionCount + " definitions.");
