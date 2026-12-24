import React from 'react';

interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  description?: string;
  badge?: string;
  icon?: React.ReactNode;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  badge,
  icon,
}: SectionHeadingProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-2 pt-2">
      <div>
        <div
          className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest"
          style={{ color: 'var(--hkjc-green)' }}
        >
          {icon}
          <span>{eyebrow}</span>
        </div>
        <h2
          className="mt-0.5 font-serif-editorial text-xl font-bold tracking-tight"
          style={{ color: 'var(--text-primary)' }}
        >
          {title}
        </h2>
        {description && (
          <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
            {description}
          </p>
        )}
      </div>
      {badge && (
        <span
          className="rounded-full border px-3 py-1 text-[11px] font-semibold"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-secondary)',
          }}
        >
          {badge}
        </span>
      )}
    </div>
  );
}
