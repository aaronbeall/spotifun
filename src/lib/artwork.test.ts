import { afterEach, describe, expect, it, vi } from 'vitest';
import { coverArtImages, coverArtUrl, fallbackImage, isPlaceholderImage } from './artwork';
import { fallbackArt } from './fallbackArt';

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
    expect(images[0]?.url).toBe(fallbackArt('track:missing'));
    expect(isPlaceholderImage(images[0])).toBe(true);
    expect(isPlaceholderImage(fallbackImage('x'))).toBe(true);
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
