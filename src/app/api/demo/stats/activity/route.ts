import { NextRequest, NextResponse } from 'next/server';
import { createDemoDataSource } from '@/lib/demo/demoData';
import { isTimeRange, DEFAULT_TIME_RANGE } from '@/lib/timeRanges';
import { playsPerDayFromActivity } from '@/utils/playsPerDay';

/** Example-profile twin of /api/stats/activity. */
export async function GET(request: NextRequest): Promise<NextResponse<{ playsPerDay: number | null }>> {
  const requested = new URL(request.url).searchParams.get('range');
  const range = isTimeRange(requested) ? requested : DEFAULT_TIME_RANGE;
  const now = Date.now();
  const activity = await createDemoDataSource(now).getListeningActivity(range);
  return NextResponse.json({
    playsPerDay: playsPerDayFromActivity(
      activity.buckets,
      range,
      now,
      activity.toTs ? activity.toTs * 1000 : undefined,
    ),
  });
}
