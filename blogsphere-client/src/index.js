import React from 'react';
import ReactDOM from 'react-dom/client';
import { loadTitles } from './i18n/StoryText';
import App from './App';
import { applyLanguageFont } from './i18n/languages';

applyLanguageFont();

const root = ReactDOM.createRoot(document.getElementById('root'));
loadTitles().then(() => root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
));
