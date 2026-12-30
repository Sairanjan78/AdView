import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { LuLanguages, LuRotateCw, LuX } from 'react-icons/lu';
import { LANGUAGES, locale, localText, saveLanguage } from '../../i18n/languages';
import { ui } from '../../i18n/labels';
import { loadTranslator, requestTranslation, watchTranslation } from '../../i18n/translation';
import './LanguageSwitcher.css';

export function SiteTranslation() {
  const { pathname, search } = useLocation();
  const [ready, setReady] = useState(false);
  const [retry, setRetry] = useState(false);
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (locale === 'en' || ready) return undefined;
    const timer = setTimeout(() => {
      if (!window.google?.translate?.TranslateElement) document.getElementById('bsm-translate-script')?.remove();
      setRetry(true);
    }, 15000);
    loadTranslator(() => {
      clearTimeout(timer);
      setRetry(false);
      setReady(true);
    }, () => {
      clearTimeout(timer);
      setRetry(true);
    });
    return () => clearTimeout(timer);
  }, [ready, run]);

  useEffect(() => {
    if (!ready) return undefined;
    setRetry(false);
    const main = document.getElementById('main-content');
    return watchTranslation(main, locale, setRetry);
  }, [ready, pathname, search, run]);

  if (!retry) return null;
  return (
    <div className="translation-retry notranslate" {...localText} role="status">
      <button type="button" onClick={() => {
        setRetry(false);
        if (ready) requestTranslation(locale);
        setRun(n => n + 1);
      }}><LuRotateCw aria-hidden="true" />{ui.retry}</button>
      <button type="button" aria-label="Dismiss" onClick={() => setRetry(false)}><LuX /></button>
    </div>
  );
}

export default function LanguageSwitcher({ className = '' }) {
  return (
    <label className={`lang-switcher notranslate ${className}`} translate="no" title="Translate this site">
      <LuLanguages aria-hidden="true" />
      <span className="sr-only">Language</span>
      <select value={locale} onChange={e => {
        if (saveLanguage(e.target.value)) window.location.reload();
      }} aria-label="Choose language">
        {LANGUAGES.map(([code, name]) => <option key={code} lang={code} value={code}>{name}</option>)}
      </select>
    </label>
  );
}
