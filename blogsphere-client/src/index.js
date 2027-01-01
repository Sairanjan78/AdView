import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { saveLanguage } from './i18n/languages';
import { originalPath } from './i18n/originalPath';

// Remove preferences left by the retired translation widget.
try {
  if (document.cookie.split(';').some(c => c.trim().startsWith('googtrans='))) saveLanguage('en');
  localStorage.removeItem('bsm_lang_hint_done');
} catch { /* English is the default even without browser storage. */ }
const original = originalPath(window.location.pathname);

const root = ReactDOM.createRoot(document.getElementById('root'));
if (original) {
  // Also support static hosts that do not run the Cloudflare middleware.
  window.location.replace(original + window.location.search + window.location.hash);
} else root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
