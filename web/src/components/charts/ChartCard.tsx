import React, { useRef } from 'react';
import type { EChartsOption } from 'echarts';
import { Download, FileSpreadsheet, Info } from 'lucide-react';
import { useDashboard } from '../../context/DashboardContext';
import { t } from '../../i18n/translations';
import { EChartsWrapper, type EChartsHandle } from './EChartsWrapper';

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
  const { lang, manifest, openProvenance } = useDashboard();
  const text = t(lang);
  const chartRef = useRef<EChartsHandle | null>(null);
  const audit = manifest?.charts[chartId];

  const coverageText = audit
    ? lang === 'zh'
      ? audit.coverage_zh
      : audit.coverage_en
    : undefined;

  return (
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

        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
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
  );
}
