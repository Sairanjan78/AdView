const key = 'bsm-saved-v1';

export function readList() {
  try {
    const list = JSON.parse(localStorage.getItem(key));
    return Array.isArray(list) ? list.filter(item => item && typeof item.title === 'string' &&
      typeof item.slug === 'string' && /^[a-z0-9-]+$/.test(item.slug) &&
      Number.isFinite(item.progress) && item.progress >= 0 && item.progress <= 1) : [];
  } catch { return []; }
}

export function updateList(slug, patch) {
  try {
    const list = readList();
    const previous = list.find(item => item.slug === slug);
    if (patch && !previous && !patch.title) return false;
    const next = list.filter(item => item.slug !== slug);
    if (patch) next.unshift({ slug, progress: 0, ...previous, ...patch });
    if (next.length) localStorage.setItem(key, JSON.stringify(next));
    else localStorage.removeItem(key);
    return true;
  } catch { return false; }
}
