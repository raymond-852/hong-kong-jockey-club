/**
 * Private Google Forms configuration for the Contact & Feedback modal.
 *
 * Paste your published Google Form responder link below, e.g.:
 *   export const GOOGLE_FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQL.../viewform';
 *
 * The modal automatically appends `?embedded=true` for the iframe while
 * keeping the clean responder URL for the "Open in Google Forms" button.
 */
export const GOOGLE_FORM_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLSeF9GBEMeHUAJYMGT-apK3-B_YfrQw_FeIoneOhOr5JefcgKw/viewform';

export function getGoogleFormEmbedUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.includes('embedded=true')) return trimmed;
  return `${trimmed}${trimmed.includes('?') ? '&' : '?'}embedded=true`;
}
