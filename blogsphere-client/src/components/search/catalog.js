let pending;
export function loadIndex() {
  if (!pending) pending = fetch('/story-index.json')
    .then(response => response.json())
    .then(items => items.filter(item => typeof item.title === 'string' && /^[a-z0-9-]+$/.test(item.slug)))
    .catch(() => { pending = undefined; return []; });
  return pending;
}

export function findSuggestions(items, query, dictionary) {
  const key = query.toLowerCase().trim();
  if (key.length < 2) return [];
  return items.filter(item =>
    [item.title, dictionary[item.title], item.category, ...(item.tags || [])]
      .some(field => field?.toLowerCase().includes(key))
  ).slice(0, 5);
}
