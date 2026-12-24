import { useEffect, type ReactNode } from 'react';
import { Download, FileSpreadsheet, Info, X } from 'lucide-react';
import { useDashboard } from '../../context/DashboardContext';
import { t } from '../../i18n/translations';

export interface ChartModalShellProps {
  open: boolean;
  title: string;
  subtitle?: string;
  coverageText?: string;
  onClose: () => void;
  onDownloadPng?: () => void;
  onDownloadCsv?: () => void;
  onOpenMethodology?: () => void;
  headerRight?: ReactNode;
  children: ReactNode;
}

export function ChartModalShell({
  open,
  title,
  subtitle,
  coverageText,
  onClose,
  onDownloadPng,
  onDownloadCsv,
  onOpenMethodology,
  headerRight,
  children,
}: ChartModalShellProps) {
  const { lang, provenanceChartId } = useDashboard();
  const text = t(lang);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      // If ProvenanceDrawer (z-[60]) is stacked above, let it handle Escape first.
      if (e.key === 'Escape' && !provenanceChartId) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose, provenanceChartId]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 backdrop-blur-xs sm:items-center sm:p-4 lg:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${text.enlargeChart}: ${title}`}
    >
      <div
        className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-t-3xl border shadow-2xl sm:rounded-2xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile bottom-sheet drag handle */}
        <div
          className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full sm:hidden"
          style={{ backgroundColor: 'var(--border-strong)' }}
        />

        {/* Sticky Modal Header */}
        <div
          className="flex flex-col justify-between gap-3 border-b px-4 py-3.5 sm:flex-row sm:items-start sm:px-6 sm:py-4"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="min-w-0 flex-1">
            {onOpenMethodology ? (
              <button
                type="button"
                onClick={onOpenMethodology}
                className="group/title inline-flex items-start gap-1.5 text-left text-base font-bold tracking-tight transition-opacity hover:opacity-85 sm:text-xl cursor-pointer"
                style={{ color: 'var(--text-primary)' }}
                title={text.provenanceBtn}
              >
                <span>{title}</span>
                <Info
                  className="mt-1 h-4 w-4 shrink-0 transition-colors"
                  style={{ color: 'var(--hkjc-green)' }}
                />
              </button>
            ) : (
              <h2
                className="text-base font-bold tracking-tight sm:text-xl"
                style={{ color: 'var(--text-primary)' }}
              >
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="mt-0.5 text-xs leading-relaxed sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
                {subtitle}
              </p>
            )}
            {coverageText && (
              <p className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {coverageText}
              </p>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {headerRight}

            {onDownloadPng && (
              <button
                type="button"
                onClick={onDownloadPng}
                className="inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-opacity hover:opacity-85 cursor-pointer"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface-alt)',
                  color: 'var(--text-primary)',
                }}
                title={text.exportPng}
              >
                <Download className="h-3.5 w-3.5" style={{ color: 'var(--hkjc-navy)' }} />
                <span>PNG</span>
              </button>
            )}

            {onDownloadCsv && (
              <button
                type="button"
                onClick={onDownloadCsv}
                className="inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-opacity hover:opacity-85 cursor-pointer"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface-alt)',
                  color: 'var(--text-primary)',
                }}
                title={text.exportCsv}
              >
                <FileSpreadsheet className="h-3.5 w-3.5" style={{ color: 'var(--hkjc-green)' }} />
                <span>CSV</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-2 transition-opacity hover:opacity-80 cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-surface-alt)',
                color: 'var(--text-secondary)',
              }}
              aria-label={text.closeModal}
              title={text.closeModal}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Modal Body */}
        <div className="overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">{children}</div>
      </div>
    </div>
  );
}
