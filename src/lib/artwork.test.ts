import { describe, expect, it } from 'vitest';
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
