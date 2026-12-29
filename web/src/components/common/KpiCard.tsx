import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { useDashboard } from '../../context/DashboardContext';
import { fmtPct } from '../../utils/formatters';

interface KpiCardProps {
  label: string;
  value: string;
  sublabel?: string;
  yoyPct?: number | null;
  secondaryTag?: string;
  accent?: 'green' | 'navy' | 'gold' | 'teal';
}

const ACCENT_MAP = {
  green: 'var(--hkjc-green)',
  navy: 'var(--hkjc-navy)',
  gold: 'var(--hkjc-gold)',
  teal: 'var(--hkjc-teal)',
};

export function KpiCard({
  label,
  value,
  sublabel,
  yoyPct,
  secondaryTag,
  accent = 'green',
}: KpiCardProps) {
  const { lang } = useDashboard();
  const accentColor = ACCENT_MAP[accent];
  const hasYoy = yoyPct !== null && yoyPct !== undefined && !Number.isNaN(yoyPct);
  const isUp = hasYoy && yoyPct > 0.05;
  const isDown = hasYoy && yoyPct < -0.05;
  const yoyPrefix = lang === 'zh' ? '按年' : 'YoY';

  return (
    <div
      className="relative overflow-hidden rounded-xl border px-4 py-3.5 transition-colors"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div
        className="absolute inset-y-0 left-0 w-1"
        style={{ backgroundColor: accentColor }}
      />
      <div className="pl-2">
        <div className="text-xs font-medium tracking-wide" style={{ color: 'var(--text-secondary)' }}>
          {label}
        </div>
        <div className="mt-1.5 flex items-baseline justify-between gap-2">
          <div
            className="tabular-nums text-2xl font-bold tracking-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            {value}
          </div>
          {hasYoy && (
            <span
              className="inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums"
              style={{
                backgroundColor: isUp
                  ? 'var(--hkjc-green-soft)'
                  : isDown
                    ? 'rgba(158, 42, 43, 0.12)'
                    : 'var(--bg-surface-alt)',
                color: isUp
                  ? 'var(--hkjc-green)'
                  : isDown
                    ? 'var(--hkjc-crimson)'
                    : 'var(--text-secondary)',
              }}
            >
              {isUp ? (
                <ArrowUpRight className="h-3.5 w-3.5" />
              ) : isDown ? (
                <ArrowDownRight className="h-3.5 w-3.5" />
              ) : (
                <Minus className="h-3.5 w-3.5" />
              )}
              <span>{yoyPrefix}</span>
              <span>{fmtPct(yoyPct, true, 1)}</span>
            </span>
          )}
        </div>
        {(sublabel || secondaryTag) && (
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 text-[11px]">
            {sublabel && <span style={{ color: 'var(--text-muted)' }}>{sublabel}</span>}
            {secondaryTag && (
              <span
                className="rounded px-1.5 py-0.5 font-medium tabular-nums"
                style={{
                  backgroundColor: 'var(--bg-surface-alt)',
                  color: 'var(--text-secondary)',
                }}
              >
                {secondaryTag}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
