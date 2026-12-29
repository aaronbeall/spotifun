import { NextRequest, NextResponse } from 'next/server';

/** Old Spotify callback URLs land on the ListenBrainz connect page. */
export async function GET(request: NextRequest) {
  return NextResponse.redirect(new URL('/connect', request.url));
}
