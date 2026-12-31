/**
 * Runs automatically after `npm run build` (npm "postbuild" hook).
 * - build/robots.txt: adds the "Sitemap:" line from REACT_APP_SITEMAP_URL, or from the origin of
 *   REACT_APP_API_URL (skipped for localhost).
 * - build/ads.txt: validates the Google seller against the static verification tag.
 * Reads the same .env files Create React App uses for production builds.
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');

// Minimal .env reader (KEY=value lines); real environment variables and earlier files win
const loadEnvFile = (file) => {
  const full = path.join(root, file);
  if (!fs.existsSync(full)) return;
  fs.readFileSync(full, 'utf8').split(/\r?\n/).forEach((line) => {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (!match || line.trim().startsWith('#')) return;
    const value = match[2].trim().replace(/^(['"])(.*)\1$/, '$2');
    if (process.env[match[1]] === undefined) process.env[match[1]] = value;
  });
};
['.env.production.local', '.env.local', '.env.production', '.env'].forEach(loadEnvFile);

const buildDir = path.join(root, 'build');
if (!fs.existsSync(buildDir)) {
  console.log('[postbuild-seo] No build folder, skipping.');
  process.exit(0);
}

// robots.txt -> Sitemap line
const sitemapFromApi = () => {
  try {
    const api = new URL(process.env.REACT_APP_API_URL || '');
    if (['localhost', '127.0.0.1'].includes(api.hostname)) return '';
    return `${api.origin}/sitemap.xml`;
  } catch (e) {
    return '';
  }
};
// Prefer the site's own domain: /sitemap.xml is proxied to the API by public/_redirects.
// Netlify sets URL to the project's main address (the custom domain once it is added).
const sitemapFromSite = () => {
  const site = (process.env.REACT_APP_SITE_URL || process.env.URL || '').trim().replace(/\/+$/, '');
  return /^https:\/\//i.test(site) ? `${site}/sitemap.xml` : '';
};
const sitemapUrl = (process.env.REACT_APP_SITEMAP_URL || '').trim() || sitemapFromSite() || sitemapFromApi();
const robotsPath = path.join(buildDir, 'robots.txt');
if (sitemapUrl && fs.existsSync(robotsPath)) {
  const robots = fs.readFileSync(robotsPath, 'utf8')
    .split('\n')
    .filter(line => !/^#?\s*Sitemap:/i.test(line))
    .join('\n')
    .trimEnd();
  fs.writeFileSync(robotsPath, `${robots}\nSitemap: ${sitemapUrl}\n`);
  console.log(`[postbuild-seo] robots.txt -> Sitemap: ${sitemapUrl}`);
} else {
  console.log('[postbuild-seo] robots.txt: no public sitemap URL configured (set REACT_APP_SITEMAP_URL).');
}

// Check the deployed verification tag, script and seller record together.
const html = fs.readFileSync(path.join(buildDir, 'index.html'), 'utf8');
const meta = html.match(/<meta\b[^>]*\bname=["']google-adsense-account["'][^>]*>/gi) || [];
const account = meta[0]?.match(/\bcontent=["'](ca-pub-\d{16})["']/i)?.[1];
const configured = (process.env.REACT_APP_ADSENSE_CLIENT || '').trim();
if (meta.length !== 1 || !account || (configured && configured !== account)) {
  throw new Error('[postbuild-seo] Check the static AdSense account tag and REACT_APP_ADSENSE_CLIENT.');
}
if (/<script[^>]+src=["'][^"']*(?:adsbygoogle\.js|googletagmanager\.com\/gtag)/i.test(html)) {
  throw new Error('Optional Google tags must wait for a reader choice.');
}
const adsPath = path.join(buildDir, 'ads.txt');
const existing = fs.existsSync(adsPath) ? fs.readFileSync(adsPath, 'utf8') : '';
const record = 'google.com, ' + account.slice(3) + ', DIRECT, f08c47fec0942fa0';
const normalize = line => line.split('#')[0].trim().toLowerCase().replace(/\s*,\s*/g, ',');
const direct = existing.split(/\r?\n/).map(normalize).filter(line => /^google\.com,[^,]+,direct(?:,|$)/.test(line));
if (direct.some(line => line !== normalize(record))) {
  throw new Error('[postbuild-seo] Conflicting Google DIRECT record in ads.txt.');
}
if (!direct.length) {
  fs.writeFileSync(adsPath, [existing.trimEnd(), record].filter(Boolean).join('\n') + '\n');
}
console.log('[postbuild-seo] AdSense account and ads.txt match.');

// Static pages (About, Contact, policies) -> build/<route>.html with real text for crawlers
try {
  require('./prerender-static')();
} catch (e) {
  console.warn(`[postbuild-seo] Static prerender failed, pages will be served as the empty app shell: ${e.message}`);
}

// Published articles -> build/article/<slug>.html with the full text for crawlers.
// Best effort: an unreachable API only skips this step, it never fails the build.
(async () => {
  try {
    await require('./prerender-articles')();
  } catch (e) {
    console.warn(`[postbuild-seo] Article prerender skipped: ${e.message}`);
  }
})();
