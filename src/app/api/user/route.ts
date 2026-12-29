import { NextRequest, NextResponse } from 'next/server';
import { getListenCount, ListenBrainzError } from '@/lib/listenbrainz';
import { requireSession, UnauthenticatedError } from '@/lib/session';
import { UserProfile } from '@/types';

export async function GET(request: NextRequest): Promise<NextResponse<UserProfile | { error: string }>> {
  try {
    const session = requireSession(request);
    const listenCount = await getListenCount(session.username);
    const user: UserProfile = {
      id: session.username,
      display_name: session.username,
      images: [],
      listenCount,
    };
    return NextResponse.json(user);
  } catch (error) {
    if (error instanceof UnauthenticatedError) {
      return NextResponse.json({ error: 'No access token' }, { status: 401 });
    }
    if (error instanceof ListenBrainzError && error.status === 404) {
      return NextResponse.json({ error: 'ListenBrainz user not found' }, { status: 404 });
    }
    console.error('Error fetching user data:', error);
    return NextResponse.json({ error: 'Failed to fetch user data' }, { status: 500 });
  }
}
