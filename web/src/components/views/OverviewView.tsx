import { useMemo, useState } from 'react';
import type { EChartsOption, LineSeriesOption } from 'echarts';
import { ArrowRight, Layers, TrendingUp } from 'lucide-react';
import { useDashboard } from '../../context/DashboardContext';
import { t } from '../../i18n/translations';
import type { BusinessTabId } from '../../types/dataset';
import { baseChartGrid, buildMilestoneMarkLines, getChartPalette } from '../../utils/echartsTheme';
import { computeSeriesYoy, downloadCsv, fmtCurrencyB, fmtInt, fmtMillions, fmtPct, formatSpanCagr } from '../../utils/formatters';
import { ChartCard } from '../charts/ChartCard';
import { KpiCard } from '../common/KpiCard';
import { SectionHeading } from '../common/SectionHeading';

export function OverviewView() {
  const {
    dataset,
    startIdx,
    endIdx,
    displayMode,
    showMilestones,
    lang,
    theme,
    setActiveTab,
    waterfallFy,
    setWaterfallFy,
  } = useDashboard();

  if (!dataset) return null;

  const text = t(lang);
  const palette = getChartPalette(theme);
  const [trendScale, setTrendScale] = useState<'dual' | 'log' | 'indexed'>('dual');
  const slice = dataset.financials.slice(startIdx, endIdx + 1);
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

  // Eligible fiscal years for full IFRS waterfall (FY2019/20–FY2025/26)
  const waterfallCandidates = dataset.financials.filter((f) => f.total_revenue_hkdb !== null);
  const activeWfRow =
    waterfallCandidates.find((f) => f.fy === waterfallFy) ??
    waterfallCandidates[waterfallCandidates.length - 1];
  const activeWfIdx = dataset.financials.findIndex((f) => f.fy === activeWfRow.fy);
  const activeWfEbitdaYoy = computeSeriesYoy(dataset.financials, activeWfIdx, (r) => r.ebitda_hkdb);
  const revSliceForCagr = slice.some((r) => r.total_revenue_hkdb !== null) ? slice : waterfallCandidates;
  const turnoverCagrTag = formatSpanCagr(slice, (r) => r.total_turnover_hkdb, lang);
  const revenueCagrTag = formatSpanCagr(revSliceForCagr, (r) => r.total_revenue_hkdb, lang);
  const ebitdaCagrTag = formatSpanCagr(revSliceForCagr, (r) => r.ebitda_hkdb, lang);
  const communityCagrTag = formatSpanCagr(slice, (r) => r.total_community_hkdb, lang);

  // Chart 1: HKJC Value-Distribution Waterfall
  const waterfallOption = useMemo<EChartsOption>(() => {
    const wf = activeWfRow;
    const total = wf.total_turnover_hkdb;
    const payouts = wf.payouts_dividends_hkdb ?? 0;
    const wagRev = wf.wagering_revenue_hkdb ?? 0;
    const nonGaming = wf.non_gaming_revenue_hkdb ?? 0;
    const totRev = wf.total_revenue_hkdb ?? 0;
    const opCost = wf.operating_costs_hkdb ?? 0;
    const ebitda = wf.ebitda_hkdb ?? 0;
    const dutyLot = Number((wf.betting_duty_tax_hkdb + wf.lotteries_fund_hkdb).toFixed(2));
    const charity = wf.charity_donations_hkdb;

    const labels =
      lang === 'zh'
        ? [
            '投注及獎券總額',
            '派彩及獎金',
            '博彩及獎券收入',
            '非博彩收入',
            '總收入',
            '營運成本',
            '營運盈餘\n(EBITDA)',
            '博彩稅及獎券基金',
            '慈善信託基金捐款*',
          ]
        : [
            'Gross\nTurnover',
            'Winning\nPayouts',
            'Wagering\nRevenue',
            'Non-Gaming\nRevenue',
            'Total Club\nRevenue',
            'Operating\nCosts',
            'Operating\nEBITDA',
            'Tax, Duty &\nLotteries Fund',
            'Charities Trust\nDonations*',
          ];

    const helpers = [0, wagRev, 0, wagRev, 0, ebitda, 0, Math.max(0, Number((ebitda - dutyLot).toFixed(2))), 0];
    const barValues = [
      { value: total, itemStyle: { color: palette.navy } },
      { value: payouts, itemStyle: { color: palette.slate } },
      { value: wagRev, itemStyle: { color: palette.green } },
      { value: nonGaming, itemStyle: { color: palette.teal } },
      { value: totRev, itemStyle: { color: palette.green } },
      { value: opCost, itemStyle: { color: palette.crimson } },
      { value: ebitda, itemStyle: { color: palette.navy } },
      { value: dutyLot, itemStyle: { color: palette.amber } },
      { value: charity, itemStyle: { color: palette.gold } },
    ];

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: palette.tooltipBg,
        borderColor: palette.tooltipBorder,
        textStyle: { color: palette.textPrimary, fontSize: 12 },
        formatter: (params: unknown) => {
          const arr = params as { name: string; value: number; seriesIndex: number }[];
          const bar = arr.find((p) => p.seriesIndex === 1);
          if (!bar) return '';
          const pctOfTurnover = ((bar.value / total) * 100).toFixed(1);
          return `<div style="font-weight:600;margin-bottom:4px">${bar.name.replace(/\n/g, ' ')} (${wf.fy})</div>
            <div>${fmtCurrencyB(bar.value, lang, 2)} <span style="opacity:0.75">(${pctOfTurnover}% ${lang === 'zh' ? '佔總投注額' : 'of Turnover'})</span></div>`;
        },
      },
      grid: { top: 30, right: 20, bottom: 48, left: 56, containLabel: true },
      xAxis: {
        type: 'category',
        data: labels,
        axisLine: { lineStyle: { color: palette.axisLine } },
        axisLabel: { color: palette.textSecondary, fontSize: 11, interval: 0 },
      },
      yAxis: {
        type: 'value',
        name: lang === 'zh' ? '十億港元 (HK$B)' : 'HK$ Billions',
        nameTextStyle: { color: palette.textSecondary, fontSize: 11 },
        axisLabel: { color: palette.textSecondary, fontSize: 11 },
        splitLine: { lineStyle: { color: palette.splitLine } },
      },
      series: [
        {
          name: 'Base',
          type: 'bar',
          stack: 'wf',
          silent: true,
          itemStyle: { color: 'transparent' },
          emphasis: { itemStyle: { color: 'transparent' } },
          data: helpers,
        },
        {
          name: 'Value',
          type: 'bar',
          stack: 'wf',
          barMaxWidth: 42,
          label: {
            show: true,
            position: 'top',
            color: palette.textPrimary,
            fontSize: 11,
            fontWeight: 600,
            formatter: (p: unknown) => {
              const val = (p as { value: number }).value;
              return `${val.toFixed(1)}`;
            },
          },
          data: barValues,
        },
      ],
    };
  }, [activeWfRow, lang, palette]);

  // Chart 1B: All 9 Financial Components Multi-Year Trend
  const indexedAnchorRow = useMemo(() => {
    return slice.find((r) => r.total_revenue_hkdb !== null) ?? slice[0];
  }, [slice]);

  const financialComponentsOption = useMemo<EChartsOption>(() => {
    const isShare = displayMode === 'share';
    const isYoy = displayMode === 'yoy';
    const effectiveScale: 'dual' | 'log' | 'indexed' | 'pct' | 'yoy' = isShare
      ? 'pct'
      : isYoy
        ? 'yoy'
        : trendScale;

    type ComponentDef = {
      key: string;
      nameEn: string;
      nameZh: string;
      color: string;
      axis: 0 | 1;
      lineType?: 'solid' | 'dashed' | 'dotted';
      width?: number;
      getVal: (r: (typeof slice)[number]) => number | null;
    };

    const defs: ComponentDef[] = [
      {
        key: 'gross_turnover',
        nameEn: 'Gross Turnover (LHS)',
        nameZh: '投注及獎券總額 (左軸)',
        color: palette.navy,
        axis: 0,
        lineType: 'solid',
        width: 2.8,
        getVal: (r) => r.total_turnover_hkdb,
      },
      {
        key: 'winning_payouts',
        nameEn: 'Winning Payouts (LHS)',
        nameZh: '派彩及獎金 (左軸)',
        color: palette.slate,
        axis: 0,
        lineType: 'dashed',
        width: 2.2,
        getVal: (r) => r.payouts_dividends_hkdb,
      },
      {
        key: 'total_revenue',
        nameEn: 'Total Club Revenue',
        nameZh: '總收入',
        color: palette.green,
        axis: 1,
        lineType: 'solid',
        width: 2.8,
        getVal: (r) => r.total_revenue_hkdb,
      },
      {
        key: 'wagering_revenue',
        nameEn: 'Wagering Revenue',
        nameZh: '博彩及獎券收入',
        color: palette.teal,
        axis: 1,
        lineType: 'dashed',
        width: 2.2,
        getVal: (r) => r.wagering_revenue_hkdb,
      },
      {
        key: 'ebitda',
        nameEn: 'Operating EBITDA',
        nameZh: '營運盈餘 (EBITDA)',
        color: palette.purple,
        axis: 1,
        lineType: 'solid',
        width: 2.4,
        getVal: (r) => r.ebitda_hkdb,
      },
      {
        key: 'tax_duty_lotteries',
        nameEn: 'Tax, Duty & Lotteries Fund',
        nameZh: '博彩稅及獎券基金',
        color: palette.amber,
        axis: 1,
        lineType: 'solid',
        width: 2.2,
        getVal: (r) => Number((r.betting_duty_tax_hkdb + r.lotteries_fund_hkdb).toFixed(2)),
      },
      {
        key: 'operating_costs',
        nameEn: 'Operating Costs',
        nameZh: '營運成本',
        color: palette.crimson,
        axis: 1,
        lineType: 'dashed',
        width: 2,
        getVal: (r) => r.operating_costs_hkdb,
      },
      {
        key: 'charity_donations',
        nameEn: 'Charities Trust Donations',
        nameZh: '慈善信託基金捐款',
        color: palette.gold,
        axis: 1,
        lineType: 'solid',
        width: 2.2,
        getVal: (r) => r.charity_donations_hkdb,
      },
      {
        key: 'non_gaming_revenue',
        nameEn: 'Non-Gaming Revenue',
        nameZh: '非博彩收入',
        color: '#0284c7',
        axis: 1,
        lineType: 'dotted',
        width: 2.2,
        getVal: (r) => r.non_gaming_revenue_hkdb,
      },
    ];

    const series: LineSeriesOption[] = defs.map((def, defIdx) => {
      const displayName =
        effectiveScale === 'dual'
          ? lang === 'zh'
            ? def.nameZh
            : def.nameEn
          : (lang === 'zh' ? def.nameZh : def.nameEn).replace(/\s*\((LHS|左軸)\)/g, '');

      const anchorVal =
        def.getVal(indexedAnchorRow) ??
        slice.map((r) => def.getVal(r)).find((v): v is number => v !== null && v > 0) ??
        null;

      const data = slice.map((row, idx) => {
        const val = def.getVal(row);
        if (val === null) return null;
        if (effectiveScale === 'pct') {
          if (!row.total_turnover_hkdb) return null;
          return Number(((val / row.total_turnover_hkdb) * 100).toFixed(2));
        }
        if (effectiveScale === 'yoy') {
          const prevRow =
            idx > 0
              ? slice[idx - 1]
              : startIdx > 0
                ? dataset.financials[startIdx - 1]
                : null;
          const prevVal = prevRow ? def.getVal(prevRow) : null;
          if (prevVal === null || prevVal === 0) return null;
          return Number((((val - prevVal) / prevVal) * 100).toFixed(2));
        }
        if (effectiveScale === 'indexed') {
          if (anchorVal === null || anchorVal === 0) return null;
          return Number(((val / anchorVal) * 100).toFixed(1));
        }
        return val;
      });

      const baseMarkLine =
        effectiveScale === 'indexed' && defIdx === 0
          ? {
              symbol: ['none', 'none'] as [string, string],
              silent: true,
              lineStyle: { type: 'dotted' as const, color: palette.slate, width: 1.4 },
              data: [
                {
                  yAxis: 100,
                  label: {
                    show: true,
                    position: 'insideStartTop' as const,
                    formatter: `${indexedAnchorRow.fy_short} = 100`,
                    fontSize: 10,
                    color: palette.textSecondary,
                  },
                },
                ...(markLine?.data ?? []),
              ],
            }
          : defIdx === 0
            ? markLine
            : undefined;

      return {
        name: displayName,
        type: 'line',
        yAxisIndex: effectiveScale === 'dual' ? def.axis : 0,
        smooth: true,
        connectNulls: false,
        symbolSize: 5,
        itemStyle: { color: def.color },
        lineStyle: { width: def.width ?? 2.2, type: def.lineType ?? 'solid' },
        data,
        ...(baseMarkLine ? { markLine: baseMarkLine } : {}),
        ...(defIdx === 0 && markArea ? { markArea } : {}),
      };
    });

    const yAxis: EChartsOption['yAxis'] =
      effectiveScale === 'dual'
        ? [
            {
              type: 'value',
              name: lang === 'zh' ? '總額／派彩 (HK$B)' : 'Gross / Payouts (HK$B)',
              nameTextStyle: { color: palette.textSecondary, fontSize: 11 },
              axisLabel: { color: palette.textSecondary, fontSize: 11 },
              splitLine: { lineStyle: { color: palette.splitLine } },
            },
            {
              type: 'value',
              name: lang === 'zh' ? '收入／成本／貢獻 (HK$B)' : 'P&L & Community (HK$B)',
              nameTextStyle: { color: palette.textSecondary, fontSize: 11 },
              axisLabel: { color: palette.textSecondary, fontSize: 11 },
              splitLine: { show: false },
            },
          ]
        : effectiveScale === 'log'
          ? {
              type: 'log',
              logBase: 10,
              name: lang === 'zh' ? '對數尺度 (HK$B)' : 'Log Scale (HK$B)',
              nameTextStyle: { color: palette.textSecondary, fontSize: 11 },
              axisLabel: { color: palette.textSecondary, fontSize: 11 },
              splitLine: { lineStyle: { color: palette.splitLine } },
            }
          : {
              type: 'value',
              name:
                effectiveScale === 'pct'
                  ? lang === 'zh'
                    ? '佔總投注額 (%)'
                    : '% of Gross Turnover'
                  : effectiveScale === 'yoy'
                    ? lang === 'zh'
                      ? '按年變動 (%)'
                      : 'YoY %'
                    : lang === 'zh'
                      ? `指數 (${indexedAnchorRow.fy_short}=100)`
                      : `Index (${indexedAnchorRow.fy_short}=100)`,
              nameTextStyle: { color: palette.textSecondary, fontSize: 11 },
              axisLabel: {
                color: palette.textSecondary,
                fontSize: 11,
                formatter: effectiveScale === 'pct' || effectiveScale === 'yoy' ? '{value}%' : '{value}',
              },
              splitLine: { lineStyle: { color: palette.splitLine } },
            };

    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: palette.tooltipBg,
        borderColor: palette.tooltipBorder,
        textStyle: { color: palette.textPrimary, fontSize: 12 },
        formatter: (params: unknown) => {
          const items = (params as { seriesName: string; value: number | null; color: string; axisValue: string }[]) ?? [];
          if (!items.length) return '';
          const fyLabel = items[0].axisValue;
          const rowsHtml = items
            .filter((it) => it.value !== null && it.value !== undefined)
            .map((it) => {
              const formatted =
                effectiveScale === 'pct'
                  ? `${Number(it.value).toFixed(1)}%`
                  : effectiveScale === 'yoy'
                    ? `${Number(it.value) > 0 ? '+' : ''}${Number(it.value).toFixed(1)}%`
                    : effectiveScale === 'indexed'
                      ? `${Number(it.value).toFixed(1)}`
                      : fmtCurrencyB(Number(it.value), lang, 2);
              return `<div style="display:flex;align-items:center;justify-content:space-between;gap:14px;line-height:1.5">
                <span style="display:inline-flex;align-items:center;gap:6px">
                  <span style="width:8px;height:8px;border-radius:999px;background:${it.color};display:inline-block"></span>
                  <span>${it.seriesName}</span>
                </span>
                <b style="font-variant-numeric:tabular-nums">${formatted}</b>
              </div>`;
            })
            .join('');
          return `<div style="font-weight:700;margin-bottom:4px">FY${fyLabel}</div>${rowsHtml}`;
        },
      },
      legend: {
        type: 'scroll',
        top: 4,
        itemWidth: 14,
        itemHeight: 8,
        textStyle: { color: palette.textSecondary, fontSize: 11 },
      },
      grid: {
        top: 68,
        right: effectiveScale === 'dual' ? 48 : 20,
        bottom: 34,
        left: 44,
        containLabel: true,
      },
      xAxis: {
        type: 'category',
        data: visibleFys,
        axisLine: { lineStyle: { color: palette.axisLine } },
        axisLabel: { color: palette.textSecondary, fontSize: 11 },
      },
      yAxis,
      series,
    };
  }, [dataset.financials, displayMode, indexedAnchorRow, lang, markArea, markLine, palette, slice, startIdx, trendScale, visibleFys]);

  // Chart 2: 25-Year Structural Wagering & Lottery Turnover
  const turnoverOption = useMemo<EChartsOption>(() => {
    const isShare = displayMode === 'share';
    const isYoy = displayMode === 'yoy';

    if (isYoy) {
      return {
        tooltip: {
          trigger: 'axis',
          backgroundColor: palette.tooltipBg,
          borderColor: palette.tooltipBorder,
          textStyle: { color: palette.textPrimary, fontSize: 12 },
        },
        legend: {
          top: 6,
          textStyle: { color: palette.textSecondary, fontSize: 11 },
        },
        grid: baseChartGrid(true),
        xAxis: {
          type: 'category',
          data: visibleFys,
          axisLine: { lineStyle: { color: palette.axisLine } },
          axisLabel: { color: palette.textSecondary, fontSize: 11 },
        },
        yAxis: {
          type: 'value',
          name: lang === 'zh' ? '按年變動 (%)' : 'YoY %',
          axisLabel: { color: palette.textSecondary, formatter: '{value}%' },
          splitLine: { lineStyle: { color: palette.splitLine } },
        },
        series: [
          {
            name: lang === 'zh' ? '總投注額按年%' : 'Total Turnover YoY%',
            type: 'bar',
            data: slice.map((r) => r.total_turnover_yoy_pct),
            itemStyle: { color: palette.navy, borderRadius: [3, 3, 0, 0] },
            markLine,
            markArea,
          },
          {
            name: lang === 'zh' ? '賽馬按年%' : 'Racing YoY%',
            type: 'line',
            smooth: true,
            data: slice.map((r) => r.racing_yoy_pct),
            itemStyle: { color: palette.green },
            lineStyle: { width: 2 },
          },
          {
            name: lang === 'zh' ? '足球按年%' : 'Football YoY%',
            type: 'line',
            smooth: true,
            data: slice.map((r) => r.football_yoy_pct),
            itemStyle: { color: palette.gold },
            lineStyle: { width: 2 },
          },
        ],
      };
    }

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'cross' },
        backgroundColor: palette.tooltipBg,
        borderColor: palette.tooltipBorder,
        textStyle: { color: palette.textPrimary, fontSize: 12 },
      },
      legend: {
        top: 6,
        textStyle: { color: palette.textSecondary, fontSize: 11 },
      },
      grid: baseChartGrid(true),
      xAxis: {
        type: 'category',
        data: visibleFys,
        axisLine: { lineStyle: { color: palette.axisLine } },
        axisLabel: { color: palette.textSecondary, fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        max: isShare ? 100 : undefined,
        name: isShare
          ? lang === 'zh'
            ? '佔比 (%)'
            : 'Share (%)'
          : lang === 'zh'
            ? '十億港元 (HK$B)'
            : 'HK$ Billions',
        nameTextStyle: { color: palette.textSecondary, fontSize: 11 },
        axisLabel: {
          color: palette.textSecondary,
          formatter: isShare ? '{value}%' : '{value}',
        },
        splitLine: { lineStyle: { color: palette.splitLine } },
      },
      series: [
        ...(isShare
          ? []
          : [
              {
                name: lang === 'zh' ? '投注總額' : 'Total Turnover',
                type: 'line' as const,
                smooth: true,
                symbolSize: 5,
                itemStyle: { color: palette.slate },
                lineStyle: { width: 2.2, type: 'dashed' as const },
                data: slice.map((r) => r.total_turnover_hkdb),
              },
            ]),
        {
          name: lang === 'zh' ? '賽馬投注' : 'Horse Racing',
          type: 'line',
          smooth: true,
          symbolSize: 5,
          itemStyle: { color: palette.green },
          lineStyle: { width: 2.8 },
          data: slice.map((r) => (isShare ? r.racing_share_pct : r.racing_turnover_hkdb)),
          markLine,
          markArea,
        },
        {
          name: lang === 'zh' ? '足球博彩' : 'Football Betting',
          type: 'line',
          smooth: true,
          symbolSize: 5,
          itemStyle: { color: palette.navy },
          lineStyle: { width: 2.8 },
          data: slice.map((r) => (isShare ? r.football_share_pct : r.football_turnover_hkdb)),
        },
        {
          name: lang === 'zh' ? '六合彩' : 'Mark Six',
          type: 'line',
          smooth: true,
          symbolSize: 5,
          itemStyle: { color: palette.gold },
          lineStyle: { width: 2.4 },
          data: slice.map((r) => (isShare ? r.marksix_share_pct : r.marksix_turnover_hkdb)),
        },
      ],
    };
  }, [displayMode, lang, markArea, markLine, palette, slice, visibleFys]);

  // Chart 3: Community Return vs Club Revenue & EBITDA
  const revCommunityOption = useMemo<EChartsOption>(() => {
    const isUnit = displayMode === 'unit';
    if (isUnit) {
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
            name: lang === 'zh' ? '回饋社會佔總投注額 (%)' : 'Community Return % of Turnover',
            type: 'line',
            smooth: true,
            itemStyle: { color: palette.green },
            lineStyle: { width: 2.5 },
            data: slice.map((r) => r.community_pct_of_turnover),
            markLine,
            markArea,
          },
          {
            name: lang === 'zh' ? 'EBITDA利潤率 (%)' : 'EBITDA Margin (% of Revenue)',
            type: 'line',
            smooth: true,
            itemStyle: { color: palette.gold },
            lineStyle: { width: 2.5 },
            data: slice.map((r) => r.ebitda_margin_pct),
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
        itemWidth: 12,
        itemHeight: 8,
        textStyle: { color: palette.textSecondary, fontSize: 11 },
      },
      grid: { top: 68, right: 24, bottom: 34, left: 58, containLabel: true },
      xAxis: {
        type: 'category',
        data: visibleFys,
        axisLine: { lineStyle: { color: palette.axisLine } },
        axisLabel: { color: palette.textSecondary, fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        name: lang === 'zh' ? '十億港元 (HK$B)' : 'HK$ Billions',
        nameTextStyle: { color: palette.textSecondary, fontSize: 11 },
        axisLabel: { color: palette.textSecondary, fontSize: 11 },
        splitLine: { lineStyle: { color: palette.splitLine } },
      },
      series: [
        {
          name: lang === 'zh' ? '博彩稅及利得稅' : 'Betting Duty & Profits Tax',
          type: 'bar',
          stack: 'comm',
          barMaxWidth: 24,
          itemStyle: { color: palette.navy },
          data: slice.map((r) => r.betting_duty_tax_hkdb),
          markLine,
          markArea,
        },
        {
          name: lang === 'zh' ? '獎券基金' : 'Lotteries Fund',
          type: 'bar',
          stack: 'comm',
          barMaxWidth: 24,
          itemStyle: { color: palette.teal },
          data: slice.map((r) => r.lotteries_fund_hkdb),
        },
        {
          name: lang === 'zh' ? '慈善信託基金捐款' : 'Charities Trust Donations',
          type: 'bar',
          stack: 'comm',
          barMaxWidth: 24,
          itemStyle: { color: palette.gold, borderRadius: [3, 3, 0, 0] },
          data: slice.map((r) => r.charity_donations_hkdb),
        },
        {
          name: lang === 'zh' ? '總收入（FY19/20+）' : 'Total Club Revenue (FY19/20+)',
          type: 'line',
          smooth: true,
          symbolSize: 7,
          itemStyle: { color: palette.green },
          lineStyle: { width: 2.8 },
          data: slice.map((r) => r.total_revenue_hkdb),
        },
        {
          name: lang === 'zh' ? 'EBITDA（FY19/20+）' : 'Operating EBITDA (FY19/20+)',
          type: 'line',
          smooth: true,
          symbolSize: 6,
          itemStyle: { color: palette.crimson },
          lineStyle: { width: 2, type: 'dashed' },
          data: slice.map((r) => r.ebitda_hkdb),
        },
      ],
    };
  }, [displayMode, lang, markArea, markLine, palette, slice, visibleFys]);

  // Latest business unit rows for Cross-Business Scorecard
  const latestRacing = dataset.racing[endIdx];
  const latestFootball = dataset.football[endIdx];
  const latestMarkSix = dataset.marksix[endIdx];
  const latestVenue = dataset.venues[endIdx];
  const latestMember = dataset.membership[endIdx];
  const latestCharity = dataset.charity[endIdx];

  const scorecardRows: {
    tab: BusinessTabId;
    name: string;
    opsMetric: string;
    finMetric: string;
    yoy: number | null;
    coverage: string;
  }[] = [
    {
      tab: 'racing',
      name: text.tabs.racing,
      opsMetric:
        lang === 'zh'
          ? `${latestRacing.local_meetings}賽馬日 / ${latestRacing.local_races}場本地賽`
          : `${latestRacing.local_meetings} meetings / ${latestRacing.local_races} local races`,
      finMetric: `${fmtCurrencyB(latestRacing.total_racing_turnover_hkdb, lang, 1)} (${lang === 'zh' ? '匯合彩池 ' : 'Commingling '}${fmtCurrencyB(latestRacing.commingling_turnover_hkdb, lang, 1)})`,
      yoy: latest.racing_yoy_pct,
      coverage: 'FY01/02–25/26',
    },
    {
      tab: 'football',
      name: text.tabs.football,
      opsMetric:
        latestFootball.matches_offered !== null
          ? lang === 'zh'
            ? `${fmtInt(latestFootball.matches_offered)} 場開售球賽`
            : `${fmtInt(latestFootball.matches_offered)} matches offered`
          : '—',
      finMetric: fmtCurrencyB(latestFootball.football_turnover_hkdb, lang, 1),
      yoy: latestFootball.turnover_yoy_pct,
      coverage: 'FY03/04–25/26',
    },
    {
      tab: 'marksix',
      name: text.tabs.marksix,
      opsMetric:
        lang === 'zh'
          ? `${latestMarkSix.lottery_draws} 期攪珠（${latestMarkSix.snowball_draws} 次金多寶）`
          : `${latestMarkSix.lottery_draws} draws (${latestMarkSix.snowball_draws} snowballs)`,
      finMetric: fmtCurrencyB(latestMarkSix.marksix_turnover_hkdb, lang, 1),
      yoy: latestMarkSix.turnover_yoy_pct,
      coverage: 'FY01/02–25/26',
    },
    {
      tab: 'venues',
      name: text.tabs.venues,
      opsMetric:
        lang === 'zh'
          ? `${fmtMillions(latestVenue.racecourse_attendance_m, lang)} 馬場入場`
          : `${fmtMillions(latestVenue.racecourse_attendance_m, lang)} racecourse visits`,
      finMetric:
        latestVenue.non_gaming_revenue_hkdb !== null
          ? `${fmtCurrencyB(latestVenue.non_gaming_revenue_hkdb, lang, 1)} (${lang === 'zh' ? '非博彩' : 'Non-Gaming'})`
          : '—',
      yoy: latestRacing.attendance_yoy_pct,
      coverage: 'Att: 25Y | Rev: 7Y',
    },
    {
      tab: 'membership',
      name: text.tabs.membership,
      opsMetric:
        lang === 'zh'
          ? `${fmtInt(latestMember.total_members)} 會員（${latestMember.voting_members} 遴選）`
          : `${fmtInt(latestMember.total_members)} members (${latestMember.voting_members} Voting)`,
      finMetric:
        latestMember.membership_fees_hkdb !== null
          ? `${fmtCurrencyB(latestMember.membership_fees_hkdb, lang, 2)} (${lang === 'zh' ? '會費' : 'Fees'})`
          : '—',
      yoy: latestMember.fees_yoy_pct ?? latestMember.members_yoy_pct,
      coverage: 'Members: 25Y | Fees: 7Y',
    },
    {
      tab: 'charity',
      name: text.tabs.charity,
      opsMetric:
        lang === 'zh'
          ? `${latestCharity.projects_supported} 個獲資助項目`
          : `${latestCharity.projects_supported} funded projects`,
      finMetric: `${fmtCurrencyB(latestCharity.charity_donations_hkdb, lang, 1)} (${lang === 'zh' ? '回饋社會 ' : 'Total '}${fmtCurrencyB(latestCharity.total_community_hkdb, lang, 1)})`,
      yoy: latestCharity.donations_yoy_pct,
      coverage: 'FY01/02–25/26',
    },
  ];

  const visibleMilestones = dataset.milestones.filter(
    (m) => visibleFys.includes(m.fy_short) || (m.fy_end_short && visibleFys.includes(m.fy_end_short))
  );

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow={text.tabs.overview}
        title={text.sectionBoth}
        description={
          lang === 'zh'
            ? `展示 ${first.fy} 至 ${latest.fy}（共 ${slice.length} 個財政年度）之綜合營運規模與非牟利價值分配模式`
            : `Consolidated operational scale and not-for-profit value distribution across ${first.fy} – ${latest.fy} (${slice.length} fiscal years)`
        }
        badge={`${first.fy} – ${latest.fy}`}
        icon={<Layers className="h-3.5 w-3.5" />}
      />

      {/* Executive KPI Strip */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label={lang === 'zh' ? `投注及獎券總額 (${latest.fy})` : `Total Wagering Turnover (${latest.fy})`}
          value={fmtCurrencyB(latest.total_turnover_hkdb, lang, 1)}
          yoyPct={latest.total_turnover_yoy_pct}
          sublabel={
            lang === 'zh'
              ? `賽馬 ${latest.racing_share_pct}% · 足球 ${latest.football_share_pct ?? 0}% · 六合彩 ${latest.marksix_share_pct}%`
              : `Racing ${latest.racing_share_pct}% · Football ${latest.football_share_pct ?? 0}% · Mark Six ${latest.marksix_share_pct}%`
          }
          secondaryTag={turnoverCagrTag}
          accent="green"
        />
        <KpiCard
          label={
            lang === 'zh'
              ? `總收入（博彩及非博彩）(${activeWfRow.fy})`
              : `Total Club Revenue (${activeWfRow.fy})`
          }
          value={fmtCurrencyB(activeWfRow.total_revenue_hkdb, lang, 1)}
          yoyPct={activeWfRow.revenue_yoy_pct}
          sublabel={
            lang === 'zh'
              ? `博彩 ${fmtCurrencyB(activeWfRow.wagering_revenue_hkdb, lang, 1)} · 非博彩 ${fmtCurrencyB(activeWfRow.non_gaming_revenue_hkdb, lang, 1)}`
              : `Gaming ${fmtCurrencyB(activeWfRow.wagering_revenue_hkdb, lang, 1)} · Non-Gaming ${fmtCurrencyB(activeWfRow.non_gaming_revenue_hkdb, lang, 1)}`
          }
          secondaryTag={revenueCagrTag}
          accent="navy"
        />
        <KpiCard
          label={
            lang === 'zh'
              ? `營運盈餘 / EBITDA (${activeWfRow.fy})`
              : `Operating Surplus / EBITDA (${activeWfRow.fy})`
          }
          value={fmtCurrencyB(activeWfRow.ebitda_hkdb, lang, 1)}
          yoyPct={activeWfEbitdaYoy}
          sublabel={
            lang === 'zh'
              ? `EBITDA利潤率 ${fmtPct(activeWfRow.ebitda_margin_pct, false, 1)} · 營運成本 ${fmtCurrencyB(activeWfRow.operating_costs_hkdb, lang, 1)}`
              : `EBITDA Margin ${fmtPct(activeWfRow.ebitda_margin_pct, false, 1)} · OpEx ${fmtCurrencyB(activeWfRow.operating_costs_hkdb, lang, 1)}`
          }
          secondaryTag={ebitdaCagrTag}
          accent="teal"
        />
        <KpiCard
          label={lang === 'zh' ? `回饋社會總額 (${latest.fy})` : `Total Community Return (${latest.fy})`}
          value={fmtCurrencyB(latest.total_community_hkdb, lang, 1)}
          yoyPct={latest.community_yoy_pct}
          sublabel={
            lang === 'zh'
              ? `稅款 ${fmtCurrencyB(latest.betting_duty_tax_hkdb, lang, 1)} · 獎券基金 ${fmtCurrencyB(latest.lotteries_fund_hkdb, lang, 1)} · 慈善 ${fmtCurrencyB(latest.charity_donations_hkdb, lang, 1)}`
              : `Tax ${fmtCurrencyB(latest.betting_duty_tax_hkdb, lang, 1)} · Lotteries ${fmtCurrencyB(latest.lotteries_fund_hkdb, lang, 1)} · Charity ${fmtCurrencyB(latest.charity_donations_hkdb, lang, 1)}`
          }
          secondaryTag={communityCagrTag}
          accent="gold"
        />
      </div>

      {/* Full HKJC Value-Distribution Waterfall */}
      <ChartCard
        title={
          lang === 'zh'
            ? `香港賽馬會價值分配瀑布圖（${activeWfRow.fy}）`
            : `HKJC Integrated Value-Distribution Waterfall (${activeWfRow.fy})`
        }
        subtitle={
          lang === 'zh'
            ? '拆解每一港元投注如何流向派彩、總收入、營運成本、政府博彩稅及慈善信託基金'
            : 'Traces every Hong Kong dollar from Gross Turnover → Winning Payouts → Club Revenue → Operating EBITDA → HKSAR Duty & Charities Trust'
        }
        chartId="overview_waterfall"
        option={waterfallOption}
        height={350}
        exportFilename={`hkjc_waterfall_${activeWfRow.fy_short.replace('/', '_')}`}
        headerRight={
          <select
            aria-label={text.selectWaterfallYear}
            value={activeWfRow.fy}
            onChange={(e) => setWaterfallFy(e.target.value)}
            className="rounded-lg border px-2.5 py-1 text-xs font-semibold tabular-nums"
            style={{
              backgroundColor: 'var(--bg-surface-alt)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            {waterfallCandidates.map((c) => (
              <option key={c.fy} value={c.fy}>
                {c.fy}
              </option>
            ))}
          </select>
        }
        onExportCsv={() =>
          downloadCsv(
            `hkjc_value_waterfall_${activeWfRow.fy_short.replace('/', '_')}`,
            [activeWfRow],
            [
              { key: 'fy', header: 'Fiscal Year', getValue: (r) => r.fy },
              { key: 'total_turnover_hkdb', header: 'Gross Turnover (HK$B)', getValue: (r) => r.total_turnover_hkdb },
              { key: 'payouts_dividends_hkdb', header: 'Winning Payouts (HK$B)', getValue: (r) => r.payouts_dividends_hkdb },
              { key: 'wagering_revenue_hkdb', header: 'Wagering Revenue (HK$B)', getValue: (r) => r.wagering_revenue_hkdb },
              { key: 'non_gaming_revenue_hkdb', header: 'Non-Gaming Revenue (HK$B)', getValue: (r) => r.non_gaming_revenue_hkdb },
              { key: 'total_revenue_hkdb', header: 'Total Revenue (HK$B)', getValue: (r) => r.total_revenue_hkdb },
              { key: 'operating_costs_hkdb', header: 'Operating Costs (HK$B)', getValue: (r) => r.operating_costs_hkdb },
              { key: 'ebitda_hkdb', header: 'Operating EBITDA (HK$B)', getValue: (r) => r.ebitda_hkdb },
              { key: 'betting_duty_tax_hkdb', header: 'Tax & Betting Duty (HK$B)', getValue: (r) => r.betting_duty_tax_hkdb },
              { key: 'lotteries_fund_hkdb', header: 'Lotteries Fund (HK$B)', getValue: (r) => r.lotteries_fund_hkdb },
              { key: 'charity_donations_hkdb', header: 'Charities Trust Approved Donations (HK$B)', getValue: (r) => r.charity_donations_hkdb },
            ]
          )
        }
        footnote={
          lang === 'zh'
            ? '*註：慈善信託基金每年審批捐款由馬會年度盈餘及基金歷年投資收益與儲備共同支持，故與政府稅款及獎券基金合計之回饋社會總額可高於單年營運EBITDA。'
            : '*Note: Annual Charities Trust approved donations are funded by both annual Club operating surplus and Charities Trust investment returns/reserves, allowing total community contributions to exceed single-year post-duty surplus.'
        }
      />

      {/* All 9 Financial Components Multi-Year Trend */}
      <ChartCard
        title={
          lang === 'zh'
            ? '全部財務組成部分多年走勢（瀑布圖9項指標）'
            : 'All Financial Components Multi-Year Trend (9 Waterfall Metrics)'
        }
        subtitle={
          displayMode === 'share'
            ? lang === 'zh'
              ? '各財務組成部分佔投注及獎券總額之百分比（點擊圖例可單獨隱藏或聚焦任何線條）'
              : 'All 9 financial components expressed as % of Gross Turnover (click legend items to isolate any series)'
            : displayMode === 'yoy'
              ? lang === 'zh'
                ? '全部9項財務組成部分之按年增長率 (%)（點擊圖例可單獨隱藏或聚焦任何線條）'
                : 'Year-over-year percentage change across all 9 financial components (click legend items to isolate any series)'
              : trendScale === 'indexed'
                ? lang === 'zh'
                  ? `全部9項指標以 ${indexedAnchorRow.fy} 為基準（= 100）之相對增長軌跡`
                  : `Relative growth trajectories indexed to ${indexedAnchorRow.fy} = 100 across all 9 financial components`
                : trendScale === 'log'
                  ? lang === 'zh'
                    ? '對數尺度同時呈獻千億級總投注額與數十億級非博彩收入／慈善捐款走勢'
                    : 'Logarithmic scale displaying HK$330B+ Gross Turnover alongside HK$5–50B Club P&L & Charity lines'
                  : lang === 'zh'
                    ? '左軸為總投注額及派彩（千億級），右軸為總收入、博彩／非博彩收入、營運成本、EBITDA、稅款及慈善捐款'
                    : 'Left axis: Gross Turnover & Winning Payouts; Right axis: Club Revenue, OpEx, EBITDA, Tax/Duty & Charities (click legend to isolate)'
        }
        chartId="overview_financial_components_trend"
        option={financialComponentsOption}
        height={380}
        exportFilename="hkjc_financial_components_trend"
        headerRight={
          displayMode !== 'share' && displayMode !== 'yoy' ? (
            <div
              className="inline-flex rounded-lg border p-0.5"
              style={{
                backgroundColor: 'var(--bg-surface-alt)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              {(
                [
                  ['dual', text.scaleDual],
                  ['log', text.scaleLog],
                  ['indexed', text.scaleIndexed],
                ] as const
              ).map(([mode, lbl]) => {
                const active = trendScale === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setTrendScale(mode)}
                    className="rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--hkjc-navy)' : 'transparent',
                      color: active ? '#ffffff' : 'var(--text-secondary)',
                    }}
                  >
                    {lbl}
                  </button>
                );
              })}
            </div>
          ) : undefined
        }
        onExportCsv={() =>
          downloadCsv('hkjc_financial_components_trend', slice, [
            { key: 'fy', header: 'Fiscal Year', getValue: (r) => r.fy },
            { key: 'total_turnover_hkdb', header: 'Gross Turnover (HK$B)', getValue: (r) => r.total_turnover_hkdb },
            { key: 'payouts_dividends_hkdb', header: 'Winning Payouts (HK$B)', getValue: (r) => r.payouts_dividends_hkdb },
            { key: 'wagering_revenue_hkdb', header: 'Wagering Revenue (HK$B)', getValue: (r) => r.wagering_revenue_hkdb },
            { key: 'non_gaming_revenue_hkdb', header: 'Non-Gaming Revenue (HK$B)', getValue: (r) => r.non_gaming_revenue_hkdb },
            { key: 'total_revenue_hkdb', header: 'Total Club Revenue (HK$B)', getValue: (r) => r.total_revenue_hkdb },
            { key: 'operating_costs_hkdb', header: 'Operating Costs (HK$B)', getValue: (r) => r.operating_costs_hkdb },
            { key: 'ebitda_hkdb', header: 'Operating EBITDA (HK$B)', getValue: (r) => r.ebitda_hkdb },
            {
              key: 'tax_duty_lotteries_hkdb',
              header: 'Tax, Duty & Lotteries Fund (HK$B)',
              getValue: (r) => Number((r.betting_duty_tax_hkdb + r.lotteries_fund_hkdb).toFixed(2)),
            },
            { key: 'charity_donations_hkdb', header: 'Charities Trust Donations (HK$B)', getValue: (r) => r.charity_donations_hkdb },
          ])
        }
        footnote={
          lang === 'zh'
            ? '註：投注總額、博彩稅及獎券基金與慈善捐款涵蓋完整25年（FY01/02–FY25/26）；派彩、總收入、博彩／非博彩收入、營運成本及EBITDA按現行綜合財務摘要口徑由FY19/20起列示。'
            : 'Note: Gross Turnover, Tax/Duty & Lotteries Fund, and Charities Trust Donations span all 25 fiscal years (FY01/02–FY25/26); Winning Payouts, Club Revenue, Operating Costs, and Operating EBITDA begin in FY19/20 under modern consolidated IFRS disclosures.'
        }
      />

      {/* Two side-by-side 25Y Core Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard
          title={
            lang === 'zh'
              ? '25年投注總額結構演變（賽馬、足球、六合彩）'
              : '25-Year Wagering & Lottery Turnover Transformation'
          }
          subtitle={
            lang === 'zh'
              ? '見證足球博彩自2003/04推出後高速增長，並於2020/21超越賽馬成為最大投注板塊'
              : 'Captures authorized football launch (FY03/04), 2006 duty reform, and football overtaking racing in FY20/21'
          }
          chartId="overview_turnover_25y"
          option={turnoverOption}
          height={350}
          exportFilename="hkjc_turnover_25y"
          onExportCsv={() =>
            downloadCsv('hkjc_turnover_25y', slice, [
              { key: 'fy', header: 'Fiscal Year', getValue: (r) => r.fy },
              { key: 'racing_turnover_hkdb', header: 'Racing Turnover (HK$B)', getValue: (r) => r.racing_turnover_hkdb },
              { key: 'football_turnover_hkdb', header: 'Football Turnover (HK$B)', getValue: (r) => r.football_turnover_hkdb },
              { key: 'marksix_turnover_hkdb', header: 'Mark Six Turnover (HK$B)', getValue: (r) => r.marksix_turnover_hkdb },
              { key: 'total_turnover_hkdb', header: 'Total Turnover (HK$B)', getValue: (r) => r.total_turnover_hkdb },
              { key: 'total_turnover_yoy_pct', header: 'Total YoY (%)', getValue: (r) => r.total_turnover_yoy_pct },
            ])
          }
        />

        <ChartCard
          title={
            lang === 'zh'
              ? '回饋社會貢獻與總收入／EBITDA走勢'
              : 'Community Return vs. Club Revenue & EBITDA'
          }
          subtitle={
            lang === 'zh'
              ? '25年政府稅收、獎券基金及慈善捐款疊加對比（並疊加近年總收入及EBITDA）'
              : '25-year Tax & Duty, Lotteries Fund & Charities Trust stack overlaid with disclosed Revenue & EBITDA'
          }
          chartId="overview_revenue_community"
          option={revCommunityOption}
          height={350}
          exportFilename="hkjc_community_revenue_25y"
          onExportCsv={() =>
            downloadCsv('hkjc_community_revenue_25y', slice, [
              { key: 'fy', header: 'Fiscal Year', getValue: (r) => r.fy },
              { key: 'total_revenue_hkdb', header: 'Total Revenue (HK$B)', getValue: (r) => r.total_revenue_hkdb },
              { key: 'ebitda_hkdb', header: 'EBITDA (HK$B)', getValue: (r) => r.ebitda_hkdb },
              { key: 'betting_duty_tax_hkdb', header: 'Betting Duty & Tax (HK$B)', getValue: (r) => r.betting_duty_tax_hkdb },
              { key: 'lotteries_fund_hkdb', header: 'Lotteries Fund (HK$B)', getValue: (r) => r.lotteries_fund_hkdb },
              { key: 'charity_donations_hkdb', header: 'Charities Trust Donations (HK$B)', getValue: (r) => r.charity_donations_hkdb },
              { key: 'total_community_hkdb', header: 'Total Community Return (HK$B)', getValue: (r) => r.total_community_hkdb },
            ])
          }
        />
      </div>

      {/* Cross-Business Health Scorecard */}
      <section
        className="rounded-xl border"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div
          className="flex items-center justify-between border-b px-5 py-4"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div>
            <h3 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
              {lang === 'zh'
                ? `跨業務營運及財務計分卡（${latest.fy}）`
                : `Cross-Business Operations & Financials Scorecard (${latest.fy})`}
            </h3>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {lang === 'zh'
                ? '點擊任何業務列直接進入該業務專屬深度分析頁面'
                : 'Click any business unit row to drill directly into its dedicated operations & financials tab'}
            </p>
          </div>
          <TrendingUp className="h-4 w-4" style={{ color: 'var(--hkjc-gold)' }} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr
                className="border-b text-[11px] uppercase tracking-wider"
                style={{
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-muted)',
                  backgroundColor: 'var(--bg-surface-alt)',
                }}
              >
                <th className="px-5 py-3 font-semibold">{lang === 'zh' ? '業務板塊' : 'Business Unit'}</th>
                <th className="px-4 py-3 font-semibold">{lang === 'zh' ? '核心營運指標' : 'Key Operations KPI'}</th>
                <th className="px-4 py-3 font-semibold">{lang === 'zh' ? '核心財務指標' : 'Key Financial KPI'}</th>
                <th className="px-4 py-3 text-right font-semibold">{text.yoyLabel}</th>
                <th className="px-4 py-3 font-semibold">{lang === 'zh' ? '數據覆蓋' : 'Coverage'}</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {scorecardRows.map((row) => (
                <tr
                  key={row.tab}
                  onClick={() => setActiveTab(row.tab)}
                  className="cursor-pointer transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.03]"
                >
                  <td className="px-5 py-3.5 font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {row.name}
                  </td>
                  <td className="px-4 py-3.5 tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                    {row.opsMetric}
                  </td>
                  <td className="px-4 py-3.5 font-medium tabular-nums" style={{ color: 'var(--text-primary)' }}>
                    {row.finMetric}
                  </td>
                  <td
                    className="px-4 py-3.5 text-right font-semibold tabular-nums"
                    style={{
                      color:
                        row.yoy === null
                          ? 'var(--text-muted)'
                          : row.yoy >= 0
                            ? 'var(--hkjc-green)'
                            : 'var(--hkjc-crimson)',
                    }}
                  >
                    {fmtPct(row.yoy, true, 1)}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className="rounded-full px-2 py-0.5 text-[11px] font-medium"
                      style={{
                        backgroundColor: 'var(--bg-surface-alt)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {row.coverage}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <ArrowRight className="inline h-4 w-4" style={{ color: 'var(--hkjc-green)' }} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Historical Milestones Strip */}
      {showMilestones && visibleMilestones.length > 0 && (
        <section
          className="rounded-xl border p-4 sm:p-5"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--hkjc-gold)' }}>
            {text.milestoneStripTitle}
          </h3>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {visibleMilestones.map((m) => (
              <div
                key={m.id}
                className="rounded-lg border p-3"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface-alt)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="rounded px-1.5 py-0.5 text-[10px] font-bold tabular-nums"
                    style={{ backgroundColor: 'var(--hkjc-navy-soft)', color: 'var(--hkjc-navy)' }}
                  >
                    {m.fy_end ? `${m.fy}–${m.fy_end_short}` : m.fy}
                  </span>
                </div>
                <div className="mt-1.5 text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {lang === 'zh' ? m.label_zh : m.label_en}
                </div>
                <p className="mt-1 text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {lang === 'zh' ? m.desc_zh : m.desc_en}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
