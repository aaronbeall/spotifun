import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { readSession, USER_COOKIE } from './session';

function requestWithCookies(cookies: Record<string, string>) {
  const header = Object.entries(cookies).map(([name, value]) => `${name}=${value}`).join('; ');
  return new NextRequest('https://spotifun.app/api/auth/session', {
    headers: header ? { cookie: header } : undefined,
  });
}

describe('ListenBrainz session cookies', () => {
  it('treats a username cookie as signed in', () => {
    expect(readSession(requestWithCookies({ [USER_COOKIE]: 'ada' }))).toEqual({
      username: 'ada',
      accessToken: undefined,
      refreshToken: undefined,
    });
  });

  it('treats a missing or blank username cookie as signed out', () => {
    expect(readSession(requestWithCookies({}))).toBeNull();
    expect(readSession(requestWithCookies({ [USER_COOKIE]: '   ' }))).toBeNull();
  });
});
