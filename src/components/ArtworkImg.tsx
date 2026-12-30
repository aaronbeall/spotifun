'use client';

import { useEffect, useState } from 'react';
import { fallbackArtForSeed, isPlaceholderUrl, seedFromPlaceholderUrl } from '@/lib/fallbackArt';

interface ArtworkImgProps {
  src?: string | null;
  alt: string;
  seed?: string;
  title?: string;
  className?: string;
}

/** Cover or photo that swaps to placeholder art if the remote image is missing or fails. */
export function ArtworkImg({ src, alt, seed, title, className }: ArtworkImgProps) {
  const [failed, setFailed] = useState(false);
  const resolvedSeed = seed || seedFromPlaceholderUrl(src) || alt || 'artwork';
  const showPlaceholder = !src || failed || isPlaceholderUrl(src);
  const url = showPlaceholder ? fallbackArtForSeed(resolvedSeed) : src;

  useEffect(() => {
    setFailed(false);
  }, [src]);

  return (
    <img
      src={url}
      alt={alt}
      title={title}
      loading="lazy"
      className={className}
      onError={() => {
        if (!failed) setFailed(true);
      }}
    />
  );
}
