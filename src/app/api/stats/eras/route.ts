import { NextRequest, NextResponse } from 'next/server';
import { createListenBrainzSource } from '@/lib/listenbrainz';
import { requireSession, UnauthenticatedError } from '@/lib/session';
import { computeEras } from '@/lib/eras';
import { ErasResponse } from '@/types';

export async function GET(request: NextRequest): Promise<NextResponse<ErasResponse | { error: string }>> {
  try {
    const session = requireSession(request);
    const source = createListenBrainzSource(session.username);
    return NextResponse.json(await computeEras(source));
  } catch (error) {
    if (error instanceof UnauthenticatedError) {
      return NextResponse.json({ error: 'No access token' }, { status: 401 });
    }
    console.error('Error fetching time ranges:', error);
    return NextResponse.json({ error: 'Failed to fetch time ranges' }, { status: 500 });
  }
}
