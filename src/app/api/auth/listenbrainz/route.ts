import { NextRequest, NextResponse } from 'next/server';
import { buildAuthorizeUrl, createPkcePair, isAuthConfigured, randomToken } from '@/lib/metabrainzAuth';
import { appOrigin, setOAuthCookies } from '@/lib/session';

export async function GET(request: NextRequest) {
  const origin = appOrigin(request);
  if (!isAuthConfigured()) {
    return NextResponse.redirect(`${origin}/connect?error=not_configured`);
  }

  try {
    const state = randomToken();
    const nonce = randomToken();
    const { verifier, challenge } = createPkcePair();
    const response = NextResponse.redirect(buildAuthorizeUrl({ origin, state, nonce, challenge }));
    setOAuthCookies(response, { state, verifier, nonce });
    return response;
  } catch (error) {
    console.error('Error starting ListenBrainz sign-in:', error);
    return NextResponse.redirect(`${origin}/connect?error=auth_failed`);
  }
}
