export type Lang = 'en' | 'zh';
export type ThemeMode = 'light' | 'dark';
export type DisplayMode = 'absolute' | 'share' | 'yoy' | 'unit';
export type RangePreset = '5y' | '10y' | 'covid' | '25y' | 'custom';

export type BusinessTabId =
  | 'overview'
  | 'racing'
  | 'football'
  | 'marksix'
  | 'venues'
  | 'membership'
  | 'charity';

export interface DatasetMeta {
  generated_at: string;
  period_start: string;
  period_end: string;
  num_years: number;
  currency: string;
  unit_primary: string;
  organization_en: string;
  organization_zh: string;
}

export interface Milestone {
  id: string;
  fy: string;
  fy_short: string;
  fy_end?: string;
  fy_end_short?: string;
  category: 'macro' | 'product' | 'policy' | 'venue' | 'milestone';
  label_en: string;
  label_zh: string;
  desc_en: string;
  desc_zh: string;
}

export interface FinancialRow {
  fy: string;
  fy_short: string;
  end_year: number;
  racing_turnover_hkdb: number | null;
  football_turnover_hkdb: number | null;
  marksix_turnover_hkdb: number | null;
  total_turnover_hkdb: number;
  payouts_dividends_hkdb: number | null;
  wagering_revenue_hkdb: number | null;
  non_gaming_revenue_hkdb: number | null;
  total_revenue_hkdb: number | null;
  operating_costs_hkdb: number | null;
  ebitda_hkdb: number | null;
  ebitda_margin_pct: number | null;
  betting_duty_tax_hkdb: number;
  special_football_duty_hkdb: number | null;
  lotteries_fund_hkdb: number;
  charity_donations_hkdb: number;
  total_community_hkdb: number;
  post_duty_surplus_hkdb: number | null;
  racing_share_pct: number | null;
  football_share_pct: number | null;
  marksix_share_pct: number | null;
  community_pct_of_turnover: number | null;
  total_turnover_yoy_pct: number | null;
  racing_yoy_pct: number | null;
  football_yoy_pct: number | null;
  marksix_yoy_pct: number | null;
  revenue_yoy_pct: number | null;
  community_yoy_pct: number | null;
  charity_yoy_pct: number | null;
  source_ids: string[];
}

export interface RacingRow {
  fy: string;
  fy_short: string;
  end_year: number;
  local_meetings: number;
  local_races: number;
  simulcast_days: number | null;
  simulcast_races: number | null;
  total_racing_turnover_hkdb: number;
  local_racing_turnover_hkdb: number;
  commingling_turnover_hkdb: number | null;
  simulcast_turnover_hkdb: number | null;
  racing_duty_hkdb: number;
  racecourse_attendance_m: number;
  tourist_visits_k: number | null;
  commingling_share_pct: number | null;
  simulcast_share_pct: number | null;
  turnover_per_meeting_hkdm: number | null;
  turnover_per_race_hkdm: number | null;
  attendance_per_meeting: number | null;
  commingling_yoy_pct: number | null;
  attendance_yoy_pct: number | null;
  source_ids: string[];
}

export interface RacingClassRow {
  race_class: string;
  label_en: string;
  label_zh: string;
  rating_band: string;
  season_races_fy25_26: number;
  share_pct: number;
  avg_prize_hkdm: number;
  tier_note_en: string;
  tier_note_zh: string;
  source_ids: string[];
}

export interface FootballRow {
  fy: string;
  fy_short: string;
  end_year: number;
  football_turnover_hkdb: number | null;
  football_duty_hkdb: number | null;
  special_football_duty_hkdb: number | null;
  total_football_duty_hkdb: number | null;
  matches_offered: number | null;
  share_of_total_turnover_pct: number | null;
  turnover_per_match_hkdm: number | null;
  turnover_yoy_pct: number | null;
  matches_yoy_pct: number | null;
  major_tournament_en: string | null;
  major_tournament_zh: string | null;
  source_ids: string[];
}

export interface FootballCategoryRow {
  category_id: string;
  label_en: string;
  label_zh: string;
  approx_matches_fy25_26: number;
  share_pct: number;
  examples_en: string;
  examples_zh: string;
  source_ids: string[];
}

export interface MarkSixRow {
  fy: string;
  fy_short: string;
  end_year: number;
  marksix_turnover_hkdb: number;
  lottery_draws: number;
  snowball_draws: number;
  prize_pool_hkdb: number;
  lottery_duty_hkdb: number;
  lotteries_fund_hkdb: number;
  club_commission_hkdb: number;
  turnover_per_draw_hkdm: number | null;
  turnover_yoy_pct: number | null;
  draws_yoy_pct: number | null;
  notable_event_en: string | null;
  notable_event_zh: string | null;
  source_ids: string[];
}

export interface VenueRow {
  fy: string;
  fy_short: string;
  end_year: number;
  racecourse_attendance_m: number;
  tourist_visits_k: number | null;
  non_gaming_revenue_hkdb: number | null;
  membership_fees_hkdb: number | null;
  catering_hospitality_other_hkdb: number | null;
  clubhouse_attendance_k: number | null;
  major_venue_milestone_en: string | null;
  major_venue_milestone_zh: string | null;
  source_ids: string[];
}

export interface VenueDirectoryItem {
  id: string;
  type: 'racecourse' | 'clubhouse';
  name_en: string;
  name_zh: string;
  opened: number;
  location_en: string;
  location_zh: string;
  highlight_en: string;
  highlight_zh: string;
}

export interface MembershipRow {
  fy: string;
  fy_short: string;
  end_year: number;
  total_members: number;
  voting_members: number;
  full_members: number | null;
  racing_other_members: number | null;
  absent_members: number | null;
  corporate_members: number | null;
  racing_club_members: number | null;
  voting_share_pct: number;
  membership_fees_hkdb: number | null;
  fees_per_member_hkd: number | null;
  members_yoy_pct: number | null;
  fees_yoy_pct: number | null;
  racing_club_note_en: string | null;
  racing_club_note_zh: string | null;
  source_ids: string[];
}

export interface MembershipTier {
  tier_id: string;
  name_en: string;
  name_zh: string;
  governance_role_en: string;
  governance_role_zh: string;
  access_en: string;
  access_zh: string;
}

export interface CharityRow {
  fy: string;
  fy_short: string;
  end_year: number;
  charity_donations_hkdb: number;
  regular_donations_hkdb: number;
  special_donations_hkdb: number;
  projects_supported: number;
  avg_grant_per_project_hkdm: number | null;
  betting_duty_tax_hkdb: number;
  lotteries_fund_hkdb: number;
  total_community_hkdb: number;
  charity_share_of_community_pct: number | null;
  donations_yoy_pct: number | null;
  flagship_note_en: string | null;
  flagship_note_zh: string | null;
  source_ids: string[];
}

export interface CharityPillar {
  pillar_id: string;
  label_en: string;
  label_zh: string;
  share_pct: number;
  examples_en: string;
  examples_zh: string;
}

export interface HkjcDataset {
  meta: DatasetMeta;
  milestones: Milestone[];
  financials: FinancialRow[];
  racing: RacingRow[];
  racingClasses: RacingClassRow[];
  football: FootballRow[];
  footballCategories: FootballCategoryRow[];
  marksix: MarkSixRow[];
  venues: VenueRow[];
  venueDirectory: VenueDirectoryItem[];
  membership: MembershipRow[];
  membershipTiers: MembershipTier[];
  charity: CharityRow[];
  charityPillars: CharityPillar[];
}

export interface SourceCitation {
  id: string;
  title_en: string;
  title_zh: string;
  publisher: string;
  url: string;
  period: string;
  notes_en: string;
  notes_zh: string;
}

export interface ChartAuditMeta {
  tier: string;
  coverage_en: string;
  coverage_zh: string;
  source_ids: string[];
  definition_en: string;
  definition_zh: string;
  gap_note_en: string;
  gap_note_zh: string;
}

export interface AuditManifest {
  generated_at: string;
  charts: Record<string, ChartAuditMeta>;
  sources: Record<string, SourceCitation>;
}
