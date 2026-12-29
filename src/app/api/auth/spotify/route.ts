import { NextRequest, NextResponse } from 'next/server';

/** Old Spotify sign-in links now start the ListenBrainz connect flow. */
export async function GET(request: NextRequest) {
  return NextResponse.redirect(new URL('/connect', request.url));
}
