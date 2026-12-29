import { describe, expect, it } from 'vitest';
import { LIKED_SONGS_ID } from '@/types';
import {
  canUnlockFromStats,
  defaultPlaylistSelection,
  lovedTracksAreOffered,
  PLAYLIST_PLACEHOLDER,
} from './playlistOffer';

const loved = { id: LIKED_SONGS_ID, name: 'Loved Tracks', trackCount: 12 };
const emptyLoved = { id: LIKED_SONGS_ID, name: 'Loved Tracks', trackCount: 0 };
const roadTrip = { id: 'road-trip', name: 'Road trip', trackCount: 8 };

describe('playlist offers', () => {
  it('hides Loved Tracks when the account has none', () => {
    expect(lovedTracksAreOffered(loved)).toBe(true);
    expect(lovedTracksAreOffered(emptyLoved)).toBe(false);
    expect(lovedTracksAreOffered(null)).toBe(false);
  });

  it('does not default the playlist control to empty Loved Tracks', () => {
    expect(defaultPlaylistSelection(loved, [roadTrip])).toEqual({ id: LIKED_SONGS_ID, name: 'Loved Tracks' });
    expect(defaultPlaylistSelection(emptyLoved, [roadTrip])).toEqual({ id: 'road-trip', name: 'Road trip' });
    expect(defaultPlaylistSelection(null, [])).toEqual(PLAYLIST_PLACEHOLDER);
  });

  it('does not unlock from an empty playlist', () => {
    expect(canUnlockFromStats({ mode: 'playlist', tracks: [] })).toBe(false);
    expect(canUnlockFromStats({ mode: 'playlist', tracks: [{}] as never })).toBe(true);
    expect(canUnlockFromStats({ mode: 'recent', tracks: [] })).toBe(true);
  });
});
