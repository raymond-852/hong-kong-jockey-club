import type { MarkAreaComponentOption, MarkLineComponentOption } from 'echarts';
import type { Lang, Milestone, ThemeMode } from '../types/dataset';

export interface ChartPalette {
  green: string;
  navy: string;
  gold: string;
  crimson: string;
  teal: string;
  slate: string;
  amber: string;
  purple: string;
  textPrimary: string;
  textSecondary: string;
  axisLine: string;
  splitLine: string;
  tooltipBg: string;
  tooltipBorder: string;
  canvasBg: string;
  covidBand: string;
}

export function getChartPalette(theme: ThemeMode): ChartPalette {
  if (theme === 'dark') {
    return {
      green: '#22a073',
      navy: '#5c96e6',
      gold: '#d4b064',
      crimson: '#e06c6d',
      teal: '#2dd4bf',
      slate: '#94a3b8',
      amber: '#f59e0b',
      purple: '#a78bfa',
      textPrimary: '#f1f5f3',
      textSecondary: '#9fb2aa',
      axisLine: '#355046',
      splitLine: '#1f332c',
      tooltipBg: '#16241f',
      tooltipBorder: '#355046',
      canvasBg: '#131f1b',
      covidBand: 'rgba(224, 108, 109, 0.14)',
    };
  }
  return {
    green: '#00583c',
    navy: '#002f6c',
    gold: '#b89146',
    crimson: '#9e2a2b',
    teal: '#0f766e',
    slate: '#64748b',
    amber: '#d97706',
    purple: '#6d28d9',
    textPrimary: '#14221d',
    textSecondary: '#52625c',
    axisLine: '#d1cbbd',
    splitLine: '#ece8df',
    tooltipBg: '#ffffff',
    tooltipBorder: '#d1cbbd',
    canvasBg: '#ffffff',
    covidBand: 'rgba(158, 42, 43, 0.08)',
  };
}

const SHORT_MILESTONE_LABELS: Record<string, { en: string; zh: string }> = {
  sars_2003: { en: 'SARS', zh: '沙士' },
  football_launch: { en: 'Football', zh: '足球推出' },
  duty_reform_2006: { en: 'Duty Reform', zh: '稅制改革' },
  commingling_2013: { en: 'Commingling', zh: '匯合彩池' },
  conghua_2018: { en: 'Conghua', zh: '從化馬場' },
  sfbd_2023: { en: 'SFBD', zh: '額外足球稅' },
  record_2025: { en: 'Record', zh: '3317億新高' },
};

export function buildMilestoneMarkLines(
  milestones: Milestone[],
  visibleFyShorts: string[],
  showMilestones: boolean,
  lang: Lang,
  palette: ChartPalette
): { markLine?: MarkLineComponentOption; markArea?: MarkAreaComponentOption } {
  if (!showMilestones) return { markLine: undefined, markArea: undefined };
  const fySet = new Set(visibleFyShorts);
  const lastVisibleFy = visibleFyShorts[visibleFyShorts.length - 1];

  const lineData: NonNullable<MarkLineComponentOption['data']> = milestones
    .filter((m) => !m.fy_end_short && fySet.has(m.fy_short))
    .map((m) => {
      const shortLbl = SHORT_MILESTONE_LABELS[m.id];
      const text = shortLbl ? (lang === 'zh' ? shortLbl.zh : shortLbl.en) : lang === 'zh' ? m.label_zh : m.label_en;
      const isRightEdge = m.fy_short === lastVisibleFy;
      return {
        xAxis: m.fy_short,
        name: text,
        label: {
          show: true,
          formatter: text,
          position: isRightEdge ? ('insideEndBottom' as const) : ('insideEndTop' as const),
          rotate: 90,
          align: 'right' as const,
          verticalAlign: isRightEdge ? ('bottom' as const) : ('top' as const),
          fontSize: 9.5,
          fontWeight: 600,
          color: palette.textSecondary,
          backgroundColor: palette.tooltipBg,
          borderColor: palette.axisLine,
          borderWidth: 1,
          borderRadius: 3,
          padding: [2, 4],
          distance: 4,
        },
      };
    });

  const areaData: NonNullable<MarkAreaComponentOption['data']> = milestones
    .filter((m) => m.fy_end_short && (fySet.has(m.fy_short) || fySet.has(m.fy_end_short)))
    .map((m) => {
      const start = fySet.has(m.fy_short) ? m.fy_short : visibleFyShorts[0];
      const end = m.fy_end_short && fySet.has(m.fy_end_short) ? m.fy_end_short : lastVisibleFy;
      return [
        {
          name: lang === 'zh' ? '疫情期' : 'COVID-19',
          xAxis: start,
          itemStyle: { color: palette.covidBand },
          label: {
            show: true,
            position: 'top' as const,
            color: palette.crimson,
            fontSize: 9.5,
            fontWeight: 600,
            distance: 4,
          },
        },
        { xAxis: end },
      ];
    });

  return {
    markLine: lineData.length
      ? {
          symbol: ['none', 'none'],
          silent: true,
          lineStyle: { type: 'dashed' as const, color: palette.gold, width: 1.1, opacity: 0.75 },
          data: lineData,
        }
      : undefined,
    markArea: areaData.length
      ? {
          silent: true,
          data: areaData,
        }
      : undefined,
  };
}

export function baseChartGrid(hasLegend = true) {
  return {
    top: hasLegend ? 72 : 30,
    right: 28,
    bottom: 34,
    left: 58,
    containLabel: true,
  };
}
