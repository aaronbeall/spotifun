import { afterEach, describe, expect, it } from 'vitest';
import { applyCachedArtwork, clearArtworkCache, rememberStatsArtwork } from './artworkCache';
import { fallbackImage, type ArtworkImage } from './artwork';
import type { Stats } from '@/types';

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value); },
    removeItem: (key: string) => { data.delete(key); },
  };
}

function sampleStats(): Stats {
  return {
    overview: {
      totalPlays: 1,
      uniqueArtists: 1,
      uniqueTracks: 1,
      uniqueGenres: 1,
      totalDuration: 1,
      averageSessionLength: 1,
      genreDiversity: 1,
      artistDiversity: 1,
      averagePopularity: 1,
      genreCoverage: 1,
    },
    recentlyPlayed: [],
    tracks: [],
    artists: [],
    genres: [{ genre: 'indie pop', playCount: 1, uniqueTracks: 1, uniqueArtists: 1, totalDuration: 1 }],
    topTracks: [{
      id: 'track-1',
      name: 'Space Song',
      duration_ms: 1,
      popularity: 1,
      artists: [{ id: 'artist-1', name: 'Beach House' }],
      album: { id: 'album-1', name: 'Depression Cherry', images: [fallbackImage('track:track-1:Space Song')] },
    } as Stats['topTracks'][number]],
    topArtists: [{
      id: 'artist-1',
      name: 'Beach House',
      genres: ['indie pop'],
      images: [fallbackImage('artist:artist-1:Beach House')],
    } as Stats['topArtists'][number]],
    topGenres: [{ genre: 'indie pop', count: 1 }],
    timeRange: 'this_month',
    mode: 'recent',
    statsCalculated: true,
    hasOlderPlays: false,
    hasNewerPlays: false,
  };
}

describe('artwork cache', () => {
  afterEach(() => {
    // @ts-expect-error test cleanup
    delete globalThis.window;
  });

  it('reuses stored artist, track, and genre art without another lookup', () => {
    const storage = memoryStorage();
    // @ts-expect-error jsdom-less test double
    globalThis.window = { localStorage: storage };

    const filled = sampleStats();
    filled.topArtists[0]!.images = [{ url: 'https://example.test/artist.jpg', width: 300, height: 300, credit: 'Commons', source: 'Wikimedia Commons' }];
    filled.topTracks[0]!.album.images = [{ url: 'https://example.test/cover.jpg', width: 300, height: 300, credit: 'Cover Art Archive', source: 'Cover Art Archive' }];
    filled.topGenres[0] = { genre: 'indie pop', count: 1, image: 'https://example.test/genre.jpg', imageCredit: 'Wikimedia Commons' };
    filled.genres[0] = { genre: 'indie pop', playCount: 1, uniqueTracks: 1, uniqueArtists: 1, totalDuration: 1, image: 'https://example.test/genre.jpg', imageCredit: 'Wikimedia Commons' };
    rememberStatsArtwork(filled);

    const painted = applyCachedArtwork(sampleStats());
    expect(painted.topArtists[0]?.images[0]?.url).toBe('https://example.test/artist.jpg');
    expect(painted.topTracks[0]?.album.images[0]?.url).toBe('https://example.test/cover.jpg');
    expect(painted.topGenres[0]?.image).toBe('https://example.test/genre.jpg');
  });

  it('remembers a miss so the next visit can skip that lookup', () => {
    const storage = memoryStorage();
    // @ts-expect-error jsdom-less test double
    globalThis.window = { localStorage: storage };

    const missed = sampleStats();
    (missed.topArtists[0]!.images[0] as { cachedMiss?: boolean }).cachedMiss = true;
    (missed.topTracks[0]!.album.images[0] as { cachedMiss?: boolean }).cachedMiss = true;
    missed.topGenres[0] = { ...missed.topGenres[0]!, cachedMiss: true } as typeof missed.topGenres[0];
    rememberStatsArtwork(missed);

    const painted = applyCachedArtwork(sampleStats());
    expect((painted.topArtists[0]?.images[0] as { cachedMiss?: boolean }).cachedMiss).toBe(true);
    expect((painted.topTracks[0]?.album.images[0] as { cachedMiss?: boolean }).cachedMiss).toBe(true);
    expect((painted.topGenres[0] as { cachedMiss?: boolean }).cachedMiss).toBe(true);
  });

  it('does not store a borrowed album cover as the artist photo', () => {
    const storage = memoryStorage();
    // @ts-expect-error jsdom-less test double
    globalThis.window = { localStorage: storage };

    const filled = sampleStats();
    filled.topArtists[0]!.images = [{
      url: 'https://example.test/cover.jpg',
      width: 300,
      height: 300,
      credit: 'Cover Art Archive',
      source: 'Cover Art Archive',
      related: true,
    } as ArtworkImage];
    filled.topGenres[0] = {
      genre: 'indie pop',
      count: 1,
      image: 'https://example.test/cover.jpg',
      imageCredit: 'Cover Art Archive',
      relatedArtwork: true,
    };
    rememberStatsArtwork(filled);

    const painted = applyCachedArtwork(sampleStats());
    expect(painted.topArtists[0]?.images[0]?.url).toContain('/placeholders/artist.jpg');
    expect(painted.topGenres[0]?.image).toBeUndefined();
  });

  it('clears stored lookups without touching other browser data', () => {
    const storage = memoryStorage();
    storage.setItem('spotifun.consent', 'granted');
    // @ts-expect-error jsdom-less test double
    globalThis.window = { localStorage: storage };

    const filled = sampleStats();
    filled.topArtists[0]!.images = [{ url: 'https://example.test/artist.jpg', width: 300, height: 300, credit: 'Commons', source: 'Wikimedia Commons' }];
    rememberStatsArtwork(filled);
    expect(applyCachedArtwork(sampleStats()).topArtists[0]?.images[0]?.url).toBe('https://example.test/artist.jpg');

    clearArtworkCache();
    expect(storage.getItem('spotifun.artwork.v1')).toBeNull();
    expect(storage.getItem('spotifun.consent')).toBe('granted');
    expect(applyCachedArtwork(sampleStats()).topArtists[0]?.images[0]?.url).toMatch(/^\/placeholders\/artist\.jpg/);
  });
});
