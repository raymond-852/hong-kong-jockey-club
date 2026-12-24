#!/usr/bin/env python3
"""
Annual refresh helper for appending a new HKJC fiscal year (e.g., FY2026/27)
to the curated CSV tables under etl/sources/, then rebuilding & validating JSON.

Usage:
    python3 etl/update_year.py --fy FY2026/27 --dry-run
    python3 etl/update_year.py --fy FY2026/27
"""

from __future__ import annotations

import argparse
import csv
import re
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
SOURCES_DIR = ROOT_DIR / "etl" / "sources"

TIME_SERIES_FILES = [
    "financials_core.csv",
    "racing_ops.csv",
    "football_ops.csv",
    "marksix_ops.csv",
    "venue_clubhouse.csv",
    "membership_ops.csv",
    "charity_ops.csv",
]


def parse_fy(fy: str) -> tuple[str, int]:
    match = re.fullmatch(r"FY(\d{4})/(\d{2})", fy.strip())
    if not match:
        raise ValueError(f"Invalid fiscal year format '{fy}'. Expected e.g. FY2026/27")
    start_year = int(match.group(1))
    end_short = int(match.group(2))
    expected_end_short = (start_year + 1) % 100
    if end_short != expected_end_short:
        raise ValueError(f"Fiscal year '{fy}' is not consecutive (expected FY{start_year}/{expected_end_short:02d})")
    fy_short = f"{start_year % 100:02d}/{end_short:02d}"
    return fy_short, start_year + 1


def main() -> int:
    parser = argparse.ArgumentParser(description="Scaffold a new HKJC fiscal year across ETL source CSVs.")
    parser.add_argument("--fy", required=True, help="Fiscal year to add, e.g. FY2026/27")
    parser.add_argument("--source-id", default="HKJC_AR_25_26", help="Default citation ID from source_registry.json")
    parser.add_argument("--dry-run", action="store_true", help="Preview changes without modifying CSV files")
    args = parser.parse_args()

    fy_short, end_year = parse_fy(args.fy)
    print(f"Target fiscal year: {args.fy} (short={fy_short}, end_year={end_year}, dry_run={args.dry_run})")

    for filename in TIME_SERIES_FILES:
        path = SOURCES_DIR / filename
        with path.open("r", encoding="utf-8", newline="") as f:
            reader = csv.DictReader(f)
            fieldnames = reader.fieldnames or []
            rows = list(reader)

        if any(r["fy"] == args.fy for r in rows):
            print(f"  [SKIP] {filename}: {args.fy} already exists")
            continue

        new_row = {col: "" for col in fieldnames}
        new_row["fy"] = args.fy
        new_row["fy_short"] = fy_short
        new_row["end_year"] = str(end_year)
        if "source_ids" in new_row:
            new_row["source_ids"] = args.source_id

        if args.dry_run:
            print(f"  [DRY-RUN] Would append {args.fy} template row to {filename}")
        else:
            with path.open("a", encoding="utf-8", newline="") as f:
                writer = csv.DictWriter(f, fieldnames=fieldnames)
                writer.writerow(new_row)
            print(f"  [ADDED] Appended {args.fy} template row to {filename}")

    if not args.dry_run:
        print("\nNext steps:")
        print("1. Fill official figures from the new HKJC Annual Report into etl/sources/*.csv")
        print("2. Add the new report entry to etl/sources/source_registry.json")
        print("3. Run: python3 etl/build_datasets.py && python3 etl/validate_data.py")
        print("4. Commit updated CSVs + web/public/data/*.json and push to main to auto-deploy GitHub Pages.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
