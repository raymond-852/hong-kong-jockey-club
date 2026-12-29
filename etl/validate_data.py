#!/usr/bin/env python3
"""
Automated data-integrity and accounting-reconciliation validation suite for the
HKJC 25-Year Operation & Financial Performance Dashboard datasets.

Usage:
    python3 etl/validate_data.py
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "web" / "public" / "data"


def assert_close(a: float, b: float, tol: float, msg: str) -> None:
    if abs(a - b) > tol:
        raise AssertionError(f"{msg}: expected {a:.3f} ≈ {b:.3f} (diff={abs(a - b):.3f} > tol={tol})")


def main() -> int:
    dataset = json.loads((DATA_DIR / "hkjc_dataset.json").read_text(encoding="utf-8"))
    manifest = json.loads((DATA_DIR / "audit_manifest.json").read_text(encoding="utf-8"))

    valid_sources = set(manifest["sources"].keys())
    fin = dataset["financials"]
    racing = dataset["racing"]
    football = dataset["football"]
    marksix = dataset["marksix"]
    venues = dataset["venues"]
    membership = dataset["membership"]
    charity = dataset["charity"]

    # 1. Contiguous 25-year period check across all time-series tables
    expected_years = list(range(2002, 2027))
    assert len(fin) == 25, f"Expected 25 fiscal years, got {len(fin)}"
    for name, series in [
        ("financials", fin),
        ("racing", racing),
        ("football", football),
        ("marksix", marksix),
        ("venues", venues),
        ("membership", membership),
        ("charity", charity),
    ]:
        years = [row["end_year"] for row in series]
        assert years == expected_years, f"{name} years mismatch: {years}"
        for row in series:
            assert row["source_ids"], f"{name} {row['fy']} missing source_ids"
            for sid in row["source_ids"]:
                assert sid in valid_sources, f"{name} {row['fy']} unknown source_id: {sid}"

    # 2. Core Financial Accounting Identities
    for row in fin:
        fy = row["fy"]
        r_t = row["racing_turnover_hkdb"] or 0.0
        f_t = row["football_turnover_hkdb"] or 0.0
        m_t = row["marksix_turnover_hkdb"] or 0.0
        assert_close(r_t + f_t + m_t, row["total_turnover_hkdb"], 0.15, f"{fy} turnover sum")

        # Football must be null pre-2003/04
        if row["end_year"] <= 2003:
            assert row["football_turnover_hkdb"] is None, f"{fy} football must be null pre-launch"
        else:
            assert row["football_turnover_hkdb"] is not None, f"{fy} football missing post-launch"

        # Total community contribution = Tax/Duty + Lotteries Fund + Charity Donations
        comm_sum = (
            row["betting_duty_tax_hkdb"]
            + row["lotteries_fund_hkdb"]
            + row["charity_donations_hkdb"]
        )
        assert_close(comm_sum, row["total_community_hkdb"], 0.15, f"{fy} community contribution sum")

        # Modern IFRS revenue & EBITDA identities (FY2019/20+)
        if row["total_revenue_hkdb"] is not None:
            assert_close(
                row["wagering_revenue_hkdb"] + row["non_gaming_revenue_hkdb"],
                row["total_revenue_hkdb"],
                0.05,
                f"{fy} revenue sum",
            )
            assert_close(
                row["total_revenue_hkdb"] - row["operating_costs_hkdb"],
                row["ebitda_hkdb"],
                0.05,
                f"{fy} EBITDA = Revenue - Operating Costs",
            )

    # 3. Racing internal checks (commingling starts FY2013/14)
    for row in racing:
        fy = row["fy"]
        if row["end_year"] < 2014:
            assert row["commingling_turnover_hkdb"] is None, f"{fy} commingling must be null before FY13/14"
        else:
            assert row["commingling_turnover_hkdb"] is not None, f"{fy} commingling missing"
            seg_sum = (
                row["local_racing_turnover_hkdb"]
                + row["commingling_turnover_hkdb"]
                + row["simulcast_turnover_hkdb"]
            )
            assert_close(seg_sum, row["total_racing_turnover_hkdb"], 0.15, f"{fy} racing segment sum")

    # 4. Racing classes sum check (FY25/26 = 865 local races)
    cls_races = sum(c["season_races_fy25_26"] for c in dataset["racingClasses"])
    assert cls_races == racing[-1]["local_races"], f"Racing classes sum {cls_races} != FY25/26 local races {racing[-1]['local_races']}"
    cls_share = sum(c["share_pct"] for c in dataset["racingClasses"])
    assert_close(cls_share, 100.0, 0.2, "Racing class share sum")

    # 5. Football categories share check
    fb_share = sum(c["share_pct"] for c in dataset["footballCategories"])
    assert_close(fb_share, 100.0, 0.2, "Football category share sum")

    # 6. Mark Six statutory distribution reconciliation (54% + 25% + 15% + 6% = 100%)
    for row in marksix:
        fy = row["fy"]
        stat_sum = (
            row["prize_pool_hkdb"]
            + row["lottery_duty_hkdb"]
            + row["lotteries_fund_hkdb"]
            + row["club_commission_hkdb"]
        )
        assert_close(stat_sum, row["marksix_turnover_hkdb"], 0.15, f"{fy} Mark Six statutory sum")

    # 7. Venues & Clubhouse honesty rule: undisclosed clubhouse_attendance_k must remain null
    for row in venues:
        assert row["clubhouse_attendance_k"] is None, f"{row['fy']} clubhouse_attendance_k should be null (undisclosed)"
        if row["non_gaming_revenue_hkdb"] is not None:
            assert_close(
                row["membership_fees_hkdb"] + row["catering_hospitality_other_hkdb"],
                row["non_gaming_revenue_hkdb"],
                0.05,
                f"{row['fy']} non-gaming revenue split",
            )

    # 8. Membership governance cap & member-type reconciliation check
    for row in membership:
        assert row["voting_members"] == 200, f"{row['fy']} Voting Members cap expected 200"
        if row["end_year"] < 2020:
            assert row["full_members"] is None, f"{row['fy']} member-type split should be null pre-FY19/20"
        else:
            tier_sum = (
                row["full_members"]
                + row["racing_other_members"]
                + row["absent_members"]
                + row["corporate_members"]
            )
            assert tier_sum == row["total_members"], (
                f"{row['fy']} member-type sum {tier_sum} != total_members {row['total_members']}"
            )
            assert row["racing_club_members"] is not None, f"{row['fy']} missing racing_club_members"
    for row in charity:
        assert_close(
            row["regular_donations_hkdb"] + row["special_donations_hkdb"],
            row["charity_donations_hkdb"],
            0.05,
            f"{row['fy']} charity regular+special sum",
        )

    # 9. Audit manifest integrity check
    for chart_id, meta in manifest["charts"].items():
        assert meta["source_ids"], f"Chart {chart_id} missing source_ids"
        for sid in meta["source_ids"]:
            assert sid in valid_sources, f"Chart {chart_id} references unknown source {sid}"

    print(f"ALL VALIDATION CHECKS PASSED ({len(fin)} fiscal years, {len(manifest['charts'])} audited chart specs, {len(valid_sources)} registered sources).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
