import React, { useEffect, useLayoutEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { adPageReady, isAdRoute, loadAdSenseScript } from '../../config/ads';
import './Privacy.css';

const storage = 'bsm-privacy-v1';
const empty = { analytics: false, ads: false };
const event = 'bsm-privacy-settings';
export function managePrivacy() { window.dispatchEvent(new Event(event)); }
export function savedChoice() {
  try {
    const choice = JSON.parse(localStorage.getItem(storage));
    if (choice?.expires > Date.now() && typeof choice.ads === 'boolean' &&
        typeof choice.analytics === 'boolean') return choice;
  } catch { /* No stored permission */ }
  return null;
}

function removeOptionalCookies() {
  for (const part of document.cookie.split(';')) {
    const name = part.trim().split('=')[0];
    if (!/^(_ga($|_)|_gid$|_gat|__gads$|__gpi$|__eoi$)/.test(name)) continue;
    for (const domain of ['', window.location.hostname, 'blogspheremag.com']) {
      document.cookie = name + '=; Max-Age=0; Path=/' + (domain ? '; Domain=' + domain : '');
    }
  }
}

export function applyChoice(choice, allowedRegion) {
  const stats = choice.analytics === true && !navigator.globalPrivacyControl;
  const ads = choice.ads === true && allowedRegion === true && adPageReady() && !navigator.globalPrivacyControl;
  window.bsmAdsAllowed = ads;
  window.gtag?.('consent', 'update', {
    analytics_storage: stats ? 'granted' : 'denied',
    ad_storage: ads ? 'granted' : 'denied',
    ad_user_data: ads ? 'granted' : 'denied',
    ad_personalization: ads ? 'granted' : 'denied',
  });
  if (stats && !window['ga-disable-G-JS6QMPCF0B'] && !document.getElementById('bsm-analytics')) {
    const script = document.createElement('script');
    script.id = 'bsm-analytics';
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=G-JS6QMPCF0B';
    document.head.appendChild(script);
    window.gtag?.('js', new Date());
    window.gtag?.('config', 'G-JS6QMPCF0B');
  }
  if (ads) loadAdSenseScript();
  window.dispatchEvent(new Event('bsm-ad-choice'));
}

// A site preference cannot substitute for a certified European CMP. Treat
// unknown locations, network failures and unrecognised replies as restricted.
export default function AdSenseHead() {
  const { pathname } = useLocation();
  const privateRoute = /^\/(write|login|register|forgot-password|reset-password|settings|studio|saved)(\/|$)/.test(pathname);
  const [choice, setChoice] = useState(savedChoice);
  const [open, setOpen] = useState(false);
  const [region, setRegion] = useState(null);
  const [draft, setDraft] = useState(choice || empty);
  const [detail, setDetail] = useState(false);
  const gpc = Boolean(navigator.globalPrivacyControl);

  useEffect(() => {
    const settings = () => { setOpen(true); setDetail(true); setDraft(choice || empty); };
    const sync = e => { if (e.key === storage) window.location.reload(); };
    window.addEventListener(event, settings);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(event, settings);
      window.removeEventListener('storage', sync);
    };
  }, [choice]);

  useEffect(() => {
    if (privateRoute && !open) return;
    let active = true;
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), 4000);
    fetch('/privacy-region', { cache: 'no-store', signal: abort.signal })
      .then(res => res.ok ? res.json() : null)
      .then(data => { if (!abort.signal.aborted) setRegion(data?.allowSiteAds === true); })
      .catch(() => { if (active) setRegion(false); }).finally(() => clearTimeout(timer));
    return () => { active = false; clearTimeout(timer); abort.abort(); };
  }, [privateRoute, open]);

  useLayoutEffect(() => {
    if (region === null) return;
    const settings = privateRoute ? empty : choice || empty;
    const syncPage = () => {
      const excluded = !isAdRoute() || Boolean(document.querySelector('[data-ad-free]'));
      const loaded = document.querySelector('script[src*="adsbygoogle.js"]');
      applyChoice(settings, region && !excluded);
      // Removing an executed script cannot stop Auto ads. Discard its document
      // on client-side navigation to a page that must stay ad-free.
      if (excluded && loaded) window.location.reload();
      return excluded || adPageReady();
    };
    if (syncPage() || !region || !settings.ads) return;
    // A lazy route or API response may still be loading. Wait for the
    // matching article or featured story before loading any advertising.
    const main = document.getElementById('main-content');
    if (!main) return;
    const observer = new MutationObserver(() => {
      if (syncPage()) observer.disconnect();
    });
    observer.observe(main, { childList: true, subtree: true, attributes: true,
      attributeFilter: ['data-ad-page', 'data-ad-free'] });
    return () => observer.disconnect();
  }, [choice, region, privateRoute, pathname]);

  function save(options) {
    const next = {
      analytics: !gpc && options.analytics,
      ads: !gpc && region === true && options.ads,
      expires: Date.now() + 15552000000,
    };
    const revoke = (choice?.analytics && !next.analytics) || (choice?.ads && !next.ads);
    try { localStorage.setItem(storage, JSON.stringify(next)); } catch { /* Session only */ }
    setChoice(next);
    setOpen(false);
    setDetail(false);
    if (revoke) {
      applyChoice(empty, false);
      removeOptionalCookies();
      window.location.reload();
    }
  }

  if (!open && (choice || privateRoute || gpc || region === null)) return null;
  return (
    <aside className="privacy-choice" aria-label="Cookie preferences">
      <strong>Privacy choices</strong>
      <p>{gpc ? 'Your browser’s privacy signal keeps optional tracking off.' :
        'We use essential storage for site features. Choose whether to allow Google Analytics' +
        (region ? ' and personalised Google ads on eligible English pages.' : '. Advertising is off.')}
        {' '}<a href="/cookie-policy">Cookie policy</a></p>
      {detail && !gpc && <div className="privacy-options">
        <label><input type="checkbox" checked={draft.analytics} onChange={e => setDraft({ ...draft, analytics: e.target.checked })} /> Analytics</label>
        {region && <label><input type="checkbox" checked={draft.ads} onChange={e => setDraft({ ...draft, ads: e.target.checked })} /> Personalised ads</label>}
      </div>}
      <div>
        <button onClick={() => save(empty)}>Reject all</button>
        {!detail && !gpc && <button onClick={() => setDetail(true)}>Customise</button>}
        {!gpc && <button onClick={() => save(detail ? draft : { analytics: true, ads: region === true })}>
          {detail ? 'Save choices' : region ? 'Accept all' : 'Allow analytics'}
        </button>}
      </div>
    </aside>
  );
}
