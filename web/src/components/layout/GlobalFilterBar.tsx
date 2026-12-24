import { CalendarRange, Flag, SlidersHorizontal } from 'lucide-react';
import { useDashboard } from '../../context/DashboardContext';
import { t } from '../../i18n/translations';
import type { DisplayMode, RangePreset } from '../../types/dataset';

const PRESETS: Exclude<RangePreset, 'custom'>[] = ['5y', '10y', 'covid', '25y'];
const DISPLAY_MODES: DisplayMode[] = ['absolute', 'share', 'yoy', 'unit'];

export function GlobalFilterBar() {
  const {
    dataset,
    startIdx,
    endIdx,
    setRange,
    preset,
    applyPreset,
    displayMode,
    setDisplayMode,
    showMilestones,
    setShowMilestones,
    lang,
  } = useDashboard();

  if (!dataset) return null;
  const text = t(lang);
  const years = dataset.financials;

  return (
    <div
      className="sticky top-0 z-30 border-b backdrop-blur-md"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 92%, transparent)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        {/* Left: 25Y Range & Presets */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            <CalendarRange className="h-3.5 w-3.5" style={{ color: 'var(--hkjc-green)' }} />
            <span className="hidden md:inline">{text.fyRange}:</span>
          </div>

          <div className="flex items-center gap-1.5">
            <select
              aria-label="Start fiscal year"
              value={startIdx}
              onChange={(e) => setRange(Number(e.target.value), Math.max(Number(e.target.value), endIdx))}
              className="rounded-md border px-2 py-1 text-xs font-medium tabular-nums"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              {years.map((y, idx) => (
                <option key={y.fy} value={idx} disabled={idx > endIdx}>
                  {y.fy}
                </option>
              ))}
            </select>
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {text.to}
            </span>
            <select
              aria-label="End fiscal year"
              value={endIdx}
              onChange={(e) => setRange(Math.min(startIdx, Number(e.target.value)), Number(e.target.value))}
              className="rounded-md border px-2 py-1 text-xs font-medium tabular-nums"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              {years.map((y, idx) => (
                <option key={y.fy} value={idx} disabled={idx < startIdx}>
                  {y.fy}
                </option>
              ))}
            </select>
          </div>

          <div
            className="inline-flex rounded-lg border p-0.5"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            {PRESETS.map((p) => {
              const active = preset === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className="rounded-md px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--hkjc-navy)' : 'transparent',
                    color: active ? '#ffffff' : 'var(--text-secondary)',
                  }}
                >
                  {text.presets[p]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Display Mode & Milestones */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            <SlidersHorizontal className="h-3.5 w-3.5" style={{ color: 'var(--hkjc-gold)' }} />
          </div>
          <div
            className="inline-flex rounded-lg border p-0.5"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            {DISPLAY_MODES.map((m) => {
              const active = displayMode === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setDisplayMode(m)}
                  className="rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--hkjc-green)' : 'transparent',
                    color: active ? '#ffffff' : 'var(--text-secondary)',
                  }}
                >
                  {text.displayModes[m]}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowMilestones(!showMilestones)}
            className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer"
            style={{
              borderColor: showMilestones ? 'var(--hkjc-gold)' : 'var(--border-subtle)',
              backgroundColor: showMilestones ? 'var(--hkjc-gold-soft)' : 'var(--bg-surface)',
              color: showMilestones ? 'var(--hkjc-gold)' : 'var(--text-secondary)',
            }}
          >
            <Flag className="h-3 w-3" />
            <span>{showMilestones ? text.milestonesOn : text.milestonesOff}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
