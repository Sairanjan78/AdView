import brand from '../config/brand';

// Keep the visible name in the reader's script. The canonical name in metadata,
// JSON-LD and share URLs is always the original name from config/brand.
export const languages = {
  en: { name: 'English', brand: brand.name },
  or: { name: 'ଓଡ଼ିଆ (Odia)', brand: 'ବ୍ଲଗସ୍ଫିଅର ମ୍ୟାଗ୍', script: 'Oriya' },
  hi: { name: 'हिन्दी (Hindi)', brand: 'ब्लॉगस्फीयर मैग', script: 'Devanagari' },
  bn: { name: 'বাংলা (Bengali)', brand: 'ব্লগস্ফিয়ার ম্যাগ', script: 'Bengali' },
  te: { name: 'తెలుగు (Telugu)', brand: 'బ్లాగ్‌స్ఫియర్ మ్యాగ్', script: 'Telugu' },
  ta: { name: 'தமிழ் (Tamil)', brand: 'பிளாக்ஸ்பியர் மேக்', script: 'Tamil' },
  mr: { name: 'मराठी (Marathi)', brand: 'ब्लॉगस्फिअर मॅग', script: 'Devanagari' },
  gu: { name: 'ગુજરાતી (Gujarati)', brand: 'બ્લૉગસ્ફિયર મૅગ', script: 'Gujarati' },
  kn: { name: 'ಕನ್ನಡ (Kannada)', brand: 'ಬ್ಲಾಗ್‌ಸ್ಫಿಯರ್ ಮ್ಯಾಗ್', script: 'Kannada' },
  ml: { name: 'മലയാളം (Malayalam)', brand: 'ബ്ലോഗ്‌സ്ഫിയർ മാഗ്', script: 'Malayalam' },
  pa: { name: 'ਪੰਜਾਬੀ (Punjabi)', brand: 'ਬਲੌਗਸਫੀਅਰ ਮੈਗ', script: 'Gurmukhi' },
  as: { name: 'অসমীয়া (Assamese)', brand: 'ব্লগস্ফিয়াৰ মেগ', script: 'Bengali' },
  ur: { name: 'اردو (Urdu)', brand: 'بلاگ اسفیئر میگ', script: 'Arabic', rtl: true },
  ne: { name: 'नेपाली (Nepali)', brand: 'ब्लगस्फियर म्याग', script: 'Devanagari' },
  sa: { name: 'संस्कृतम् (Sanskrit)', brand: 'ब्लॉगस्फीयर् मैग्', script: 'Devanagari' },
  mai: { name: 'मैथिली (Maithili)', brand: 'ब्लॉगस्फीयर मैग', script: 'Devanagari' },
  kok: { name: 'कोंकणी (Konkani)', brand: 'ब्लॉगस्फियर मॅग', script: 'Devanagari' },
  doi: { name: 'डोगरी (Dogri)', brand: 'ब्लॉगस्फीयर मैग', script: 'Devanagari' },
  'mni-Mtei': { name: 'ꯃꯩꯇꯩꯂꯣꯟ (Manipuri)', brand: 'ꯕ꯭ꯂꯣꯒꯁ꯭ꯐꯤꯌꯔ ꯃꯦꯒ', script: 'Meetei Mayek' },
  sd: { name: 'سنڌي (Sindhi)', brand: 'بلاگ اسفيئر ميگ', script: 'Arabic', rtl: true },
};

export const LANGUAGES = Object.entries(languages).map(([code, info]) => [code, info.name]);

export function readLang() {
  try {
    for (const item of document.cookie.split(';')) {
      const match = item.trim().match(/^googtrans=(.+)$/);
      if (!match) continue;
      let target;
      try { target = decodeURIComponent(match[1]).split('/').pop().toLowerCase(); }
      catch { continue; }
      const choice = LANGUAGES.find(([code]) => code.toLowerCase() === target);
      if (choice) return choice[0];
    }
  } catch { /* No cookie access during prerendering or in some private tabs. */ }
  return 'en';
}

// Language changes reload the page. Read once, before the widget can change its cookie.
const prefix = typeof window !== 'undefined' && window.location.pathname.match(/^\/([^/]+)\/article\//)?.[1];
export const locale = LANGUAGES.find(([code]) => code === prefix)?.[0] || readLang();

export function switchLanguage(code) {
  if (!LANGUAGES.some(([key]) => key === code)) return;
  const saved = saveLanguage(code);
  const { pathname, search, hash } = window.location;
  const article = pathname.match(/^(?:\/[^/]+)?(\/article\/[^/]+)\/?$/);
  if (article) {
    window.location.assign((code === 'en' ? '' : '/' + code) + article[1] + search + hash);
  } else if (saved) window.location.reload();
}
export const language = languages[locale];
export const localText = { lang: locale, translate: 'no', dir: language.rtl ? 'rtl' : 'ltr' };

export function saveLanguage(code) {
  if (!LANGUAGES.some(([c]) => c === code)) return false;
  const host = window.location.hostname;
  try {
    // Clean up both legacy host and parent-domain cookies. Leave one preference.
    for (const domain of new Set(['', host, host.replace(/^www\./, '')])) {
      const scope = domain ? `; Domain=${domain}` : '';
      document.cookie = `googtrans=; Max-Age=0; Path=/${scope}`;
    }
    if (code !== 'en') document.cookie = `googtrans=/en/${code}; Path=/; Max-Age=31536000; SameSite=Lax`;
    return readLang() === code;
  } catch { return false; }
}

export function applyLanguageFont() {
  if (prefix && prefix === locale && readLang() !== locale) saveLanguage(locale);
  if (locale === 'en') return;
  const root = document.documentElement;
  root.dataset.locale = locale;
  root.lang = locale;
  // Only fetch the font for this language. Local fonts continue to work offline.
  const family = `Noto Sans ${language.script}`;
  root.style.setProperty('--script-sans', `"${family}"`);
  root.style.setProperty('--script-serif', `"Noto Serif ${language.script}"`);
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${family.replace(/ /g, '+')}:wght@400;600;700&display=swap`;
  document.head.appendChild(link);
}

export function articlePath(slug) {
  return (locale === 'en' ? '' : '/' + locale) + '/article/' + slug;
}
