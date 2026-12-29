import { useMemo } from 'react';
import type { EChartsOption } from 'echarts';
import { Banknote, CircleDot } from 'lucide-react';
import { useDashboard } from '../../context/DashboardContext';
import { t } from '../../i18n/translations';
import { baseChartGrid, buildMilestoneMarkLines, getChartPalette } from '../../utils/echartsTheme';
import { computeSeriesYoy, downloadCsv, fmtCurrencyB, fmtCurrencyM, fmtInt, formatSpanCagr } from '../../utils/formatters';
import { ChartCard } from '../charts/ChartCard';
import { KpiCard } from '../common/KpiCard';
import { SectionHeading } from '../common/SectionHeading';

export function FootballView() {
  const { dataset, startIdx, endIdx, displayMode, showMilestones, lang, theme } = useDashboard();
  if (!dataset) return null;

  const text = t(lang);
  const palette = getChartPalette(theme);
  const slice = dataset.football.slice(startIdx, endIdx + 1);
  const latest = slice[slice.length - 1];
  const fbCagrTag = formatSpanCagr(slice, (r) => r.football_turnover_hkdb, lang);
  const matchesCagrTag = formatSpanCagr(slice, (r) => r.matches_offered, lang);
  const dutyYoy = computeSeriesYoy(dataset.football, endIdx, (r) => r.total_football_duty_hkdb);
  const dutyCagrTag = formatSpanCagr(slice, (r) => r.total_football_duty_hkdb, lang);

  const visibleFys = slice.map((r) => r.fy_short);
  const { markLine, markArea } = buildMilestoneMarkLines(
    dataset.milestones,
    visibleFys,
    showMilestones,
    lang,
    palette
  );

  // Ops Chart 1: Football Matches Offered + Major Tournament Cycles
  const matchesOption = useMemo<EChartsOption>(() => {
    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: palette.tooltipBg,
        borderColor: palette.tooltipBorder,
        textStyle: { color: palette.textPrimary, fontSize: 12 },
        formatter: (params: unknown) => {
          const arr = params as { dataIndex: number; value: number | null }[];
          const idx = arr[0]?.dataIndex;
          if (idx === undefined) return '';
          const row = slice[idx];
          const tourney = lang === 'zh' ? row.major_tournament_zh : row.major_tournament_en;
          return `<div style="font-weight:600">${row.fy}</div>
            <div>${lang === 'zh' ? '開售球賽場數' : 'Matches Offered'}: <b>${row.matches_offered !== null ? fmtInt(row.matches_offered) : '—'}</b></div>
            <div>${lang === 'zh' ? '場均投注額' : 'Turnover / Match'}: <b>${fmtCurrencyM(row.turnover_per_match_hkdm, lang, 2)}</b></div>
            ${tourney ? `<div style="margin-top:4px;color:${palette.gold};font-weight:600">★ ${tourney}</div>` : ''}`;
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
          name: lang === 'zh' ? '開售場數' : 'Matches Offered',
          axisLabel: { color: palette.textSecondary },
          splitLine: { lineStyle: { color: palette.splitLine } },
        },
        {
          type: 'value',
          name: lang === 'zh' ? '場均投注 (HK$M)' : 'HK$M / Match',
          axisLabel: { color: palette.textSecondary },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: lang === 'zh' ? '全年開售球賽場數' : 'Annual Matches Offered',
          type: 'bar',
          barMaxWidth: 24,
          itemStyle: {
            color: (p: unknown) => {
              const idx = (p as { dataIndex: number }).dataIndex;
              return slice[idx]?.major_tournament_en ? palette.gold : palette.navy;
            },
            borderRadius: [3, 3, 0, 0],
          },
          data: slice.map((r) => r.matches_offered),
          markLine,
          markArea,
        },
        {
          name: lang === 'zh' ? '場均投注額 (HK$M, 右軸)' : 'Turnover per Match (HK$M, RHS)',
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          itemStyle: { color: palette.green },
          lineStyle: { width: 2.5 },
          data: slice.map((r) => r.turnover_per_match_hkdm),
        },
      ],
    };
  }, [lang, markArea, markLine, palette, slice, visibleFys]);

  // Ops Chart 2: Football Match Categories Donut (inside % + outside short label)
  const categoriesOption = useMemo<EChartsOption>(() => {
    const cats = dataset.footballCategories;
    const colors = [palette.navy, palette.green, palette.gold, palette.teal, palette.purple, palette.crimson];
    const shortLabels: Record<string, { en: string; zh: string }> = {
      europe_top5: { en: 'Top 5 Eur', zh: '歐洲五大' },
      europe_other_cups: { en: 'Other Eur', zh: '其他歐洲' },
      uefa_club: { en: 'UEFA/Cont', zh: '洲際盃賽' },
      asia_pacific: { en: 'Asia-Pac', zh: '亞太聯賽' },
      americas_global: { en: 'Americas', zh: '美洲聯賽' },
      international: { en: 'Intl', zh: '國際賽' },
    };
    const pieData = cats.map((c, i) => ({
      name: lang === 'zh' ? c.label_zh : c.label_en,
      value: c.approx_matches_fy25_26,
      itemStyle: { color: colors[i % colors.length] },
    }));
    const outerLabelData = cats.map((c) => {
      const abbr = shortLabels[c.category_id];
      return {
        name: lang === 'zh' ? c.label_zh : c.label_en,
        value: c.approx_matches_fy25_26,
        label: {
          formatter: abbr ? (lang === 'zh' ? abbr.zh : abbr.en) : lang === 'zh' ? c.label_zh : c.label_en,
        },
      };
    });

    return {
      tooltip: {
        trigger: 'item',
        backgroundColor: palette.tooltipBg,
        borderColor: palette.tooltipBorder,
        textStyle: { color: palette.textPrimary, fontSize: 12 },
        formatter: (p: unknown) => {
          const item = p as { dataIndex: number };
          const c = cats[item.dataIndex];
          if (!c) return '';
          return `<div style="font-weight:600">${lang === 'zh' ? c.label_zh : c.label_en}</div>
            <div>${fmtInt(c.approx_matches_fy25_26)} ${lang === 'zh' ? '場' : 'matches'} (${c.share_pct}%)</div>
            <div style="font-size:11px;opacity:0.8;margin-top:3px">${lang === 'zh' ? c.examples_zh : c.examples_en}</div>`;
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
          data: pieData,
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
          data: outerLabelData,
        },
      ],
    };
  }, [dataset.footballCategories, lang, palette]);

  // Fin Chart: Football Turnover, Regular Duty & SFBD
  const footballFinOption = useMemo<EChartsOption>(() => {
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
          max: 70,
          name: '%',
          axisLabel: { color: palette.textSecondary, formatter: '{value}%' },
          splitLine: { lineStyle: { color: palette.splitLine } },
        },
        series: [
          {
            name: lang === 'zh' ? '足球佔總投注額百分比 (%)' : 'Football Share of Total Turnover (%)',
            type: 'line',
            smooth: true,
            areaStyle: { color: theme === 'dark' ? 'rgba(92,150,230,0.2)' : 'rgba(0,47,108,0.12)' },
            itemStyle: { color: palette.navy },
            lineStyle: { width: 2.8 },
            data: slice.map((r) => r.share_of_total_turnover_pct),
            markLine,
            markArea,
          },
        ],
      };
    }

    if (displayMode === 'yoy') {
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
          name: 'YoY %',
          axisLabel: { color: palette.textSecondary, formatter: '{value}%' },
          splitLine: { lineStyle: { color: palette.splitLine } },
        },
        series: [
          {
            name: lang === 'zh' ? '足球投注額按年%' : 'Football Turnover YoY%',
            type: 'bar',
            itemStyle: { color: palette.navy, borderRadius: [3, 3, 0, 0] },
            data: slice.map((r) => r.turnover_yoy_pct),
            markLine,
            markArea,
          },
          {
            name: lang === 'zh' ? '開售球賽場數按年%' : 'Matches Offered YoY%',
            type: 'line',
            smooth: true,
            itemStyle: { color: palette.gold },
            lineStyle: { width: 2 },
            data: slice.map((r) => r.matches_yoy_pct),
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
          name: lang === 'zh' ? '投注總額 (HK$B)' : 'Turnover (HK$B)',
          axisLabel: { color: palette.textSecondary },
          splitLine: { lineStyle: { color: palette.splitLine } },
        },
        {
          type: 'value',
          name: lang === 'zh' ? '足球博彩稅 (HK$B)' : 'Football Duty (HK$B)',
          axisLabel: { color: palette.textSecondary },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: lang === 'zh' ? '足球投注總額 (左軸)' : 'Football Turnover (LHS)',
          type: 'line',
          smooth: true,
          areaStyle: { color: theme === 'dark' ? 'rgba(92,150,230,0.18)' : 'rgba(0,47,108,0.10)' },
          itemStyle: { color: palette.navy },
          lineStyle: { width: 3 },
          data: slice.map((r) => r.football_turnover_hkdb),
          markLine,
          markArea,
        },
        {
          name: lang === 'zh' ? '常規足球博彩稅 (右軸)' : 'Regular Football Duty (RHS)',
          type: 'bar',
          stack: 'fduty',
          yAxisIndex: 1,
          barMaxWidth: 20,
          itemStyle: { color: palette.green },
          data: slice.map((r) => r.football_duty_hkdb),
        },
        {
          name: lang === 'zh' ? '額外足球博彩稅 SFBD (右軸)' : 'Special Football Duty (RHS)',
          type: 'bar',
          stack: 'fduty',
          yAxisIndex: 1,
          barMaxWidth: 20,
          itemStyle: { color: palette.crimson, borderRadius: [3, 3, 0, 0] },
          data: slice.map((r) => r.special_football_duty_hkdb),
        },
      ],
    };
  }, [displayMode, lang, markArea, markLine, palette, slice, theme, visibleFys]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label={lang === 'zh' ? `足球投注總額 (${latest.fy})` : `Football Turnover (${latest.fy})`}
          value={fmtCurrencyB(latest.football_turnover_hkdb, lang, 1)}
          yoyPct={latest.turnover_yoy_pct}
          sublabel={
            latest.share_of_total_turnover_pct !== null
              ? lang === 'zh'
                ? `佔馬會總投注額 ${latest.share_of_total_turnover_pct}% · 場均 ${fmtCurrencyM(latest.turnover_per_match_hkdm, lang, 2)}`
                : `${latest.share_of_total_turnover_pct}% of Total HKJC Turnover · ${fmtCurrencyM(latest.turnover_per_match_hkdm, lang, 2)}/match`
              : lang === 'zh'
                ? '於FY2003/04正式推出'
                : 'Launched in FY2003/04'
          }
          secondaryTag={fbCagrTag}
          accent="navy"
        />
        <KpiCard
          label={lang === 'zh' ? `全年開售球賽場數 (${latest.fy})` : `Matches Offered (${latest.fy})`}
          value={latest.matches_offered !== null ? fmtInt(latest.matches_offered) : '—'}
          yoyPct={latest.matches_yoy_pct}
          sublabel={
            lang === 'zh'
              ? `場均投注 ${fmtCurrencyM(latest.turnover_per_match_hkdm, lang, 2)}`
              : `Avg ${fmtCurrencyM(latest.turnover_per_match_hkdm, lang, 2)} / match`
          }
          secondaryTag={matchesCagrTag}
          accent="green"
        />
        <KpiCard
          label={lang === 'zh' ? `足球博彩稅總額 (${latest.fy})` : `Total Football Duty (${latest.fy})`}
          value={fmtCurrencyB(latest.total_football_duty_hkdb, lang, 1)}
          yoyPct={dutyYoy}
          sublabel={
            latest.special_football_duty_hkdb
              ? lang === 'zh'
                ? `常規 ${fmtCurrencyB(latest.football_duty_hkdb, lang, 1)} + 額外稅 ${fmtCurrencyB(latest.special_football_duty_hkdb, lang, 1)}`
                : `Regular ${fmtCurrencyB(latest.football_duty_hkdb, lang, 1)} + SFBD ${fmtCurrencyB(latest.special_football_duty_hkdb, lang, 1)}`
              : lang === 'zh'
                ? '淨投注金收入徵稅50%'
                : '50% statutory duty on net stake receipts'
          }
          secondaryTag={dutyCagrTag}
          accent="gold"
        />
        <KpiCard
          label={lang === 'zh' ? '主要賽事類別' : 'Authorized Competition Scope'}
          value={`${dataset.footballCategories.length} ${lang === 'zh' ? '大類別' : 'Categories'}`}
          sublabel={
            lang === 'zh'
              ? '涵蓋歐洲五大聯賽、歐聯、亞太、美洲及國際大賽'
              : 'Europe Top 5, UEFA Cups, Asia-Pacific, Americas & FIFA/National'
          }
          accent="teal"
        />
      </div>

      {/* OPERATIONS */}
      <SectionHeading
        eyebrow={text.tabs.football}
        title={text.sectionOps}
        description={
          lang === 'zh'
            ? '自2003/04年度規範足球博彩推出以來之開售場數增長、大賽週期效應（金色柱）及球賽類別結構'
            : 'Fixture volume expansion since August 2003 authorization, World Cup/Euro cycle spikes (gold bars), and competition mix'
        }
        icon={<CircleDot className="h-3.5 w-3.5" />}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ChartCard
            title={lang === 'zh' ? '開售球賽場數與場均投注額（金色標示大賽年度）' : 'Matches Offered & Turnover per Match (Gold = Major Tournament Year)'}
            subtitle={
              lang === 'zh'
                ? '全年開售場數由首年約1,650場擴展至逾12,200場；2019/20疫情期間因全球逾3,200場球賽取消而回落'
                : 'Expanded from ~1,650 matches at launch to 12,200+ fixtures; FY19/20 dip reflects 3,200+ global COVID cancellations'
            }
            chartId="football_ops_fin"
            option={matchesOption}
            height={350}
            exportFilename="hkjc_football_matches"
            onExportCsv={() =>
              downloadCsv('hkjc_football_matches', slice, [
                { key: 'fy', header: 'Fiscal Year', getValue: (r) => r.fy },
                { key: 'matches_offered', header: 'Matches Offered', getValue: (r) => r.matches_offered },
                { key: 'turnover_per_match_hkdm', header: 'Turnover per Match (HK$M)', getValue: (r) => r.turnover_per_match_hkdm },
                { key: 'major_tournament_en', header: 'Major Tournament', getValue: (r) => r.major_tournament_en },
              ])
            }
          />
        </div>

        <ChartCard
          title={lang === 'zh' ? '足球開售賽事類別分佈' : 'Football Match Categories Mix'}
          subtitle={
            lang === 'zh'
              ? '2025/26年度約12,200場開售球賽之賽事版圖'
              : 'Competition category structure across ~12,200 authorized FY25/26 fixtures'
          }
          chartId="football_categories"
          option={categoriesOption}
          height={350}
          exportFilename="hkjc_football_categories"
          onExportCsv={() =>
            downloadCsv('hkjc_football_categories', dataset.footballCategories, [
              { key: 'label_en', header: 'Category (EN)', getValue: (r) => r.label_en },
              { key: 'label_zh', header: 'Category (ZH)', getValue: (r) => r.label_zh },
              { key: 'approx_matches_fy25_26', header: 'Approx Matches FY25/26', getValue: (r) => r.approx_matches_fy25_26 },
              { key: 'share_pct', header: 'Share (%)', getValue: (r) => r.share_pct },
              { key: 'examples_en', header: 'Examples', getValue: (r) => r.examples_en },
            ])
          }
        />
      </div>

      {/* FINANCIALS */}
      <SectionHeading
        eyebrow={text.tabs.football}
        title={text.sectionFin}
        description={
          lang === 'zh'
            ? '足球博彩投注額、50%淨投注金常規博彩稅及2023/24起為期五年之每年24億額外足球博彩稅（SFBD）'
            : 'Football turnover trajectory, 50% regular net-margin duty, and the 5-year HK$2.4B/yr Special Football Betting Duty (FY23/24+)'
        }
        icon={<Banknote className="h-3.5 w-3.5" />}
      />

      <ChartCard
        title={lang === 'zh' ? '足球博彩投注總額與博彩稅貢獻（FY2003/04–FY2025/26）' : 'Football Gross Turnover & Betting Duty Contribution'}
        subtitle={
          lang === 'zh'
            ? '投注額由2003/04首年161億港元攀升逾11倍至2025/26之1,790億港元'
            : 'Turnover grew over 11x from HK$16.1B in FY03/04 to a record HK$179.0B in FY25/26'
        }
        chartId="football_ops_fin"
        option={footballFinOption}
        height={360}
        exportFilename="hkjc_football_financials"
        onExportCsv={() =>
          downloadCsv('hkjc_football_financials', slice, [
            { key: 'fy', header: 'Fiscal Year', getValue: (r) => r.fy },
            { key: 'football_turnover_hkdb', header: 'Football Turnover (HK$B)', getValue: (r) => r.football_turnover_hkdb },
            { key: 'share_of_total_turnover_pct', header: 'Share of Total Turnover (%)', getValue: (r) => r.share_of_total_turnover_pct },
            { key: 'football_duty_hkdb', header: 'Regular Football Duty (HK$B)', getValue: (r) => r.football_duty_hkdb },
            { key: 'special_football_duty_hkdb', header: 'Special Football Duty (HK$B)', getValue: (r) => r.special_football_duty_hkdb },
            { key: 'total_football_duty_hkdb', header: 'Total Football Duty (HK$B)', getValue: (r) => r.total_football_duty_hkdb },
          ])
        }
      />
    </div>
  );
}
