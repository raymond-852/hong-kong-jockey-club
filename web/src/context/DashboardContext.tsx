import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AuditManifest,
  BusinessTabId,
  DisplayMode,
  HkjcDataset,
  Lang,
  RangePreset,
  ThemeMode,
} from '../types/dataset';

interface DashboardContextValue {
  dataset: HkjcDataset | null;
  manifest: AuditManifest | null;
  loading: boolean;
  error: string | null;
  activeTab: BusinessTabId;
  setActiveTab: (tab: BusinessTabId) => void;
  startIdx: number;
  endIdx: number;
  setRange: (start: number, end: number) => void;
  preset: RangePreset;
  applyPreset: (preset: Exclude<RangePreset, 'custom'>) => void;
  displayMode: DisplayMode;
  setDisplayMode: (mode: DisplayMode) => void;
  showMilestones: boolean;
  setShowMilestones: (v: boolean) => void;
  lang: Lang;
  setLang: (lang: Lang) => void;
  theme: ThemeMode;
  toggleTheme: () => void;
  provenanceChartId: string | null;
  openProvenance: (chartId: string) => void;
  closeProvenance: () => void;
  feedbackOpen: boolean;
  openFeedback: () => void;
  closeFeedback: () => void;
  waterfallFy: string;
  setWaterfallFy: (fy: string) => void;
}

const DashboardContext = createContext<DashboardContextValue | null>(null);

export function DashboardProvider({ children }: { children: React.ReactNode }) {
  const [dataset, setDataset] = useState<HkjcDataset | null>(null);
  const [manifest, setManifest] = useState<AuditManifest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<BusinessTabId>('overview');
  const [startIdx, setStartIdx] = useState(0);
  const [endIdx, setEndIdx] = useState(24);
  const [preset, setPreset] = useState<RangePreset>('25y');
  const [displayMode, setDisplayMode] = useState<DisplayMode>('absolute');
  const [showMilestones, setShowMilestones] = useState(true);
  const [lang, setLang] = useState<Lang>('en');
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [provenanceChartId, setProvenanceChartId] = useState<string | null>(null);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [waterfallFy, setWaterfallFy] = useState<string>('FY2025/26');

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    let cancelled = false;
    const base = import.meta.env.BASE_URL;
    Promise.all([
      fetch(`${base}data/hkjc_dataset.json`).then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<HkjcDataset>;
      }),
      fetch(`${base}data/audit_manifest.json`).then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<AuditManifest>;
      }),
    ])
      .then(([ds, mf]) => {
        if (cancelled) return;
        setDataset(ds);
        setManifest(mf);
        const lastIdx = Math.max(0, ds.financials.length - 1);
        setStartIdx(0);
        setEndIdx(lastIdx);
        setWaterfallFy(ds.financials[lastIdx]?.fy ?? 'FY2025/26');
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Failed to load datasets');
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const setRange = (start: number, end: number) => {
    const maxIdx = dataset ? dataset.financials.length - 1 : 24;
    const s = Math.max(0, Math.min(start, maxIdx));
    const e = Math.max(s, Math.min(end, maxIdx));
    setStartIdx(s);
    setEndIdx(e);
    setPreset('custom');
  };

  const applyPreset = (p: Exclude<RangePreset, 'custom'>) => {
    const maxIdx = dataset ? dataset.financials.length - 1 : 24;
    if (p === '25y') {
      setStartIdx(0);
      setEndIdx(maxIdx);
    } else if (p === '10y') {
      setStartIdx(Math.max(0, maxIdx - 9));
      setEndIdx(maxIdx);
    } else if (p === '5y') {
      setStartIdx(Math.max(0, maxIdx - 4));
      setEndIdx(maxIdx);
    } else if (p === 'covid') {
      // FY2017/18 to FY2025/26 (indices 16..24)
      setStartIdx(Math.max(0, maxIdx - 8));
      setEndIdx(maxIdx);
    }
    setPreset(p);
  };

  const value = useMemo<DashboardContextValue>(
    () => ({
      dataset,
      manifest,
      loading,
      error,
      activeTab,
      setActiveTab,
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
      setLang,
      theme,
      toggleTheme: () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light')),
      provenanceChartId,
      openProvenance: (id: string) => setProvenanceChartId(id),
      closeProvenance: () => setProvenanceChartId(null),
      feedbackOpen,
      openFeedback: () => setFeedbackOpen(true),
      closeFeedback: () => setFeedbackOpen(false),
      waterfallFy,
      setWaterfallFy,
    }),
    [
      dataset,
      manifest,
      loading,
      error,
      activeTab,
      startIdx,
      endIdx,
      preset,
      displayMode,
      showMilestones,
      lang,
      theme,
      provenanceChartId,
      feedbackOpen,
      waterfallFy,
    ]
  );

  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>;
}

export function useDashboard(): DashboardContextValue {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error('useDashboard must be used within DashboardProvider');
  return ctx;
}
