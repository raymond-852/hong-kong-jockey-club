import { useEffect } from 'react';
import { BookOpen, ExternalLink, ShieldCheck, X } from 'lucide-react';
import { useDashboard } from '../../context/DashboardContext';
import { t } from '../../i18n/translations';

export function ProvenanceDrawer() {
  const { provenanceChartId, closeProvenance, manifest, lang } = useDashboard();

  useEffect(() => {
    if (!provenanceChartId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeProvenance();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [provenanceChartId, closeProvenance]);

  if (!provenanceChartId || !manifest) return null;

  const text = t(lang);
  const isFullRegistry = provenanceChartId === '__ALL__';
  const chartMeta = !isFullRegistry ? manifest.charts[provenanceChartId] : null;
  const sourcesList = isFullRegistry
    ? Object.values(manifest.sources)
    : (chartMeta?.source_ids ?? []).map((id) => manifest.sources[id]).filter(Boolean);

  return (
    <div
      className="fixed inset-0 z-[60] flex justify-end bg-black/40 backdrop-blur-[1px]"
      onClick={closeProvenance}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="flex h-full w-full max-w-lg flex-col border-l shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between border-b px-5 py-4"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5" style={{ color: 'var(--hkjc-green)' }} />
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              {isFullRegistry ? text.auditSummaryBtn : text.drawerTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeProvenance}
            className="rounded-lg p-1.5 transition-colors hover:opacity-75 cursor-pointer"
            style={{ color: 'var(--text-secondary)', backgroundColor: 'var(--bg-surface-alt)' }}
            aria-label={text.close}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5 text-sm">
          {chartMeta && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div
                  className="rounded-lg border p-3"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface-alt)' }}
                >
                  <div className="text-[11px] font-medium uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    {text.drawerTier}
                  </div>
                  <div className="mt-1 font-semibold" style={{ color: 'var(--hkjc-green)' }}>
                    {chartMeta.tier}
                  </div>
                </div>
                <div
                  className="rounded-lg border p-3"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface-alt)' }}
                >
                  <div className="text-[11px] font-medium uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    {text.drawerCoverage}
                  </div>
                  <div className="mt-1 text-xs font-medium leading-snug" style={{ color: 'var(--text-primary)' }}>
                    {lang === 'zh' ? chartMeta.coverage_zh : chartMeta.coverage_en}
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  {text.drawerDefinition}
                </h3>
                <p className="mt-1.5 leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                  {lang === 'zh' ? chartMeta.definition_zh : chartMeta.definition_en}
                </p>
              </div>

              <div
                className="rounded-lg border p-3.5"
                style={{
                  borderColor: 'var(--hkjc-gold)',
                  backgroundColor: 'var(--hkjc-gold-soft)',
                }}
              >
                <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--hkjc-gold)' }}>
                  {text.drawerGaps}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                  {lang === 'zh' ? chartMeta.gap_note_zh : chartMeta.gap_note_en}
                </p>
              </div>
            </>
          )}

          <div>
            <div className="flex items-center gap-1.5">
              <BookOpen className="h-4 w-4" style={{ color: 'var(--hkjc-navy)' }} />
              <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                {text.drawerSources} ({sourcesList.length})
              </h3>
            </div>
            <div className="mt-3 space-y-3">
              {sourcesList.map((src) => (
                <div
                  key={src.id}
                  className="rounded-lg border p-3.5"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-surface-alt)',
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-semibold text-xs sm:text-sm" style={{ color: 'var(--text-primary)' }}>
                      {lang === 'zh' ? src.title_zh : src.title_en}
                    </div>
                    <span
                      className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-mono"
                      style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-muted)' }}
                    >
                      {src.period}
                    </span>
                  </div>
                  <div className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {lang === 'zh' ? src.notes_zh : src.notes_en}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px]">
                    <span style={{ color: 'var(--text-muted)' }}>{src.publisher}</span>
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium underline-offset-2 hover:underline"
                      style={{ color: 'var(--hkjc-navy)' }}
                    >
                      <span>{src.id}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
