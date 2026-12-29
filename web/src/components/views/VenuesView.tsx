import { useMemo } from 'react';
import type { EChartsOption } from 'echarts';
import { AlertCircle, Banknote, Building2, MapPin } from 'lucide-react';
import { useDashboard } from '../../context/DashboardContext';
import { t } from '../../i18n/translations';
import { baseChartGrid, buildMilestoneMarkLines, getChartPalette } from '../../utils/echartsTheme';
import { computeSeriesYoy, downloadCsv, fmtCurrencyB, fmtInt, fmtMillions, formatSpanCagr } from '../../utils/formatters';
import { ChartCard } from '../charts/ChartCard';
import { KpiCard } from '../common/KpiCard';
import { SectionHeading } from '../common/SectionHeading';

export function VenuesView() {
  const { dataset, startIdx, endIdx, showMilestones, lang, theme } = useDashboard();
  if (!dataset) return null;

  const text = t(lang);
  const palette = getChartPalette(theme);
  const slice = dataset.venues.slice(startIdx, endIdx + 1);
  const latest = slice[slice.length - 1];
  const latestWithNonGaming = [...slice].reverse().find((r) => r.non_gaming_revenue_hkdb !== null) ?? latest;
  const latestNonGamingIdx = dataset.venues.findIndex((r) => r.fy === latestWithNonGaming.fy);
  const attYoy = computeSeriesYoy(dataset.venues, endIdx, (r) => r.racecourse_attendance_m);
  const attCagrTag = formatSpanCagr(slice, (r) => r.racecourse_attendance_m, lang);
  const touristYoy = computeSeriesYoy(dataset.venues, endIdx, (r) => r.tourist_visits_k);
  const touristCagrTag = formatSpanCagr(slice, (r) => r.tourist_visits_k, lang);
  const nonGamingYoy = computeSeriesYoy(dataset.venues, latestNonGamingIdx, (r) => r.non_gaming_revenue_hkdb);
  const nonGamingCagrTag = formatSpanCagr(slice, (r) => r.non_gaming_revenue_hkdb, lang);
  const visibleFys = slice.map((r) => r.fy_short);

  const { markLine, markArea } = buildMilestoneMarkLines(
    dataset.milestones,
    visibleFys,
    showMilestones,
    lang,
    palette
  );

  // Ops Chart: Racecourse Attendance + Inbound Tourists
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
          name: lang === 'zh' ? '馬場總入場 (百萬)' : 'Attendance (M)',
          axisLabel: { color: palette.textSecondary },
          splitLine: { lineStyle: { color: palette.splitLine } },
        },
        {
          type: 'value',
          name: lang === 'zh' ? '旅客 (千人次)' : 'Tourists (K)',
          axisLabel: { color: palette.textSecondary },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: lang === 'zh' ? '沙田及跑馬地總入場人次 (百萬)' : 'Combined Racecourse Attendance (M)',
          type: 'line',
          smooth: true,
          areaStyle: { color: theme === 'dark' ? 'rgba(34,160,115,0.18)' : 'rgba(0,88,60,0.12)' },
          itemStyle: { color: palette.green },
          lineStyle: { width: 2.8 },
          data: slice.map((r) => r.racecourse_attendance_m),
          markLine,
          markArea,
        },
        {
          name: lang === 'zh' ? '內地及海外賽馬旅客 (千人次, FY23/24+)' : 'Mainland & Overseas Tourists (K, FY23/24+)',
          type: 'bar',
          yAxisIndex: 1,
          barMaxWidth: 26,
          itemStyle: { color: palette.gold, borderRadius: [3, 3, 0, 0] },
          data: slice.map((r) => r.tourist_visits_k),
        },
      ],
    };
  }, [lang, markArea, markLine, palette, slice, theme, visibleFys]);

  // Fin Chart: Non-Gaming Revenue (Membership Fees vs Catering/Clubhouse/Racecourse Hospitality)
  const nonGamingSlice = slice.filter((r) => r.non_gaming_revenue_hkdb !== null);
  const nonGamingOption = useMemo<EChartsOption>(() => {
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
        data: nonGamingSlice.map((r) => r.fy_short),
        axisLine: { lineStyle: { color: palette.axisLine } },
        axisLabel: { color: palette.textSecondary, fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        name: lang === 'zh' ? '十億港元 (HK$B)' : 'HK$ Billions',
        axisLabel: { color: palette.textSecondary },
        splitLine: { lineStyle: { color: palette.splitLine } },
      },
      series: [
        {
          name: lang === 'zh' ? '餐飲、會所款待、馬房及其他非博彩收入' : 'Catering, Clubhouse, Hospitality & Other',
          type: 'bar',
          stack: 'ng',
          barMaxWidth: 34,
          itemStyle: { color: palette.navy },
          data: nonGamingSlice.map((r) => r.catering_hospitality_other_hkdb),
        },
        {
          name: lang === 'zh' ? '會費收入 (Membership Fees)' : 'Membership Fees',
          type: 'bar',
          stack: 'ng',
          barMaxWidth: 34,
          itemStyle: { color: palette.gold, borderRadius: [3, 3, 0, 0] },
          data: nonGamingSlice.map((r) => r.membership_fees_hkdb),
        },
      ],
    };
  }, [lang, nonGamingSlice, palette]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label={lang === 'zh' ? `馬場總入場人次 (${latest.fy})` : `Racecourse Attendance (${latest.fy})`}
          value={fmtMillions(latest.racecourse_attendance_m, lang)}
          yoyPct={attYoy}
          sublabel={lang === 'zh' ? '沙田及跑馬地馬場全季合計' : 'Combined Sha Tin & Happy Valley season visits'}
          secondaryTag={attCagrTag}
          accent="green"
        />
        <KpiCard
          label={lang === 'zh' ? `賽馬旅遊訪客 (${latest.fy})` : `Racing Tourism Visits (${latest.fy})`}
          value={latest.tourist_visits_k !== null ? fmtInt(latest.tourist_visits_k * 1000) : '—'}
          yoyPct={touristYoy}
          sublabel={lang === 'zh' ? '內地及海外旅客入場人次' : 'Mainland & overseas racecourse tourists'}
          secondaryTag={touristCagrTag}
          accent="gold"
        />
        <KpiCard
          label={lang === 'zh' ? `非博彩總收入 (${latestWithNonGaming.fy})` : `Non-Gaming Revenue (${latestWithNonGaming.fy})`}
          value={fmtCurrencyB(latestWithNonGaming.non_gaming_revenue_hkdb, lang, 1)}
          yoyPct={nonGamingYoy}
          sublabel={
            lang === 'zh'
              ? `餐飲會所及其他 ${fmtCurrencyB(latestWithNonGaming.catering_hospitality_other_hkdb, lang, 2)} · 會費 ${fmtCurrencyB(latestWithNonGaming.membership_fees_hkdb, lang, 2)}`
              : `Hospitality/Other ${fmtCurrencyB(latestWithNonGaming.catering_hospitality_other_hkdb, lang, 2)} · Fees ${fmtCurrencyB(latestWithNonGaming.membership_fees_hkdb, lang, 2)}`
          }
          secondaryTag={nonGamingCagrTag}
          accent="navy"
        />
        <KpiCard
          label={lang === 'zh' ? '會所年度入場人數' : 'Clubhouse Annual Visits'}
          value={lang === 'zh' ? '未公開披露' : 'Undisclosed'}
          sublabel={text.notDisclosed}
          secondaryTag="Strict Null Policy"
          accent="teal"
        />
      </div>

      {/* OPERATIONS */}
      <SectionHeading
        eyebrow={text.tabs.venues}
        title={text.sectionOps}
        description={
          lang === 'zh'
            ? '馬場入場與賽馬旅遊表現、會所及馬場設施資產版圖，以及嚴謹標示未公開之會所入場數據'
            : 'Racecourse attendance & inbound tourism, HKJC venue portfolio (3 racecourses & 4 clubhouses), and transparent disclosure status'
        }
        icon={<Building2 className="h-3.5 w-3.5" />}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ChartCard
            title={lang === 'zh' ? '馬場入場人次與賽馬旅遊訪客走勢' : 'Racecourse Attendance & Inbound Racing Tourism'}
            subtitle={
              lang === 'zh'
                ? '反映2008年起馬場發展大綱成效、疫情閉門低谷（0.29M）及2025/26旅客倍增至40.1萬'
                : 'Captures Racecourse Master Plan growth, COVID trough (0.29M), and FY25/26 record 401K tourist visits'
            }
            chartId="venues_attendance_nongaming"
            option={attendanceOption}
            height={340}
            exportFilename="hkjc_venues_attendance"
            onExportCsv={() =>
              downloadCsv('hkjc_venues_attendance', slice, [
                { key: 'fy', header: 'Fiscal Year', getValue: (r) => r.fy },
                { key: 'racecourse_attendance_m', header: 'Racecourse Attendance (M)', getValue: (r) => r.racecourse_attendance_m },
                { key: 'tourist_visits_k', header: 'Tourist Visits (K)', getValue: (r) => r.tourist_visits_k },
                { key: 'clubhouse_attendance_k', header: 'Clubhouse Attendance (Undisclosed)', getValue: (r) => r.clubhouse_attendance_k },
                { key: 'major_venue_milestone_en', header: 'Venue Milestone', getValue: (r) => r.major_venue_milestone_en },
              ])
            }
          />
        </div>

        {/* Clubhouse Disclosure Honesty Panel */}
        <section
          className="flex flex-col justify-between rounded-xl border p-5"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div>
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5" style={{ color: 'var(--hkjc-gold)' }} />
              <h3 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                {lang === 'zh' ? '會所入場數據披露狀態' : 'Clubhouse Attendance Disclosure'}
              </h3>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {lang === 'zh'
                ? '香港賽馬會年報僅定期公開沙田及跑馬地馬場總入場人次與近年旅客訪客數，並未獨立公佈四大會所（跑馬地會所、沙田會所、雙魚河鄉村會所及北京會所）之年度入場人數。'
                : 'HKJC Annual Reports disclose total Sha Tin & Happy Valley racecourse attendance and recent tourist counts, but do not publish annual visitor headcounts for its four member clubhouses (Happy Valley, Sha Tin, Beas River, Beijing).'}
            </p>
            <div
              className="mt-4 rounded-lg border p-3.5 text-xs"
              style={{
                borderColor: 'var(--hkjc-gold)',
                backgroundColor: 'var(--hkjc-gold-soft)',
                color: 'var(--text-primary)',
              }}
            >
              <div className="font-semibold" style={{ color: 'var(--hkjc-gold)' }}>
                {lang === 'zh' ? '數據誠信原則（絕不估算填補）' : 'Data Integrity Policy (Zero Fabrication)'}
              </div>
              <p className="mt-1 leading-relaxed">
                {lang === 'zh'
                  ? 'ETL 數據管道將 clubhouse_attendance_k 嚴格保留為 null；並以已審計之非博彩餐飲及會所收入（FY19/20–FY25/26）及會所擴建里程碑作為客觀代理指標。'
                  : 'The ETL pipeline strictly preserves clubhouse_attendance_k as null and uses audited Non-Gaming Catering/Clubhouse revenue (FY19/20–FY25/26) and facility expansion milestones as verified proxies.'}
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 text-center">
            <div className="rounded-lg p-3" style={{ backgroundColor: 'var(--bg-surface-alt)' }}>
              <div className="text-xl font-bold tabular-nums" style={{ color: 'var(--hkjc-green)' }}>3</div>
              <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                {lang === 'zh' ? '座旗艦馬場' : 'Racecourses'}
              </div>
            </div>
            <div className="rounded-lg p-3" style={{ backgroundColor: 'var(--bg-surface-alt)' }}>
              <div className="text-xl font-bold tabular-nums" style={{ color: 'var(--hkjc-navy)' }}>4</div>
              <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                {lang === 'zh' ? '座會員會所' : 'Clubhouses'}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Venue Portfolio Grid */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {dataset.venueDirectory.map((v) => (
          <div
            key={v.id}
            className="rounded-xl border p-4"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                style={{
                  backgroundColor: v.type === 'racecourse' ? 'var(--hkjc-green-soft)' : 'var(--hkjc-navy-soft)',
                  color: v.type === 'racecourse' ? 'var(--hkjc-green)' : 'var(--hkjc-navy)',
                }}
              >
                {v.type === 'racecourse'
                  ? lang === 'zh'
                    ? '馬場'
                    : 'Racecourse'
                  : lang === 'zh'
                    ? '會員會所'
                    : 'Clubhouse'}
              </span>
              <span className="text-[11px] font-medium tabular-nums" style={{ color: 'var(--text-muted)' }}>
                {lang === 'zh' ? `${v.opened}年啟用` : `Est. ${v.opened}`}
              </span>
            </div>
            <h4 className="mt-2 text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
              {lang === 'zh' ? v.name_zh : v.name_en}
            </h4>
            <div className="mt-1 flex items-center gap-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <MapPin className="h-3 w-3" />
              <span>{lang === 'zh' ? v.location_zh : v.location_en}</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {lang === 'zh' ? v.highlight_zh : v.highlight_en}
            </p>
          </div>
        ))}
      </div>

      {/* FINANCIALS */}
      <SectionHeading
        eyebrow={text.tabs.venues}
        title={text.sectionFin}
        description={
          lang === 'zh'
            ? '非博彩總收入分項（餐飲／會所／馬場款待及其他 vs. 會員會費，涵蓋現行綜合財務摘要口徑 FY2019/20–FY2025/26）'
            : 'Non-Gaming revenue breakdown separating Catering, Clubhouse & Racecourse Hospitality from Membership Fees (FY2019/20–FY2025/26)'
        }
        icon={<Banknote className="h-3.5 w-3.5" />}
      />

      <ChartCard
        title={lang === 'zh' ? '馬場、會所及非博彩收入演變（FY2019/20–FY2025/26）' : 'Non-Gaming Revenue: Clubhouse, Catering, Hospitality & Membership'}
        subtitle={
          lang === 'zh'
            ? '隨疫後馬場重開及跑馬地新會所全面運作，非博彩收入由43億港元穩步增至57億港元'
            : 'Rebounded from HK$4.3B during COVID restrictions to HK$5.7B in FY25/26 alongside Happy Valley New Clubhouse & tourism recovery'
        }
        chartId="venues_attendance_nongaming"
        option={nonGamingOption}
        height={320}
        exportFilename="hkjc_nongaming_revenue"
        onExportCsv={() =>
          downloadCsv('hkjc_nongaming_revenue', nonGamingSlice, [
            { key: 'fy', header: 'Fiscal Year', getValue: (r) => r.fy },
            { key: 'non_gaming_revenue_hkdb', header: 'Total Non-Gaming Revenue (HK$B)', getValue: (r) => r.non_gaming_revenue_hkdb },
            { key: 'catering_hospitality_other_hkdb', header: 'Catering/Clubhouse/Hospitality/Other (HK$B)', getValue: (r) => r.catering_hospitality_other_hkdb },
            { key: 'membership_fees_hkdb', header: 'Membership Fees (HK$B)', getValue: (r) => r.membership_fees_hkdb },
          ])
        }
      />
    </div>
  );
}
