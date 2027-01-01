const fs = require('fs');
const path = require('path');
const { gunzipSync } = require('zlib');

// Versioned snapshots contain public story text only. Serve one language and
// one story per request. Never add entire language packs to the JS bundle.
module.exports = function publishEditions(buildDir) {
  const root = path.join(__dirname, '../translations');
  const editions = {};
  for (const file of fs.readdirSync(root)) {
    const lang = /^([A-Za-z-]+)\.json\.gz$/.exec(file)?.[1];
    if (!lang) continue;
    const pack = JSON.parse(gunzipSync(fs.readFileSync(path.join(root, file))));
    Object.assign(pack.titles, require('./reader-labels.json')[lang]);
    const dir = path.join(buildDir, 'editions', lang);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir,'titles.json'),JSON.stringify(pack.titles));
    for (const [slug, copy] of Object.entries(pack.articles)) {
      if (!/^[a-z0-9-]+$/.test(slug) || !copy.version || !copy.content ||
          /<(script|iframe|object|embed|style|svg)\b|\son\w+\s*=|javascript:/i.test(copy.content)) {
        throw new Error('Invalid translation ' + lang + '/' + slug);
      }
      fs.writeFileSync(path.join(dir, slug+'.json'), JSON.stringify({ ...copy, slug, lang }));
    }
    editions[lang] = pack;
  }
  return editions;
};
