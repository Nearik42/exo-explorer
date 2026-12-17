#!/usr/bin/env python3
"""Extract top 100 Gooper-1 candidates from predictions CSV as JSON for ExoExplorer.

Provenance: results/benchmarks/pc_predictions_v3.csv of the research pipeline,
produced by the
frozen v1 XGBoost prototype (March 2026). These scores are unvetted and
uncalibrated model outputs, not vetted planet probabilities -- the v1 feature
pipeline has a known signal-processing bug (over-aggressive uniform light-curve
subsampling) that can destroy transit signals.
"""

import csv
import json
import os
import sys

# Usage: generate-gooper-candidates.py <path/to/pc_predictions_v3.csv>
CSV_PATH = sys.argv[1] if len(sys.argv) > 1 else os.environ.get("GOOPER_PREDICTIONS_CSV", "pc_predictions_v3.csv")
OUT_PATH = os.path.join(os.path.dirname(__file__), "..", "src", "data", "gooper-candidates.json")

FIELDS = {
    "tic_id": int,
    "planet_prob": float,
    "transit_period": float,
    "transit_depth": float,
    "transit_duration": float,
    "transit_snr": float,
    "n_transits_observed": int,
    "stellar_radius": float,
    "stellar_teff": float,
    "toi_id": str,
}


def parse_value(raw: str, typ: type):
    if not raw or raw.strip() == "":
        return None
    try:
        return typ(raw)
    except (ValueError, TypeError):
        return None


def main():
    with open(CSV_PATH, newline="") as f:
        reader = csv.DictReader(f)
        rows = list(reader)

    # Parse and filter
    candidates = []
    for row in rows:
        prob = parse_value(row.get("planet_prob", ""), float)
        if prob is None:
            continue
        entry = {}
        for field, typ in FIELDS.items():
            entry[field] = parse_value(row.get(field, ""), typ)
        candidates.append(entry)

    # Sort by planet_prob descending, take top 100
    candidates.sort(key=lambda c: c["planet_prob"] or 0, reverse=True)
    top100 = candidates[:100]

    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    with open(OUT_PATH, "w") as f:
        json.dump(top100, f, indent=2)

    print(f"Wrote {len(top100)} candidates to {OUT_PATH}")
    print(f"Total candidates in CSV: {len(candidates)}")
    print(f"Top prob: {top100[0]['planet_prob']:.6f} (TIC {top100[0]['tic_id']})")


if __name__ == "__main__":
    main()
