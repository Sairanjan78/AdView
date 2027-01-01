import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { LuLanguages, LuRotateCw, LuX } from 'react-icons/lu';
import { LANGUAGES, locale, localText, switchLanguage } from '../../i18n/languages';
import { ui } from '../../i18n/labels';
import { startTranslation, watchTranslation } from '../../i18n/translation';
import './LanguageSwitcher.css';

export function SiteTranslation() {
  const { pathname, search } = useLocation();
  const [retry, setRetry] = useState(false);
  const [run, setRun] = useState(0);

  useEffect(() => {
    setRetry(false);
    if (locale === 'en' || pathname === '/saved' || pathname.includes('/article/')) return undefined;
    const main = document.getElementById('main-content');
    if (!main) return undefined;
    let stopWatching;
    const cancel = startTranslation(main, locale, () => {
      stopWatching = watchTranslation(main, locale, setRetry);
    }, () => setRetry(true));
    return () => {
      cancel();
      stopWatching?.();
    };
  }, [pathname, search, run]);

  if (!retry) return null;
  return (
    <div className="translation-retry notranslate" {...localText} role="status">
      <button type="button" onClick={() => {
        setRetry(false);
        setRun(n => n + 1);
      }}><LuRotateCw aria-hidden="true" />{ui.retry}</button>
      <button type="button" aria-label="Dismiss" onClick={() => setRetry(false)}><LuX /></button>
    </div>
  );
}

export default function LanguageSwitcher({ className = '' }) {
  return (
    <label className={`lang-switcher notranslate ${className}`} translate="no" title="Translate this page">
      <LuLanguages aria-hidden="true" />
      <span className="sr-only">Language</span>
      <select value={locale} onChange={e => {
        switchLanguage(e.target.value);
      }} aria-label="Choose language">
        {LANGUAGES.map(([code, name]) => <option key={code} lang={code} value={code}>{name}</option>)}
      </select>
    </label>
  );
}
