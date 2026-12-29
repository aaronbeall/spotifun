import { NextRequest, NextResponse } from 'next/server';
import { createDemoDataSource } from '@/lib/demo/demoData';
import { applyArtworkFallbacks } from '@/lib/artwork';
import { computeStats, parseStatsParams, stripInternalFields } from '@/lib/statsPipeline';
import { Stats } from '@/types';

/** Example-profile twin of /api/stats: same pipeline and response shape, example listening data, no login. */
export async function GET(request: NextRequest): Promise<NextResponse<Stats>> {
  const { timeRange, limit, mode } = parseStatsParams(new URL(request.url).searchParams);
  const stats = applyArtworkFallbacks(await computeStats(createDemoDataSource(Date.now()), {
    timeRange,
    limit,
    mode,
    includeDebug: process.env.NODE_ENV === 'development',
  }));
  return new NextResponse<Stats>(JSON.stringify(stats, stripInternalFields), {
    headers: { 'content-type': 'application/json' }
  });
}
