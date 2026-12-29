import { createHash, randomBytes } from 'crypto';

const AUTHORIZE_URL = 'https://metabrainz.org/oauth2/authorize';
const TOKEN_URL = 'https://metabrainz.org/oauth2/token';
const USERINFO_URL = 'https://metabrainz.org/oauth2/userinfo';
const SCOPES = 'openid profile';

export class AuthConfigError extends Error {
  constructor(message = 'ListenBrainz sign-in is not configured') {
    super(message);
    this.name = 'AuthConfigError';
  }
}

export interface TokenSet {
  accessToken: string;
  refreshToken?: string;
  expiresIn: number;
  idToken?: string;
}

export interface MetaBrainzUser {
  sub: string;
  username: string;
}

function requiredEnv(name: 'METABRAINZ_CLIENT_ID' | 'METABRAINZ_CLIENT_SECRET'): string {
  const value = process.env[name]?.trim();
  if (!value) throw new AuthConfigError(`${name} is not set`);
  return value;
}

export function isAuthConfigured(): boolean {
  return Boolean(process.env.METABRAINZ_CLIENT_ID?.trim() && process.env.METABRAINZ_CLIENT_SECRET?.trim());
}

export function redirectUri(origin: string): string {
  return process.env.METABRAINZ_REDIRECT_URI?.trim() || `${origin}/api/auth/listenbrainz/callback`;
}

function base64Url(buffer: Buffer): string {
  return buffer.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function createPkcePair(): { verifier: string; challenge: string } {
  const verifier = base64Url(randomBytes(32));
  const challenge = base64Url(createHash('sha256').update(verifier).digest());
  return { verifier, challenge };
}

export function randomToken(): string {
  return base64Url(randomBytes(24));
}

export function buildAuthorizeUrl(options: {
  origin: string;
  state: string;
  nonce: string;
  challenge: string;
}): string {
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: requiredEnv('METABRAINZ_CLIENT_ID'),
    redirect_uri: redirectUri(options.origin),
    scope: SCOPES,
    state: options.state,
    nonce: options.nonce,
    code_challenge: options.challenge,
    code_challenge_method: 'S256',
  });
  return `${AUTHORIZE_URL}?${params}`;
}

async function tokenRequest(body: URLSearchParams): Promise<TokenSet> {
  const clientId = requiredEnv('METABRAINZ_CLIENT_ID');
  const clientSecret = requiredEnv('METABRAINZ_CLIENT_SECRET');
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body,
    cache: 'no-store',
  });
  const payload = await response.json().catch(() => ({})) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    id_token?: string;
    error?: string;
    error_description?: string;
  };
  if (!response.ok || !payload.access_token) {
    throw new Error(payload.error_description || payload.error || `Token request failed (${response.status})`);
  }
  return {
    accessToken: payload.access_token,
    refreshToken: payload.refresh_token,
    expiresIn: payload.expires_in ?? 3600,
    idToken: payload.id_token,
  };
}

export async function exchangeCode(options: {
  origin: string;
  code: string;
  verifier: string;
}): Promise<TokenSet> {
  return tokenRequest(new URLSearchParams({
    grant_type: 'authorization_code',
    code: options.code,
    redirect_uri: redirectUri(options.origin),
    code_verifier: options.verifier,
  }));
}

export async function refreshAccessToken(refreshToken: string): Promise<TokenSet> {
  return tokenRequest(new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
  }));
}

export async function fetchUserInfo(accessToken: string): Promise<MetaBrainzUser> {
  const response = await fetch(USERINFO_URL, {
    headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' },
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(`Could not read MetaBrainz profile (${response.status})`);
  const payload = await response.json() as { sub?: string; username?: string };
  if (!payload.username) throw new Error('MetaBrainz profile did not include a username');
  return { sub: payload.sub || payload.username, username: payload.username };
}

/** Reads the username claim from an ID token payload. Signature checks stay with UserInfo. */
export function usernameFromIdToken(idToken: string | undefined): string | null {
  if (!idToken) return null;
  const parts = idToken.split('.');
  if (parts.length < 2) return null;
  try {
    const json = Buffer.from(parts[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
    const payload = JSON.parse(json) as { username?: string };
    return payload.username?.trim() || null;
  } catch {
    return null;
  }
}
