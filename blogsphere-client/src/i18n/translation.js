import { LANGUAGES } from './languages';

// Mount once per document, separate from both React language pickers. A single
// instance also keeps article and carousel changes on the same target language.
export function loadTranslator(onReady, onError) {
  let host = document.getElementById('google_translate_element');
  if (!host) {
    // Older cached HTML may predate the separate widget container.
    host = document.createElement('div');
    host.id = 'google_translate_element';
    host.className = 'notranslate';
    host.hidden = true;
    document.body.appendChild(host);
  }
  const start = () => {
    try {
      if (!host.querySelector('select')) {
        // eslint-disable-next-line no-new
        new window.google.translate.TranslateElement({
          pageLanguage: 'en',
          includedLanguages: LANGUAGES.map(([code]) => code).join(','),
          autoDisplay: false,
        }, host.id);
      }
    } catch { onError(); return; }
    onReady();
  };
  if (window.google?.translate?.TranslateElement) {
    start();
    return;
  }
  window.googleTranslateElementInit = start;
  const existing = document.getElementById('bsm-translate-script');
  if (existing) {
    existing.onerror = () => { existing.remove(); onError(); };
    return;
  }
  const script = document.createElement('script');
  script.id = 'bsm-translate-script';
  script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
  script.async = true;
  script.onerror = () => { script.remove(); onError(); };
  document.head.appendChild(script);
}

// Look for a run of English prose, including within a partially translated
// paragraph. URLs, email addresses and isolated names are not missing sentences.
export function hasEnglishProse(text) {
  const words = text.replace(/(?:https?:\/\/|www\.)\S+|\S+@\S+\.\S+/gi, ' ');
  return /(?:\b[a-z]+(?:['’-][a-z]+)*\b[\s,;:()“”"'‘’-]+){3}\b[a-z]+\b/i.test(words) ||
    /\b[a-z]+\s+[a-z]+\s+[a-z]+[.!?]/i.test(words);
}

const blocks = 'h1, h2, h3, p, figcaption, li, td, th, blockquote';
const skip = 'pre, code, form, [contenteditable], [translate="no"], .notranslate, [aria-hidden="true"]';

function visibleGap(main) {
  for (const element of main.querySelectorAll(blocks)) {
    if (element.closest(skip) || element.querySelector('pre, code, [translate="no"]') ||
        !hasEnglishProse(element.textContent)) continue;
    const box = element.getBoundingClientRect();
    if (box.width && box.height && box.bottom > 0 && box.top < window.innerHeight) return element;
  }
  return null;
}

function findOption(code) {
  const select = document.querySelector('#google_translate_element select.goog-te-combo');
  if (!select) return null;
  const match = Array.from(select.options).find(option => option.value.toLowerCase() === code.toLowerCase());
  return match || null;
}

export function requestTranslation(code) {
  const match = findOption(code);
  if (!match) return false;
  const select = match.closest('select');
  select.value = match.value;
  select.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}

// The script callback, language menu and API response can arrive in any
// order. Wait for the actual option and page content before the first pass.
export function startTranslation(main, code, onReady, onError) {
  let cancelled = false;
  let timer;
  let attempt = 0;
  let generation = 0;
  const schedule = (fn, delay) => {
    clearTimeout(timer);
    timer = setTimeout(fn, delay);
  };

  function start() {
    const id = ++generation;
    const active = () => !cancelled && generation === id;
    const failed = () => {
      if (!active()) return;
      generation += 1;
      clearTimeout(timer);
      if (!window.google?.translate?.TranslateElement) {
        document.getElementById('bsm-translate-script')?.remove();
      }
      if (attempt < 2) {
        attempt += 1;
        schedule(start, 1200 * attempt);
      } else {
        onError();
      }
    };
    const deadline = Date.now() + 12000;
    const check = () => {
      if (!active()) return;
      if (findOption(code)) {
        clearTimeout(timer);
        generation += 1;
        requestTranslation(code);
        onReady();
      } else if (Date.now() >= deadline) {
        failed();
      } else {
        schedule(check, 150);
      }
    };
    schedule(failed, 12000);
    loadTranslator(check, failed);
  }

  const deadline = Date.now() + 5000;
  function waitForPage() {
    if (cancelled) return;
    if (Date.now() < deadline && !main.querySelector('h1, .article-body, .article-card, .empty-state')) {
      schedule(waitForPage, 100);
      return;
    }
    start();
  }
  waitForPage();
  return () => { cancelled = true; clearTimeout(timer); };
}

// Count retries separately for each visible passage. A missed paragraph at
// the top should not exhaust the retry budget for the rest of a long article.
export function watchTranslation(main, code, showRetry) {
  const attempts = new WeakMap();
  let timer;
  let stopped = false;
  const schedule = (delay = 1600) => {
    if (stopped || timer) return;
    timer = setTimeout(check, delay);
  };
  function check() {
    timer = null;
    const gap = visibleGap(main);
    if (!gap) {
      showRetry(false);
      return;
    }
    const count = attempts.get(gap) || 0;
    if (count >= 2 || !requestTranslation(code)) {
      showRetry(true);
      return;
    }
    attempts.set(gap, count + 1);
    schedule(4000);
  }
  const onScroll = () => schedule();
  const observer = new MutationObserver(() => schedule());
  observer.observe(main, { childList: true, subtree: true, characterData: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  schedule(3000);
  return () => {
    stopped = true;
    clearTimeout(timer);
    observer.disconnect();
    window.removeEventListener('scroll', onScroll);
  };
}
