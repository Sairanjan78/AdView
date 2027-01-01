// Shared by Cloudflare Pages and the static client fallback. Only redirect
// previously published edition URLs, never an arbitrary destination.
const legacy = /^\/(?:or|hi|bn|te|ta|mr|gu|kn|ml|pa|as|ur|ne|sa|mai|kok|doi|mni-Mtei|sd)\/article\/([a-z0-9-]{1,200})(?:\.html|\/)?$/i;

function originalPath(pathname) {
  const match = legacy.exec(pathname);
  return match ? '/article/' + match[1].toLowerCase() : null;
}

module.exports = { originalPath };
