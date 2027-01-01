import { locale } from './languages';

export let titles = {};
export async function loadTitles() {
  if (locale === 'en') return;
  const seed = document.getElementById('__LOCAL_TEXT__');
  if (seed) {
    try { titles = JSON.parse(seed.textContent); return; } catch { /* use the downloaded file */ }
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const response = await fetch('/editions/' + locale + '/titles.json', { signal: controller.signal });
    if (response.ok) titles = await response.json();
  } catch { /* The bundled dictionary can still render key headlines offline. */ }
  finally { clearTimeout(timer); }
}
