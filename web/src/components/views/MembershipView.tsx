import { useMemo } from 'react';
import type { EChartsOption } from 'echarts';
import { Banknote, Shield, Users } from 'lucide-react';
import { useDashboard } from '../../context/DashboardContext';
import { t } from '../../i18n/translations';
import { baseChartGrid, buildMilestoneMarkLines, getChartPalette } from '../../utils/echartsTheme';
import { downloadCsv, fmtCurrencyB, fmtInt, fmtPct, formatSpanCagr } from '../../utils/formatters';
import { ChartCard } from '../charts/ChartCard';
import { KpiCard } from '../common/KpiCard';
import { SectionHeading } from '../common/SectionHeading';

export function MembershipView() {
  const { dataset, startIdx, endIdx, displayMode, showMilestones, lang, theme } = useDashboard();
  if (!dataset) return null;

  const text = t(lang);
  const palette = getChartPalette(theme);
  const slice = dataset.membership.slice(startIdx, endIdx + 1);
  const latest = slice[slice.length - 1];
  const latestFeesRow = [...slice].reverse().find((r) => r.membership_fees_hkdb !== null) ?? latest;
  const membersCagrTag = formatSpanCagr(slice, (r) => r.total_members, lang);
  const feesCagrTag = formatSpanCagr(slice, (r) => r.membership_fees_hkdb, lang);
  const visibleFys = slice.map((r) => r.fy_short);

  const { markLine, markArea } = buildMilestoneMarkLines(
    dataset.milestones,
    visibleFys,
    showMilestones,
    lang,
    palette
  );

  // Ops Chart: Multi-Line Total Members + FY19/20+ Member Types (LHS) vs Voting & Corporate (RHS)
  const membersOption = useMemo<EChartsOption>(() => {
    const isShare = displayMode === 'share';

    if (isShare) {
      return {
        tooltip: {
          trigger: 'axis',
          backgroundColor: palette.tooltipBg,
          borderColor: palette.tooltipBorder,
          textStyle: { color: palette.textPrimary, fontSize: 12 },
        },
        legend: {
          type: 'scroll',
          top: 4,
          itemWidth: 14,
          itemHeight: 8,
          textStyle: { color: palette.textSecondary, fontSize: 11 },
        },
        grid: { top: 68, right: 24, bottom: 34, left: 54, containLabel: true },
        xAxis: {
          type: 'category',
          data: visibleFys,
          axisLine: { lineStyle: { color: palette.axisLine } },
          axisLabel: { color: palette.textSecondary, fontSize: 11 },
        },
        yAxis: {
          type: 'value',
          max: 70,
          name: lang === 'zh' ? '佔總會員 (%)' : 'Share (%)',
          axisLabel: { color: palette.textSecondary, formatter: '{value}%' },
          splitLine: { lineStyle: { color: palette.splitLine } },
        },
        series: [
          {
            name: lang === 'zh' ? '全費會員 (FY19/20+)' : 'Full Members (FY19/20+)',
            type: 'line',
            smooth: true,
            symbolSize: 5,
            itemStyle: { color: palette.navy },
            lineStyle: { width: 2.6 },
            data: slice.map((r) =>
              r.full_members !== null ? Number(((r.full_members / r.total_members) * 100).toFixed(1)) : null
            ),
            markLine,
            markArea,
          },
          {
            name: lang === 'zh' ? '賽馬及其他會員 (FY19/20+)' : 'Racing & Other Members (FY19/20+)',
            type: 'line',
            smooth: true,
            symbolSize: 5,
            itemStyle: { color: palette.teal },
            lineStyle: { width: 2.4 },
            data: slice.map((r) =>
              r.racing_other_members !== null ? Number(((r.racing_other_members / r.total_members) * 100).toFixed(1)) : null
            ),
          },
          {
            name: lang === 'zh' ? '旅外會員 (FY19/20+)' : 'Absent Members (FY19/20+)',
            type: 'line',
            smooth: true,
            symbolSize: 5,
            itemStyle: { color: palette.slate },
            lineStyle: { width: 2.2, type: 'dashed' },
            data: slice.map((r) =>
              r.absent_members !== null ? Number(((r.absent_members / r.total_members) * 100).toFixed(1)) : null
            ),
          },
          {
            name: lang === 'zh' ? '公司會員 (FY19/20+)' : 'Corporate Members (FY19/20+)',
            type: 'line',
            smooth: true,
            symbolSize: 5,
            itemStyle: { color: palette.amber },
            lineStyle: { width: 2, type: 'dotted' },
            data: slice.map((r) =>
              r.corporate_members !== null ? Number(((r.corporate_members / r.total_members) * 100).toFixed(2)) : null
            ),
          },
        ],
      };
    }

    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: palette.tooltipBg,
        borderColor: palette.tooltipBorder,
        textStyle: { color: palette.textPrimary, fontSize: 12 },
      },
      legend: {
        type: 'scroll',
        top: 4,
        itemWidth: 14,
        itemHeight: 8,
        textStyle: { color: palette.textSecondary, fontSize: 11 },
      },
      grid: { top: 68, right: 56, bottom: 34, left: 56, containLabel: true },
      xAxis: {
        type: 'category',
        data: visibleFys,
        axisLine: { lineStyle: { color: palette.axisLine } },
        axisLabel: { color: palette.textSecondary, fontSize: 11 },
      },
      yAxis: [
        {
          type: 'value',
          min: 0,
          max: 32000,
          name: lang === 'zh' ? '會員人數 (左軸)' : 'Members (LHS)',
          nameTextStyle: { color: palette.textSecondary, fontSize: 11 },
          axisLabel: { color: palette.textSecondary, fontSize: 11 },
          splitLine: { lineStyle: { color: palette.splitLine } },
        },
        {
          type: 'value',
          min: 0,
          max: 250,
          name: lang === 'zh' ? '遴選／公司 (右軸)' : 'Voting / Corp (RHS)',
          nameTextStyle: { color: palette.textSecondary, fontSize: 11 },
          axisLabel: { color: palette.textSecondary, fontSize: 11 },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: lang === 'zh' ? '整體馬會會員總數 (25年)' : 'Total Club Members (25Y)',
          type: 'line',
          smooth: true,
          symbolSize: 5,
          itemStyle: { color: palette.green },
          lineStyle: { width: 2.8 },
          data: slice.map((r) => r.total_members),
          markLine,
          markArea,
        },
        {
          name: lang === 'zh' ? '全費會員 (FY19/20+)' : 'Full Members (FY19/20+)',
          type: 'line',
          smooth: true,
          symbolSize: 5,
          itemStyle: { color: palette.navy },
          lineStyle: { width: 2.4 },
          data: slice.map((r) => r.full_members),
        },
        {
          name: lang === 'zh' ? '賽馬及其他會員 (FY19/20+)' : 'Racing & Other (FY19/20+)',
          type: 'line',
          smooth: true,
          symbolSize: 5,
          itemStyle: { color: palette.teal },
          lineStyle: { width: 2.4 },
          data: slice.map((r) => r.racing_other_members),
        },
        {
          name: lang === 'zh' ? '旅外會員 (FY19/20+)' : 'Absent Members (FY19/20+)',
          type: 'line',
          smooth: true,
          symbolSize: 5,
          itemStyle: { color: palette.slate },
          lineStyle: { width: 2.2, type: 'dashed' },
          data: slice.map((r) => r.absent_members),
        },
        {
          name: lang === 'zh' ? '競駿會會員 (獨立附屬, FY19/20+)' : 'The Racing Club (Affiliate, FY19/20+)',
          type: 'line',
          smooth: true,
          symbolSize: 5,
          itemStyle: { color: palette.purple },
          lineStyle: { width: 2.2, type: 'dashed' },
          data: slice.map((r) => r.racing_club_members),
        },
        {
          name: lang === 'zh' ? '遴選會員 (上限200, 右軸)' : 'Voting Members (Cap 200, RHS)',
          type: 'line',
          yAxisIndex: 1,
          symbolSize: 4,
          itemStyle: { color: palette.gold },
          lineStyle: { width: 2.4, type: 'dashed' },
          data: slice.map((r) => r.voting_members),
        },
        {
          name: lang === 'zh' ? '公司會員 (右軸, FY19/20+)' : 'Corporate Members (RHS, FY19/20+)',
          type: 'line',
          yAxisIndex: 1,
          symbolSize: 5,
          itemStyle: { color: palette.amber },
          lineStyle: { width: 2.2, type: 'dotted' },
          data: slice.map((r) => r.corporate_members),
        },
      ],
    };
  }, [displayMode, lang, markArea, markLine, palette, slice, visibleFys]);

  // Fin Chart: Membership Fees Revenue & Avg Fee per Member
  const feeSlice = slice.filter((r) => r.membership_fees_hkdb !== null);
  const feesOption = useMemo<EChartsOption>(() => {
    const isUnit = displayMode === 'unit';
    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: palette.tooltipBg,
        borderColor: palette.tooltipBorder,
        textStyle: { color: palette.textPrimary, fontSize: 12 },
      },
      legend: { top: 6, textStyle: { color: palette.textSecondary, fontSize: 11 } },
      grid: baseChartGrid(true),
      xAxis: {
        type: 'category',
        data: feeSlice.map((r) => r.fy_short),
        axisLine: { lineStyle: { color: palette.axisLine } },
        axisLabel: { color: palette.textSecondary, fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        name: isUnit
          ? lang === 'zh'
            ? '人均年會費 (港元)'
            : 'HK$ / Member'
          : lang === 'zh'
            ? '十億港元 (HK$B)'
            : 'HK$ Billions',
        axisLabel: { color: palette.textSecondary },
        splitLine: { lineStyle: { color: palette.splitLine } },
      },
      series: [
        {
          name: isUnit
            ? lang === 'zh'
              ? '平均每名會員年度會費收入 (HK$)'
              : 'Avg Annual Membership Fee Revenue per Member (HK$)'
            : lang === 'zh'
              ? '會員入會及月費收入 (HK$B)'
              : 'Membership Entrance & Subscription Fees (HK$B)',
          type: 'bar',
          barMaxWidth: 34,
          itemStyle: { color: isUnit ? palette.gold : palette.navy, borderRadius: [4, 4, 0, 0] },
          label: {
            show: true,
            position: 'top',
            color: palette.textPrimary,
            fontSize: 11,
            formatter: (p: unknown) => {
              const v = (p as { value: number }).value;
              return isUnit ? `$${fmtInt(v)}` : `${v.toFixed(2)}B`;
            },
          },
          data: feeSlice.map((r) => (isUnit ? r.fees_per_member_hkd : r.membership_fees_hkdb)),
        },
      ],
    };
  }, [displayMode, feeSlice, lang, palette]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label={lang === 'zh' ? `馬會會員總數 (${latest.fy})` : `Total Club Members (${latest.fy})`}
          value={`~${fmtInt(latest.total_members)}`}
          yoyPct={latest.members_yoy_pct}
          sublabel={lang === 'zh' ? '涵蓋全費、賽馬、公司、旅外及會所會員' : 'Across Full, Racing, Corporate, Absent & Clubhouse tiers'}
          secondaryTag={membersCagrTag}
          accent="green"
        />
        <KpiCard
          label={lang === 'zh' ? '遴選會員 (Voting Members)' : 'Voting Members (Governance Cap)'}
          value={`${latest.voting_members}`}
          sublabel={
            lang === 'zh'
              ? `佔整體會員 ${fmtPct(latest.voting_share_pct, false, 2)} · 嚴格上限200名`
              : `${fmtPct(latest.voting_share_pct, false, 2)} of total · Strictly capped at 200`
          }
          accent="gold"
        />
        <KpiCard
          label={lang === 'zh' ? `年度會費收入 (${latestFeesRow.fy})` : `Membership Fee Revenue (${latestFeesRow.fy})`}
          value={fmtCurrencyB(latestFeesRow.membership_fees_hkdb, lang, 2)}
          yoyPct={latestFeesRow.fees_yoy_pct}
          sublabel={
            latestFeesRow.fees_per_member_hkd !== null
              ? lang === 'zh'
                ? `人均約 HK$${fmtInt(latestFeesRow.fees_per_member_hkd)} / 年`
                : `~HK$${fmtInt(latestFeesRow.fees_per_member_hkd)} / member / yr`
              : undefined
          }
          secondaryTag={feesCagrTag}
          accent="navy"
        />
        <KpiCard
          label={lang === 'zh' ? '管治架構（義務董事局）' : 'Governance Model'}
          value={lang === 'zh' ? '12 名義務董事' : '12 Honorary Stewards'}
          sublabel={lang === 'zh' ? '由200名遴選會員於週年大會選出，不設股東分紅' : 'Elected by 200 Voting Members; zero shareholders'}
          accent="teal"
        />
      </div>

      {/* OPERATIONS */}
      <SectionHeading
        eyebrow={text.tabs.membership}
        title={text.sectionOps}
        description={
          lang === 'zh'
            ? '25年會員規模擴張、法定200名遴選會員管治制度及各級會籍架構'
            : '25-year membership scale alongside the capped 200-member voting governance body and tier structure'
        }
        icon={<Users className="h-3.5 w-3.5" />}
      />

      <ChartCard
        title={
          lang === 'zh'
            ? '25年會員人數、各類會籍構成及遴選會員（法定上限200名）'
            : '25-Year Total Membership, Member Types (FY19/20+) & Statutory Voting Cap'
        }
        subtitle={
          lang === 'zh'
            ? '左軸以折線呈獻總會員、全費、賽馬及其他、旅外及獨立附屬競駿會人數；右軸顯示遴選會員（上限200）及公司會員'
            : 'Left axis lines: Total Club Members (25Y), Full, Racing & Other, Absent & affiliate Racing Club (FY19/20+); Right axis: Voting Cap (200) & Corporate'
        }
        chartId="membership_ops_fin"
        option={membersOption}
        height={370}
        exportFilename="hkjc_membership_counts"
        onExportCsv={() =>
          downloadCsv('hkjc_membership_counts', slice, [
            { key: 'fy', header: 'Fiscal Year', getValue: (r) => r.fy },
            { key: 'total_members', header: 'Total Club Members', getValue: (r) => r.total_members },
            { key: 'full_members', header: 'Full Members', getValue: (r) => r.full_members },
            { key: 'racing_other_members', header: 'Racing & Other Members', getValue: (r) => r.racing_other_members },
            { key: 'absent_members', header: 'Absent Members', getValue: (r) => r.absent_members },
            { key: 'corporate_members', header: 'Corporate Members', getValue: (r) => r.corporate_members },
            { key: 'racing_club_members', header: 'The Racing Club (Affiliate)', getValue: (r) => r.racing_club_members },
            { key: 'voting_members', header: 'Voting Members (Cap)', getValue: (r) => r.voting_members },
            { key: 'voting_share_pct', header: 'Voting Share (%)', getValue: (r) => r.voting_share_pct },
          ])
        }
        footnote={
          lang === 'zh'
            ? '註：競駿會（約1,380–1,480名）屬獨立附屬會籍，以虛線單獨列示而不計入馬會總會員人數內；遴選會員（上限200名）由全費會員中選出。'
            : 'Note: The Racing Club (~1,380–1,480 members) is a separate affiliate club plotted as a dashed line and not summed into Total Club Members; Voting Members (capped at 200) are elected from within Full Members.'
        }
      />

      {/* Governance & Membership Tiers */}
      <section
        className="rounded-xl border p-5"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4" style={{ color: 'var(--hkjc-green)' }} />
          <h3 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
            {lang === 'zh' ? '馬會非牟利管治架構與會籍層級' : 'Not-for-Profit Governance & Membership Tiers'}
          </h3>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {dataset.membershipTiers.map((tier) => (
            <div
              key={tier.tier_id}
              className="rounded-lg border p-3.5"
              style={{
                borderColor: tier.tier_id === 'voting' ? 'var(--hkjc-gold)' : 'var(--border-subtle)',
                backgroundColor: tier.tier_id === 'voting' ? 'var(--hkjc-gold-soft)' : 'var(--bg-surface-alt)',
              }}
            >
              <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                {lang === 'zh' ? tier.name_zh : tier.name_en}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {lang === 'zh' ? tier.governance_role_zh : tier.governance_role_en}
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {lang === 'zh' ? tier.access_zh : tier.access_en}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* FINANCIALS */}
      <SectionHeading
        eyebrow={text.tabs.membership}
        title={text.sectionFin}
        description={
          lang === 'zh'
            ? '年報「其他收入」項下獨立披露之會費及入會費收入（支援切換單位效益查看人均年度會費）'
            : 'Audited Membership Fees reported under Other Revenue (switch to Unit Economics to view annual revenue per member)'
        }
        icon={<Banknote className="h-3.5 w-3.5" />}
      />

      <ChartCard
        title={
          displayMode === 'unit'
            ? lang === 'zh'
              ? '會員單位效益：人均年度會費收入（港元）'
              : 'Membership Unit Economics: Annual Fee Revenue per Member (HK$)'
            : lang === 'zh'
              ? '會員會費及入會費收入（FY2019/20–FY2025/26）'
              : 'Membership Entrance & Subscription Fee Revenue (FY2019/20–FY2025/26)'
        }
        subtitle={
          lang === 'zh'
            ? '2024/25年報披露會費收入達13.38億港元（2023/24為12.73億港元），為馬會穩健非博彩收入來源'
            : 'Audited Membership fees reached HK$1,338M in FY24/25 (up from HK$1,273M in FY23/24), providing resilient non-gaming income'
        }
        chartId="membership_ops_fin"
        option={feesOption}
        height={320}
        exportFilename="hkjc_membership_fees"
        onExportCsv={() =>
          downloadCsv('hkjc_membership_fees', feeSlice, [
            { key: 'fy', header: 'Fiscal Year', getValue: (r) => r.fy },
            { key: 'membership_fees_hkdb', header: 'Membership Fees (HK$B)', getValue: (r) => r.membership_fees_hkdb },
            { key: 'fees_per_member_hkd', header: 'Avg Fee per Member (HK$)', getValue: (r) => r.fees_per_member_hkd },
            { key: 'fees_yoy_pct', header: 'Fees YoY (%)', getValue: (r) => r.fees_yoy_pct },
          ])
        }
      />
    </div>
  );
}
