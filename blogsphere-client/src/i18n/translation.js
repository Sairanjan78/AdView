import { LANGUAGES } from './languages';

// Mount once per document, separate from both React language pickers. A single
// instance also keeps article and carousel changes on the same target language.
export function loadTranslator(onReady, onError) {
  const host = document.getElementById('google_translate_element');
  if (!host) { onError(); return; }
  const start = () => {
    if (!host.querySelector('select')) {
      // eslint-disable-next-line no-new
      new window.google.translate.TranslateElement({
        pageLanguage: 'en',
        includedLanguages: LANGUAGES.map(([code]) => code).join(','),
        autoDisplay: false,
      }, host.id);
    }
    onReady();
  };
  if (window.google?.translate?.TranslateElement) {
    start();
    return;
  }
  window.googleTranslateElementInit = start;
  const existing = document.getElementById('bsm-translate-script');
  if (existing) return;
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
    if (box.width && box.height && box.bottom > 0 && box.top < window.innerHeight) return true;
  }
  return false;
}

export function requestTranslation(code) {
  const select = document.querySelector('#google_translate_element select.goog-te-combo');
  if (!select) return false;
  const match = Array.from(select.options).find(option => option.value.toLowerCase() === code.toLowerCase());
  if (!match) return false;
  select.value = match.value;
  select.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}

// The translator processes long pages in viewport-sized sections. Give it
// time to finish before retrying. Never overwrite text nodes owned by React.
export function watchTranslation(main, code, showRetry) {
  let attempts = 0;
  let timer;
  let stopped = false;
  const schedule = (delay = 2500) => {
    if (stopped) return;
    clearTimeout(timer);
    timer = setTimeout(check, delay);
  };
  function check() {
    if (!visibleGap(main)) {
      showRetry(false);
      return;
    }
    // A widget refresh itself changes the DOM. Bound retries per navigation.
    if (attempts >= 2) {
      showRetry(true);
      return;
    }
    attempts += 1;
    requestTranslation(code);
    schedule(4000);
  }
  const onScroll = () => schedule();
  const observer = new MutationObserver(records => {
    if (records.some(record => !record.target.parentElement?.closest('font, .notranslate') &&
        (record.type === 'characterData' || Array.from(record.addedNodes).some(n => n.nodeName !== 'FONT')))) {
      schedule();
    }
  });
  observer.observe(main, { childList: true, subtree: true, characterData: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  schedule(3500);
  return () => {
    stopped = true;
    clearTimeout(timer);
    observer.disconnect();
    window.removeEventListener('scroll', onScroll);
  };
}
