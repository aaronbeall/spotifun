import { afterEach, describe, expect, it, vi } from 'vitest';
import { applyArtworkFallbacks, coverArtImages, coverArtUrl, fallbackImage, isPlaceholderImage, isRelatedImage } from './artwork';
import { fallbackArt, fallbackArtistArt, fallbackArtForSeed, fallbackTrackArt } from './fallbackArt';
import type { Stats } from '@/types';

describe('artwork helpers', () => {
  it('prefers a Cover Art Archive id pair, then a release front image', () => {
    expect(coverArtUrl({ caaReleaseMbid: 'release', caaId: 12 })).toBe(
      'https://coverartarchive.org/release/release/12-250.jpg',
    );
    expect(coverArtUrl({ releaseMbid: 'release-mbid' })).toBe(
      'https://coverartarchive.org/release/release-mbid/front-250',
    );
    expect(coverArtUrl({ releaseGroupMbid: 'group-mbid' })).toBe(
      'https://coverartarchive.org/release-group/group-mbid/front-250',
    );
    expect(coverArtUrl({})).toBeUndefined();
  });

  it('falls back to generated art when no Cover Art Archive ids exist', () => {
    const images = coverArtImages({}, 'track:missing');
    expect(images[0]?.url).toBe(fallbackTrackArt('track:missing'));
    expect(isPlaceholderImage(images[0])).toBe(true);
    expect(isPlaceholderImage(fallbackImage('x'))).toBe(true);
  });

  it('uses an artist, track, or genre placeholder', () => {
    expect(fallbackArtForSeed('artist:1:Beach House')).toBe(fallbackArtistArt('artist:1:Beach House'));
    expect(fallbackArtForSeed('track:1:Space Song')).toBe(fallbackTrackArt('track:1:Space Song'));
    expect(fallbackArtForSeed('genre:dream pop')).toBe(fallbackArt('genre:dream pop'));
    expect(fallbackArtistArt('artist:1:Beach House')).toContain('/placeholders/artist.jpg');
    expect(fallbackTrackArt('track:1:Space Song')).toContain('/placeholders/track.jpg');
    expect(fallbackArt('genre:dream pop')).toMatch(/^data:image\/svg\+xml/);
    expect(fallbackArtistArt('artist:1:Beach House')).not.toBe(fallbackArt('artist:1:Beach House'));
    expect(fallbackTrackArt('track:1:Space Song')).not.toBe(fallbackArtistArt('track:1:Space Song'));
  });
});

function relatedStats(): Stats {
  const cover = {
    url: 'https://coverartarchive.org/release/release-1/front-250',
    width: 300,
    height: 300,
    credit: 'Cover Art Archive',
    source: 'Cover Art Archive',
  };
  return {
    overview: {
      totalPlays: 2,
      uniqueArtists: 1,
      uniqueTracks: 2,
      uniqueGenres: 1,
      totalDuration: 2,
      averageSessionLength: 1,
      genreDiversity: 1,
      artistDiversity: 1,
      averagePopularity: 1,
      genreCoverage: 1,
    },
    recentlyPlayed: [],
    tracks: [],
    artists: [{
      artist: {
        id: 'artist-1',
        name: 'Beach House',
        genres: ['dream pop'],
        images: [fallbackImage('artist:artist-1:Beach House')],
      } as Stats['artists'][number]['artist'],
      playCount: 2,
      uniqueTracks: 2,
      totalDuration: 2,
      genres: ['dream pop'],
    }],
    genres: [{ genre: 'dream pop', playCount: 2, uniqueTracks: 2, uniqueArtists: 1, totalDuration: 2 }],
    topTracks: [
      {
        id: 'track-1',
        name: 'Space Song',
        duration_ms: 1,
        popularity: 1,
        artists: [{ id: 'artist-1', name: 'Beach House' }],
        album: { id: 'album-1', name: 'Depression Cherry', images: [cover] },
      } as Stats['topTracks'][number],
      {
        id: 'track-2',
        name: 'Levitation',
        duration_ms: 1,
        popularity: 1,
        artists: [{ id: 'artist-1', name: 'Beach House' }],
        album: { id: 'album-1', name: 'Depression Cherry', images: [fallbackImage('track:track-2:Levitation')] },
      } as Stats['topTracks'][number],
    ],
    topArtists: [{
      id: 'artist-1',
      name: 'Beach House',
      genres: ['dream pop'],
      images: [fallbackImage('artist:artist-1:Beach House')],
    } as Stats['topArtists'][number]],
    topGenres: [{ genre: 'dream pop', count: 1 }],
    timeRange: 'this_month',
    mode: 'recent',
    statsCalculated: true,
    hasOlderPlays: false,
    hasNewerPlays: false,
  };
}

describe('related artwork', () => {
  it('lets a track use another track’s album cover', () => {
    const stats = applyArtworkFallbacks(relatedStats());
    expect(stats.topTracks[1]?.album.images[0]?.url).toBe(stats.topTracks[0]?.album.images[0]?.url);
    expect(isPlaceholderImage(stats.topTracks[1]?.album.images[0])).toBe(false);
  });

  it('lets an artist use a related album cover and a genre use that cover', () => {
    const stats = applyArtworkFallbacks(relatedStats());
    expect(stats.topArtists[0]?.images[0]?.url).toBe(stats.topTracks[0]?.album.images[0]?.url);
    expect(isRelatedImage(stats.topArtists[0]?.images[0])).toBe(true);
    expect(stats.topGenres[0]?.image).toBe(stats.topTracks[0]?.album.images[0]?.url);
    expect(stats.topGenres[0]?.relatedArtwork).toBe(true);
  });

  it('keeps a real artist photo ahead of a related cover', () => {
    const stats = relatedStats();
    stats.topArtists[0]!.images = [{
      url: 'https://example.test/beach-house.jpg',
      width: 300,
      height: 300,
      credit: 'Commons',
      source: 'Wikimedia Commons',
    }];
    applyArtworkFallbacks(stats);
    expect(stats.topArtists[0]?.images[0]?.url).toBe('https://example.test/beach-house.jpg');
    expect(isRelatedImage(stats.topArtists[0]?.images[0])).toBe(false);
    expect(stats.topGenres[0]?.image).toBe('https://example.test/beach-house.jpg');
  });

  it('uses the new artist and track fallbacks when nothing related exists', () => {
    const stats = relatedStats();
    stats.topTracks[0]!.album.images = [fallbackImage('track:track-1:Space Song')];
    applyArtworkFallbacks(stats);
    expect(stats.topArtists[0]?.images[0]?.url).toBe(fallbackArtistArt('artist:artist-1:Beach House'));
    expect(stats.topTracks[0]?.album.images[0]?.url).toBe(fallbackTrackArt('track:track-1:Space Song'));
    expect(stats.topGenres[0]?.image).toBe(fallbackArt('genre:dream pop'));
  });
});

describe('track cover lookup', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('accepts a Cover Art Archive image after following the redirect', async () => {
    const cover = 'https://coverartarchive.org/release-group/group-1/front-250';
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('musicbrainz.org')) {
        return new Response(JSON.stringify({
          recordings: [{
            score: 100,
            releases: [{ id: 'release-1', 'release-group': { id: 'group-1' } }],
          }],
        }), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      if (url === cover) {
        expect(init?.redirect).toBe('follow');
        expect(init?.method).toBe('HEAD');
        return new Response(null, { status: 200, headers: { 'content-type': 'image/jpeg' } });
      }
      return new Response(null, { status: 404 });
    }));

    const { lookupTrackCoverByName: lookup } = await import('./artwork');
    await expect(lookup('Beach House', 'Space Song', 'Depression Cherry')).resolves.toEqual({
      kind: 'found',
      image: expect.objectContaining({ url: cover, source: 'Cover Art Archive' }),
    });
  });

  it('does not remember a MusicBrainz 503 as a miss', async () => {
    let musicBrainzCalls = 0;
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('musicbrainz.org')) {
        musicBrainzCalls += 1;
        if (musicBrainzCalls === 1) {
          return new Response(JSON.stringify({ error: 'busy' }), { status: 503 });
        }
        return new Response(JSON.stringify({
          recordings: [{
            score: 100,
            releases: [{ id: 'release-2', 'release-group': { id: 'group-2' } }],
          }],
        }), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      return new Response(null, { status: 200, headers: { 'content-type': 'image/jpeg' } });
    }));

    const { lookupTrackCoverByName: lookup } = await import('./artwork');
    await expect(lookup('Beach House', 'Space Song')).resolves.toEqual({ kind: 'unavailable' });
    expect(musicBrainzCalls).toBe(1);
    await expect(lookup('Beach House', 'Space Song')).resolves.toMatchObject({ kind: 'found' });
  });

  it('remembers a confirmed missing cover', async () => {
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('musicbrainz.org')) {
        return new Response(JSON.stringify({ recordings: [] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      return new Response(null, { status: 404 });
    }));

    const { lookupTrackCoverByName: lookup } = await import('./artwork');
    await expect(lookup('Unknown Artist', 'No Cover')).resolves.toEqual({ kind: 'missing' });
  });
});
