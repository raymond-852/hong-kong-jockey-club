import React from 'react';
import {
  Building2,
  CircleDot,
  Flag,
  HeartHandshake,
  LayoutDashboard,
  Ticket,
  Users,
} from 'lucide-react';
import { useDashboard } from '../../context/DashboardContext';
import { t } from '../../i18n/translations';
import type { BusinessTabId } from '../../types/dataset';

const TABS: { id: BusinessTabId; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', icon: LayoutDashboard },
  { id: 'racing', icon: Flag },
  { id: 'football', icon: CircleDot },
  { id: 'marksix', icon: Ticket },
  { id: 'venues', icon: Building2 },
  { id: 'membership', icon: Users },
  { id: 'charity', icon: HeartHandshake },
];

export function BusinessTabBar() {
  const { activeTab, setActiveTab, lang } = useDashboard();
  const text = t(lang);

  return (
    <nav
      className="border-b"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="mx-auto max-w-7xl overflow-x-auto px-4 sm:px-6">
        <div className="flex min-w-max items-center gap-1 py-2">
          {TABS.map(({ id, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className="inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--hkjc-green)' : 'transparent',
                  color: active ? '#ffffff' : 'var(--text-secondary)',
                }}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{text.tabs[id]}</span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
