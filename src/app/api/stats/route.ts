import { NextRequest, NextResponse } from 'next/server';
import { createListenBrainzSource, getPlaylistCollection, InvalidPlaylistError, ListenBrainzError } from '@/lib/listenbrainz';
import { applyArtworkFallbacks } from '@/lib/artwork';
import { computeStats, parseStatsParams, stripInternalFields } from '@/lib/statsPipeline';
import { requireSession, UnauthenticatedError } from '@/lib/session';
import { LIKED_SONGS_ID, Stats } from '@/types';

export async function GET(request: NextRequest): Promise<NextResponse<Stats | { error: string }>> {
  try {
    const session = requireSession(request);
    const { searchParams } = new URL(request.url);
    const { timeRange, limit, count, mode, maxTs, minTs } = parseStatsParams(searchParams);
    const source = createListenBrainzSource(session.username);
    const playlistId = searchParams.get('playlist') || LIKED_SONGS_ID;
    const playlist = mode === 'playlist'
      ? await getPlaylistCollection(session.username, playlistId)
      : null;

    const stats = applyArtworkFallbacks(await computeStats(source, {
      timeRange,
      limit,
      count,
      maxTs,
      minTs,
      mode,
      playlist,
      includeDebug: process.env.NODE_ENV === 'development',
    }));

    return new NextResponse<Stats>(JSON.stringify(stats, stripInternalFields), {
      headers: { 'content-type': 'application/json' },
    });
  } catch (error) {
    if (error instanceof UnauthenticatedError) {
      return NextResponse.json({ error: 'No access token' }, { status: 401 });
    }
    if (error instanceof InvalidPlaylistError) {
      return NextResponse.json({ error: 'Invalid playlist' }, { status: 400 });
    }
    if (error instanceof ListenBrainzError && error.status === 404) {
      return NextResponse.json({ error: 'Playlist not found' }, { status: 404 });
    }
    console.error('Error fetching stats:', error);
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 });
  }
}
