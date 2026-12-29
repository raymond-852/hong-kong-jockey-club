#!/usr/bin/env python3
"""
Build validated static JSON datasets for the HKJC 25-Year Operation & Financial
Performance Dashboard from curated official CSV source tables under etl/sources/.

Usage:
    python3 etl/build_datasets.py
"""

from __future__ import annotations

import csv
import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
SOURCES_DIR = ROOT_DIR / "etl" / "sources"
OUTPUT_DIR = ROOT_DIR / "web" / "public" / "data"


def parse_float(val: str | None) -> float | None:
    if val is None or val.strip() == "":
        return None
    return round(float(val.strip()), 4)


def parse_int(val: str | None) -> int | None:
    if val is None or val.strip() == "":
        return None
    return int(round(float(val.strip())))


def parse_sources(val: str | None) -> list[str]:
    if not val or not val.strip():
        return []
    return [s.strip() for s in val.split(";") if s.strip()]


def load_csv(filename: str) -> list[dict[str, str]]:
    path = SOURCES_DIR / filename
    with path.open("r", encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        rows = list(reader)
        for idx, row in enumerate(rows, start=2):
            if None in row or any(v is None for v in row.values()):
                raise ValueError(f"Malformed CSV column count in {filename} at line {idx}")
        return rows


def safe_yoy(curr: float | None, prev: float | None) -> float | None:
    if curr is None or prev is None or prev == 0:
        return None
    return round(((curr - prev) / prev) * 100.0, 2)


def safe_div(num: float | None, den: float | None, mult: float = 1.0, digits: int = 2) -> float | None:
    if num is None or den is None or den == 0:
        return None
    return round((num / den) * mult, digits)


def build_milestones() -> list[dict[str, Any]]:
    return [
        {
            "id": "sars_2003",
            "fy": "FY2002/03",
            "fy_short": "02/03",
            "category": "macro",
            "label_en": "SARS Outbreak",
            "label_zh": "沙士疫情",
            "desc_en": "Public health disruption reduced attendance and local racing handle; Charities Trust pledged HK$500M to establish the Centre for Health Protection.",
            "desc_zh": "沙士疫情衝擊馬場入場人次及賽馬投注；慈善信託基金撥款5億港元協助成立衞生防護中心。",
        },
        {
            "id": "football_launch",
            "fy": "FY2003/04",
            "fy_short": "03/04",
            "category": "product",
            "label_en": "Football Betting Launch",
            "label_zh": "規範足球博彩推出",
            "desc_en": "Authorized football betting launched in August 2003 to combat illegal bookmakers, generating HK$16.1B turnover in its first year.",
            "desc_zh": "2003年8月推出受規管足球博彩以打擊非法賭博，首年錄得161億港元投注額。",
        },
        {
            "id": "duty_reform_2006",
            "fy": "FY2006/07",
            "fy_short": "06/07",
            "category": "policy",
            "label_en": "Racing Duty Reform",
            "label_zh": "賽馬博彩稅制改革",
            "desc_en": "Betting Duty (Amendment) Ordinance 2006 shifted horse racing duty from gross turnover to Net Stake Receipts, reversing a decade-long decline.",
            "desc_zh": "2006年《博彩稅（修訂）條例》改按淨投注金收入徵稅，扭轉賽馬投注額連年跌勢。",
        },
        {
            "id": "commingling_2013",
            "fy": "FY2013/14",
            "fy_short": "13/14",
            "category": "product",
            "label_en": "Commingling Launched",
            "label_zh": "匯合彩池啟動",
            "desc_en": "Two-way international commingling launched, opening Hong Kong pools to global wagering partners and driving racing turnover past HK$100B.",
            "desc_zh": "正式啟動雙向匯合彩池，連結海外合作夥伴投注香港賽事，推動賽馬投注額突破千億港元。",
        },
        {
            "id": "conghua_2018",
            "fy": "FY2018/19",
            "fy_short": "18/19",
            "category": "venue",
            "label_en": "Conghua Racecourse Opens",
            "label_zh": "從化馬場開幕",
            "desc_en": "World-class Conghua Racecourse in Guangzhou opened in August 2018, anchoring Greater Bay Area equine training and future race-hosting.",
            "desc_zh": "廣州從化馬場於2018年8月開幕，奠定大灣區世界級馬匹訓練及未來賽事基地。",
        },
        {
            "id": "covid_2019_22",
            "fy": "FY2019/20",
            "fy_short": "19/20",
            "fy_end": "FY2021/22",
            "fy_end_short": "21/22",
            "category": "macro",
            "label_en": "COVID-19 Pandemic",
            "label_zh": "新冠疫情衝擊",
            "desc_en": "Closed-door racing bubbles preserved all 88 meetings, while racecourse attendance plunged, Mark Six was temporarily suspended, and over 3,200 football fixtures were halted.",
            "desc_zh": "閉門賽馬氣泡維持全年88個賽馬日運作，惟馬場入場人次急跌、六合彩暫停攪珠，全球逾3,200場球賽取消。",
        },
        {
            "id": "sfbd_2023",
            "fy": "FY2023/24",
            "fy_short": "23/24",
            "category": "policy",
            "label_en": "Special Football Duty",
            "label_zh": "額外足球博彩稅",
            "desc_en": "Five-year HK$12B Special Football Betting Duty (HK$2.4B/year) took effect; Charities Trust approved record HK$10.2B including HK$3.5B Institute of Philanthropy endowment.",
            "desc_zh": "為期五年共120億港元額外足球博彩稅（每年24億）生效；慈善信託基金審批破紀錄102億港元捐款。",
        },
        {
            "id": "record_2025",
            "fy": "FY2025/26",
            "fy_short": "25/26",
            "category": "milestone",
            "label_en": "Record HK$331.7B & 53 Simulcast Days",
            "label_zh": "3,317億新高及53個轉播日",
            "desc_en": "All-time record HK$331.7B wagering turnover, HK$50.8B revenue, HK$34.4B commingling (26 countries), expanded 53 simulcast days, and 401,259 tourist visits (+105% YoY).",
            "desc_zh": "投注總額創3,317億新高、總收入508億、匯合彩池344億（涵蓋26國）、越洋轉播擴至53日及40.1萬旅客入場（+105%）。",
        },
    ]


def build_financials() -> list[dict[str, Any]]:
    rows = load_csv("financials_core.csv")
    out: list[dict[str, Any]] = []
    for i, r in enumerate(rows):
        racing = parse_float(r["racing_turnover_hkdb"])
        football = parse_float(r["football_turnover_hkdb"])
        marksix = parse_float(r["marksix_turnover_hkdb"])
        total = parse_float(r["total_turnover_hkdb"])
        wagering_rev = parse_float(r["wagering_revenue_hkdb"])
        non_gaming_rev = parse_float(r["non_gaming_revenue_hkdb"])
        total_rev = parse_float(r["total_revenue_hkdb"])
        op_costs = parse_float(r["operating_costs_hkdb"])
        ebitda = parse_float(r["ebitda_hkdb"])
        duty_tax = parse_float(r["betting_duty_tax_hkdb"])
        sfbd = parse_float(r["special_football_duty_hkdb"])
        lotteries_fund = parse_float(r["lotteries_fund_hkdb"])
        charity = parse_float(r["charity_donations_hkdb"])
        community = parse_float(r["total_community_hkdb"])

        prev = out[i - 1] if i > 0 else None
        payouts = round(total - wagering_rev, 2) if (total is not None and wagering_rev is not None) else None
        # Surplus after duty & lotteries fund before charities / reserve transfers
        after_tax_surplus = (
            round(ebitda - duty_tax - lotteries_fund, 2)
            if (ebitda is not None and duty_tax is not None and lotteries_fund is not None)
            else None
        )

        out.append(
            {
                "fy": r["fy"],
                "fy_short": r["fy_short"],
                "end_year": parse_int(r["end_year"]),
                "racing_turnover_hkdb": racing,
                "football_turnover_hkdb": football,
                "marksix_turnover_hkdb": marksix,
                "total_turnover_hkdb": total,
                "payouts_dividends_hkdb": payouts,
                "wagering_revenue_hkdb": wagering_rev,
                "non_gaming_revenue_hkdb": non_gaming_rev,
                "total_revenue_hkdb": total_rev,
                "operating_costs_hkdb": op_costs,
                "ebitda_hkdb": ebitda,
                "ebitda_margin_pct": safe_div(ebitda, total_rev, 100.0, 1),
                "betting_duty_tax_hkdb": duty_tax,
                "special_football_duty_hkdb": sfbd,
                "lotteries_fund_hkdb": lotteries_fund,
                "charity_donations_hkdb": charity,
                "total_community_hkdb": community,
                "post_duty_surplus_hkdb": after_tax_surplus,
                "racing_share_pct": safe_div(racing, total, 100.0, 1),
                "football_share_pct": safe_div(football, total, 100.0, 1),
                "marksix_share_pct": safe_div(marksix, total, 100.0, 1),
                "community_pct_of_turnover": safe_div(community, total, 100.0, 2),
                "total_turnover_yoy_pct": safe_yoy(total, prev["total_turnover_hkdb"] if prev else None),
                "racing_yoy_pct": safe_yoy(racing, prev["racing_turnover_hkdb"] if prev else None),
                "football_yoy_pct": safe_yoy(football, prev["football_turnover_hkdb"] if prev else None),
                "marksix_yoy_pct": safe_yoy(marksix, prev["marksix_turnover_hkdb"] if prev else None),
                "revenue_yoy_pct": safe_yoy(total_rev, prev["total_revenue_hkdb"] if prev else None),
                "community_yoy_pct": safe_yoy(community, prev["total_community_hkdb"] if prev else None),
                "charity_yoy_pct": safe_yoy(charity, prev["charity_donations_hkdb"] if prev else None),
                "source_ids": parse_sources(r["source_ids"]),
            }
        )
    return out


def build_racing(financials: list[dict[str, Any]]) -> list[dict[str, Any]]:
    fin_by_fy = {f["fy"]: f for f in financials}
    rows = load_csv("racing_ops.csv")
    out: list[dict[str, Any]] = []
    for i, r in enumerate(rows):
        fy = r["fy"]
        tot_racing = fin_by_fy[fy]["racing_turnover_hkdb"]
        meetings = parse_int(r["local_meetings"])
        races = parse_int(r["local_races"])
        sim_days = parse_int(r["simulcast_days"])
        sim_races = parse_int(r["simulcast_races"])
        commingling = parse_float(r["commingling_turnover_hkdb"])
        local_turn = parse_float(r["local_racing_turnover_hkdb"])
        sim_turn = parse_float(r["simulcast_turnover_hkdb"])
        duty = parse_float(r["racing_duty_hkdb"])
        att = parse_float(r["racecourse_attendance_m"])
        tourists = parse_float(r["tourist_visits_k"])

        prev = out[i - 1] if i > 0 else None
        out.append(
            {
                "fy": fy,
                "fy_short": r["fy_short"],
                "end_year": parse_int(r["end_year"]),
                "local_meetings": meetings,
                "local_races": races,
                "simulcast_days": sim_days,
                "simulcast_races": sim_races,
                "total_racing_turnover_hkdb": tot_racing,
                "local_racing_turnover_hkdb": local_turn,
                "commingling_turnover_hkdb": commingling,
                "simulcast_turnover_hkdb": sim_turn,
                "racing_duty_hkdb": duty,
                "racecourse_attendance_m": att,
                "tourist_visits_k": tourists,
                "commingling_share_pct": safe_div(commingling, tot_racing, 100.0, 1),
                "simulcast_share_pct": safe_div(sim_turn, tot_racing, 100.0, 1),
                "turnover_per_meeting_hkdm": safe_div(tot_racing, meetings, 1000.0, 1),
                "turnover_per_race_hkdm": safe_div(tot_racing, races, 1000.0, 1),
                "attendance_per_meeting": safe_div(att, meetings, 1_000_000.0, 0),
                "commingling_yoy_pct": safe_yoy(commingling, prev["commingling_turnover_hkdb"] if prev else None),
                "attendance_yoy_pct": safe_yoy(att, prev["racecourse_attendance_m"] if prev else None),
                "source_ids": parse_sources(r["source_ids"]),
            }
        )
    return out


def build_racing_classes() -> list[dict[str, Any]]:
    rows = load_csv("racing_classes.csv")
    return [
        {
            "race_class": r["race_class"],
            "label_en": r["label_en"],
            "label_zh": r["label_zh"],
            "rating_band": r["rating_band"],
            "season_races_fy25_26": parse_int(r["season_races_fy25_26"]),
            "share_pct": parse_float(r["share_pct"]),
            "avg_prize_hkdm": parse_float(r["avg_prize_hkdm"]),
            "tier_note_en": r["tier_note_en"],
            "tier_note_zh": r["tier_note_zh"],
            "source_ids": parse_sources(r["source_ids"]),
        }
        for r in rows
    ]


def build_football(financials: list[dict[str, Any]]) -> list[dict[str, Any]]:
    fin_by_fy = {f["fy"]: f for f in financials}
    rows = load_csv("football_ops.csv")
    out: list[dict[str, Any]] = []
    for i, r in enumerate(rows):
        fy = r["fy"]
        turn = parse_float(r["football_turnover_hkdb"])
        duty = parse_float(r["football_duty_hkdb"])
        sfbd = parse_float(r["special_football_duty_hkdb"])
        matches = parse_int(r["matches_offered"])
        total_duty = round((duty or 0.0) + (sfbd or 0.0), 2) if duty is not None else None
        prev = out[i - 1] if i > 0 else None

        out.append(
            {
                "fy": fy,
                "fy_short": r["fy_short"],
                "end_year": parse_int(r["end_year"]),
                "football_turnover_hkdb": turn,
                "football_duty_hkdb": duty,
                "special_football_duty_hkdb": sfbd,
                "total_football_duty_hkdb": total_duty,
                "matches_offered": matches,
                "share_of_total_turnover_pct": fin_by_fy[fy]["football_share_pct"],
                "turnover_per_match_hkdm": safe_div(turn, matches, 1000.0, 2),
                "turnover_yoy_pct": safe_yoy(turn, prev["football_turnover_hkdb"] if prev else None),
                "matches_yoy_pct": safe_yoy(matches, prev["matches_offered"] if prev else None),
                "major_tournament_en": r["major_tournament_en"] or None,
                "major_tournament_zh": r["major_tournament_zh"] or None,
                "source_ids": parse_sources(r["source_ids"]),
            }
        )
    return out


def build_football_categories() -> list[dict[str, Any]]:
    rows = load_csv("football_categories.csv")
    return [
        {
            "category_id": r["category_id"],
            "label_en": r["label_en"],
            "label_zh": r["label_zh"],
            "approx_matches_fy25_26": parse_int(r["approx_matches_fy25_26"]),
            "share_pct": parse_float(r["share_pct"]),
            "examples_en": r["examples_en"],
            "examples_zh": r["examples_zh"],
            "source_ids": parse_sources(r["source_ids"]),
        }
        for r in rows
    ]


def build_marksix() -> list[dict[str, Any]]:
    rows = load_csv("marksix_ops.csv")
    out: list[dict[str, Any]] = []
    for i, r in enumerate(rows):
        turn = parse_float(r["marksix_turnover_hkdb"])
        draws = parse_int(r["lottery_draws"])
        snowballs = parse_int(r["snowball_draws"])
        prev = out[i - 1] if i > 0 else None
        out.append(
            {
                "fy": r["fy"],
                "fy_short": r["fy_short"],
                "end_year": parse_int(r["end_year"]),
                "marksix_turnover_hkdb": turn,
                "lottery_draws": draws,
                "snowball_draws": snowballs,
                "prize_pool_hkdb": parse_float(r["prize_pool_hkdb"]),
                "lottery_duty_hkdb": parse_float(r["lottery_duty_hkdb"]),
                "lotteries_fund_hkdb": parse_float(r["lotteries_fund_hkdb"]),
                "club_commission_hkdb": parse_float(r["club_commission_hkdb"]),
                "turnover_per_draw_hkdm": safe_div(turn, draws, 1000.0, 2),
                "turnover_yoy_pct": safe_yoy(turn, prev["marksix_turnover_hkdb"] if prev else None),
                "draws_yoy_pct": safe_yoy(draws, prev["lottery_draws"] if prev else None),
                "notable_event_en": r["notable_event_en"] or None,
                "notable_event_zh": r["notable_event_zh"] or None,
                "source_ids": parse_sources(r["source_ids"]),
            }
        )
    return out


def build_venues() -> list[dict[str, Any]]:
    rows = load_csv("venue_clubhouse.csv")
    return [
        {
            "fy": r["fy"],
            "fy_short": r["fy_short"],
            "end_year": parse_int(r["end_year"]),
            "racecourse_attendance_m": parse_float(r["racecourse_attendance_m"]),
            "tourist_visits_k": parse_float(r["tourist_visits_k"]),
            "non_gaming_revenue_hkdb": parse_float(r["non_gaming_revenue_hkdb"]),
            "membership_fees_hkdb": parse_float(r["membership_fees_hkdb"]),
            "catering_hospitality_other_hkdb": parse_float(r["catering_hospitality_other_hkdb"]),
            "clubhouse_attendance_k": parse_float(r["clubhouse_attendance_k"]),
            "major_venue_milestone_en": r["major_venue_milestone_en"] or None,
            "major_venue_milestone_zh": r["major_venue_milestone_zh"] or None,
            "source_ids": parse_sources(r["source_ids"]),
        }
        for r in rows
    ]


def build_venue_directory() -> list[dict[str, Any]]:
    return [
        {
            "id": "shatin_rc",
            "type": "racecourse",
            "name_en": "Sha Tin Racecourse",
            "name_zh": "沙田馬場",
            "opened": 1978,
            "location_en": "Sha Tin, New Territories",
            "location_zh": "新界沙田",
            "highlight_en": "Flagship turf & all-weather racecourse (capacity ~85,000); hosts HKIR, Champions Day & HK Derby.",
            "highlight_zh": "旗艦草地及全天候跑道馬場（容量約85,000人）；主辦香港國際賽事、冠軍賽馬日及香港打吡。",
        },
        {
            "id": "happyvalley_rc",
            "type": "racecourse",
            "name_en": "Happy Valley Racecourse",
            "name_zh": "跑馬地馬場",
            "opened": 1846,
            "location_en": "Happy Valley, Hong Kong Island",
            "location_zh": "香港島跑馬地",
            "highlight_en": "Iconic urban night-racing amphitheatre (capacity ~55,000); home to Happy Wednesday sports entertainment.",
            "highlight_zh": "經典市區夜馬場地（容量約55,000人）；「Happy Wednesday」快活谷派對主場。",
        },
        {
            "id": "conghua_rc",
            "type": "racecourse",
            "name_en": "Conghua Racecourse",
            "name_zh": "從化馬場",
            "opened": 2018,
            "location_en": "Conghua, Guangzhou (GBA)",
            "location_zh": "廣州從化（大灣區）",
            "highlight_en": "150-hectare world-class equine training centre & upcoming regular race-hosting venue in Mainland China.",
            "highlight_zh": "佔地150公頃的世界級馬匹訓練中心，並推進內地常規賽事場地建設。",
        },
        {
            "id": "hv_clubhouse",
            "type": "clubhouse",
            "name_en": "Happy Valley Clubhouse (Old & New)",
            "name_zh": "跑馬地會所（舊翼及新會所）",
            "opened": 1982,
            "location_en": "Shan Kwong Road, Happy Valley",
            "location_zh": "跑馬地山光道",
            "highlight_en": "Expanded with the New Clubhouse in Sep 2020; premier dining, wellness, and family lifestyle hub.",
            "highlight_zh": "2020年9月啟用跑馬地新會所，提供頂級餐飲、康體及家庭會員設施。",
        },
        {
            "id": "st_clubhouse",
            "type": "clubhouse",
            "name_en": "Sha Tin Clubhouse",
            "name_zh": "沙田會所",
            "opened": 1986,
            "location_en": "Sha Tin, New Territories",
            "location_zh": "新界沙田",
            "highlight_en": "Member dining, racquet sports, swimming, and race-day hospitality adjacent to Sha Tin Racecourse.",
            "highlight_zh": "毗鄰沙田馬場，設有會員餐廳、球類及游泳康樂設施及賽馬日款待空間。",
        },
        {
            "id": "beas_river",
            "type": "clubhouse",
            "name_en": "Beas River Country Club & Equestrian Centre",
            "name_zh": "雙魚河鄉村會所及騎術中心",
            "opened": 1978,
            "location_en": "Sheung Shui, New Territories",
            "location_zh": "新界上水",
            "highlight_en": "Countryside resort, chalets, and equestrian centre; hosted Beijing 2008 Olympic cross-country events.",
            "highlight_zh": "郊區鄉村會所、度假屋及馬術中心，曾協辦2008北京奧運馬術越野賽。",
        },
        {
            "id": "beijing_clubhouse",
            "type": "clubhouse",
            "name_en": "Beijing Clubhouse",
            "name_zh": "北京香港馬會會所",
            "opened": 2008,
            "location_en": "Wangfujing, Dongcheng, Beijing",
            "location_zh": "北京東城區王府井",
            "highlight_en": "Flagship Mainland clubhouse in central Beijing offering hospitality, suites, and member exchange.",
            "highlight_zh": "位於北京核心地帶的內地旗艦會所，提供會員餐飲、客房及商務交流平台。",
        },
    ]


def build_membership() -> list[dict[str, Any]]:
    rows = load_csv("membership_ops.csv")
    out: list[dict[str, Any]] = []
    for i, r in enumerate(rows):
        tot = parse_int(r["total_members"])
        voting = parse_int(r["voting_members"])
        full_m = parse_int(r["full_members"])
        racing_m = parse_int(r["racing_other_members"])
        absent_m = parse_int(r["absent_members"])
        corp_m = parse_int(r["corporate_members"])
        rc_m = parse_int(r["racing_club_members"])
        fees = parse_float(r["membership_fees_hkdb"])
        prev = out[i - 1] if i > 0 else None
        out.append(
            {
                "fy": r["fy"],
                "fy_short": r["fy_short"],
                "end_year": parse_int(r["end_year"]),
                "total_members": tot,
                "voting_members": voting,
                "full_members": full_m,
                "racing_other_members": racing_m,
                "absent_members": absent_m,
                "corporate_members": corp_m,
                "racing_club_members": rc_m,
                "voting_share_pct": safe_div(voting, tot, 100.0, 2),
                "membership_fees_hkdb": fees,
                "fees_per_member_hkd": safe_div(fees, tot, 1_000_000_000.0, 0),
                "members_yoy_pct": safe_yoy(tot, prev["total_members"] if prev else None),
                "fees_yoy_pct": safe_yoy(fees, prev["membership_fees_hkdb"] if prev else None),
                "racing_club_note_en": r["racing_club_note_en"] or None,
                "racing_club_note_zh": r["racing_club_note_zh"] or None,
                "source_ids": parse_sources(r["source_ids"]),
            }
        )
    return out


def build_membership_tiers() -> list[dict[str, Any]]:
    return [
        {
            "tier_id": "voting",
            "name_en": "Voting Members (Capped at 200)",
            "name_zh": "遴選會員（法定上限200名）",
            "governance_role_en": "Elects the 12 Honorary Stewards at AGM and votes on Club constitution.",
            "governance_role_zh": "於週年大會選舉12名義務董事，並就馬會章程及重大決議投票。",
            "access_en": "Full voting governance rights, all Clubhouses, racecourse boxes & horse ownership eligibility.",
            "access_zh": "擁有完整管治投票權、全部會所及馬場設施使用權及養馬資格。",
        },
        {
            "tier_id": "full",
            "name_en": "Full Members",
            "name_zh": "全費會員",
            "governance_role_en": "Non-voting; core Club fellowship by Voting Member proposal & Steward election.",
            "governance_role_zh": "無投票權；須獲遴選會員提名及董事局選舉通過。",
            "access_en": "Full access to Happy Valley, Sha Tin, Beas River & Beijing Clubhouses, racecourses & horse ownership.",
            "access_zh": "可使用跑馬地、沙田、雙魚河及北京會所、馬場會員廂座及申請成為馬主。",
        },
        {
            "tier_id": "racing",
            "name_en": "Racing Members",
            "name_zh": "賽馬會員",
            "governance_role_en": "Non-voting; racing-focused membership tier.",
            "governance_role_zh": "無投票權；專注賽馬體驗之會籍類別。",
            "access_en": "Members' Enclosures at Sha Tin & Happy Valley, horse ownership ballot eligibility, select dining.",
            "access_zh": "可進入沙田及跑馬地馬場會員席、參與養馬抽籤及使用指定餐飲設施。",
        },
        {
            "tier_id": "corporate",
            "name_en": "Corporate & Absent Members",
            "name_zh": "公司會員及旅外會員",
            "governance_role_en": "Institutional nominees and overseas-resident members.",
            "governance_role_zh": "企業提名代表及長期居於海外之會員。",
            "access_en": "Designated corporate nominees enjoy clubhouse/racecourse hospitality privileges.",
            "access_zh": "獲提名企業代表可享用會所及馬場款待設施。",
        },
        {
            "tier_id": "racing_club",
            "name_en": "The Racing Club (Young Enthusiasts)",
            "name_zh": "競駿會（年輕賽馬愛好者）",
            "governance_role_en": "Separate affiliate club established 2007/08 (Entrance fee HK$168K / HK$111K age ≤30; HK$1,700/mo).",
            "governance_role_zh": "2007/08年度成立之附屬會籍（入會費16.8萬港元／30歲或以下11.1萬港元；月費1,700港元）。",
            "access_en": "Dedicated Racing Club venues at Happy Valley & Sha Tin plus syndicated horse ownership experiences.",
            "access_zh": "享有跑馬地及沙田專屬競駿會會所及團體養馬體驗。",
        },
    ]


def build_charity(financials: list[dict[str, Any]]) -> list[dict[str, Any]]:
    fin_by_fy = {f["fy"]: f for f in financials}
    rows = load_csv("charity_ops.csv")
    out: list[dict[str, Any]] = []
    for i, r in enumerate(rows):
        fy = r["fy"]
        fin = fin_by_fy[fy]
        don = parse_float(r["charity_donations_hkdb"])
        reg = parse_float(r["regular_donations_hkdb"])
        spec = parse_float(r["special_donations_hkdb"])
        proj = parse_int(r["projects_supported"])
        prev = out[i - 1] if i > 0 else None
        out.append(
            {
                "fy": fy,
                "fy_short": r["fy_short"],
                "end_year": parse_int(r["end_year"]),
                "charity_donations_hkdb": don,
                "regular_donations_hkdb": reg,
                "special_donations_hkdb": spec,
                "projects_supported": proj,
                "avg_grant_per_project_hkdm": safe_div(don, proj, 1000.0, 1),
                "betting_duty_tax_hkdb": fin["betting_duty_tax_hkdb"],
                "lotteries_fund_hkdb": fin["lotteries_fund_hkdb"],
                "total_community_hkdb": fin["total_community_hkdb"],
                "charity_share_of_community_pct": safe_div(don, fin["total_community_hkdb"], 100.0, 1),
                "donations_yoy_pct": safe_yoy(don, prev["charity_donations_hkdb"] if prev else None),
                "flagship_note_en": r["flagship_note_en"] or None,
                "flagship_note_zh": r["flagship_note_zh"] or None,
                "source_ids": parse_sources(r["source_ids"]),
            }
        )
    return out


def build_charity_pillars() -> list[dict[str, Any]]:
    return [
        {
            "pillar_id": "youth_poverty",
            "label_en": "Youth Development & Poverty Alleviation",
            "label_zh": "青年發展及扶貧項目",
            "share_pct": 24,
            "examples_en": "JC Project Lift, CLAP@JC, CoolThink@JC, Strive and Rise support",
            "examples_zh": "賽馬會「躍見新生活」、賽馬會鼓掌‧創你程、賽馬會運算思維教育",
        },
        {
            "pillar_id": "healthy_ageing",
            "label_en": "Healthy Community & Positive Ageing",
            "label_zh": "健康社區及豐盛耆年",
            "share_pct": 26,
            "examples_en": "Jockey Club Age-friendly City, eHealth, Mental Health & Dementia Care",
            "examples_zh": "賽馬會齡活城市、流金頌、平行心間及腦退化支援",
        },
        {
            "pillar_id": "arts_sports",
            "label_en": "Sports, Culture & Heritage",
            "label_zh": "體育、藝術文化及保育",
            "share_pct": 22,
            "examples_en": "Tai Kwun, HK Palace Museum, Tseung Kwan O Public Riding School, Youth Football",
            "examples_zh": "大館、香港故宮文化博物館、將軍澳公眾騎術學校、青少年足球發展",
        },
        {
            "pillar_id": "talent_philanthropy",
            "label_en": "Talent, Capacity Building & Philanthropy",
            "label_zh": "人才培訓、業界能力提升及慈善生態",
            "share_pct": 16,
            "examples_en": "Institute of Philanthropy (IoP), JC Scholarships, NGO Governance",
            "examples_zh": "公益慈善研究院、香港賽馬會獎學金、社福機構管治支援",
        },
        {
            "pillar_id": "sustainability",
            "label_en": "Sustainability & Community Resilience",
            "label_zh": "可持續發展及社區抗逆",
            "share_pct": 12,
            "examples_en": "Jockey Club Museum of Climate Change, Carbon Neutrality & Emergency Relief",
            "examples_zh": "賽馬會氣候變化博物館、減碳環保及緊急援助基金",
        },
    ]


def build_audit_manifest(registry: dict[str, Any]) -> dict[str, Any]:
    charts = {
        "overview_waterfall": {
            "tier": "Tier 2",
            "coverage_en": "FY2019/20 – FY2025/26 (Consolidated IFRS Disclosures)",
            "coverage_zh": "2019/20 – 2025/26年度（綜合財務摘要披露）",
            "source_ids": ["HKJC_AR_19_23", "HKJC_AR_23_25", "HKJC_AR_25_26"],
            "definition_en": "Traces Gross Wagering & Lottery Turnover → Winning Dividends/Payouts → Wagering Revenue + Non-Gaming Revenue (= Total Club Revenue) → Operating Costs → Operating Surplus / EBITDA → HKSAR Betting Duty, Lotteries Fund & Charities Trust Donations.",
            "definition_zh": "完整呈現投注及獎券總額 → 派彩及獎金 → 博彩及獎券收入加非博彩收入（= 總收入）→ 營運成本 → 營運盈餘／EBITDA → 政府博彩稅、獎券基金及慈善信託基金捐款流向。",
            "gap_note_en": "Comparable Total Revenue, Operating Costs, and EBITDA disclosures are charted for FY2019/20–FY2025/26; earlier years (FY2001/02–FY2018/19) used legacy net-margin presentation and are intentionally left null to avoid apples-to-oranges backfills.",
            "gap_note_zh": "可比對之總收入、營運成本及EBITDA採用2019/20–2025/26年度口徑；較早年度會計列報口徑不同，故留空（null）以維持數據嚴謹。",
        },
        "overview_financial_components_trend": {
            "tier": "Tier 1 / Tier 2",
            "coverage_en": "25Y (FY01/02–FY25/26): Turnover, Tax/Duty & Charities | FY19/20+: Payouts, Revenue, Costs & EBITDA",
            "coverage_zh": "25年完整：總投注額、稅款及獎券基金、慈善捐款 | 2019/20+：派彩、總收入、營運成本及EBITDA",
            "source_ids": ["HKJC_AR_01_06", "HKJC_AR_06_13", "HKJC_AR_13_19", "HKJC_AR_19_23", "HKJC_AR_23_25", "HKJC_AR_25_26"],
            "definition_en": "Multi-year trend of all 9 HKJC Value-Distribution Waterfall components: Gross Turnover, Winning Payouts, Wagering Revenue, Non-Gaming Revenue, Total Club Revenue, Operating Costs, Operating EBITDA, Tax/Duty & Lotteries Fund, and Charities Trust Donations.",
            "definition_zh": "追蹤香港賽馬會價值分配瀑布圖全部9項財務組成部分之多年走勢：投注總額、派彩及獎金、博彩收入、非博彩收入、總收入、營運成本、營運EBITDA、博彩稅及獎券基金，以及慈善信託基金捐款。",
            "gap_note_en": "Gross Turnover, Tax/Duty & Lotteries Fund, and Charities Trust Donations span all 25 fiscal years. The six modern IFRS P&L lines (Winning Payouts, Wagering Revenue, Non-Gaming Revenue, Total Club Revenue, Operating Costs, Operating EBITDA) start in FY2019/20 without backfilled estimates.",
            "gap_note_zh": "投注總額、博彩稅及獎券基金與慈善捐款涵蓋完整25個財政年度；其餘6項現行綜合財務報表損益線自2019/20年度起列示，不作推算填補。",
        },
        "overview_turnover_25y": {
            "tier": "Tier 1",
            "coverage_en": "FY2001/02 – FY2025/26 (Full 25 Years)",
            "coverage_zh": "2001/02 – 2025/26年度（完整25年）",
            "source_ids": ["HKJC_AR_01_06", "HKJC_AR_06_13", "HKJC_AR_13_19", "HKJC_AR_19_23", "HKJC_AR_23_25", "HKJC_AR_25_26"],
            "definition_en": "Annual gross wagering and lottery turnover across Horse Racing, Football Betting (from FY2003/04 launch), and Mark Six Lottery.",
            "definition_zh": "涵蓋賽馬、足球博彩（自2003/04年度推出）及六合彩之年度投注總額。",
            "gap_note_en": "Football Betting is null in FY2001/02–FY2002/03 because authorized football wagering commenced in August 2003 (FY2003/04).",
            "gap_note_zh": "2001/02及2002/03年度足球博彩為空值，因規範足球博彩於2003年8月（2003/04年度）才正式推出。",
        },
        "overview_revenue_community": {
            "tier": "Tier 1 / Tier 2",
            "coverage_en": "Community: 25Y (FY01/02–FY25/26) | Revenue/EBITDA: FY19/20–FY25/26",
            "coverage_zh": "回饋社會：25年完整 | 總收入／EBITDA：2019/20–2025/26",
            "source_ids": ["HKJC_AR_01_06", "HKJC_AR_06_13", "HKJC_AR_13_19", "HKJC_AR_19_23", "HKJC_AR_23_25", "HKJC_AR_25_26"],
            "definition_en": "Compares 25-year Total Community Contributions (Tax & Betting Duty + Lotteries Fund + Charities Trust Approved Donations) alongside disclosed Club Revenue & EBITDA.",
            "definition_zh": "對比25年回饋社會總額（博彩稅及利得稅＋獎券基金＋慈善捐款）與近年綜合總收入及EBITDA走勢。",
            "gap_note_en": "Total Revenue & EBITDA series begin in FY2019/20 to match modern IFRS consolidated highlights.",
            "gap_note_zh": "總收入及EBITDA數據由2019/20年度起按現行綜合財務摘要口徑列示。",
        },
        "racing_meetings_simulcast": {
            "tier": "Tier 1 / Tier 2",
            "coverage_en": "Local Meetings/Races: 25Y | Simulcast Days: FY09/10+ | Simulcast Races: FY21/22+",
            "coverage_zh": "本地賽馬日及場次：25年 | 越洋轉播日：09/10+ | 轉播場次：21/22+",
            "source_ids": ["HKJC_RACING_STATS", "HYAB_LEGCO_STAT", "HKJC_AR_25_26"],
            "definition_en": "Local race meetings (expanded from 78 → 83 → 88), total local races (reaching 865 in FY25/26), and HKSAR-approved overseas simulcast days (reaching 53 days / ~490 races in FY25/26).",
            "definition_zh": "本地賽馬日（由78增至83再增至88日）、本地賽事總場數（2025/26達865場）及政府核准越洋轉播日數（2025/26擴至53日／約490場）。",
            "gap_note_en": "Detailed annual overseas simulcast race counts are charted from FY2021/22 onward following the 37-day expansion; earlier years are null.",
            "gap_note_zh": "詳細年度越洋轉播場數由2021/22年度擴展至37個轉播日起列示，較早年度留空。",
        },
        "racing_turnover_mix": {
            "tier": "Tier 1 / Tier 2",
            "coverage_en": "Total Racing: 25Y | Commingling & Simulcast Split: FY2013/14 – FY2025/26",
            "coverage_zh": "賽馬總投注：25年 | 匯合彩池及轉播分項：2013/14 – 2025/26",
            "source_ids": ["HKJC_AR_13_19", "HKJC_AR_19_23", "HKJC_AR_23_25", "HKJC_AR_25_26", "HKJC_RACING_STATS"],
            "definition_en": "Decomposes Racing Turnover into Local Pool, Overseas Commingling (launched FY2013/14, hitting HK$34.4B across 26 countries in FY25/26), and Simulcast Turnover, alongside Racing Betting Duty.",
            "definition_zh": "拆解賽馬投注總額為本地彩池、匯合彩池（2013/14推出，2025/26達344億港元覆蓋26國）及越洋轉播投注，並並列賽馬博彩稅。",
            "gap_note_en": "Commingling & Simulcast turnover split starts in FY2013/14 when two-way commingling commenced.",
            "gap_note_zh": "匯合彩池及越洋轉播分項數據自2013/14年度啟動雙向匯合彩池起計算。",
        },
        "racing_classes": {
            "tier": "Tier 3",
            "coverage_en": "FY2025/26 Season Structural Snapshot (865 Local Races)",
            "coverage_zh": "2025/26馬季賽事班次結構快照（865場本地賽事）",
            "source_ids": ["HKJC_RACING_STATS"],
            "definition_en": "Distribution of local Hong Kong races across Group/Pattern (G1–G3), Handicap Classes 1–5, and Griffin/4YO Classic Series, including rating bands and average prize money.",
            "definition_zh": "香港本地賽事於分級賽（G1–G3）、第一至五班讓賽及新馬／四歲經典系列之場次分佈、評分區間及平均獎金。",
            "gap_note_en": "HKJC Annual Reports do not publish a 25-year race-class breakdown table; this panel presents the official FY2025/26 handicap pyramid structure.",
            "gap_note_zh": "馬會年報未有按年載列25年班次統計表，此圖表呈獻2025/26馬季官方評分班次結構。",
        },
        "football_ops_fin": {
            "tier": "Tier 1 / Tier 2",
            "coverage_en": "FY2003/04 – FY2025/26 (23 Years Since Launch)",
            "coverage_zh": "2003/04 – 2025/26年度（推出以來23年）",
            "source_ids": ["HKJC_AR_01_06", "HKJC_AR_06_13", "HKJC_AR_13_19", "HKJC_AR_19_23", "HKJC_AR_23_25", "HKJC_AR_25_26", "HYAB_LEGCO_STAT"],
            "definition_en": "Tracks Football Betting Turnover, regular Football Betting Duty, Special Football Betting Duty (HK$2.4B/yr from FY2023/24), and annual matches offered (scaling past 12,000 fixtures).",
            "definition_zh": "追蹤足球博彩投注額、常規足球博彩稅、額外足球博彩稅（2023/24起每年24億港元）及全年開售球賽場數（已逾12,000場）。",
            "gap_note_en": "FY2001/02–FY2002/03 are null prior to August 2003 authorization. Special Football Betting Duty applies from FY2023/24 to FY2027/28.",
            "gap_note_zh": "2001/02–2002/03年度尚未推出足球博彩故為空值；額外足球博彩稅由2023/24起為期五年。",
        },
        "football_categories": {
            "tier": "Tier 3",
            "coverage_en": "FY2025/26 Season Schedule Mix (~12,200 Matches)",
            "coverage_zh": "2025/26年度開售球賽類別分佈（約12,200場）",
            "source_ids": ["HKJC_AR_25_26", "HYAB_LEGCO_STAT"],
            "definition_en": "Approximate annual fixture composition across European Top 5 Leagues, other European leagues & domestic cups, UEFA/continental club cups, Asia-Pacific, Americas, and FIFA/international fixtures.",
            "definition_zh": "按歐洲五大聯賽、其他歐洲聯賽及本土盃賽、洲際球會盃賽、亞太區聯賽、美洲聯賽及國際國家隊賽事劃分之年度開售賽事結構。",
            "gap_note_en": "HKJC does not disclose exact historical per-league match counts across 25 years; proportions reflect current authorized calendar structure.",
            "gap_note_zh": "馬會並無公開25年按聯賽分類之歷史場數明細，圖表反映現行核准開售賽程結構。",
        },
        "marksix_ops_fin": {
            "tier": "Tier 1",
            "coverage_en": "FY2001/02 – FY2025/26 (Full 25 Years)",
            "coverage_zh": "2001/02 – 2025/26年度（完整25年）",
            "source_ids": ["HKJC_AR_01_06", "HKJC_AR_06_13", "HKJC_AR_13_19", "HKJC_AR_19_23", "HKJC_AR_23_25", "HKJC_AR_25_26", "HYAB_LEGCO_STAT"],
            "definition_en": "Annual Mark Six draws (lottery days), Special Bonus / Snowball draws (expanded to 12/yr from FY24/25), gross turnover, and statutory allocation (54% Prize Fund, 25% Betting Duty, 15% Lotteries Fund, 6% Club Commission).",
            "definition_zh": "年度六合彩攪珠期數、金多寶特別攪珠次數（2024/25起增至全年12次）、投注總額及法定分配（54%獎金、25%博彩稅、15%獎券基金、6%馬會佣金）。",
            "gap_note_en": "FY2019/20 and FY2020/21 reflect the official COVID-19 suspension (Feb–Sep 2020) and phased weekly resumption.",
            "gap_note_zh": "2019/20及2020/21年度反映因應新冠疫情於2020年2月至9月暫停攪珠及分階段復辦之影響。",
        },
        "venues_attendance_nongaming": {
            "tier": "Tier 1 / Tier 2",
            "coverage_en": "Racecourse Attendance: 25Y | Tourists: FY23/24+ | Non-Gaming Rev: FY19/20+ | Clubhouse Visits: Undisclosed",
            "coverage_zh": "馬場入場：25年 | 旅客：23/24+ | 非博彩收入：19/20+ | 會所人次：未公開",
            "source_ids": ["HKJC_AR_13_19", "HKJC_AR_19_23", "HKJC_AR_23_25", "HKJC_AR_25_26"],
            "definition_en": "Tracks combined Sha Tin & Happy Valley racecourse attendance, inbound racing tourism visits (401,259 in FY25/26), and Non-Gaming Revenue split between Membership Fees and Catering/Clubhouse/Other.",
            "definition_zh": "追蹤沙田及跑馬地馬場總入場人次、內地及海外賽馬旅客人次（2025/26達401,259人次），以及會費與餐飲／會所／其他非博彩收入分項。",
            "gap_note_en": "HKJC does not publicly disclose annual Clubhouse visitor headcounts in Annual Reports; clubhouse attendance is explicitly marked null / undisclosed rather than estimated.",
            "gap_note_zh": "馬會年報並無公開各會所年度入場總人次，故會所入場人數明確標示為「未公開披露」，絕不虛構估算。",
        },
        "membership_ops_fin": {
            "tier": "Tier 1 / Tier 2",
            "coverage_en": "Total & Voting Members: 25Y | Member Types & Fees: FY19/20 – FY25/26",
            "coverage_zh": "總會員及遴選會員：25年 | 各類別會員及會費：2019/20 – 2025/26",
            "source_ids": ["HKJC_GOVERNANCE", "HKJC_AR_19_23", "HKJC_AR_23_25", "HKJC_AR_25_26"],
            "definition_en": "Tracks 25-year total Club membership (~22,500 → ~28,800), statutory Voting Members cap (200), FY19/20+ member-type breakdown (Full, Racing & Other, Absent, Corporate, plus separate affiliate The Racing Club), and annual membership fee revenue.",
            "definition_zh": "追蹤25年馬會整體會員規模（約22,500增至約28,800名）、法定200名遴選會員、2019/20起各類別會員分項（全費、賽馬及其他、旅外、公司會員及獨立附屬競駿會）與年度會費收入。",
            "gap_note_en": "Audited member-type splits and Membership Fee line items are charted from FY2019/20 onward; earlier years leave tier counts null rather than estimating. Note: The Racing Club (~1,400–1,480) is a separate affiliate club not summed into Total Club Members.",
            "gap_note_zh": "各類會籍人數及會費分項自2019/20年度起按年報披露列示，較早年度留空而不推算。註：競駿會（約1,400–1,480名）屬獨立附屬會籍，不計入馬會總會員人數內。",
        },
        "charity_ops_fin": {
            "tier": "Tier 1",
            "coverage_en": "FY2001/02 – FY2025/26 (Full 25 Years)",
            "coverage_zh": "2001/02 – 2025/26年度（完整25年）",
            "source_ids": ["HKJC_CHARITIES", "HKJC_AR_01_06", "HKJC_AR_06_13", "HKJC_AR_13_19", "HKJC_AR_19_23", "HKJC_AR_23_25", "HKJC_AR_25_26"],
            "definition_en": "25-year HKJC Charities Trust Approved Donations (split between regular allocations and flagship/emergency special donations), projects funded per year, and total direct community return.",
            "definition_zh": "25年香港賽馬會慈善信託基金已審批捐款（細分常規撥款及旗艦／緊急特別捐款）、每年獲資助項目數目及整體回饋社會總額。",
            "gap_note_en": "Special spikes reflect landmark single-year approvals: SARS relief (FY02/03), HK Palace Museum (HK$3.5B, FY16/17), COVID-19 relief (FY19/20–FY21/22), Institute of Philanthropy (HK$3.5B, FY23/24), and Tseung Kwan O Public Riding School (HK$1.7B, FY25/26).",
            "gap_note_zh": "高峰年份反映旗艦特別撥款：抗擊沙士（02/03）、香港故宮文化博物館（35億，16/17）、新冠抗疫（19/20–21/22）、公益慈善研究院（35億，23/24）及將軍澳公眾騎術學校（17億，25/26）。",
        },
    }
    return {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "charts": charts,
        "sources": {s["id"]: s for s in registry["sources"]},
    }


def main() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    with (SOURCES_DIR / "source_registry.json").open("r", encoding="utf-8") as f:
        registry = json.load(f)

    financials = build_financials()
    racing = build_racing(financials)
    racing_classes = build_racing_classes()
    football = build_football(financials)
    football_categories = build_football_categories()
    marksix = build_marksix()
    venues = build_venues()
    venue_directory = build_venue_directory()
    membership = build_membership()
    membership_tiers = build_membership_tiers()
    charity = build_charity(financials)
    charity_pillars = build_charity_pillars()
    milestones = build_milestones()

    dataset = {
        "meta": {
            "generated_at": datetime.now(timezone.utc).isoformat(),
            "period_start": financials[0]["fy"],
            "period_end": financials[-1]["fy"],
            "num_years": len(financials),
            "currency": "HKD",
            "unit_primary": "HK$ Billions",
            "organization_en": "The Hong Kong Jockey Club",
            "organization_zh": "香港賽馬會",
        },
        "milestones": milestones,
        "financials": financials,
        "racing": racing,
        "racingClasses": racing_classes,
        "football": football,
        "footballCategories": football_categories,
        "marksix": marksix,
        "venues": venues,
        "venueDirectory": venue_directory,
        "membership": membership,
        "membershipTiers": membership_tiers,
        "charity": charity,
        "charityPillars": charity_pillars,
    }

    audit_manifest = build_audit_manifest(registry)

    dataset_path = OUTPUT_DIR / "hkjc_dataset.json"
    manifest_path = OUTPUT_DIR / "audit_manifest.json"

    with dataset_path.open("w", encoding="utf-8") as f:
        json.dump(dataset, f, ensure_ascii=False, indent=2)
    with manifest_path.open("w", encoding="utf-8") as f:
        json.dump(audit_manifest, f, ensure_ascii=False, indent=2)

    print(f"Built {dataset_path.relative_to(ROOT_DIR)} ({len(financials)} fiscal years: {financials[0]['fy']}–{financials[-1]['fy']})")
    print(f"Built {manifest_path.relative_to(ROOT_DIR)} ({len(audit_manifest['charts'])} chart provenance profiles, {len(audit_manifest['sources'])} sources)")


if __name__ == "__main__":
    main()
