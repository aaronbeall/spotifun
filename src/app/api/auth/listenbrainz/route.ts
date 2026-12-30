import { NextRequest, NextResponse } from 'next/server';
import { buildAuthorizeUrl, createPkcePair, isAuthConfigured, randomToken } from '@/lib/metabrainzAuth';
import { appOrigin, readSession, setOAuthCookies } from '@/lib/session';

export async function GET(request: NextRequest) {
  const origin = appOrigin(request);
  if (readSession(request)) {
    return NextResponse.redirect(`${origin}/dashboard`);
  }
  if (!isAuthConfigured()) {
    return NextResponse.redirect(`${origin}/connect?error=not_configured`);
  }

  try {
    const state = randomToken();
    const { verifier, challenge } = createPkcePair();
    const response = NextResponse.redirect(buildAuthorizeUrl({ origin, state, challenge }));
    setOAuthCookies(response, { state, verifier });
    return response;
  } catch (error) {
    console.error('Error starting ListenBrainz sign-in:', error);
    return NextResponse.redirect(`${origin}/connect?error=auth_failed`);
  }
}
