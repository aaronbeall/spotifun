import { NextRequest, NextResponse } from 'next/server';
import { getNowPlaying } from '@/lib/listenbrainz';
import { requireSession, UnauthenticatedError } from '@/lib/session';
import { NowPlaying } from '@/types';

export async function GET(request: NextRequest): Promise<NextResponse<NowPlaying | { error: string }>> {
  try {
    const session = requireSession(request);
    return NextResponse.json(await getNowPlaying(session.username));
  } catch (error) {
    if (error instanceof UnauthenticatedError) {
      return NextResponse.json({ error: 'No access token' }, { status: 401 });
    }
    console.error('Error fetching playback state:', error);
    return NextResponse.json({ error: 'Failed to fetch playback state' }, { status: 500 });
  }
}
