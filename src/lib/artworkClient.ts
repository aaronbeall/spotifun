'use client';

import { applyArtworkFallbacks, clearArtworkLookupCache, enrichStatsArtwork, fallbackImage, isPlaceholderImage, lookupTrackCoverByName } from '@/lib/artwork';
import { isPlaceholderUrl } from '@/lib/fallbackArt';
import { applyCachedArtwork, clearArtworkCache, readArtworkStore, rememberStatsArtwork } from '@/lib/artworkCache';
import type { NowPlaying, Stats } from '@/types';

/** Drop stored and in-memory artwork lookups so the next view refetches covers and photos. */
export function clearClientArtworkCache() {
  clearArtworkCache();
  clearArtworkLookupCache();
}

/** Cached art first, then remote lookups. Calls onProgress as each batch lands. */
export async function fillStatsArtwork(
  stats: Stats,
  onProgress?: (stats: Stats) => void,
): Promise<Stats> {
  const painted = applyArtworkFallbacks(applyCachedArtwork(stats));
  onProgress?.(painted);
  const filled = await enrichStatsArtwork(painted, next => {
    rememberStatsArtwork(next);
    onProgress?.(structuredClone(next));
  });
  rememberStatsArtwork(filled);
  return filled;
}

/** Use a cached or looked-up album cover for the now-playing track when one exists. */
export async function fillNowPlayingArtwork(current: NowPlaying): Promise<NowPlaying> {
  const track = current.track;
  if (!track) return current;
  const key = `${track.artist.split(',')[0]?.trim() ?? ''}|${track.name}`.toLowerCase();
  const cached = readArtworkStore().tracks[key];
  if (cached?.url) return { ...current, track: { ...track, image: cached.url } };
  if (track.image && !isPlaceholderUrl(track.image)) return current;
  if (cached === null) {
    return {
      ...current,
      track: { ...track, image: fallbackImage(`track:${track.id}:${track.name}`).url },
    };
  }

  const artist = track.artist.split(',')[0]?.trim();
  if (!artist || !track.name) return current;
  const lookup = await lookupTrackCoverByName(artist, track.name);
  if (lookup.kind === 'found') return { ...current, track: { ...track, image: lookup.image.url } };
  if (lookup.kind === 'missing' || isPlaceholderImage({ url: track.image ?? '' })) {
    return {
      ...current,
      track: { ...track, image: track.image && !isPlaceholderUrl(track.image) ? track.image : fallbackImage(`track:${track.id}:${track.name}`).url },
    };
  }
  return current;
}
