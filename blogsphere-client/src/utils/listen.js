const { signature } = require('./articleExtras');

// A changed story must never play a recording of the previous revision.
function trackPath({ slug, title, content }) {
  if (!/^[a-z0-9-]{1,200}$/.test(slug || '') || !content) return null;
  return '/static/listen/' + slug + '-' + signature(title + '\n' + content) + '.mp3';
}

module.exports = { trackPath };
