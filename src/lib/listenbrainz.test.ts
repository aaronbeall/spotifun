import { describe, expect, it } from 'vitest';
import {
  artistsFromListen,
  coverArtUrl,
  genresFromTags,
  ListenBrainzError,
  parseListenBrainzBody,
  playFromListen,
  popularityFromCount,
  statsRangeFor,
  trackFromListen,
  trackFromStat,
  type LbListen,
} from './listenbrainz';

const listen: LbListen = {
  listened_at: 1_700_000_000,
  recording_msid: 'msid-1',
  track_metadata: {
    artist_name: 'Röyksopp',
    track_name: 'Some Resolve',
    release_name: 'Profound Mysteries II',
    additional_info: { duration_ms: 402390 },
    mbid_mapping: {
      recording_mbid: '30d08f4c-d825-4ae1-b79c-44242cddd7c0',
      recording_name: 'Some Resolve',
      caa_id: 32916450708,
      caa_release_mbid: 'f1418001-7f1e-46af-bfdb-95faeded8841',
      artists: [{ artist_credit_name: 'Röyksopp', artist_mbid: '1c70a3fc-fa3c-4be1-8b55-c3192db8a884', join_phrase: '' }],
      url_rels: [{ type: 'free streaming', url: 'https://open.spotify.com/track/7H7RaiZoTNPwjNLygV4fXQ' }],
    },
  },
};

describe('ListenBrainz mapping', () => {
  it('maps dashboard time ranges onto ListenBrainz stats ranges', () => {
    expect(statsRangeFor('short_term')).toBe('month');
    expect(statsRangeFor('medium_term')).toBe('half_yearly');
    expect(statsRangeFor('long_term')).toBe('all_time');
  });

  it('builds a cover art URL from a release id, and a sized image when the archive id is present', () => {
    expect(coverArtUrl('release', 12)).toBe('https://coverartarchive.org/release/release/12-250.jpg');
    expect(coverArtUrl('release', null)).toBe('https://coverartarchive.org/release/release/front-250');
    expect(coverArtUrl(null, 12)).toBeUndefined();
  });

  it('scales listener counts onto a 0-100 popularity score', () => {
    expect(popularityFromCount(0)).toBe(0);
    expect(popularityFromCount(250_000)).toBe(100);
    expect(popularityFromCount(50)).toBeGreaterThan(0);
  });

  it('turns a listen into the play-history shape the dashboard already uses', () => {
    const play = playFromListen(listen);
    expect(play.played_at).toBe('2023-11-14T22:13:20.000Z');
    expect(play.track.id).toBe('30d08f4c-d825-4ae1-b79c-44242cddd7c0');
    expect(play.track.name).toBe('Some Resolve');
    expect(play.track.duration_ms).toBe(402390);
    expect(play.track.artists[0]).toMatchObject({
      id: '1c70a3fc-fa3c-4be1-8b55-c3192db8a884',
      name: 'Röyksopp',
    });
    expect(play.track.album.images[0]?.url).toContain('coverartarchive.org');
    expect(play.track.external_urls.spotify).toBe('https://listenbrainz.org/recording/30d08f4c-d825-4ae1-b79c-44242cddd7c0/');
  });

  it('falls back to the submitted artist name when mapping is missing', () => {
    const bare: LbListen = {
      track_metadata: { artist_name: 'Broadcast', track_name: 'Come On Let\'s Go' },
    };
    expect(artistsFromListen(bare)[0]?.name).toBe('Broadcast');
    expect(trackFromListen(bare).id).toContain('Broadcast');
    expect(trackFromListen(bare).album.images[0]?.url).toMatch(/^data:image\/svg/);
  });

  it('rejects a ListenBrainz HTML challenge instead of parsing it as JSON', () => {
    expect(() => parseListenBrainzBody('<!DOCTYPE html><html><title>Verifying your browser</title>', 'text/html'))
      .toThrow(ListenBrainzError);
    expect(parseListenBrainzBody<{ ok: boolean }>('{"ok":true}', 'application/json')).toEqual({ ok: true });
  });

  it('maps a stats recording and prefers genre tags', () => {
    const track = trackFromStat({
      track_name: 'Just for a Day',
      artist_name: 'TM Juke',
      recording_mbid: '586a6fc2-804e-4e60-a115-217d8ae9e90d',
      release_name: 'Maps From the Wilderness',
    });
    expect(track.name).toBe('Just for a Day');
    expect(genresFromTags([
      { tag: 'seen live', count: 9 },
      { tag: 'electronic', count: 4, genre_mbid: 'genre' },
      { tag: 'downtempo', count: 2, genre_mbid: 'genre' },
    ])).toEqual(['electronic', 'downtempo']);
  });
});
