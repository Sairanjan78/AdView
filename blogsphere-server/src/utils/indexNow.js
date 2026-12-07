const env = require('../config/env');

// IndexNow tells Bing, Yandex, Seznam, Naver and others the moment a page is added, changed or removed.
// The key file lives at https://blogspheremag.com/<key>.txt (blogsphere-client/public).
const KEY = process.env.INDEXNOW_KEY || '7fb5bfd40adcf7094761411d09fc2b88';

/** Fire-and-forget: never blocks or breaks a request. */
const pingIndexNow = (paths = []) => {
  if (env.nodeEnv !== 'production' || !paths.length) return;
  const site = env.siteUrl;
  let host;
  try { host = new URL(site).host; } catch { return; }
  if (/localhost|127\.0\.0\.1/.test(host)) return;
  const urlList = [...new Set(paths)].map(p => `${site}${p}`);
  fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host, key: KEY, keyLocation: `${site}/${KEY}.txt`, urlList }),
    signal: AbortSignal.timeout(8000),
  }).then(r => console.log(`IndexNow ${r.status} for ${urlList.length} URL(s)`))
    .catch(e => console.warn('IndexNow ping failed:', e.message));
};

/** URLs touched by an article: the article, its category, the homepage. */
const articlePaths = (article, categorySlug) => {
  const out = ['/', `/article/${article.slug}`];
  if (categorySlug) out.push(`/categories/${categorySlug}`);
  return out;
};

module.exports = { pingIndexNow, articlePaths, INDEXNOW_KEY: KEY };
