const HERO_THUMBNAIL_WIDTH = 1280;
const CARD_THUMBNAIL_WIDTH = 960;

/**
 * Use a Wikimedia Commons thumbnail for full-size JPEG/PNG originals.
 * Existing thumbnails and non-Wikimedia sources are left untouched.
 */
export const getWikimediaThumbnail = (src, displayWidth) => {
  if (typeof src !== 'string' || !src) return src;

  try {
    const url = new URL(src);
    if (url.protocol !== 'https:' || url.hostname !== 'upload.wikimedia.org') return src;

    const match = url.pathname.match(
      /^\/wikipedia\/commons\/([a-f0-9])\/([a-f0-9]{2})\/([^/]+)$/i
    );
    if (!match || !/\.(?:jpe?g|png)$/i.test(match[3])) return src;

    const requestedWidth = Number(displayWidth);
    const width = Number.isFinite(requestedWidth) && requestedWidth >= 1200
      ? HERO_THUMBNAIL_WIDTH
      : CARD_THUMBNAIL_WIDTH;
    const [, hashPrefix, hashSuffix, filename] = match;

    url.pathname = `/wikipedia/commons/thumb/${hashPrefix}/${hashSuffix}/${filename}/${width}px-${filename}`;
    return url.toString();
  } catch {
    return src;
  }
};
