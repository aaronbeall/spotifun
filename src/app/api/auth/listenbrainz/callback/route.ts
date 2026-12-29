import { NextRequest, NextResponse } from 'next/server';
import { exchangeCode, fetchUserInfo, usernameFromIdToken } from '@/lib/metabrainzAuth';
import {
  OAUTH_NONCE_COOKIE,
  OAUTH_STATE_COOKIE,
  OAUTH_VERIFIER_COOKIE,
  appOrigin,
  clearSessionCookies,
  setSessionCookies,
} from '@/lib/session';
import { userExists } from '@/lib/listenbrainz';

export async function GET(request: NextRequest) {
  const origin = appOrigin(request);
  const { searchParams } = request.nextUrl;
  const error = searchParams.get('error');
  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const expectedState = request.cookies.get(OAUTH_STATE_COOKIE)?.value;
  const verifier = request.cookies.get(OAUTH_VERIFIER_COOKIE)?.value;
  const nonce = request.cookies.get(OAUTH_NONCE_COOKIE)?.value;

  const fail = (reason: string) => {
    const response = NextResponse.redirect(`${origin}/connect?error=${reason}`);
    clearSessionCookies(response);
    return response;
  };

  if (error) return fail(error === 'access_denied' ? 'access_denied' : 'auth_failed');
  if (!code || !state || !expectedState || state !== expectedState || !verifier || !nonce) {
    return fail('auth_failed');
  }

  try {
    const tokens = await exchangeCode({ origin, code, verifier });
    const profile = await fetchUserInfo(tokens.accessToken);
    const tokenUsername = usernameFromIdToken(tokens.idToken);
    if (tokenUsername && tokenUsername !== profile.username) return fail('auth_failed');
    if (!(await userExists(profile.username))) return fail('no_listenbrainz');

    const response = NextResponse.redirect(`${origin}/dashboard`);
    clearSessionCookies(response);
    setSessionCookies(response, {
      username: profile.username,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: tokens.expiresIn,
    });
    return response;
  } catch (callbackError) {
    console.error('ListenBrainz callback failed:', callbackError);
    return fail('auth_failed');
  }
}
