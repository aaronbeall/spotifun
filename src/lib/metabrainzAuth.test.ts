import { describe, expect, it } from 'vitest';
import { createPkcePair, usernameFromIdToken } from './metabrainzAuth';

describe('MetaBrainz auth helpers', () => {
  it('creates a PKCE verifier and S256 challenge', () => {
    const pair = createPkcePair();
    expect(pair.verifier.length).toBeGreaterThanOrEqual(43);
    expect(pair.challenge).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(pair.challenge).not.toBe(pair.verifier);
  });

  it('reads a username from an ID token payload', () => {
    const payload = Buffer.from(JSON.stringify({ username: 'rob' })).toString('base64url');
    expect(usernameFromIdToken(`aaa.${payload}.sig`)).toBe('rob');
    expect(usernameFromIdToken('not-a-token')).toBeNull();
  });
});
