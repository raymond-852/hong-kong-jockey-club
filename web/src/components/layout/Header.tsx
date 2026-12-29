import { BookCheck, Languages, Moon, Sun, Trophy } from 'lucide-react';
import { useDashboard } from '../../context/DashboardContext';
import { t } from '../../i18n/translations';

export function Header() {
  const { lang, setLang, theme, toggleTheme, openProvenance, openFeedback } = useDashboard();
  const text = t(lang);
  const feedbackLogoSrc = `${import.meta.env.BASE_URL}images/feedback-logo.png`;

  return (
    <header
      className="border-b"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {/* HKJC Heritage Top Ribbon */}
      <div
        className="h-1.5 w-full"
        style={{
          background: 'linear-gradient(90deg, #00583c 0%, #002f6c 55%, #b89146 100%)',
        }}
      />
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <div className="flex items-center gap-3.5">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl shadow-sm"
            style={{
              background: 'linear-gradient(135deg, #00583c 0%, #002f6c 100%)',
              color: '#f5e6c4',
            }}
          >
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <h1
              className="font-serif-editorial text-xl font-bold tracking-tight sm:text-2xl"
              style={{ color: 'var(--text-primary)' }}
            >
              {text.brandTitle}
            </h1>
            <p className="text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
              {text.brandSubtitle}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openProvenance('__ALL__')}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-opacity hover:opacity-85 cursor-pointer"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-surface-alt)',
              color: 'var(--text-primary)',
            }}
          >
            <BookCheck className="h-3.5 w-3.5" style={{ color: 'var(--hkjc-green)' }} />
            <span>{text.auditSummaryBtn}</span>
          </button>

          <button
            type="button"
            onClick={openFeedback}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-opacity hover:opacity-85 cursor-pointer"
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

          <button
            type="button"
            onClick={() => setLang(lang === 'en' ? 'zh' : 'en')}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-opacity hover:opacity-85 cursor-pointer"
            style={{
              borderColor: 'var(--hkjc-green)',
              backgroundColor: 'var(--hkjc-green-soft)',
              color: 'var(--hkjc-green)',
            }}
          >
            <Languages className="h-3.5 w-3.5" />
            <span>{lang === 'en' ? '繁體中文' : 'English'}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center justify-center rounded-lg border p-2 transition-opacity hover:opacity-85 cursor-pointer"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-surface-alt)',
              color: 'var(--text-primary)',
            }}
            aria-label="Toggle color theme"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
