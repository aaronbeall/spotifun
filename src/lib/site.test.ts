import { describe, expect, it } from 'vitest';
import manifest from '@/app/manifest';
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE, SITE_TITLE } from './site';

describe('MuseVibe branding', () => {
  it('uses the same product name and message in site and install metadata', () => {
    const app = manifest();
    expect(SITE_NAME).toBe('MuseVibe');
    expect(SITE_TAGLINE).toBe('Discover your inner musical vibe.');
    expect(SITE_TITLE).toContain(SITE_TAGLINE);
    expect(app.name).toBe(SITE_NAME);
    expect(app.short_name).toBe(SITE_NAME);
    expect(app.description).toBe(SITE_DESCRIPTION);
    expect(app.id).toBe('/');
    expect(app.start_url).toBe('/dashboard?source=pwa');
  });

  it('offers separately sized normal and maskable icons', () => {
    const icons = manifest().icons ?? [];
    expect(icons).toEqual(expect.arrayContaining([
      expect.objectContaining({ sizes: '192x192', purpose: 'any' }),
      expect.objectContaining({ sizes: '512x512', purpose: 'any' }),
      expect.objectContaining({ sizes: '192x192', purpose: 'maskable' }),
      expect.objectContaining({ sizes: '512x512', purpose: 'maskable' }),
    ]));
  });
});
