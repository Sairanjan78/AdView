import { locale } from '../i18n/languages';

// Verification metadata stays site-wide. Auto ads and manual slots require
// eligible English content in addition to consent and region checks.
export function isAdRoute() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  const path = window.location.pathname;
  return locale === 'en' && /^en(?:-|$)/i.test(document.documentElement.lang) &&
    (path === '/' || /^\/article\/[a-z0-9-]+\/?$/.test(path));
}

export function adPageReady() {
  if (!isAdRoute()) return false;
  const page = document.querySelector('[data-ad-page]');
  return page?.getAttribute('data-ad-page') === (window.location.pathname.replace(/\/$/, '') || '/');
}

const PUBLISHER_ID = /^ca-pub-\d{10,20}$/;
let warned = false;

/** The configured publisher id ("ca-pub-..."), or '' when ads are off. */
export function getAdsenseClient() {
  const raw = (process.env.REACT_APP_ADSENSE_CLIENT || '').trim();
  if (PUBLISHER_ID.test(raw)) return raw;
  if (raw && !warned && process.env.NODE_ENV !== 'production') {
    warned = true;
    // eslint-disable-next-line no-console
    console.warn(`[AdSense] REACT_APP_ADSENSE_CLIENT "${raw}" is not a valid ca-pub-... id; ads are disabled.`);
  }
  return '';
}

export const isAdsEnabled = () => isAdRoute() && Boolean(getAdsenseClient());

export const AD_SLOTS = {
  articleTop: (process.env.REACT_APP_ADSENSE_SLOT_ARTICLE_TOP || '').trim(),
  articleEnd: (process.env.REACT_APP_ADSENSE_SLOT_ARTICLE_END || '').trim(),
  home: (process.env.REACT_APP_ADSENSE_SLOT_HOME || '').trim(),
};

const SCRIPT_SRC = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';

/** Adds adsbygoogle.js to <head> once per page load (no-op when ads are disabled). */
export function loadAdSenseScript() {
  if (!adPageReady() || window.bsmAdsAllowed !== true) return;
  const client = getAdsenseClient() || document.querySelector('meta[name="google-adsense-account"]')?.content;
  if (!PUBLISHER_ID.test(client || '')) return;
  if (document.querySelector(`script[src^="${SCRIPT_SRC}"]`)) return;
  const script = document.createElement('script');
  script.async = true;
  script.src = `${SCRIPT_SRC}?client=${client}`;
  script.crossOrigin = 'anonymous';
  document.head.appendChild(script);
}
