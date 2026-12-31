// Only explicit writer actions reach this module. All writes go through the
// normal authenticated CMS. Refuse a changed source or an unexpected draft.
const fields = ['title', 'category', 'tags', 'excerpt', 'seoTitle', 'coverImage', 'content'];
export async function fingerprint(article) {
  const text = JSON.stringify(fields.map(key => article[key] ?? ''));
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function loadDraft(item) {
  const res = await fetch('/imports/' + item.file + '.json', { cache: 'no-store' });
  if (!res.ok) throw new Error('Cannot load ' + item.title);
  const draft = await res.json();
  if (await fingerprint(draft) !== item.after) throw new Error('Import changed. Check ' + item.title);
  return Object.fromEntries(fields.map(key => [key, draft[key]]));
}

export async function decision(item, own, published) {
  const collision = a => a.slug === item.slug || a.title.trim().toLowerCase() === item.title.toLowerCase();
  const matches = own.filter(a => a._id === item.id || collision(a));
  const publicMatches = published.filter(collision);
  if (!item.id && !matches.length && !publicMatches.length) return 'create';
  const live = matches[0];
  if (matches.length === 1 && live.status === 'published' && live.slug === item.slug &&
      (!item.id || live._id === item.id) && publicMatches.length === 1 && publicMatches[0]._id === live._id) {
    const hash = await fingerprint(live);
    if (hash === item.after) return 'skip';
    if (item.id && hash === item.before) return 'update';
  }
  throw new Error('A version or title conflicts with the prepared copy. Review ' + item.title);
}

export async function publishEdition(items, api, progress) {
  const own = (await api.getMyArticles()).data.articles;
  const { articles, pagination } = (await api.getArticles({ limit: 100, page: 1 })).data;
  if (pagination.total !== articles.length) throw new Error('Cannot check all public titles.');
  const plan = [];
  for (const item of items) {
    const action = await decision(item, own, articles);
    if (action === 'skip') progress(item, 'Verified');
    else plan.push({ item, action, draft: await loadDraft(item) });
  }
  for (const { item, action, draft } of plan) {
    progress(item, 'Checking');
    if (action === 'update') {
      const current = (await api.getArticleBySlug(item.slug)).data.article;
      if (current._id !== item.id || await fingerprint(current) !== item.before) {
        throw new Error('The live article changed. Check ' + item.title);
      }
    } else {
      const latest = (await api.getArticles({ limit: 100, page: 1 })).data;
      if (latest.articles.length !== latest.pagination.total ||
          await decision(item, (await api.getMyArticles()).data.articles, latest.articles) !== 'create') {
        throw new Error('Check for an existing post before publishing ' + item.title);
      }
    }
    progress(item, 'Saving');
    const payload = { ...draft, status: 'published' };
    const saved = action === 'update'
      ? await api.updateArticle(item.id, payload)
      : await api.createArticle(payload);
    const result = saved?.data?.article;
    if (result?.slug !== item.slug || (item.id && result._id !== item.id)) {
      throw new Error('Check the saved address of ' + item.title);
    }
    const live = (await api.getArticleBySlug(result.slug)).data.article;
    if (live._id !== result._id || live.status !== 'published' || await fingerprint(live) !== item.after) {
      throw new Error('Check the saved copy of ' + item.title);
    }
    progress(item, 'Verified');
  }
}
