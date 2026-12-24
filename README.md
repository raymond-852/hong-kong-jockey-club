# The Hong Kong Jockey Club — 25-Year Operation & Financial Performance Dashboard

**Live Dashboard (GitHub Pages):** [https://raymond-852.github.io/hong-kong-jockey-club/](https://raymond-852.github.io/hong-kong-jockey-club/)

An interactive, bilingual (**English / 繁體中文**) executive dashboard examining **25 fiscal years (`FY2001/02` – `FY2025/26`)** of operational and financial performance across **The Hong Kong Jockey Club (HKJC)**, grounded in official HKJC Annual Reports, Racing/Charities disclosures, and HKSAR HYAB/IRD public records.

## Key Features

- **Business-Unit-First Navigation (7 Tabs)**: `Overview`, `Horse Racing`, `Football`, `Mark Six`, `Racecourse & Clubhouse`, `Membership`, and `Charity` — each pairing **Operations** and **Financials** side-by-side.
- **Full HKJC Value-Distribution Waterfall**: Traces Gross Wagering & Lottery Turnover → Winning Payouts → Club Revenue (Gaming & Non-Gaming) → Operating EBITDA → HKSAR Betting Duty, Lotteries Fund & Charities Trust Donations.
- **Global 25-Year Analytical Controls**: Fiscal-year range selector + quick presets (`5Y`, `10Y`, `Pre/Post COVID`, `Full 25Y`), metric lens switcher (`Absolute HK$`, `% Share`, `YoY Growth %`, `Unit Economics`), and toggleable historical milestone overlays (SARS, Football launch, 2006 duty reform, Commingling, Conghua, COVID-19, SFBD, 53 simulcast days).
- **Strict Data Provenance & Honesty**: Every panel displays its coverage tier (`Tier 1–3`) and opens a clickable **Data Provenance & Audit Inspector** citing official sources and explaining historical gaps (undisclosed sub-metrics such as Clubhouse visitor headcount remain explicitly `null` rather than estimated).
- **Export & UX**: Per-chart UTF-8 BOM **CSV download** & high-DPI **PNG export**, **HKJC Heritage Light / Dark mode**, and one-click **English / 繁體中文** toggle.

## Project Structure

```text
hong-kong-jockey-club/
├── .github/workflows/deploy-pages.yml   # Frontend-only GitHub Pages build & deploy
├── etl/                                 # Local Python ETL, validation & annual update pipeline
│   ├── sources/                         # Curated official CSV tables + source_registry.json
│   ├── build_datasets.py                # Builds web/public/data/*.json + audit_manifest.json
│   ├── validate_data.py                 # Automated accounting & citation reconciliation tests
│   └── update_year.py                   # CLI helper for appending future fiscal years
└── web/                                 # React + TypeScript + Vite + Tailwind CSS v4 + ECharts
```

## Local Development

```bash
# 1. Rebuild & validate datasets (optional — pre-built JSON is committed)
python3 etl/build_datasets.py && python3 etl/validate_data.py

# 2. Run the frontend locally
cd web
npm install
npm run dev
```

## Annual Refresh Workflow

See [etl/README.md](etl/README.md) for instructions on appending future HKJC Annual Reports (e.g., `FY2026/27`), re-running validation, and triggering an automated GitHub Pages redeploy by pushing to `main`.
