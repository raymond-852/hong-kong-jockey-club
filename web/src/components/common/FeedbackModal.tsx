import { useEffect, useState } from 'react';
import { ExternalLink, Loader2, Shield, X } from 'lucide-react';
import { GOOGLE_FORM_URL, getGoogleFormEmbedUrl } from '../../config/feedback';
import { useDashboard } from '../../context/DashboardContext';
import { t } from '../../i18n/translations';

export function FeedbackModal() {
  const { feedbackOpen, closeFeedback, lang } = useDashboard();
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const text = t(lang);

  const formUrl = GOOGLE_FORM_URL.trim();
  const embedUrl = getGoogleFormEmbedUrl(formUrl);
  const logoSrc = `${import.meta.env.BASE_URL}images/feedback-logo.png`;

  useEffect(() => {
    if (!feedbackOpen) return;
    setIframeLoaded(false);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeFeedback();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [feedbackOpen, closeFeedback]);

  if (!feedbackOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 backdrop-blur-xs sm:items-center sm:p-4 lg:p-6"
      onClick={closeFeedback}
      role="dialog"
      aria-modal="true"
      aria-label={text.feedbackTitle}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border shadow-2xl sm:rounded-2xl"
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

        {/* Modal Header */}
        <div
          className="flex flex-wrap items-start justify-between gap-3 border-b px-4 py-3.5 sm:px-6 sm:py-4"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <img
              src={logoSrc}
              alt="Contact & Feedback Logo"
              className="h-10 w-10 shrink-0 rounded-xl border bg-white p-1 object-contain shadow-xs"
              style={{ borderColor: 'var(--border-subtle)' }}
            />
            <div className="min-w-0">
              <h2
                className="text-base font-bold tracking-tight sm:text-lg"
                style={{ color: 'var(--text-primary)' }}
              >
                {text.feedbackTitle}
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {text.feedbackSubtitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {formUrl && (
              <a
                href={formUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-opacity hover:opacity-85"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface-alt)',
                  color: 'var(--text-primary)',
                }}
              >
                <ExternalLink className="h-3.5 w-3.5" style={{ color: 'var(--hkjc-green)' }} />
                <span className="hidden sm:inline">{text.feedbackOpenNewTab}</span>
              </a>
            )}
            <button
              type="button"
              onClick={closeFeedback}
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

        {/* Privacy Banner */}
        <div
          className="flex items-center gap-2 border-b px-4 py-2 text-[11px] sm:px-6"
          style={{
            backgroundColor: 'var(--hkjc-green-soft)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--hkjc-green)',
          }}
        >
          <Shield className="h-3.5 w-3.5 shrink-0" />
          <span className="font-medium">{text.feedbackPrivacyNote}</span>
        </div>

        {/* Modal Body */}
        <div className="relative flex-1 overflow-y-auto p-4 sm:p-5">
          {embedUrl ? (
            <div
              className="relative h-[68vh] min-h-[480px] w-full overflow-hidden rounded-xl border bg-white"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              {!iframeLoaded && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white text-slate-600">
                  <Loader2 className="h-6 w-6 animate-spin text-emerald-700" />
                  <p className="mt-2 text-xs font-medium">{text.feedbackLoading}</p>
                </div>
              )}
              <iframe
                src={embedUrl}
                title={text.feedbackTitle}
                className="h-full w-full border-0"
                onLoad={() => setIframeLoaded(true)}
              >
                {text.feedbackLoading}
              </iframe>
            </div>
          ) : (
            <div
              className="flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-12 text-center"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--bg-surface-alt)',
              }}
            >
              <img
                src={logoSrc}
                alt="Contact & Feedback Logo"
                className="h-14 w-14 rounded-2xl border bg-white p-1.5 object-contain shadow-xs"
                style={{ borderColor: 'var(--border-subtle)' }}
              />
              <h3 className="mt-4 text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                {text.feedbackSetupHeading}
              </h3>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {text.feedbackNotConfigured}
              </p>
              <code
                className="mt-3 rounded-lg border px-3 py-1.5 text-[11px]"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--hkjc-green)',
                }}
              >
                web/src/config/feedback.ts → GOOGLE_FORM_URL
              </code>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
