import { useMemo } from 'react';
import type { EChartsOption } from 'echarts';
import { Banknote, HeartHandshake } from 'lucide-react';
import { useDashboard } from '../../context/DashboardContext';
import { t } from '../../i18n/translations';
import { baseChartGrid, buildMilestoneMarkLines, getChartPalette } from '../../utils/echartsTheme';
import { computeSeriesYoy, downloadCsv, fmtCurrencyB, fmtCurrencyM, fmtInt, formatSpanCagr } from '../../utils/formatters';
import { ChartCard } from '../charts/ChartCard';
import { KpiCard } from '../common/KpiCard';
import { SectionHeading } from '../common/SectionHeading';

export function CharityView() {
  const { dataset, startIdx, endIdx, displayMode, showMilestones, lang, theme } = useDashboard();
  if (!dataset) return null;

  const text = t(lang);
  const palette = getChartPalette(theme);
  const slice = dataset.charity.slice(startIdx, endIdx + 1);
  const latest = slice[slice.length - 1];
  const first = slice[0];
  const visibleFys = slice.map((r) => r.fy_short);

  const { markLine, markArea } = buildMilestoneMarkLines(
    dataset.milestones,
    visibleFys,
    showMilestones,
    lang,
    palette
  );

  const cumulativeCharity = slice.reduce((acc, r) => acc + r.charity_donations_hkdb, 0);
  const cumulativeCommunity = slice.reduce((acc, r) => acc + r.total_community_hkdb, 0);
  const charityCagrTag = formatSpanCagr(slice, (r) => r.charity_donations_hkdb, lang);
  const projectsYoy = computeSeriesYoy(dataset.charity, endIdx, (r) => r.projects_supported);
  const projectsCagrTag = formatSpanCagr(slice, (r) => r.projects_supported, lang);

  // Ops Chart 1: Projects Funded & Avg Grant per Project
  const projectsOption = useMemo<EChartsOption>(() => {
    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: palette.tooltipBg,
        borderColor: palette.tooltipBorder,
        textStyle: { color: palette.textPrimary, fontSize: 12 },
        formatter: (params: unknown) => {
          const arr = params as { dataIndex: number }[];
          const idx = arr[0]?.dataIndex;
          if (idx === undefined) return '';
          const row = slice[idx];
          const note = lang === 'zh' ? row.flagship_note_zh : row.flagship_note_en;
          return `<div style="font-weight:600">${row.fy}</div>
            <div>${lang === 'zh' ? '獲資助項目數目' : 'Funded Projects'}: <b>${row.projects_supported}</b></div>
            <div>${lang === 'zh' ? '平均每項目資助' : 'Avg Grant / Project'}: <b>${fmtCurrencyM(row.avg_grant_per_project_hkdm, lang, 1)}</b></div>
            <div>${lang === 'zh' ? '已審批總捐款' : 'Approved Donations'}: <b>${fmtCurrencyB(row.charity_donations_hkdb, lang, 2)}</b></div>
            ${note ? `<div style="margin-top:4px;color:${palette.gold};font-weight:600">★ ${note}</div>` : ''}`;
        },
      },
      legend: { top: 6, textStyle: { color: palette.textSecondary, fontSize: 11 } },
      grid: baseChartGrid(true),
      xAxis: {
        type: 'category',
        data: visibleFys,
        axisLine: { lineStyle: { color: palette.axisLine } },
        axisLabel: { color: palette.textSecondary, fontSize: 11 },
      },
      yAxis: [
        {
          type: 'value',
          name: lang === 'zh' ? '項目數目' : 'Projects',
          axisLabel: { color: palette.textSecondary },
          splitLine: { lineStyle: { color: palette.splitLine } },
        },
        {
          type: 'value',
          name: lang === 'zh' ? '項目均額 (HK$M)' : 'Avg Grant (HK$M)',
          axisLabel: { color: palette.textSecondary },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: lang === 'zh' ? '獲資助慈善及社區項目數' : 'Funded Charity & Community Projects',
          type: 'bar',
          barMaxWidth: 24,
          itemStyle: { color: palette.green, borderRadius: [3, 3, 0, 0] },
          data: slice.map((r) => r.projects_supported),
          markLine,
          markArea,
        },
        {
          name: lang === 'zh' ? '平均每項目捐款 (HK$M, 右軸)' : 'Avg Grant per Project (HK$M, RHS)',
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          itemStyle: { color: palette.gold },
          lineStyle: { width: 2.5 },
          data: slice.map((r) => r.avg_grant_per_project_hkdm),
        },
      ],
    };
  }, [lang, markArea, markLine, palette, slice, visibleFys]);

  // Ops Chart 2: Priority Philanthropic Focus Areas (inside % + outside short label)
  const pillarsOption = useMemo<EChartsOption>(() => {
    const pillars = dataset.charityPillars;
    const colors = [palette.green, palette.navy, palette.gold, palette.teal, palette.purple];
    const shortLabels: Record<string, { en: string; zh: string }> = {
      youth_poverty: { en: 'Youth', zh: '青年扶貧' },
      healthy_ageing: { en: 'Ageing', zh: '健康耆年' },
      arts_sports: { en: 'Culture', zh: '體藝文化' },
      talent_philanthropy: { en: 'Talent', zh: '人才慈善' },
      sustainability: { en: 'Sustain.', zh: '可持續' },
    };

    return {
      tooltip: {
        trigger: 'item',
        backgroundColor: palette.tooltipBg,
        borderColor: palette.tooltipBorder,
        textStyle: { color: palette.textPrimary, fontSize: 12 },
        formatter: (p: unknown) => {
          const item = p as { dataIndex: number };
          const pl = pillars[item.dataIndex];
          if (!pl) return '';
          return `<div style="font-weight:600">${lang === 'zh' ? pl.label_zh : pl.label_en} (${pl.share_pct}%)</div>
            <div style="font-size:11px;margin-top:3px;opacity:0.85">${lang === 'zh' ? pl.examples_zh : pl.examples_en}</div>`;
        },
      },
      legend: {
        type: 'scroll',
        bottom: 2,
        itemWidth: 10,
        itemHeight: 10,
        textStyle: { color: palette.textSecondary, fontSize: 11 },
      },
      series: [
        {
          type: 'pie',
          radius: ['35%', '57%'],
          center: ['50%', '42%'],
          itemStyle: { borderRadius: 5, borderColor: palette.canvasBg, borderWidth: 2 },
          label: {
            show: true,
            position: 'inside',
            color: '#ffffff',
            fontWeight: 600,
            fontSize: 10.5,
            formatter: '{d}%',
          },
          labelLine: { show: false },
          data: pillars.map((pl, idx) => ({
            name: lang === 'zh' ? pl.label_zh : pl.label_en,
            value: pl.share_pct,
            itemStyle: { color: colors[idx % colors.length] },
          })),
        },
        {
          type: 'pie',
          radius: ['35%', '57%'],
          center: ['50%', '42%'],
          silent: true,
          tooltip: { show: false },
          itemStyle: { color: 'transparent', borderWidth: 0 },
          label: {
            show: true,
            position: 'outside',
            color: palette.textPrimary,
            fontSize: 10.5,
            fontWeight: 500,
          },
          labelLine: {
            show: true,
            length: 8,
            length2: 6,
            lineStyle: { color: palette.axisLine },
          },
          labelLayout: { hideOverlap: true },
          data: pillars.map((pl) => {
            const abbr = shortLabels[pl.pillar_id];
            return {
              name: lang === 'zh' ? pl.label_zh : pl.label_en,
              value: pl.share_pct,
              label: {
                formatter: abbr ? (lang === 'zh' ? abbr.zh : abbr.en) : lang === 'zh' ? pl.label_zh : pl.label_en,
              },
            };
          }),
        },
      ],
    };
  }, [dataset.charityPillars, lang, palette]);

  // Fin Chart: Charities Trust Regular vs Special Approved Donations + Total Community Return
  const charityFinOption = useMemo<EChartsOption>(() => {
    if (displayMode === 'share') {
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
          data: visibleFys,
          axisLine: { lineStyle: { color: palette.axisLine } },
          axisLabel: { color: palette.textSecondary, fontSize: 11 },
        },
        yAxis: {
          type: 'value',
          name: '%',
          axisLabel: { color: palette.textSecondary, formatter: '{value}%' },
          splitLine: { lineStyle: { color: palette.splitLine } },
        },
        series: [
          {
            name: lang === 'zh' ? '慈善捐款佔總回饋社會百分比 (%)' : 'Charity Share of Total Community Return (%)',
            type: 'line',
            smooth: true,
            areaStyle: { color: theme === 'dark' ? 'rgba(212,176,100,0.2)' : 'rgba(184,145,70,0.14)' },
            itemStyle: { color: palette.gold },
            lineStyle: { width: 2.8 },
            data: slice.map((r) => r.charity_share_of_community_pct),
            markLine,
            markArea,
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
      legend: { top: 6, textStyle: { color: palette.textSecondary, fontSize: 11 } },
      grid: baseChartGrid(true),
      xAxis: {
        type: 'category',
        data: visibleFys,
        axisLine: { lineStyle: { color: palette.axisLine } },
        axisLabel: { color: palette.textSecondary, fontSize: 11 },
      },
      yAxis: [
        {
          type: 'value',
          name: lang === 'zh' ? '慈善捐款 (HK$B)' : 'Charity Donations (HK$B)',
          axisLabel: { color: palette.textSecondary },
          splitLine: { lineStyle: { color: palette.splitLine } },
        },
        {
          type: 'value',
          name: lang === 'zh' ? '總回饋社會 (HK$B)' : 'Total Community (HK$B)',
          axisLabel: { color: palette.textSecondary },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: lang === 'zh' ? '常規慈善撥款 (左軸)' : 'Regular Charities Grants (LHS)',
          type: 'bar',
          stack: 'ch',
          barMaxWidth: 24,
          itemStyle: { color: palette.green },
          data: slice.map((r) => r.regular_donations_hkdb),
          markLine,
          markArea,
        },
        {
          name: lang === 'zh' ? '旗艦及緊急特別捐款 (左軸)' : 'Flagship & Emergency Special Grants (LHS)',
          type: 'bar',
          stack: 'ch',
          barMaxWidth: 24,
          itemStyle: { color: palette.gold, borderRadius: [3, 3, 0, 0] },
          data: slice.map((r) => r.special_donations_hkdb),
        },
        {
          name: lang === 'zh' ? '回饋社會總額（含稅及獎券基金，右軸）' : 'Total Community Return (Incl. Tax & Lotteries, RHS)',
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          itemStyle: { color: palette.navy },
          lineStyle: { width: 2.8 },
          data: slice.map((r) => r.total_community_hkdb),
        },
      ],
    };
  }, [displayMode, lang, markArea, markLine, palette, slice, theme, visibleFys]);

  const flagshipHighlights = slice.filter((r) => r.flagship_note_en);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label={lang === 'zh' ? `已審批慈善捐款 (${latest.fy})` : `Approved Donations (${latest.fy})`}
          value={fmtCurrencyB(latest.charity_donations_hkdb, lang, 1)}
          yoyPct={latest.donations_yoy_pct}
          sublabel={
            lang === 'zh'
              ? `常規 ${fmtCurrencyB(latest.regular_donations_hkdb, lang, 1)} · 特別 ${fmtCurrencyB(latest.special_donations_hkdb, lang, 1)}`
              : `Regular ${fmtCurrencyB(latest.regular_donations_hkdb, lang, 1)} · Special ${fmtCurrencyB(latest.special_donations_hkdb, lang, 1)}`
          }
          secondaryTag={charityCagrTag}
          accent="gold"
        />
        <KpiCard
          label={lang === 'zh' ? `獲資助社區項目 (${latest.fy})` : `Projects Supported (${latest.fy})`}
          value={fmtInt(latest.projects_supported)}
          yoyPct={projectsYoy}
          sublabel={
            lang === 'zh'
              ? `項目平均資助 ${fmtCurrencyM(latest.avg_grant_per_project_hkdm, lang, 1)}`
              : `Avg ${fmtCurrencyM(latest.avg_grant_per_project_hkdm, lang, 1)} / project`
          }
          secondaryTag={projectsCagrTag}
          accent="green"
        />
        <KpiCard
          label={lang === 'zh' ? `選定年期累計慈善捐款` : `Cumulative Charity (${slice.length}Y)`}
          value={fmtCurrencyB(cumulativeCharity, lang, 1)}
          sublabel={`${first.fy} – ${latest.fy}`}
          accent="navy"
        />
        <KpiCard
          label={lang === 'zh' ? `選定年期累計回饋社會` : `Cumulative Community Return (${slice.length}Y)`}
          value={fmtCurrencyB(cumulativeCommunity, lang, 1)}
          sublabel={lang === 'zh' ? '博彩稅、利得稅、獎券基金及慈善捐款總和' : 'Combined Tax, Betting Duty, Lotteries Fund & Charities'}
          accent="teal"
        />
      </div>

      {/* OPERATIONS */}
      <SectionHeading
        eyebrow={text.tabs.charity}
        title={text.sectionOps}
        description={
          lang === 'zh'
            ? '香港賽馬會慈善信託基金年度資助項目規模、五大重點策略範疇及旗艦項目里程碑'
            : 'Annual funded community projects, five strategic philanthropic pillars, and flagship special allocations'
        }
        icon={<HeartHandshake className="h-3.5 w-3.5" />}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ChartCard
            title={lang === 'zh' ? '年度獲資助慈善項目數目及平均撥款規模' : 'Funded Charity Projects & Average Grant Size (25Y)'}
            subtitle={
              lang === 'zh'
                ? '獲資助項目由每年約110個增至約200個以上，並在2021/22第五波疫情期間達到292個高峰'
                : 'Annual funded initiatives expanded from ~112 to 200+, peaking at 292 projects during 5th-wave COVID relief (FY21/22)'
            }
            chartId="charity_ops_fin"
            option={projectsOption}
            height={340}
            exportFilename="hkjc_charity_projects"
            onExportCsv={() =>
              downloadCsv('hkjc_charity_projects', slice, [
                { key: 'fy', header: 'Fiscal Year', getValue: (r) => r.fy },
                { key: 'projects_supported', header: 'Projects Supported', getValue: (r) => r.projects_supported },
                { key: 'avg_grant_per_project_hkdm', header: 'Avg Grant per Project (HK$M)', getValue: (r) => r.avg_grant_per_project_hkdm },
                { key: 'flagship_note_en', header: 'Flagship Highlight', getValue: (r) => r.flagship_note_en },
              ])
            }
          />
        </div>

        <ChartCard
          title={lang === 'zh' ? '五大慈善重點策略範疇' : 'Strategic Philanthropic Focus Areas'}
          subtitle={lang === 'zh' ? '慈善信託基金長期資源配置結構' : 'Charities Trust priority funding focus'}
          chartId="charity_ops_fin"
          option={pillarsOption}
          height={340}
          exportFilename="hkjc_charity_pillars"
          onExportCsv={() =>
            downloadCsv('hkjc_charity_pillars', dataset.charityPillars, [
              { key: 'label_en', header: 'Pillar (EN)', getValue: (r) => r.label_en },
              { key: 'label_zh', header: 'Pillar (ZH)', getValue: (r) => r.label_zh },
              { key: 'share_pct', header: 'Share (%)', getValue: (r) => r.share_pct },
              { key: 'examples_en', header: 'Flagship Examples', getValue: (r) => r.examples_en },
            ])
          }
        />
      </div>

      {/* FINANCIALS */}
      <SectionHeading
        eyebrow={text.tabs.charity}
        title={text.sectionFin}
        description={
          lang === 'zh'
            ? '25年常規與特別慈善捐款規模（位列全球十大慈善捐助機構）及對整體回饋社會之貢獻比重'
            : '25-year regular vs. flagship special approved donations (ranking among the world’s top philanthropic donors) and total community return'
        }
        icon={<Banknote className="h-3.5 w-3.5" />}
      />

      <ChartCard
        title={lang === 'zh' ? '慈善信託基金已審批捐款（常規 vs. 旗艦特別撥款）及回饋社會總額' : 'Charities Trust Approved Donations (Regular vs. Special) & Community Return'}
        subtitle={
          lang === 'zh'
            ? '捐款額由2001/02之10.1億港元躍升逾8倍至近年86–102億港元高位'
            : 'Approved donations scaled over 8x from HK$1.01B in FY01/02 to HK$8.6B–HK$10.2B in FY23/24–FY25/26'
        }
        chartId="charity_ops_fin"
        option={charityFinOption}
        height={350}
        exportFilename="hkjc_charity_financials"
        onExportCsv={() =>
          downloadCsv('hkjc_charity_financials', slice, [
            { key: 'fy', header: 'Fiscal Year', getValue: (r) => r.fy },
            { key: 'regular_donations_hkdb', header: 'Regular Donations (HK$B)', getValue: (r) => r.regular_donations_hkdb },
            { key: 'special_donations_hkdb', header: 'Special/Flagship Donations (HK$B)', getValue: (r) => r.special_donations_hkdb },
            { key: 'charity_donations_hkdb', header: 'Total Approved Donations (HK$B)', getValue: (r) => r.charity_donations_hkdb },
            { key: 'total_community_hkdb', header: 'Total Community Return (HK$B)', getValue: (r) => r.total_community_hkdb },
            { key: 'charity_share_of_community_pct', header: 'Charity Share of Community (%)', getValue: (r) => r.charity_share_of_community_pct },
          ])
        }
      />

      {/* Landmark Flagship Grants */}
      {flagshipHighlights.length > 0 && (
        <section
          className="rounded-xl border p-5"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
            {lang === 'zh' ? '選定年期內旗艦慈善撥款及抗疫支援記錄' : 'Landmark Flagship & Emergency Grants in Selected Period'}
          </h3>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {flagshipHighlights.map((r) => (
              <div
                key={r.fy}
                className="rounded-lg border p-3.5"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface-alt)',
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold tabular-nums" style={{ color: 'var(--hkjc-green)' }}>
                    {r.fy}
                  </span>
                  <span className="text-xs font-bold tabular-nums" style={{ color: 'var(--hkjc-gold)' }}>
                    {fmtCurrencyB(r.charity_donations_hkdb, lang, 2)}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {lang === 'zh' ? r.flagship_note_zh : r.flagship_note_en}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
