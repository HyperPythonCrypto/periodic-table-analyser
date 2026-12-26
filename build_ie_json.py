#!/usr/bin/env python3
"""Build public/data/ionization_energies.json from the source ie_values.csv.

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


def parse_number(value, field, line):
    value = unwrap(value).strip().strip("()[]").strip()
    if not value:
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
    missing = 0

    with open(source, "r", encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle)
        missing_columns = set(REQUIRED_COLUMNS).difference(reader.fieldnames or [])
        if missing_columns:
            raise ValueError("CSV is missing columns: " + ", ".join(sorted(missing_columns)))

        for line, row in enumerate(reader, start=2):
            z_text = unwrap(row.get("At. num"))
            if not re.fullmatch(r"\\d+", z_text or ""):
                continue  # Ignore trailing explanatory rows, not element records.
            z = int(z_text)
            if not 1 <= z <= 118:
                raise ValueError("Atomic number out of range at CSV line %d: %d" % (line, z))

            charge_text = unwrap(row.get("Ion Charge"))
            if not re.fullmatch(r"\\+?\\d+", charge_text or ""):
                continue
            charge = int(charge_text.lstrip("+"))
            if not 0 <= charge < z:
                raise ValueError("Ion charge out of range at CSV line %d: %d" % (line, charge))

            key = (z, charge)
            if key in seen:
                raise ValueError("Duplicate Z=%d, ion charge=%d at CSV line %d" % (z, charge, line))
            seen.add(key)

            stages = elements[str(z)]["ie"]
            if len(stages) <= charge:
                stages.extend([None] * (charge + 1 - len(stages)))

            energy_text = unwrap(row.get("Ionization Energy (a) (eV)"))
            if not energy_text:
                missing += 1
                continue  # Keep this charge index as null; never shift later stages.

            ev = parse_number(energy_text, "ionization energy", line)
            if ev is None:
                missing += 1
                continue
            unc = parse_number(row.get("Uncertainty (b) (eV)"), "uncertainty", line)
            prefix, suffix = unwrap(row.get("Prefix")), unwrap(row.get("Suffix"))
            stages[charge] = {
                "ev": ev,
                "kj": round(ev * EV_TO_KJ_MOL, 2),
                "unc": unc,
                "cfg": unwrap(row.get("Ground Config.")) or None,
                "icfg": unwrap(row.get("Ionized Level")) or None,
                "seq": unwrap(row.get("Isoel. Seq.")) or None,
                "lvl": unwrap(row.get("Ground Level")) or None,
                "t": int(prefix == "[" and suffix == "]"),
                "ref": unwrap(row.get("References")) or None,
            }
            parsed += 1

    payload = {"elements": elements}
    with open(target, "w", encoding="utf-8", newline="\\n") as handle:
        json.dump(payload, handle, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
        handle.write("\\n")
    print("Wrote %d populated values; retained %d missing source stages; %d elements." %
          (parsed, missing, sum(bool(item["ie"]) for item in elements.values())))


if __name__ == "__main__":
    main()
