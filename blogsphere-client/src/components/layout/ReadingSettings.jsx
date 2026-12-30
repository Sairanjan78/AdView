import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  LuBookOpen, LuMonitor, LuMoon, LuSun, LuMinus, LuPlus, LuRotateCcw, LuX, LuCheck,
} from 'react-icons/lu';
import { reading } from '../../i18n/labels';
import { locale, localText } from '../../i18n/languages';
import './ReadingSettings.css';

const KEY = 'bsm-reading';
const DEFAULTS = { theme: 'auto', font: 'serif', size: 100 };
const THEMES = [
  { value: 'auto', label: reading.auto, icon: LuMonitor },
  { value: 'light', label: reading.light, icon: LuSun },
  { value: 'reading', label: reading.reading, icon: LuBookOpen },
  { value: 'dark', label: reading.dark, icon: LuMoon },
];
const SIZES = [90, 100, 110, 120, 130, 140, 150];

function readPreferences() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    return {
      theme: THEMES.some(t => t.value === saved?.theme) ? saved.theme : DEFAULTS.theme,
      font: saved?.font === 'sans' ? 'sans' : DEFAULTS.font,
      size: SIZES.includes(saved?.size) ? saved.size : DEFAULTS.size,
    };
  } catch {
    return DEFAULTS;
  }
}

// When the text reflows mid-story, keep the current paragraph in view.
function applyPreferences({ theme, font, size }, darkDevice) {
  const root = document.documentElement;
  const palette = theme === 'auto' ? (darkDevice ? 'dark' : 'light') : theme;
  const top = document.querySelector('.navbar')?.getBoundingClientRect().bottom || 0;
  const anchor = window.scrollY > 0 && Array.from(document.querySelectorAll('.article-body > *'))
    .find(node => node.getBoundingClientRect().bottom > top);
  const before = anchor && anchor.getBoundingClientRect().top;
  root.dataset.theme = palette;
  root.dataset.readingFont = font;
  root.style.setProperty('--reading-scale', size / 100);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = getComputedStyle(root).getPropertyValue('--paper').trim();
  if (anchor && before < window.innerHeight) {
    const shift = anchor.getBoundingClientRect().top - before;
    if (shift) window.scrollBy({ top: shift, behavior: 'instant' });
  }
}

const ReadingSettings = ({ onOpen }) => {
  const [prefs, setPrefs] = useState(readPreferences);
  const [open, setOpen] = useState(false);
  const container = useRef(null);
  const trigger = useRef(null);
  const { key } = useLocation();
  const Icon = THEMES.find(t => t.value === prefs.theme).icon;

  useLayoutEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    const refresh = () => applyPreferences(prefs, media?.matches);
    refresh();
    if (prefs.theme !== 'auto') return undefined;
    media?.addEventListener?.('change', refresh);
    return () => media?.removeEventListener?.('change', refresh);
  }, [prefs]);

  useEffect(() => {
    const sync = e => {
      if (e.key === KEY || e.key === null) setPrefs(readPreferences());
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  useEffect(() => { setOpen(false); }, [key]);

  const close = () => {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  };

  useEffect(() => {
    if (!open) return undefined;
    const outside = e => { if (!container.current?.contains(e.target)) setOpen(false); };
    const escape = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  const change = patch => {
    const next = patch ? { ...prefs, ...patch } : DEFAULTS;
    setPrefs(next);
    try {
      if (patch) localStorage.setItem(KEY, JSON.stringify(next));
      else localStorage.removeItem(KEY);
    } catch { /* Private browsing can prevent persistence. Keep the in-memory choice. */ }
  };

  return (
    <div className="reader notranslate" {...localText} ref={container}>
      <button type="button" className="reader__toggle" ref={trigger}
        title={reading.title} aria-label={reading.title} aria-expanded={open}
        aria-controls="reading-settings" onClick={() => {
          if (!open) onOpen?.();
          setOpen(!open);
        }}>
        <Icon size={17} aria-hidden="true" /><span className="notranslate" translate="no" aria-hidden="true">Aa</span>
      </button>
      <section id="reading-settings" className="reader__panel" hidden={!open} aria-label={reading.title}>
        <div className="reader__row">
          <h2>{reading.title}</h2>
          <button type="button" className="reader__close" aria-label="Close reading settings" onClick={close}>
            <LuX size={20} aria-hidden="true" />
          </button>
        </div>
        <fieldset>
          <legend>{reading.theme}</legend>
          <div className="reader__themes">
            {THEMES.map(({ value, label, icon: ThemeIcon }) => (
              <label key={value} title={value === 'auto' && locale === 'en' ? 'Follow device appearance' : label}>
                <input type="radio" className="sr-only" name="site-theme" value={value}
                  checked={prefs.theme === value} onChange={() => change({ theme: value })} />
                <span className={`reader__swatch reader__swatch--${value}`}>
                  <ThemeIcon size={21} aria-hidden="true" />{label}
                  {prefs.theme === value && <LuCheck className="reader__check" size={14} aria-hidden="true" />}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>{reading.font}</legend>
          <div className="reader__fonts">
            {['serif', 'sans'].map(value => (
              <label key={value}>
                <input type="radio" className="sr-only" name="article-font" value={value}
                  checked={prefs.font === value} onChange={() => change({ font: value })} />
                <span>{reading[value]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="reader__row">
          <span>{reading.size}</span>
          <div className="reader__stepper">
            <button type="button" aria-label="Decrease text size" disabled={prefs.size === SIZES[0]}
              onClick={() => change({ size: prefs.size - 10 })}><LuMinus aria-hidden="true" /></button>
            <output aria-label="Article text size">{prefs.size}%</output>
            <button type="button" aria-label="Increase text size" disabled={prefs.size === SIZES[SIZES.length - 1]}
              onClick={() => change({ size: prefs.size + 10 })}><LuPlus aria-hidden="true" /></button>
          </div>
        </div>
        <button type="button" className="reader__reset" onClick={() => change(null)}>
          <LuRotateCcw size={14} aria-hidden="true" /> {reading.reset}
        </button>
      </section>
    </div>
  );
};

export default ReadingSettings;
