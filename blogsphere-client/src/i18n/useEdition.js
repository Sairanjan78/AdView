import { useEffect, useState } from 'react';
import { locale } from './languages';
import { signature } from '../utils/articleExtras';

function embedded(slug) {
  try {
    const copy = JSON.parse(document.getElementById('__EDITION__')?.textContent || 'null');
    if (copy?.lang === locale && copy.slug === slug) return copy;
  } catch { /* fall back to the on-demand copy */ }
  return null;
}

export function useEdition(slug, article) {
  const [copy, setCopy] = useState(() => embedded(slug));
  useEffect(() => {
    if (locale === 'en') return;
    const current = embedded(slug);
    if (current) { setCopy(current); return; }
    const controller = new AbortController();
    let active = true;
    const timer = setTimeout(() => controller.abort(), 8000);
    fetch('/editions/' + locale + '/' + encodeURIComponent(slug) + '.json', { signal: controller.signal })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (active) setCopy(data?.slug === slug && data.lang === locale ? data : { slug });
      })
      .catch(() => { if (active) setCopy({ slug }); })
      .finally(() => clearTimeout(timer));
    return () => { active = false; clearTimeout(timer); controller.abort(); };
  }, [slug]);

  if (locale === 'en') return {};
  if (copy?.slug !== slug) return { pending: true };
  // Never substitute an older translation if a writer has edited the story.
  if (article?.slug !== slug || !copy.content || copy.version !== signature(article.content || '')) return {};
  return { translated: copy.content };
}
