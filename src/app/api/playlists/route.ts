import { NextRequest, NextResponse } from 'next/server';
import { getLovedSummary, getPlaylistSummaries } from '@/lib/listenbrainz';
import { requireSession, UnauthenticatedError } from '@/lib/session';
import { PlaylistsResponse } from '@/types';

export async function GET(request: NextRequest): Promise<NextResponse<PlaylistsResponse | { error: string }>> {
  try {
    const session = requireSession(request);
    const [playlists, likedSongs] = await Promise.all([
      getPlaylistSummaries(session.username),
      getLovedSummary(session.username),
    ]);
    return NextResponse.json({
      likedSongs: likedSongs.trackCount > 0 ? likedSongs : null,
      likedSongsNeedsReconnect: false,
      playlists,
    });
  } catch (error) {
    if (error instanceof UnauthenticatedError) {
      return NextResponse.json({ error: 'No access token' }, { status: 401 });
    }
    console.error('Error fetching playlists:', error);
    return NextResponse.json({ error: 'Failed to fetch playlists' }, { status: 500 });
  }
}
