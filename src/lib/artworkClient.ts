'use client';

import { applyArtworkFallbacks, enrichStatsArtwork } from '@/lib/artwork';
import { applyCachedArtwork, rememberStatsArtwork } from '@/lib/artworkCache';
import type { Stats } from '@/types';

/** Cached art first, then remote lookups. Calls onProgress as each batch lands. */
export async function fillStatsArtwork(
  stats: Stats,
  onProgress?: (stats: Stats) => void,
): Promise<Stats> {
  const painted = applyCachedArtwork(applyArtworkFallbacks(stats));
  onProgress?.(painted);
  const filled = await enrichStatsArtwork(painted, next => {
    rememberStatsArtwork(next);
    onProgress?.(structuredClone(next));
  });
  rememberStatsArtwork(filled);
  return filled;
}
