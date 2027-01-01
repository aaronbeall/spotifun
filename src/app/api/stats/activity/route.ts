import { NextRequest, NextResponse } from 'next/server';
import { createListenBrainzSource } from '@/lib/listenbrainz';
import { requireSession, UnauthenticatedError } from '@/lib/session';
import { isTimeRange, DEFAULT_TIME_RANGE } from '@/lib/timeRanges';
import { playsPerDayFromActivity } from '@/utils/playsPerDay';

export async function GET(request: NextRequest): Promise<NextResponse<{ playsPerDay: number | null } | { error: string }>> {
  try {
    const session = requireSession(request);
    const requested = new URL(request.url).searchParams.get('range');
    const range = isTimeRange(requested) ? requested : DEFAULT_TIME_RANGE;
    const activity = await createListenBrainzSource(session.username).getListeningActivity(range);
    const playsPerDay = activity.calculated
      ? playsPerDayFromActivity(
        activity.buckets,
        range,
        Date.now(),
        activity.toTs ? activity.toTs * 1000 : undefined,
      )
      : null;
    return NextResponse.json({ playsPerDay });
  } catch (error) {
    if (error instanceof UnauthenticatedError) {
      return NextResponse.json({ error: 'No access token' }, { status: 401 });
    }
    console.error('Error fetching listening activity:', error);
    return NextResponse.json({ error: 'Failed to fetch listening activity' }, { status: 500 });
  }
}
