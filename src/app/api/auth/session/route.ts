import { NextRequest, NextResponse } from 'next/server';
import { readSession } from '@/lib/session';

/** Cookie-only sign-in check. Does not call ListenBrainz or MetaBrainz. */
export async function GET(request: NextRequest) {
  const session = readSession(request);
  return NextResponse.json(
    session ? { signedIn: true, username: session.username } : { signedIn: false },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}
