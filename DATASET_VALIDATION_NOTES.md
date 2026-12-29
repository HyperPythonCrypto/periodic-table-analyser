# Dataset correction and validation notes

This branch contains a **provisional data-quality correction**, not a fully scientifically validated release.

## Changes

- Updated CIAAW 2024 standard atomic weights for Zr (91.222), Gd (157.249), and Lu (174.96669).
- Added explicit `data_status` fields to periodic-table records. The status values are deliberately conservative: `evaluated`, `theoretical`, or `unverified`.
- Kept the modern neutral-atom configurations for Tc (`[Kr] 4d5 5s2`) and Lr (`[Rn] 5f14 7s2 7p1`) and marked their configuration status as evaluated.
- Marked Rf's first ionisation-energy entry theoretical; the remaining stages are unverified because their experimental/theoretical qualifiers are not preserved by the source array.
- Distinguished the oxygen thermodynamic triple point (54.361 K at 0.1463 kPa) from the ITS-90 assigned oxygen fixed-point temperature (54.3584 K).
- Distinguished the Ga thermodynamic triple-point temperature (302.9166 K) from the ITS-90 melting-point fixed point (302.9146 K). The Ga triple-point pressure is null/unverified rather than retaining an inadequately sourced number.
- Separated peroxide, superoxide, and oxygen-fluoride records from ordinary oxides. OF2 and O2F2 are listed once under fluorine.
- Clarified provenance limitations in ionic-property, trend, and definition metadata.

## Status vocabulary

- `evaluated`: the value has an identified authoritative evaluation or source basis for this correction.
- `theoretical`: the value is theoretical rather than an experimentally established datum.
- `unverified`: the current repository does not preserve enough datum-level provenance to claim independent verification.

A source list or broad handbook attribution is not a substitute for a citation attached to each individual value. Many pre-existing values remain unverified.

## Validation limits

JSON syntax and targeted structural checks are intended to be run before merge. This branch has **not** yet been validated against every UI consumer or production rendering path. In particular, the new `peroxides`, `superoxides`, and `oxygen_fluorides` arrays may require a corresponding UI update if those categories are to be displayed. Do not deploy this branch as a production data replacement until schema integration and regression checks pass.

The changes do not claim that all 118-element records, ionic properties, oxide classifications, or educational definitions have been independently checked against primary literature.
