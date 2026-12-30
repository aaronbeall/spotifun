/**
 * Browser cache for free artwork lookups.
 *
 * Repeat dashboard visits reuse these results and skip Wikidata, Wikimedia,
 * MusicBrainz, and Cover Art Archive requests.
 */

import { artworkImage, isPlaceholderImage, isRelatedImage, needsArtworkLookup, type ArtworkImage } from '@/lib/artwork';
import { isPlaceholderUrl } from '@/lib/fallbackArt';
import type { Stats } from '@/types';

const STORAGE_KEY = 'spotifun.artwork.v1';
const CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export interface CachedArtwork {
  url: string;
  credit?: string;
  source?: string;
}

interface ArtworkStore {
  expires: number;
  artists: Record<string, CachedArtwork | null>;
  tracks: Record<string, CachedArtwork | null>;
  genres: Record<string, CachedArtwork | null>;
}

function emptyStore(): ArtworkStore {
  return { expires: Date.now() + CACHE_TTL_MS, artists: {}, tracks: {}, genres: {} };
}

function canUseStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function readArtworkStore(): ArtworkStore {
  if (!canUseStorage()) return emptyStore();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as ArtworkStore;
    if (!parsed || parsed.expires < Date.now()) {
      window.localStorage.removeItem(STORAGE_KEY);
      return emptyStore();
    }
    return {
      expires: parsed.expires,
      artists: parsed.artists ?? {},
      tracks: parsed.tracks ?? {},
      genres: parsed.genres ?? {},
    };
  } catch {
    return emptyStore();
  }
}

function writeArtworkStore(store: ArtworkStore) {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      ...store,
      expires: Date.now() + CACHE_TTL_MS,
    }));
  } catch {
    // Quota or private-mode failures should not break the dashboard.
  }
}

/** Remove stored artwork lookups. Session, journal, and other browser data stay put. */
export function clearArtworkCache() {
  if (!canUseStorage()) return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Private-mode failures should not break settings.
  }
}

function asImage(entry: CachedArtwork | null | undefined): ArtworkImage | undefined {
  if (!entry?.url) return undefined;
  return artworkImage(entry.url, entry.credit || '', entry.source || '');
}

function asCache(image?: ListeningApi.ImageObject | null): CachedArtwork | null {
  if (!image?.url || isPlaceholderImage(image) || isRelatedImage(image)) return null;
  const extra = image as ArtworkImage;
  return { url: image.url, credit: extra.credit, source: extra.source };
}

function artistKeys(artist: { id: string; name: string }): string[] {
  return [artist.id, artist.name.trim().toLowerCase()].filter(Boolean);
}

function trackKey(track: ListeningApi.TrackObjectFull): string {
  return `${track.artists[0]?.name ?? ''}|${track.name}`.toLowerCase();
}

function cloneStats(stats: Stats): Stats {
  return structuredClone(stats);
}

/** Paint any cached covers and photos onto a stats object. */
export function applyCachedArtwork(stats: Stats): Stats {
  const next = cloneStats(stats);
  const store = readArtworkStore();

  const paintArtist = (artist: ListeningApi.ArtistObjectFull) => {
    if (!needsArtworkLookup(artist.images?.[0])) return;
    for (const key of artistKeys(artist)) {
      if (!(key in store.artists)) continue;
      const image = asImage(store.artists[key]);
      if (image) {
        artist.images = [image];
        return;
      }
      const current = artist.images?.[0] as ArtworkImage | undefined;
      if (current) current.cachedMiss = true;
      return;
    }
  };

  const paintTrack = (track: ListeningApi.TrackObjectFull) => {
    if (!needsArtworkLookup(track.album?.images?.[0])) return;
    const key = trackKey(track);
    if (!(key in store.tracks)) return;
    const image = asImage(store.tracks[key]);
    if (image) {
      track.album.images = [image];
      return;
    }
    const current = track.album.images?.[0] as ArtworkImage | undefined;
    if (current) current.cachedMiss = true;
  };

  for (const artist of next.topArtists) paintArtist(artist);
  for (const item of next.artists) paintArtist(item.artist);
  for (const track of next.topTracks) paintTrack(track);
  for (const item of next.tracks) paintTrack(item.track);
  for (const item of next.recentlyPlayed) paintTrack(item.track);

  const paintGenre = <T extends { genre: string; image?: string; imageCredit?: string; relatedArtwork?: boolean }>(item: T): T => {
    if (item.image && !item.relatedArtwork && !isPlaceholderUrl(item.image) && (item.imageCredit || '').includes('Wikimedia Commons')) {
      return item;
    }
    const key = item.genre.trim().toLowerCase();
    if (!(key in store.genres)) return item;
    const image = asImage(store.genres[key]);
    return image ? { ...item, image: image.url, imageCredit: image.credit } : { ...item, cachedMiss: true };
  };

  next.topGenres = next.topGenres.map(paintGenre);
  next.genres = next.genres.map(paintGenre);
  return next;
}

/** Persist the artwork currently attached to a stats object. */
export function rememberStatsArtwork(stats: Stats) {
  const store = readArtworkStore();

  const rememberArtist = (artist: ListeningApi.ArtistObjectFull) => {
    const image = artist.images?.[0] as ArtworkImage | undefined;
    const cached = asCache(image);
    if (!cached && !image?.cachedMiss) return;
    for (const key of artistKeys(artist)) store.artists[key] = cached;
  };
  const rememberTrack = (track: ListeningApi.TrackObjectFull) => {
    const image = track.album?.images?.[0] as ArtworkImage | undefined;
    const cached = asCache(image);
    if (!cached && !image?.cachedMiss) return;
    store.tracks[trackKey(track)] = cached;
  };
  const rememberGenre = (genre: string, image?: string, credit?: string, relatedArtwork?: boolean, cachedMiss?: boolean) => {
    const key = genre.trim().toLowerCase();
    if (image && !relatedArtwork && !isPlaceholderUrl(image)) {
      store.genres[key] = { url: image, credit, source: 'Wikimedia Commons' };
      return;
    }
    if (cachedMiss) store.genres[key] = null;
  };

  for (const artist of stats.topArtists) rememberArtist(artist);
  for (const item of stats.artists) rememberArtist(item.artist);
  for (const track of stats.topTracks) rememberTrack(track);
  for (const item of stats.tracks) rememberTrack(item.track);
  for (const item of stats.recentlyPlayed) rememberTrack(item.track);
  for (const item of stats.topGenres) rememberGenre(item.genre, item.image, item.imageCredit, item.relatedArtwork, item.cachedMiss);
  for (const item of stats.genres) rememberGenre(item.genre, item.image, item.imageCredit, item.relatedArtwork, item.cachedMiss);

  writeArtworkStore(store);
}
