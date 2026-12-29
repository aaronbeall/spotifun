import { describe, expect, it } from 'vitest';
import { artistOutboundUrl, genreOutboundUrl, outboundSiteName, recordingOutboundUrl, trackOutboundUrl } from './outboundLinks';

describe('outbound links', () => {
  it('sends mapped artists to ListenBrainz', () => {
    expect(artistOutboundUrl({
      id: '1c70a3fc-fa3c-4be1-8b55-c3192db8a884',
      name: 'Röyksopp',
    })).toBe('https://listenbrainz.org/artist/1c70a3fc-fa3c-4be1-8b55-c3192db8a884/');
  });

  it('falls back to MusicBrainz search when an artist has no MBID', () => {
    expect(artistOutboundUrl({ id: 'artist:beach house', name: 'Beach House' }))
      .toBe('https://musicbrainz.org/search?query=Beach%20House&type=artist');
  });

  it('ignores leftover Spotify URLs', () => {
    expect(artistOutboundUrl({
      id: 'artist:beach house',
      name: 'Beach House',
      external_urls: { spotify: 'https://open.spotify.com/artist/beach-house' },
    })).toBe('https://musicbrainz.org/search?query=Beach%20House&type=artist');
  });

  it('sends mapped recordings to ListenBrainz', () => {
    expect(recordingOutboundUrl('30d08f4c-d825-4ae1-b79c-44242cddd7c0', 'Some Resolve', 'Röyksopp'))
      .toBe('https://listenbrainz.org/recording/30d08f4c-d825-4ae1-b79c-44242cddd7c0/');
    expect(trackOutboundUrl({
      id: 'msid-1',
      name: 'Some Resolve',
      artists: [{ name: 'Röyksopp' }],
      external_urls: { spotify: 'https://listenbrainz.org/recording/30d08f4c-d825-4ae1-b79c-44242cddd7c0/' },
    })).toBe('https://listenbrainz.org/recording/30d08f4c-d825-4ae1-b79c-44242cddd7c0/');
  });

  it('sends genres to MusicBrainz tag pages', () => {
    expect(genreOutboundUrl('indie rock')).toBe('https://musicbrainz.org/tag/indie%20rock');
  });

  it('names the destination site from the outbound URL', () => {
    expect(outboundSiteName('https://listenbrainz.org/artist/1c70a3fc-fa3c-4be1-8b55-c3192db8a884/')).toBe('ListenBrainz');
    expect(outboundSiteName('https://musicbrainz.org/search?query=Beach%20House&type=artist')).toBe('MusicBrainz');
  });
});
