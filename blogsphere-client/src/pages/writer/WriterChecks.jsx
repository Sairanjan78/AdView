import React, { useEffect, useState } from 'react';
import { articleApi } from '../../services/api';
import { evidenceFor, recipeFor } from '../../utils/articleExtras';
import './WriterChecks.css';

export function assess(data) {
  const template = document.createElement('template');
  template.innerHTML = data.content;
  const doc = template.content;
  const images = Array.from(doc.querySelectorAll('img'));
  const sources = Array.from(doc.querySelectorAll('a[href]')).filter(a => /^https?:/.test(a.protocol) &&
    !['blogspheremag.com','www.blogspheremag.com', window.location.hostname].includes(a.hostname));
  const title = (data.seoTitle || data.title).trim();
  const warnings = [];
  if (!title || title.length > 60) warnings.push('Write a descriptive search title of about 60 characters or fewer.');
  if (!data.excerpt.trim() || data.excerpt.length > 160) warnings.push('Add a concise search description of up to 160 characters.');
  if (!data.coverImage) warnings.push('Add a cover image and credit the photographer.');
  if (!doc.querySelector('h2')) warnings.push('Add a heading to help readers navigate.');
  if (images.some(img => !img.hasAttribute('alt'))) warnings.push('Check the alternative text on inline images.');
  if (!sources.length) warnings.push('Link factual claims to original sources.');
  if (data.category === 'health') {
    if (!/safety|precaution|side effects|risk/i.test(doc.textContent)) warnings.push('Include a safety section.');
    if (!evidenceFor(data)) warnings.push('Review health claims and refresh the evidence note for this version.');
  }
  if (data.category === 'food' && /ingredient/i.test(doc.textContent) && !recipeFor(data))
    warnings.push('Review the recipe card and its quantities before updating the structured data.');
  return { title, warnings, images: images.length, sources: sources.length, words: data.content.replace(/<[^>]*>/g, " ").trim().split(/\s+/).filter(Boolean).length };
}

function snapshots(key) {
  try {
    const list = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(list) ? list.filter(r => r?.data?.content && r?.data?.title) : [];
  } catch { return []; }
}

export default function WriterChecks({ data, storageKey, restore, saving }) {
  const [history, setHistory] = useState(() => snapshots(storageKey));
  const [enabled, setEnabled] = useState(false);
  const [notice, setNotice] = useState('');
  const [report, setReport] = useState(null);
  useEffect(() => {
    const timer = setTimeout(() => setReport(assess(data)), 400);
    return () => clearTimeout(timer);
  }, [data]);
  useEffect(() => {
    if (!enabled || saving || !data.title.trim() || !data.content.trim()) return;
    const timer = setTimeout(() => {
      const old = snapshots(storageKey);
      if (JSON.stringify(old[0]?.data) === JSON.stringify(data)) return;
      const next = [{ time: Date.now(), data }, ...old].slice(0,5);
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
        setHistory(next);
        setNotice('Saved on this browser');
      } catch { setNotice('Could not save on this browser. Check available storage.'); }
    }, 2500);
    return () => clearTimeout(timer);
  }, [enabled, data, saving, storageKey]);

  return <div className="writer-review">
    {report && <details>
      <summary>Search preview and editorial checks · {report.warnings.length} suggestions</summary>
      <h3>{report.title || 'Your search title'}</h3>
      <p>{data.excerpt}</p>
      <p>{report.words} words · {report.images} inline images · {report.sources} source links</p>
      <ul>{report.warnings.map(w => <li key={w}>{w}</li>)}</ul>
      {data.slug && <p>Body edits require new translated editions. Older translations are hidden until they match.</p>}
    </details>}
    <label><input type="checkbox" checked={enabled} onChange={e => setEnabled(e.target.checked)} /> Autosave on this device</label>
    <small> Keeps up to five versions in this browser. Avoid on shared devices.</small>
    <p role="status">{notice}</p>
    {history.length > 0 && <details><summary>Local versions ({history.length})</summary>
      {history.map(item => <p key={item.time}>
        {new Date(item.time).toLocaleString()} · {item.data.title}{' '}
        <button type="button" onClick={() => restore(item.data)}>Restore</button></p>)}
      <button type="button" onClick={() => {
        try { localStorage.removeItem(storageKey); setHistory([]); setEnabled(false); setNotice('Local versions cleared.'); }
        catch { setNotice('Could not remove these versions.'); }
      }}>Clear local versions</button>
    </details>}
  </div>;
}

export function StoryManager() {
  const [articles, setArticles] = useState(null);
  const [error, setError] = useState(false);
  return <details className="writer-review" onToggle={e => {
    if (!e.currentTarget.open || articles) return;
    setError(false);
    articleApi.getMyArticles().then(res => setArticles(res.data.articles)).catch(() => setError(true));
  }}>
    <summary>My articles and drafts</summary>
    {error ? <p>Unable to load your articles.</p> : !articles ? <p>Loading…</p> : <>
      <p>{articles.filter(a => a.status === 'published').length} published · {articles.filter(a => a.status === 'draft').length} drafts · {articles.reduce((sum,a) => sum + (a.views || 0), 0).toLocaleString()} total views</p>
      <p>Links open in a new tab so you can keep editing here.</p>
      <ul>{articles.map(a => <li key={a._id}>
        <a href={'/write?' + (a.status === 'draft' ? 'draft=' : 'edit=') + encodeURIComponent(a.slug)} target="_blank" rel="noopener noreferrer">{a.title}</a>
        {' · '}{a.status === 'draft' ? 'Draft' : (a.views || 0) + ' views'}
      </li>)}</ul>
    </>}
  </details>;
}
