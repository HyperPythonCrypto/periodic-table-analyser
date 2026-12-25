#!/usr/bin/env python3
"""Build public/data/ionization_energies.json from ie_values.csv.

Standard library only. Run from the repository root:
    python build_ie_json.py [input.csv] [output.json]
"""
import csv
import json
import re
import sys

EV_TO_KJ_MOL = 96.48533212
REQUIRED_COLUMNS = (
    "At. num", "Ion Charge", "Isoel. Seq.", "Ground Config.",
    "Ground Level", "Ionized Level", "Prefix",
    "Ionization Energy (a) (eV)", "Suffix",
    "Uncertainty (b) (eV)", "References",
)


def unwrap(value):
    value = (value or "").strip()
    match = re.fullmatch(r'="(.*)"', value, flags=re.DOTALL)
    return match.group(1).strip() if match else value


def parse_number(value, field, line, required=False):
    value = unwrap(value).strip().strip("()[]").strip()
    if not value:
        if required:
            raise ValueError("Missing %s at CSV line %d" % (field, line))
        return None
    try:
        return float(value)
    except ValueError:
        raise ValueError("Invalid %s %r at CSV line %d" % (field, value, line))


def main():
    source = sys.argv[1] if len(sys.argv) > 1 else "ie_values.csv"
    target = sys.argv[2] if len(sys.argv) > 2 else "public/data/ionization_energies.json"
    elements = {str(z): {"ie": []} for z in range(1, 119)}
    seen = set()
    parsed = 0

    with open(source, "r", encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle)
        missing = set(REQUIRED_COLUMNS).difference(reader.fieldnames or [])
        if missing:
            raise ValueError("CSV is missing columns: " + ", ".join(sorted(missing)))

        for line, row in enumerate(reader, start=2):
            z_text = unwrap(row.get("At. num"))
            if not re.fullmatch(r"\d+", z_text or ""):
                continue  # trailing explanatory notes
            z = int(z_text)
            if not 1 <= z <= 118:
                continue

            charge_text = unwrap(row.get("Ion Charge"))
            if not re.fullmatch(r"\+?\d+", charge_text or ""):
                continue
            charge = int(charge_text.lstrip("+"))

            energy_text = unwrap(row.get("Ionization Energy (a) (eV)"))
            if not energy_text:
                continue  # blank source value remains absent; never convert to zero
            ev = parse_number(energy_text, "ionization energy", line, required=True)
            unc = parse_number(row.get("Uncertainty (b) (eV)"), "uncertainty", line)

            prefix, suffix = unwrap(row.get("Prefix")), unwrap(row.get("Suffix"))
            theoretical = int(prefix == "[" and suffix == "]")
            key = (z, charge)
            if key in seen:
                raise ValueError("Duplicate Z=%d, ion charge=%d at CSV line %d" % (z, charge, line))
            seen.add(key)

            sequence = elements[str(z)]["ie"]
            if len(sequence) <= charge:
                sequence.extend([None] * (charge + 1 - len(sequence)))
            sequence[charge] = {
                "ev": ev,
                "kj": round(ev * EV_TO_KJ_MOL, 2),
                "unc": unc,
                "cfg": unwrap(row.get("Ground Config.")) or None,
                "icfg": unwrap(row.get("Ionized Level")) or None,
                "seq": unwrap(row.get("Isoel. Seq.")) or None,
                "lvl": unwrap(row.get("Ground Level")) or None,
                "t": theoretical,
                "ref": unwrap(row.get("References")) or None,
            }
            parsed += 1

    # Reference codes are retained per record; the CSV has no citation-text bibliography.
    payload = {"elements": elements}
    with open(target, "w", encoding="utf-8", newline="\n") as handle:
        json.dump(payload, handle, ensure_ascii=False, separators=(",", ":"))
        handle.write("\n")
    print("Wrote %d records for %d elements to %s" %
          (parsed, sum(bool(item["ie"]) for item in elements.values()), target))


if __name__ == "__main__":
    main()
