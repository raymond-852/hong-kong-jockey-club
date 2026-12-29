import React, { useCallback, useMemo, useRef, useState } from 'react';
import type { EChartsOption } from 'echarts';
import { Download, FileSpreadsheet, Flag, Info, Maximize2, RotateCcw } from 'lucide-react';
import { useDashboard } from '../../context/DashboardContext';
import { t } from '../../i18n/translations';
import { getChartPalette } from '../../utils/echartsTheme';
import { EChartsWrapper, type EChartsHandle } from './EChartsWrapper';
import { ChartModalShell } from './ChartModalShell';

interface ChartCardProps {
  title: string;
  subtitle?: string;
  chartId: string;
  option?: EChartsOption;
  height?: number;
  exportFilename: string;
  onExportCsv?: () => void;
  headerRight?: React.ReactNode;
  children?: React.ReactNode;
  footnote?: string;
}

export function ChartCard({
  title,
  subtitle,
  chartId,
  option,
  height = 340,
  exportFilename,
  onExportCsv,
  headerRight,
  children,
  footnote,
}: ChartCardProps) {
  const { lang, theme, manifest, openProvenance } = useDashboard();
  const text = t(lang);
  const chartRef = useRef<EChartsHandle | null>(null);
  const modalChartRef = useRef<EChartsHandle | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalShowMilestones, setModalShowMilestones] = useState(true);

  const audit = manifest?.charts[chartId];
  const coverageText = audit
    ? lang === 'zh'
      ? audit.coverage_zh
      : audit.coverage_en
    : undefined;

  const hasTimeAxis = useMemo(() => {
    if (!option || chartId === 'overview_waterfall') return false;
    const xAxis = option.xAxis;
    if (!xAxis || Array.isArray(xAxis)) return false;
    return xAxis.type === 'category';
  }, [option, chartId]);

  const hasMilestonesInOption = useMemo(() => {
    if (!option || !Array.isArray(option.series)) return false;
    return option.series.some((s) => {
      if (!s || typeof s !== 'object') return false;
      const rec = s as Record<string, unknown>;
      return Boolean(rec.markLine || rec.markArea);
    });
  }, [option]);

  const handleOpenModal = useCallback(() => {
    setModalShowMilestones(true);
    setModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setModalOpen(false);
  }, []);

  const modalOption = useMemo<EChartsOption | undefined>(() => {
    if (!option || !modalOpen) return undefined;
    const palette = getChartPalette(theme);

    let nextSeries = option.series;
    if (Array.isArray(option.series)) {
      nextSeries = option.series.map((s) => {
        if (!s || typeof s !== 'object') return s;
        const cloned = { ...s } as Record<string, unknown>;
        if (!modalShowMilestones) {
          if ('markLine' in cloned) cloned.markLine = undefined;
          if ('markArea' in cloned) cloned.markArea = undefined;
        }
        if (cloned.type === 'pie') {
          cloned.radius = ['40%', '66%'];
          cloned.center = ['50%', '43%'];
        }
        return cloned;
      }) as EChartsOption['series'];
    }

    const baseGrid =
      option.grid && !Array.isArray(option.grid)
        ? { ...option.grid }
        : { top: 68, right: 28, bottom: 34, left: 58, containLabel: true };

    if (hasTimeAxis) {
      baseGrid.bottom = 68;
    }

    return {
      ...option,
      series: nextSeries,
      ...(option.xAxis ? { grid: baseGrid } : {}),
      ...(hasTimeAxis
        ? {
            dataZoom: [
              { type: 'inside', xAxisIndex: 0 },
              {
                type: 'slider',
                xAxisIndex: 0,
                bottom: 8,
                height: 24,
                borderColor: palette.axisLine,
                fillerColor:
                  theme === 'dark'
                    ? 'rgba(34, 160, 115, 0.22)'
                    : 'rgba(0, 88, 60, 0.14)',
                handleStyle: {
                  color: palette.green,
                  borderColor: palette.green,
                },
                dataBackground: {
                  lineStyle: { color: palette.axisLine },
                  areaStyle: { color: palette.splitLine },
                },
                textStyle: { color: palette.textSecondary, fontSize: 11 },
              },
            ],
          }
        : {}),
    };
  }, [option, modalOpen, modalShowMilestones, hasTimeAxis, theme]);

  return (
    <>
      <section
        className="rounded-xl border transition-colors"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div
          className="flex flex-wrap items-start justify-between gap-3 border-b px-5 py-4"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="min-w-[200px] flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold leading-snug tracking-tight" style={{ color: 'var(--text-primary)' }}>
                {title}
              </h3>
              {audit && (
                <button
                  type="button"
                  onClick={() => openProvenance(chartId)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-opacity hover:opacity-85 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--hkjc-green-soft)',
                    color: 'var(--hkjc-green)',
                  }}
                  title={text.provenanceBtn}
                >
                  <Info className="h-3 w-3 shrink-0" />
                  <span>{audit.tier}</span>
                </button>
              )}
            </div>
            {subtitle && (
              <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {subtitle}
              </p>
            )}
            {coverageText && (
              <p className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {coverageText}
              </p>
            )}
          </div>

          <div className="flex max-w-full flex-wrap items-center gap-1.5">
            {headerRight}
            {audit && (
              <button
                type="button"
                onClick={() => openProvenance(chartId)}
                className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors hover:opacity-85 cursor-pointer"
                style={{
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                  backgroundColor: 'var(--bg-surface-alt)',
                }}
                title={text.provenanceBtn}
              >
                <Info className="h-3.5 w-3.5" />
                <span>{lang === 'zh' ? '來源' : 'Sources'}</span>
              </button>
            )}
            {onExportCsv && (
              <button
                type="button"
                onClick={onExportCsv}
                className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors hover:opacity-85 cursor-pointer"
                style={{
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                  backgroundColor: 'var(--bg-surface-alt)',
                }}
                title={text.exportCsv}
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                <span>CSV</span>
              </button>
            )}
            {option && (
              <button
                type="button"
                onClick={() => chartRef.current?.exportPng(exportFilename)}
                className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors hover:opacity-85 cursor-pointer"
                style={{
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                  backgroundColor: 'var(--bg-surface-alt)',
                }}
                title={text.exportPng}
              >
                <Download className="h-3.5 w-3.5" />
                <span>PNG</span>
              </button>
            )}
            {option && (
              <button
                type="button"
                onClick={handleOpenModal}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border transition-colors hover:opacity-85 cursor-pointer"
                style={{
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                  backgroundColor: 'var(--bg-surface-alt)',
                }}
                aria-label={`${text.enlargeChart}: ${title}`}
                title={text.enlargeChart}
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="p-4 sm:p-5">
          {option ? <EChartsWrapper ref={chartRef} option={option} height={height} /> : children}
          {footnote && (
            <p className="mt-3 text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              {footnote}
            </p>
          )}
        </div>
      </section>

      {option && (
        <ChartModalShell
          open={modalOpen}
          title={title}
          subtitle={subtitle}
          coverageText={coverageText}
          onClose={handleCloseModal}
          onDownloadPng={() => modalChartRef.current?.exportPng(`${exportFilename}_enlarged`)}
          onDownloadCsv={onExportCsv}
          onOpenMethodology={audit ? () => openProvenance(chartId) : undefined}
          headerRight={headerRight}
        >
          {(hasTimeAxis || hasMilestonesInOption) && (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {hasMilestonesInOption && (
                  <button
                    type="button"
                    onClick={() => setModalShowMilestones((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer"
                    style={{
                      borderColor: modalShowMilestones ? 'var(--hkjc-gold)' : 'var(--border-subtle)',
                      backgroundColor: modalShowMilestones ? 'var(--hkjc-gold-soft)' : 'var(--bg-surface-alt)',
                      color: modalShowMilestones ? 'var(--hkjc-gold)' : 'var(--text-secondary)',
                    }}
                  >
                    <Flag className="h-3.5 w-3.5" />
                    <span>{modalShowMilestones ? text.milestonesOn : text.milestonesOff}</span>
                  </button>
                )}
                {hasTimeAxis && (
                  <button
                    type="button"
                    onClick={() => modalChartRef.current?.resetZoom()}
                    className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-opacity hover:opacity-85 cursor-pointer"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: 'var(--bg-surface-alt)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{text.resetZoom}</span>
                  </button>
                )}
              </div>
              {hasTimeAxis && (
                <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {text.zoomHint}
                </span>
              )}
            </div>
          )}

          {modalOption && (
            <EChartsWrapper
              ref={modalChartRef}
              option={modalOption}
              className="h-[46vh] min-h-[360px] sm:h-[56vh]"
            />
          )}

          {footnote && (
            <p className="mt-3 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              {footnote}
            </p>
          )}
        </ChartModalShell>
      )}
    </>
  );
}
