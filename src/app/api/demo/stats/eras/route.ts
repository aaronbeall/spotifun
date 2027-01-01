import { NextResponse } from 'next/server';
import { createDemoDataSource } from '@/lib/demo/demoData';
import { computeEras } from '@/lib/eras';
import { ErasResponse } from '@/types';

/** Example-profile twin of /api/stats/eras. */
export async function GET(): Promise<NextResponse<ErasResponse>> {
  const now = Date.now();
  return NextResponse.json(await computeEras(createDemoDataSource(now), now));
}
