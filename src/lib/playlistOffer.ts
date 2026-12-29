import type { PlaylistSelection, PlaylistSummary, Stats } from '@/types';

export const PLAYLIST_PLACEHOLDER: PlaylistSelection = { id: '', name: 'Playlist' };

/** Loved Tracks is offered only when the account actually has loved songs. */
export function lovedTracksAreOffered(likedSongs: PlaylistSummary | null | undefined): boolean {
  return (likedSongs?.trackCount ?? 0) > 0;
}

/** First playlist the dashboard should name before the listener picks one. */
export function defaultPlaylistSelection(
  likedSongs: PlaylistSummary | null | undefined,
  playlists: PlaylistSummary[],
): PlaylistSelection {
  if (lovedTracksAreOffered(likedSongs) && likedSongs) {
    return { id: likedSongs.id, name: likedSongs.name, ...(likedSongs.image ? { image: likedSongs.image } : {}) };
  }
  const first = playlists.find(playlist => playlist.trackCount > 0) ?? playlists[0];
  if (first) {
    return { id: first.id, name: first.name, ...(first.image ? { image: first.image } : {}) };
  }
  return PLAYLIST_PLACEHOLDER;
}

/** Empty playlist results have no listening to classify, so they must not unlock anything. */
export function canUnlockFromStats(stats: Pick<Stats, 'mode' | 'tracks'>): boolean {
  return stats.mode !== 'playlist' || stats.tracks.length > 0;
}
