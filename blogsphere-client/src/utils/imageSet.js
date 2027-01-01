const sizes = require('../config/imageWidths.json');

function imageSet(src) {
  const name = /^https:\/\/blogspheremag\.com\/images\/(?:editorial|posts)\/([\w-]+\.webp)$/.exec(src || '')?.[1];
  if (!name || !sizes[name]) return '';
  const [small, full] = sizes[name];
  return '/images/small/' + name + ' ' + small + 'w, ' + src + ' ' + full + 'w';
}

module.exports = { imageSet };
