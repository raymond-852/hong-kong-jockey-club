import { useMemo } from 'react';
import type { EChartsOption } from 'echarts';
import { Banknote, Ticket } from 'lucide-react';
import { useDashboard } from '../../context/DashboardContext';
import { t } from '../../i18n/translations';
import { baseChartGrid, buildMilestoneMarkLines, getChartPalette } from '../../utils/echartsTheme';
import { computeSeriesYoy, downloadCsv, fmtCurrencyB, fmtCurrencyM, fmtInt, formatSpanCagr } from '../../utils/formatters';
import { ChartCard } from '../charts/ChartCard';
import { KpiCard } from '../common/KpiCard';
import { SectionHeading } from '../common/SectionHeading';

export function MarkSixView() {
  const { dataset, startIdx, endIdx, displayMode, showMilestones, lang, theme } = useDashboard();
  if (!dataset) return null;

  const text = t(lang);
  const palette = getChartPalette(theme);
  const slice = dataset.marksix.slice(startIdx, endIdx + 1);
  const finSlice = dataset.financials.slice(startIdx, endIdx + 1);
  const latest = slice[slice.length - 1];
  const latestFin = finSlice[finSlice.length - 1];
  const visibleFys = slice.map((r) => r.fy_short);

  const { markLine, markArea } = buildMilestoneMarkLines(
    dataset.milestones,
    visibleFys,
    showMilestones,
    lang,
    palette
  );

  const msCagrTag = formatSpanCagr(slice, (r) => r.marksix_turnover_hkdb, lang);
  const drawsCagrTag = formatSpanCagr(slice, (r) => r.lottery_draws, lang);
  const snowballsYoy = computeSeriesYoy(dataset.marksix, endIdx, (r) => r.snowball_draws);
  const snowballsCagrTag = formatSpanCagr(slice, (r) => r.snowball_draws, lang);
  const lotFundYoy = computeSeriesYoy(dataset.marksix, endIdx, (r) => r.lotteries_fund_hkdb);
  const lotFundCagrTag = formatSpanCagr(slice, (r) => r.lotteries_fund_hkdb, lang);

  // Ops Chart: Lottery Days (Draws) & Special Bonus / Snowball Draws
  const drawsOption = useMemo<EChartsOption>(() => {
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
          const ev = lang === 'zh' ? row.notable_event_zh : row.notable_event_en;
          return `<div style="font-weight:600">${row.fy}</div>
            <div>${lang === 'zh' ? '全年攪珠日數' : 'Lottery Draws'}: <b>${row.lottery_draws}</b></div>
            <div>${lang === 'zh' ? '金多寶特別攪珠日' : 'Special Snowball Days'}: <b>${row.snowball_draws}</b></div>
            <div>${lang === 'zh' ? '每期平均投注額' : 'Turnover / Draw'}: <b>${fmtCurrencyM(row.turnover_per_draw_hkdm, lang, 1)}</b></div>
            ${ev ? `<div style="margin-top:4px;color:${palette.gold};font-weight:600">★ ${ev}</div>` : ''}`;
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
          name: lang === 'zh' ? '攪珠日數 (Draws)' : 'Lottery Draws',
          axisLabel: { color: palette.textSecondary },
          splitLine: { lineStyle: { color: palette.splitLine } },
        },
        {
          type: 'value',
          name: lang === 'zh' ? '金多寶日數' : 'Snowball Days',
          max: 16,
          axisLabel: { color: palette.textSecondary },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: lang === 'zh' ? '全年攪珠日數' : 'Total Lottery Draws',
          type: 'bar',
          barMaxWidth: 24,
          itemStyle: { color: palette.green, borderRadius: [3, 3, 0, 0] },
          data: slice.map((r) => r.lottery_draws),
          markLine,
          markArea,
        },
        {
          name: lang === 'zh' ? '金多寶特別獎賞日 (右軸)' : 'Special Bonus / Snowball Days (RHS)',
          type: 'line',
          yAxisIndex: 1,
          smooth: false,
          symbolSize: 7,
          itemStyle: { color: palette.gold },
          lineStyle: { width: 2.5 },
          data: slice.map((r) => r.snowball_draws),
        },
      ],
    };
  }, [lang, markArea, markLine, palette, slice, visibleFys]);

  // Fin Chart 1: Statutory Allocation Breakdown Over Time
  const statutoryOption = useMemo<EChartsOption>(() => {
    if (displayMode === 'unit') {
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
          name: lang === 'zh' ? '每期平均投注 (百萬港元)' : 'HK$M / Draw',
          axisLabel: { color: palette.textSecondary },
          splitLine: { lineStyle: { color: palette.splitLine } },
        },
        series: [
          {
            name: lang === 'zh' ? '每期平均投注額 (HK$M)' : 'Turnover per Draw (HK$M)',
            type: 'line',
            smooth: true,
            areaStyle: { color: theme === 'dark' ? 'rgba(212,176,100,0.2)' : 'rgba(184,145,70,0.14)' },
            itemStyle: { color: palette.gold },
            lineStyle: { width: 2.8 },
            data: slice.map((r) => r.turnover_per_draw_hkdm),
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
            name: lang === 'zh' ? '六合彩投注額按年%' : 'Mark Six Turnover YoY%',
            type: 'bar',
            itemStyle: { color: palette.gold, borderRadius: [3, 3, 0, 0] },
            data: slice.map((r) => r.turnover_yoy_pct),
            markLine,
            markArea,
          },
          {
            name: lang === 'zh' ? '攪珠日數按年%' : 'Draws YoY%',
            type: 'line',
            smooth: true,
            itemStyle: { color: palette.navy },
            lineStyle: { width: 2 },
            data: slice.map((r) => r.draws_yoy_pct),
          },
        ],
      };
    }

    const isShare = displayMode === 'share';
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
        max: isShare ? 100 : undefined,
        name: isShare ? '%' : lang === 'zh' ? '十億港元 (HK$B)' : 'HK$ Billions',
        axisLabel: { color: palette.textSecondary, formatter: isShare ? '{value}%' : '{value}' },
        splitLine: { lineStyle: { color: palette.splitLine } },
      },
      series: [
        {
          name: lang === 'zh' ? '獎金彩池 (54%)' : 'Prize Pool (54%)',
          type: 'bar',
          stack: 'ms',
          barMaxWidth: 24,
          itemStyle: { color: palette.slate },
          data: slice.map((r) => (isShare ? 54 : r.prize_pool_hkdb)),
          markLine,
          markArea,
        },
        {
          name: lang === 'zh' ? '政府獎券博彩稅 (25%)' : 'Lottery Duty (25%)',
          type: 'bar',
          stack: 'ms',
          barMaxWidth: 24,
          itemStyle: { color: palette.navy },
          data: slice.map((r) => (isShare ? 25 : r.lottery_duty_hkdb)),
        },
        {
          name: lang === 'zh' ? '政府獎券基金 (15%)' : 'Lotteries Fund (15%)',
          type: 'bar',
          stack: 'ms',
          barMaxWidth: 24,
          itemStyle: { color: palette.teal },
          data: slice.map((r) => (isShare ? 15 : r.lotteries_fund_hkdb)),
        },
        {
          name: lang === 'zh' ? '馬會營運佣金 (6%)' : 'HKJC Commission (6%)',
          type: 'bar',
          stack: 'ms',
          barMaxWidth: 24,
          itemStyle: { color: palette.gold, borderRadius: [3, 3, 0, 0] },
          data: slice.map((r) => (isShare ? 6 : r.club_commission_hkdb)),
        },
      ],
    };
  }, [displayMode, lang, markArea, markLine, palette, slice, theme, visibleFys]);

  // Statutory Donut for latest selected year (inside % + outside short label)
  const statutoryDonut = useMemo<EChartsOption>(() => {
    const slices = [
      {
        name: lang === 'zh' ? '獎金彩池 (54%)' : 'Prize Fund (54%)',
        short: lang === 'zh' ? '獎金彩池' : 'Prize Fund',
        value: latest.prize_pool_hkdb,
        color: palette.slate,
      },
      {
        name: lang === 'zh' ? '獎券博彩稅 (25%)' : 'Lottery Duty (25%)',
        short: lang === 'zh' ? '博彩稅' : 'Duty',
        value: latest.lottery_duty_hkdb,
        color: palette.navy,
      },
      {
        name: lang === 'zh' ? '獎券基金 (15%)' : 'Lotteries Fund (15%)',
        short: lang === 'zh' ? '獎券基金' : 'Lotteries',
        value: latest.lotteries_fund_hkdb,
        color: palette.teal,
      },
      {
        name: lang === 'zh' ? '馬會佣金 (6%)' : 'HKJC Commission (6%)',
        short: lang === 'zh' ? '馬會佣金' : 'Comm.',
        value: latest.club_commission_hkdb,
        color: palette.gold,
      },
    ];

    return {
      tooltip: {
        trigger: 'item',
        backgroundColor: palette.tooltipBg,
        borderColor: palette.tooltipBorder,
        textStyle: { color: palette.textPrimary, fontSize: 12 },
        formatter: (p: unknown) => {
          const item = p as { name: string; value: number; percent: number };
          return `<div style="font-weight:600">${item.name}</div>
            <div>${fmtCurrencyB(item.value, lang, 2)} (${item.percent}%)</div>`;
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
          data: slices.map((s) => ({
            name: s.name,
            value: s.value,
            itemStyle: { color: s.color },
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
          data: slices.map((s) => ({
            name: s.name,
            value: s.value,
            label: { formatter: s.short },
          })),
        },
      ],
    };
  }, [lang, latest, palette]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label={lang === 'zh' ? `六合彩投注總額 (${latest.fy})` : `Mark Six Turnover (${latest.fy})`}
          value={fmtCurrencyB(latest.marksix_turnover_hkdb, lang, 1)}
          yoyPct={latest.turnover_yoy_pct}
          sublabel={
            lang === 'zh'
              ? `佔馬會總投注額 ${latestFin.marksix_share_pct}% · 期均 ${fmtCurrencyM(latest.turnover_per_draw_hkdm, lang, 1)}`
              : `${latestFin.marksix_share_pct}% of Total HKJC Turnover · ${fmtCurrencyM(latest.turnover_per_draw_hkdm, lang, 1)}/draw`
          }
          secondaryTag={msCagrTag}
          accent="gold"
        />
        <KpiCard
          label={lang === 'zh' ? `全年攪珠日數 (${latest.fy})` : `Lottery Days / Draws (${latest.fy})`}
          value={fmtInt(latest.lottery_draws)}
          yoyPct={latest.draws_yoy_pct}
          sublabel={lang === 'zh' ? '常規每週三期（星期二、四、六／日）' : 'Standard 3 draws/week schedule'}
          secondaryTag={drawsCagrTag}
          accent="green"
        />
        <KpiCard
          label={lang === 'zh' ? `金多寶特別攪珠日 (${latest.fy})` : `Special Snowball Days (${latest.fy})`}
          value={`${latest.snowball_draws}`}
          yoyPct={snowballsYoy}
          sublabel={
            lang === 'zh'
              ? '新春、復活節、暑期、中秋、萬聖節及週年等金多寶'
              : 'CNY, Easter, Summer, Mid-Autumn, Halloween & Anniversary snowballs'
          }
          secondaryTag={snowballsCagrTag}
          accent="navy"
        />
        <KpiCard
          label={lang === 'zh' ? `撥歸政府獎券基金 (${latest.fy})` : `Lotteries Fund Allocation (${latest.fy})`}
          value={fmtCurrencyB(latest.lotteries_fund_hkdb, lang, 2)}
          yoyPct={lotFundYoy}
          sublabel={
            lang === 'zh'
              ? `另繳獎券博彩稅 ${fmtCurrencyB(latest.lottery_duty_hkdb, lang, 2)} · 馬會佣金 ${fmtCurrencyB(latest.club_commission_hkdb, lang, 2)}`
              : `Plus ${fmtCurrencyB(latest.lottery_duty_hkdb, lang, 2)} Duty · ${fmtCurrencyB(latest.club_commission_hkdb, lang, 2)} Club Commission`
          }
          secondaryTag={lotFundCagrTag}
          accent="teal"
        />
      </div>

      {/* OPERATIONS */}
      <SectionHeading
        eyebrow={text.tabs.marksix}
        title={text.sectionOps}
        description={
          lang === 'zh'
            ? '25年攪珠頻率（含2002年改制49號碼、2020年疫情停辦低谷及近年擴展至12次金多寶）'
            : '25-year draw calendar (49-ball matrix, COVID-19 suspension trough, and expansion to 12 annual Snowball draws)'
        }
        icon={<Ticket className="h-3.5 w-3.5" />}
      />

      <ChartCard
        title={lang === 'zh' ? '六合彩全年攪珠日數及金多寶特別獎賞日' : 'Annual Mark Six Lottery Days & Special Bonus / Snowball Days'}
        subtitle={
          lang === 'zh'
            ? '2019/20及2020/21因防疫暫停攪珠跌至86及65期；2024/25起金多寶增至全年12次刺激50週年銷量創94億新高'
            : 'COVID suspension cut draws to 86 & 65 in FY19/20–FY20/21; expansion to 12 Snowball days lifted FY25/26 to HK$9.4B'
        }
        chartId="marksix_ops_fin"
        option={drawsOption}
        height={340}
        exportFilename="hkjc_marksix_draws_snowballs"
        onExportCsv={() =>
          downloadCsv('hkjc_marksix_draws_snowballs', slice, [
            { key: 'fy', header: 'Fiscal Year', getValue: (r) => r.fy },
            { key: 'lottery_draws', header: 'Lottery Draws', getValue: (r) => r.lottery_draws },
            { key: 'snowball_draws', header: 'Special Snowball Days', getValue: (r) => r.snowball_draws },
            { key: 'turnover_per_draw_hkdm', header: 'Turnover per Draw (HK$M)', getValue: (r) => r.turnover_per_draw_hkdm },
            { key: 'notable_event_en', header: 'Notable Event', getValue: (r) => r.notable_event_en },
          ])
        }
      />

      {/* FINANCIALS */}
      <SectionHeading
        eyebrow={text.tabs.marksix}
        title={text.sectionFin}
        description={
          lang === 'zh'
            ? '依據《博彩稅條例》之法定收入分配：54%獎金、25%獎券博彩稅、15%獎券基金及6%馬會佣金'
            : 'Statutory Betting Duty Ordinance allocation: 54% Prize Pool, 25% Lottery Duty, 15% Lotteries Fund & 6% HKJC Commission'
        }
        icon={<Banknote className="h-3.5 w-3.5" />}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ChartCard
            title={
              displayMode === 'unit'
                ? lang === 'zh'
                  ? '六合彩單位效益：每期平均投注額（百萬港元）'
                  : 'Mark Six Unit Economics: Average Turnover per Draw (HK$M)'
                : lang === 'zh'
                  ? '六合彩25年法定收益分配流向'
                  : '25-Year Mark Six Turnover & Statutory Distribution'
            }
            subtitle={
              lang === 'zh'
                ? '2010年11月每注金額由HK$5上調至HK$10顯著提升期均投注額'
                : 'Unit bet increase from HK$5 to HK$10 in Nov 2010 permanently lifted per-draw turnover'
            }
            chartId="marksix_ops_fin"
            option={statutoryOption}
            height={340}
            exportFilename="hkjc_marksix_financials"
            onExportCsv={() =>
              downloadCsv('hkjc_marksix_financials', slice, [
                { key: 'fy', header: 'Fiscal Year', getValue: (r) => r.fy },
                { key: 'marksix_turnover_hkdb', header: 'Mark Six Turnover (HK$B)', getValue: (r) => r.marksix_turnover_hkdb },
                { key: 'prize_pool_hkdb', header: 'Prize Pool 54% (HK$B)', getValue: (r) => r.prize_pool_hkdb },
                { key: 'lottery_duty_hkdb', header: 'Lottery Duty 25% (HK$B)', getValue: (r) => r.lottery_duty_hkdb },
                { key: 'lotteries_fund_hkdb', header: 'Lotteries Fund 15% (HK$B)', getValue: (r) => r.lotteries_fund_hkdb },
                { key: 'club_commission_hkdb', header: 'HKJC Commission 6% (HK$B)', getValue: (r) => r.club_commission_hkdb },
              ])
            }
          />
        </div>

        <ChartCard
          title={lang === 'zh' ? `法定分配結構 (${latest.fy})` : `Statutory Split (${latest.fy})`}
          subtitle={lang === 'zh' ? `總額 ${fmtCurrencyB(latest.marksix_turnover_hkdb, lang, 1)}` : `Total ${fmtCurrencyB(latest.marksix_turnover_hkdb, lang, 1)}`}
          chartId="marksix_ops_fin"
          option={statutoryDonut}
          height={340}
          exportFilename={`hkjc_marksix_split_${latest.fy_short.replace('/', '_')}`}
        />
      </div>
    </div>
  );
}
