import { AlertTriangle, Loader2 } from 'lucide-react';
import { DashboardProvider, useDashboard } from './context/DashboardContext';
import { t } from './i18n/translations';
import { Header } from './components/layout/Header';
import { BusinessTabBar } from './components/layout/BusinessTabBar';
import { GlobalFilterBar } from './components/layout/GlobalFilterBar';
import { ProvenanceDrawer } from './components/common/ProvenanceDrawer';
import { FeedbackModal } from './components/common/FeedbackModal';
import { OverviewView } from './components/views/OverviewView';
import { RacingView } from './components/views/RacingView';
import { FootballView } from './components/views/FootballView';
import { MarkSixView } from './components/views/MarkSixView';
import { VenuesView } from './components/views/VenuesView';
import { MembershipView } from './components/views/MembershipView';
import { CharityView } from './components/views/CharityView';

function DashboardShell() {
  const { loading, error, activeTab, lang, dataset, openFeedback } = useDashboard();
  const text = t(lang);
  const feedbackLogoSrc = `${import.meta.env.BASE_URL}images/feedback-logo.png`;

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <BusinessTabBar />
      <GlobalFilterBar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {loading && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <Loader2 className="h-8 w-8 animate-spin" style={{ color: 'var(--hkjc-green)' }} />
            <p className="mt-3 text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
              {text.loading}
            </p>
          </div>
        )}

        {error && !loading && (
          <div
            className="mx-auto max-w-lg rounded-xl border p-6 text-center"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--hkjc-crimson)',
            }}
          >
            <AlertTriangle className="mx-auto h-8 w-8" style={{ color: 'var(--hkjc-crimson)' }} />
            <p className="mt-2 text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              {text.loadError}
            </p>
            <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              {error}
            </p>
          </div>
        )}

        {!loading && !error && dataset && (
          <>
            {activeTab === 'overview' && <OverviewView />}
            {activeTab === 'racing' && <RacingView />}
            {activeTab === 'football' && <FootballView />}
            {activeTab === 'marksix' && <MarkSixView />}
            {activeTab === 'venues' && <VenuesView />}
            {activeTab === 'membership' && <MembershipView />}
            {activeTab === 'charity' && <CharityView />}
          </>
        )}
      </main>

      <footer
        className="mt-10 border-t py-6"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="max-w-3xl leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            {text.footerNote}
          </p>
          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={openFeedback}
              className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-opacity hover:opacity-85 cursor-pointer"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-surface-alt)',
                color: 'var(--text-primary)',
              }}
            >
              <img
                src={feedbackLogoSrc}
                alt=""
                className="h-4 w-4 rounded-full bg-white object-contain"
              />
              <span>{text.feedbackBtn}</span>
            </button>
            {dataset && (
              <div className="shrink-0 tabular-nums" style={{ color: 'var(--text-muted)' }}>
                {dataset.meta.period_start} – {dataset.meta.period_end} ({dataset.meta.num_years}Y)
              </div>
            )}
          </div>
        </div>
      </footer>

      <ProvenanceDrawer />
      <FeedbackModal />
    </div>
  );
}

export default function App() {
  return (
    <DashboardProvider>
      <DashboardShell />
    </DashboardProvider>
  );
}
