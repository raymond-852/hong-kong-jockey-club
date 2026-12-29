import { useMemo } from 'react';
import type { EChartsOption } from 'echarts';
import { Banknote, Flag } from 'lucide-react';
import { useDashboard } from '../../context/DashboardContext';
import { t } from '../../i18n/translations';
import { baseChartGrid, buildMilestoneMarkLines, getChartPalette } from '../../utils/echartsTheme';
import { computeSeriesYoy, downloadCsv, fmtCurrencyB, fmtCurrencyM, fmtInt, fmtMillions, formatSpanCagr } from '../../utils/formatters';
import { ChartCard } from '../charts/ChartCard';
import { KpiCard } from '../common/KpiCard';
import { SectionHeading } from '../common/SectionHeading';

export function RacingView() {
  const { dataset, startIdx, endIdx, displayMode, showMilestones, lang, theme } = useDashboard();
  if (!dataset) return null;

  const text = t(lang);
  const palette = getChartPalette(theme);
  const slice = dataset.racing.slice(startIdx, endIdx + 1);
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

  const racingCagrTag = formatSpanCagr(slice, (r) => r.total_racing_turnover_hkdb, lang);
  const comminglingCagrTag = formatSpanCagr(slice, (r) => r.commingling_turnover_hkdb, lang);
  const localRacesYoy = computeSeriesYoy(dataset.racing, endIdx, (r) => r.local_races);
  const localRacesCagrTag = formatSpanCagr(slice, (r) => r.local_races, lang);
  const attendanceCagrTag = formatSpanCagr(slice, (r) => r.racecourse_attendance_m, lang);

  // Ops Chart 1: Race Meetings, Local Races & Simulcast Expansion
  const meetingsOption = useMemo<EChartsOption>(() => {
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
          name: lang === 'zh' ? '場次 (Races)' : 'Races',
          nameTextStyle: { color: palette.textSecondary, fontSize: 11 },
          axisLabel: { color: palette.textSecondary, fontSize: 11 },
          splitLine: { lineStyle: { color: palette.splitLine } },
        },
        {
          type: 'value',
          name: lang === 'zh' ? '賽馬日 / 轉播日' : 'Meetings / Days',
          nameTextStyle: { color: palette.textSecondary, fontSize: 11 },
          axisLabel: { color: palette.textSecondary, fontSize: 11 },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: lang === 'zh' ? '本地賽事總場數' : 'Local Races',
          type: 'bar',
          barMaxWidth: 22,
          itemStyle: { color: palette.green, borderRadius: [3, 3, 0, 0] },
          data: slice.map((r) => r.local_races),
          markLine,
          markArea,
        },
        {
          name: lang === 'zh' ? '越洋轉播場數 (FY21/22+)' : 'Simulcast Races (FY21/22+)',
          type: 'bar',
          barMaxWidth: 22,
          itemStyle: { color: palette.teal, borderRadius: [3, 3, 0, 0] },
          data: slice.map((r) => r.simulcast_races),
        },
        {
          name: lang === 'zh' ? '本地賽馬日數' : 'Local Race Meetings',
          type: 'line',
          yAxisIndex: 1,
          smooth: false,
          itemStyle: { color: palette.navy },
          lineStyle: { width: 2.5 },
          data: slice.map((r) => r.local_meetings),
        },
        {
          name: lang === 'zh' ? '越洋轉播日數 (FY09/10+)' : 'Simulcast Days (FY09/10+)',
          type: 'line',
          yAxisIndex: 1,
          smooth: false,
          itemStyle: { color: palette.gold },
          lineStyle: { width: 2.5, type: 'dashed' },
          data: slice.map((r) => r.simulcast_days),
        },
      ],
    };
  }, [lang, markArea, markLine, palette, slice, visibleFys]);

  // Ops Chart 2: Racehorse Class Distribution (FY25/26 Snapshot)
  const classOption = useMemo<EChartsOption>(() => {
    const classes = dataset.racingClasses;
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: palette.tooltipBg,
        borderColor: palette.tooltipBorder,
        textStyle: { color: palette.textPrimary, fontSize: 12 },
      },
      legend: { top: 6, textStyle: { color: palette.textSecondary, fontSize: 11 } },
      grid: { top: 44, right: 56, bottom: 28, left: 10, containLabel: true },
      xAxis: [
        {
          type: 'value',
          name: lang === 'zh' ? '場次' : 'Races',
          axisLabel: { color: palette.textSecondary, fontSize: 11 },
          splitLine: { lineStyle: { color: palette.splitLine } },
        },
      ],
      yAxis: {
        type: 'category',
        inverse: true,
        data: classes.map((c) => (lang === 'zh' ? `${c.label_zh} (${c.rating_band})` : `${c.race_class} (${c.rating_band})`)),
        axisLine: { lineStyle: { color: palette.axisLine } },
        axisLabel: { color: palette.textPrimary, fontSize: 11 },
      },
      series: [
        {
          name: lang === 'zh' ? '2025/26馬季場次' : 'FY25/26 Races',
          type: 'bar',
          barMaxWidth: 22,
          itemStyle: {
            color: (params: unknown) => {
              const idx = (params as { dataIndex: number }).dataIndex;
              const colors = [palette.gold, palette.navy, palette.navy, palette.green, palette.green, palette.teal, palette.purple];
              return colors[idx % colors.length];
            },
            borderRadius: [0, 4, 4, 0],
          },
          label: {
            show: true,
            position: 'right',
            color: palette.textPrimary,
            fontSize: 11,
            formatter: (p: unknown) => {
              const idx = (p as { dataIndex: number }).dataIndex;
              const c = classes[idx];
              return `${c.season_races_fy25_26} (${c.share_pct}%) · ${fmtCurrencyM(c.avg_prize_hkdm, lang, 2)}`;
            },
          },
          data: classes.map((c) => c.season_races_fy25_26),
        },
      ],
    };
  }, [dataset.racingClasses, lang, palette]);

  // Fin Chart 1: Racing Turnover Decomposition (Local vs Commingling vs Simulcast) + Duty / Unit Economics
  const racingFinOption = useMemo<EChartsOption>(() => {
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
        yAxis: [
          {
            type: 'value',
            name: lang === 'zh' ? '每賽馬日 (百萬港元)' : 'HK$M / Meeting',
            axisLabel: { color: palette.textSecondary },
            splitLine: { lineStyle: { color: palette.splitLine } },
          },
          {
            type: 'value',
            name: lang === 'zh' ? '每場賽事 (百萬港元)' : 'HK$M / Race',
            axisLabel: { color: palette.textSecondary },
            splitLine: { show: false },
          },
        ],
        series: [
          {
            name: lang === 'zh' ? '每賽馬日投注額 (HK$M)' : 'Turnover per Meeting (HK$M)',
            type: 'bar',
            barMaxWidth: 24,
            itemStyle: { color: palette.green, borderRadius: [3, 3, 0, 0] },
            data: slice.map((r) => r.turnover_per_meeting_hkdm),
            markLine,
            markArea,
          },
          {
            name: lang === 'zh' ? '每場本地賽投注額 (HK$M)' : 'Turnover per Local Race (HK$M)',
            type: 'line',
            yAxisIndex: 1,
            smooth: true,
            itemStyle: { color: palette.gold },
            lineStyle: { width: 2.5 },
            data: slice.map((r) => r.turnover_per_race_hkdm),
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
            name: lang === 'zh' ? '賽馬總投注額按年%' : 'Total Racing YoY%',
            type: 'bar',
            itemStyle: { color: palette.green, borderRadius: [3, 3, 0, 0] },
            data: finSlice.map((r) => r.racing_yoy_pct),
            markLine,
            markArea,
          },
          {
            name: lang === 'zh' ? '匯合彩池按年%' : 'Commingling YoY%',
            type: 'line',
            smooth: true,
            itemStyle: { color: palette.gold },
            lineStyle: { width: 2.5 },
            data: slice.map((r) => r.commingling_yoy_pct),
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
      yAxis: [
        {
          type: 'value',
          max: isShare ? 100 : undefined,
          name: isShare ? '%' : lang === 'zh' ? '十億港元 (HK$B)' : 'HK$ Billions',
          axisLabel: { color: palette.textSecondary, formatter: isShare ? '{value}%' : '{value}' },
          splitLine: { lineStyle: { color: palette.splitLine } },
        },
        ...(isShare
          ? []
          : [
              {
                type: 'value' as const,
                name: lang === 'zh' ? '賽馬博彩稅 (HK$B)' : 'Racing Duty (HK$B)',
                axisLabel: { color: palette.textSecondary },
                splitLine: { show: false },
              },
            ]),
      ],
      series: [
        {
          name: lang === 'zh' ? '本地賽馬彩池' : 'Local Racing Pool',
          type: 'bar',
          stack: 'rc',
          barMaxWidth: 24,
          itemStyle: { color: palette.green },
          data: slice.map((r) =>
            isShare
              ? Number(((r.local_racing_turnover_hkdb / r.total_racing_turnover_hkdb) * 100).toFixed(1))
              : r.local_racing_turnover_hkdb
          ),
          markLine,
          markArea,
        },
        {
          name: lang === 'zh' ? '海外匯合彩池 (FY13/14+)' : 'Commingling (FY13/14+)',
          type: 'bar',
          stack: 'rc',
          barMaxWidth: 24,
          itemStyle: { color: palette.gold },
          data: slice.map((r) => (isShare ? r.commingling_share_pct : r.commingling_turnover_hkdb)),
        },
        {
          name: lang === 'zh' ? '越洋轉播投注 (FY13/14+)' : 'Simulcast Pool (FY13/14+)',
          type: 'bar',
          stack: 'rc',
          barMaxWidth: 24,
          itemStyle: { color: palette.teal, borderRadius: [3, 3, 0, 0] },
          data: slice.map((r) => (isShare ? r.simulcast_share_pct : r.simulcast_turnover_hkdb)),
        },
        ...(isShare
          ? []
          : [
              {
                name: lang === 'zh' ? '賽馬博彩稅 (右軸)' : 'Racing Betting Duty (RHS)',
                type: 'line' as const,
                yAxisIndex: 1,
                smooth: true,
                itemStyle: { color: palette.navy },
                lineStyle: { width: 2.5 },
                data: slice.map((r) => r.racing_duty_hkdb),
              },
            ]),
      ],
    };
  }, [displayMode, finSlice, lang, markArea, markLine, palette, slice, visibleFys]);

  // Attendance & Tourism chart inside Racing
  const attendanceOption = useMemo<EChartsOption>(() => {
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
          name: lang === 'zh' ? '總入場 (百萬人次)' : 'Total Attendance (M)',
          axisLabel: { color: palette.textSecondary },
          splitLine: { lineStyle: { color: palette.splitLine } },
        },
        {
          type: 'value',
          name: lang === 'zh' ? '旅客入場 (千人次)' : 'Tourists (K)',
          axisLabel: { color: palette.textSecondary },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: lang === 'zh' ? '馬場總入場人次 (百萬)' : 'Total Racecourse Attendance (M)',
          type: 'line',
          smooth: true,
          areaStyle: { color: theme === 'dark' ? 'rgba(34,160,115,0.18)' : 'rgba(0,88,60,0.12)' },
          itemStyle: { color: palette.green },
          lineStyle: { width: 2.5 },
          data: slice.map((r) => r.racecourse_attendance_m),
          markLine,
          markArea,
        },
        {
          name: lang === 'zh' ? '內地及海外旅客 (千人次, FY23/24+)' : 'Mainland & Overseas Tourists (K, FY23/24+)',
          type: 'bar',
          yAxisIndex: 1,
          barMaxWidth: 26,
          itemStyle: { color: palette.gold, borderRadius: [3, 3, 0, 0] },
          data: slice.map((r) => r.tourist_visits_k),
        },
      ],
    };
  }, [lang, markArea, markLine, palette, slice, theme, visibleFys]);

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label={lang === 'zh' ? `賽馬投注總額 (${latest.fy})` : `Racing Turnover (${latest.fy})`}
          value={fmtCurrencyB(latest.total_racing_turnover_hkdb, lang, 1)}
          yoyPct={latestFin.racing_yoy_pct}
          sublabel={
            lang === 'zh'
              ? `佔馬會總投注額 ${latestFin.racing_share_pct}% · 每賽馬日 ${fmtCurrencyM(latest.turnover_per_meeting_hkdm, lang, 0)}`
              : `${latestFin.racing_share_pct}% of Total HKJC Turnover · ${fmtCurrencyM(latest.turnover_per_meeting_hkdm, lang, 0)}/meeting`
          }
          secondaryTag={racingCagrTag}
          accent="green"
        />
        <KpiCard
          label={lang === 'zh' ? `匯合彩池投注 (${latest.fy})` : `Commingling Turnover (${latest.fy})`}
          value={fmtCurrencyB(latest.commingling_turnover_hkdb, lang, 1)}
          yoyPct={latest.commingling_yoy_pct}
          sublabel={
            latest.commingling_share_pct !== null
              ? lang === 'zh'
                ? `佔賽馬總額 ${latest.commingling_share_pct}%（覆蓋26國逾60夥伴）`
                : `${latest.commingling_share_pct}% of Racing (26 countries, 60+ partners)`
              : lang === 'zh'
                ? '匯合彩池於FY2013/14推出'
                : 'Commingling launched in FY2013/14'
          }
          secondaryTag={comminglingCagrTag}
          accent="gold"
        />
        <KpiCard
          label={lang === 'zh' ? `本地及越洋轉播賽事 (${latest.fy})` : `Local & Simulcast Races (${latest.fy})`}
          value={`${fmtInt(latest.local_races)} / ${latest.simulcast_races ? fmtInt(latest.simulcast_races) : '—'}`}
          yoyPct={localRacesYoy}
          sublabel={
            lang === 'zh'
              ? `${latest.local_meetings} 本地賽馬日 · ${latest.simulcast_days ?? '—'} 越洋轉播日`
              : `${latest.local_meetings} local meetings · ${latest.simulcast_days ?? '—'} simulcast days`
          }
          secondaryTag={localRacesCagrTag}
          accent="navy"
        />
        <KpiCard
          label={lang === 'zh' ? `馬場入場及賽馬旅遊 (${latest.fy})` : `Racecourse Attendance (${latest.fy})`}
          value={fmtMillions(latest.racecourse_attendance_m, lang)}
          yoyPct={latest.attendance_yoy_pct}
          sublabel={
            latest.tourist_visits_k !== null
              ? lang === 'zh'
                ? `含 ${fmtInt(latest.tourist_visits_k * 1000)} 內地及海外旅客`
                : `Incl. ${fmtInt(latest.tourist_visits_k * 1000)} tourist visits`
              : lang === 'zh'
                ? `每賽馬日平均 ${fmtInt(latest.attendance_per_meeting)} 人`
                : `Avg ${fmtInt(latest.attendance_per_meeting)} / meeting`
          }
          secondaryTag={attendanceCagrTag}
          accent="teal"
        />
      </div>

      {/* OPERATIONS SECTION */}
      <SectionHeading
        eyebrow={text.tabs.racing}
        title={text.sectionOps}
        description={
          lang === 'zh'
            ? '本地賽馬日及場次、越洋轉播配額擴展、賽事班次評分金字塔與馬場入場復甦'
            : 'Local race meetings & race counts, overseas simulcast expansion, handicap class pyramid, and racecourse attendance'
        }
        icon={<Flag className="h-3.5 w-3.5" />}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard
          title={lang === 'zh' ? '賽馬日、本地賽事及越洋轉播擴展' : 'Race Meetings, Local Races & Simulcast Expansion'}
          subtitle={
            lang === 'zh'
              ? '本地賽馬日由78增至88日；越洋轉播日上限於2025/26擴至53日（約490場海外賽事）'
              : 'Local meetings rose 78 → 88; statutory simulcast quota expanded to 53 days (~490 overseas races) in FY25/26'
          }
          chartId="racing_meetings_simulcast"
          option={meetingsOption}
          height={340}
          exportFilename="hkjc_racing_meetings_simulcast"
          onExportCsv={() =>
            downloadCsv('hkjc_racing_meetings_simulcast', slice, [
              { key: 'fy', header: 'Fiscal Year', getValue: (r) => r.fy },
              { key: 'local_meetings', header: 'Local Meetings', getValue: (r) => r.local_meetings },
              { key: 'local_races', header: 'Local Races', getValue: (r) => r.local_races },
              { key: 'simulcast_days', header: 'Simulcast Days', getValue: (r) => r.simulcast_days },
              { key: 'simulcast_races', header: 'Simulcast Races', getValue: (r) => r.simulcast_races },
            ])
          }
        />

        <ChartCard
          title={lang === 'zh' ? '馬場總入場人次與賽馬旅遊訪客' : 'Racecourse Attendance & Racing Tourism'}
          subtitle={
            lang === 'zh'
              ? '沙田及跑馬地馬場25年入場走勢，呈現疫情閉門衝擊及2025/26旅客破40萬新高'
              : '25-year combined Sha Tin & Happy Valley attendance showing COVID bubble trough and record 401K tourist surge'
          }
          chartId="venues_attendance_nongaming"
          option={attendanceOption}
          height={340}
          exportFilename="hkjc_racing_attendance"
          onExportCsv={() =>
            downloadCsv('hkjc_racing_attendance', slice, [
              { key: 'fy', header: 'Fiscal Year', getValue: (r) => r.fy },
              { key: 'racecourse_attendance_m', header: 'Attendance (Millions)', getValue: (r) => r.racecourse_attendance_m },
              { key: 'attendance_per_meeting', header: 'Avg Attendance per Meeting', getValue: (r) => r.attendance_per_meeting },
              { key: 'tourist_visits_k', header: 'Tourist Visits (Thousands)', getValue: (r) => r.tourist_visits_k },
            ])
          }
        />
      </div>

      {/* Racehorse Class Pyramid */}
      <ChartCard
        title={lang === 'zh' ? '香港本地賽馬班次結構及平均獎金（2025/26馬季）' : 'Racehorse Class Distribution & Average Prize Money (FY2025/26)'}
        subtitle={
          lang === 'zh'
            ? '第四班（評分40–60）佔全季本地賽事近47%，為自購新馬起步評分52之核心骨幹'
            : 'Class 4 (rating 40–60) forms 46.9% of local races as standard imported Privately Purchased Griffins debut on rating 52'
        }
        chartId="racing_classes"
        option={classOption}
        height={320}
        exportFilename="hkjc_racing_classes_fy25_26"
        onExportCsv={() =>
          downloadCsv('hkjc_racing_classes_fy25_26', dataset.racingClasses, [
            { key: 'race_class', header: 'Race Class', getValue: (r) => r.race_class },
            { key: 'rating_band', header: 'Rating Band', getValue: (r) => r.rating_band },
            { key: 'season_races_fy25_26', header: 'FY25/26 Races', getValue: (r) => r.season_races_fy25_26 },
            { key: 'share_pct', header: 'Share (%)', getValue: (r) => r.share_pct },
            { key: 'avg_prize_hkdm', header: 'Avg Prize Money (HK$M)', getValue: (r) => r.avg_prize_hkdm },
          ])
        }
      />

      {/* FINANCIALS SECTION */}
      <SectionHeading
        eyebrow={text.tabs.racing}
        title={text.sectionFin}
        description={
          lang === 'zh'
            ? '本地彩池、匯合彩池與越洋轉播投注結構、賽馬博彩稅及單位賽事效益（支援頂部視角切換）'
            : 'Local pool, international commingling & simulcast turnover mix, racing duty, and per-meeting/per-race unit economics'
        }
        icon={<Banknote className="h-3.5 w-3.5" />}
      />

      <ChartCard
        title={
          displayMode === 'unit'
            ? lang === 'zh'
              ? '賽馬單位效益：每賽馬日及每場賽事平均投注額'
              : 'Racing Unit Economics: Turnover per Race Meeting & per Local Race'
            : lang === 'zh'
              ? '賽馬投注分項（本地／匯合彩池／越洋轉播）及賽馬博彩稅'
              : 'Racing Turnover Decomposition (Local / Commingling / Simulcast) & Betting Duty'
        }
        subtitle={
          lang === 'zh'
            ? '匯合彩池佔賽馬總額由2013/14之2.4%躍升至2025/26之24.0%，成為增長核心引擎'
            : 'International commingling scaled from 2.4% of racing turnover in FY13/14 to 24.0% in FY25/26'
        }
        chartId="racing_turnover_mix"
        option={racingFinOption}
        height={360}
        exportFilename="hkjc_racing_financials"
        onExportCsv={() =>
          downloadCsv('hkjc_racing_financials', slice, [
            { key: 'fy', header: 'Fiscal Year', getValue: (r) => r.fy },
            { key: 'total_racing_turnover_hkdb', header: 'Total Racing Turnover (HK$B)', getValue: (r) => r.total_racing_turnover_hkdb },
            { key: 'local_racing_turnover_hkdb', header: 'Local Pool (HK$B)', getValue: (r) => r.local_racing_turnover_hkdb },
            { key: 'commingling_turnover_hkdb', header: 'Commingling (HK$B)', getValue: (r) => r.commingling_turnover_hkdb },
            { key: 'simulcast_turnover_hkdb', header: 'Simulcast (HK$B)', getValue: (r) => r.simulcast_turnover_hkdb },
            { key: 'racing_duty_hkdb', header: 'Racing Betting Duty (HK$B)', getValue: (r) => r.racing_duty_hkdb },
            { key: 'turnover_per_meeting_hkdm', header: 'Turnover per Meeting (HK$M)', getValue: (r) => r.turnover_per_meeting_hkdm },
            { key: 'turnover_per_race_hkdm', header: 'Turnover per Race (HK$M)', getValue: (r) => r.turnover_per_race_hkdm },
          ])
        }
      />
    </div>
  );
}
