import React, { useState } from 'react';
import { imageSet } from '../../utils/articleExtras';
import { getWikimediaThumbnail } from '../../utils/wikimediaThumbnail';

/**
 * Article cover <img> that disappears if the URL is broken, so the
 * surrounding frame shows its neutral placeholder instead of a broken-image icon.
 */
const CoverImage = ({ src, alt = '', width, ...props }) => {
  const [fallbackKey, setFallbackKey] = useState(null);
  const [failedKey, setFailedKey] = useState(null);
  const requestKey = JSON.stringify([src, width ?? null]);
  const thumbnailSrc = getWikimediaThumbnail(src, width);
  const set = fallbackKey === requestKey ? null : imageSet(src);
  const useOriginal = fallbackKey === requestKey;

  if (!src || failedKey === requestKey) return null;

  return (
    <img
      src={useOriginal ? src : thumbnailSrc}
      srcSet={set || undefined}
      sizes={set ? (width <= 480 ? '(max-width: 600px) 42vw, 360px' : '(max-width: 640px) 94vw, 1000px') : undefined}
      alt={alt}
      width={width}
      onError={() => {
        if (!useOriginal && (set || thumbnailSrc !== src)) setFallbackKey(requestKey);
        else setFailedKey(requestKey);
      }}
      {...props}
    />
  );
};

export default CoverImage;
