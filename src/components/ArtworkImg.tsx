'use client';

import { useState } from 'react';
import { fallbackArt } from '@/lib/fallbackArt';

interface ArtworkImgProps {
  src?: string | null;
  alt: string;
  seed?: string;
  title?: string;
  className?: string;
}

/** Cover or photo that swaps to generated art if the remote image is missing or fails. */
export function ArtworkImg({ src, alt, seed, title, className }: ArtworkImgProps) {
  const [failed, setFailed] = useState(false);
  const fallback = fallbackArt(seed || alt || 'artwork');
  const url = !src || failed ? fallback : src;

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
