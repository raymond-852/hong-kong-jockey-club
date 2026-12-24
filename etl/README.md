# HKJC Dashboard ETL & Annual Refresh Guide

This directory contains the local Python ETL, validation, and annual update workflow that powers `web/public/data/hkjc_dataset.json` and `web/public/data/audit_manifest.json`.

## Source Architecture

- `etl/sources/source_registry.json`: Canonical catalog of official HKJC Annual Reports, HYAB/LegCo/IRD statutory records, and racing/charities disclosures.
- `etl/sources/*.csv`: Curated 25-year official time series (`FY2001/02`–`FY2025/26`) and structural snapshots (`racing_classes.csv`, `football_categories.csv`).
- **Strict Null / Transparency Rule**: Metrics that did not exist in earlier years (e.g., Football prior to `FY2003/04`, Commingling prior to `FY2013/14`) or are not publicly disclosed by HKJC (e.g., Clubhouse annual attendance headcount) are left empty (`null` in JSON) and documented in `audit_manifest.json`.

## Rebuild & Validate Datasets

```bash
python3 etl/build_datasets.py
python3 etl/validate_data.py
```

## Annual Update Workflow (When a New HKJC Annual Report is Released)

HKJC publishes its Annual Report each autumn (typically September) for the fiscal year ended 30 June.

1. **Preview or scaffold the new fiscal year rows**:
   ```bash
   python3 etl/update_year.py --fy FY2026/27 --dry-run
   python3 etl/update_year.py --fy FY2026/27 --source-id HKJC_AR_26_27
   ```
2. **Register the new report citation** in `etl/sources/source_registry.json`.
3. **Populate the official audited numbers** into `etl/sources/*.csv` (leaving undisclosed sub-metrics blank).
4. **Rebuild & validate** (note: update `expected_years` in `etl/validate_data.py` if expanding beyond 25 years):
   ```bash
   python3 etl/build_datasets.py && python3 etl/validate_data.py
   ```
5. **Commit and push to `main`**: GitHub Actions (`.github/workflows/deploy-pages.yml`) automatically rebuilds and publishes the updated static dashboard to GitHub Pages.
