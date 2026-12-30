import { describe, expect, it } from 'vitest';
import {
  fallbackArt,
  fallbackArtForSeed,
  fallbackArtistArt,
  fallbackTrackArt,
  isPlaceholderUrl,
  seedFromPlaceholderUrl,
} from './fallbackArt';

describe('placeholder art', () => {
  it('keeps artist and track placeholders as still images', () => {
    expect(fallbackArtistArt('artist:1:Beach House')).toContain('/placeholders/artist.jpg');
    expect(fallbackTrackArt('track:1:Space Song')).toContain('/placeholders/track.jpg');
    expect(fallbackArtForSeed('artist:1:Beach House')).toBe(fallbackArtistArt('artist:1:Beach House'));
    expect(fallbackArtForSeed('track:1:Space Song')).toBe(fallbackTrackArt('track:1:Space Song'));
  });

  it('draws stable grainy mesh genre art that changes across genres', () => {
    const dreamPop = fallbackArt('genre:dream pop');
    expect(dreamPop).toMatch(/^data:image\/svg\+xml/);
    expect(fallbackArt('genre:dream pop')).toBe(dreamPop);
    expect(fallbackArt('genre:shoegaze')).not.toBe(dreamPop);
    expect(fallbackArtForSeed('genre:dream pop')).toBe(dreamPop);
    expect(dreamPop).not.toContain('/placeholders/');
    const svg = decodeURIComponent(dreamPop);
    expect(svg).toContain('radialGradient');
    expect(svg).toContain('feTurbulence');
    expect(svg).not.toContain('stroke=');
    expect(svg).not.toContain('feGaussianBlur');
  });

  it('marks the new placeholder files and leftover SVG fallbacks', () => {
    const artist = fallbackArtForSeed('artist:1:Beach House');
    expect(isPlaceholderUrl(artist)).toBe(true);
    expect(seedFromPlaceholderUrl(artist)).toBe('artist:1:Beach House');
    expect(isPlaceholderUrl(fallbackArt('genre:dream pop'))).toBe(true);
    expect(isPlaceholderUrl('data:image/svg+xml;utf8,<svg></svg>')).toBe(true);
    expect(isPlaceholderUrl('https://coverartarchive.org/release/release-1/front-250')).toBe(false);
  });
});
