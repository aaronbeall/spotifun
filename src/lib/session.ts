import { NextRequest, NextResponse } from 'next/server';

export const USER_COOKIE = 'lb_user';
export const REFRESH_COOKIE = 'lb_refresh';
export const ACCESS_COOKIE = 'lb_access';
export const OAUTH_STATE_COOKIE = 'lb_oauth_state';
export const OAUTH_VERIFIER_COOKIE = 'lb_oauth_verifier';
export const OAUTH_NONCE_COOKIE = 'lb_oauth_nonce';

const SESSION_MAX_AGE = 30 * 24 * 60 * 60;
const OAUTH_MAX_AGE = 10 * 60;

export class UnauthenticatedError extends Error {
  constructor(message = 'Not signed in') {
    super(message);
    this.name = 'UnauthenticatedError';
  }
}

export interface ListenBrainzSession {
  username: string;
  accessToken?: string;
  refreshToken?: string;
}

function cookieBase() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
  };
}

export function readSession(request: NextRequest): ListenBrainzSession | null {
  const username = request.cookies.get(USER_COOKIE)?.value?.trim();
  if (!username) return null;
  return {
    username,
    accessToken: request.cookies.get(ACCESS_COOKIE)?.value,
    refreshToken: request.cookies.get(REFRESH_COOKIE)?.value,
  };
}

export function requireSession(request: NextRequest): ListenBrainzSession {
  const session = readSession(request);
  if (!session) throw new UnauthenticatedError();
  return session;
}

export function setSessionCookies(
  response: NextResponse,
  session: { username: string; accessToken?: string; refreshToken?: string; expiresIn?: number },
) {
  const base = cookieBase();
  response.cookies.set(USER_COOKIE, session.username, { ...base, maxAge: SESSION_MAX_AGE });
  if (session.accessToken) {
    response.cookies.set(ACCESS_COOKIE, session.accessToken, {
      ...base,
      maxAge: session.expiresIn ?? 60 * 60,
    });
  }
  if (session.refreshToken) {
    response.cookies.set(REFRESH_COOKIE, session.refreshToken, { ...base, maxAge: SESSION_MAX_AGE });
  }
}

export function clearOAuthCookies(response: NextResponse) {
  const base = cookieBase();
  for (const name of [OAUTH_STATE_COOKIE, OAUTH_VERIFIER_COOKIE, OAUTH_NONCE_COOKIE]) {
    response.cookies.set(name, '', { ...base, maxAge: 0 });
  }
}

export function clearSessionCookies(response: NextResponse) {
  const base = cookieBase();
  for (const name of [USER_COOKIE, ACCESS_COOKIE, REFRESH_COOKIE]) {
    response.cookies.set(name, '', { ...base, maxAge: 0 });
  }
  clearOAuthCookies(response);
}

export function setOAuthCookies(
  response: NextResponse,
  values: { state: string; verifier: string },
) {
  const base = cookieBase();
  response.cookies.set(OAUTH_STATE_COOKIE, values.state, { ...base, maxAge: OAUTH_MAX_AGE });
  response.cookies.set(OAUTH_VERIFIER_COOKIE, values.verifier, { ...base, maxAge: OAUTH_MAX_AGE });
}

export function appOrigin(request: NextRequest): string {
  return (process.env.APP_URL || process.env.NEXTAUTH_URL || request.nextUrl.origin).replace(/\/$/, '');
}
