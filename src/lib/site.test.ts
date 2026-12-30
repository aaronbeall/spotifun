import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ShareCardTemplate } from '@/components/ShareCardTemplate';
import manifest from '@/app/manifest';
import { SITE_BRAND_URL, SITE_DESCRIPTION, SITE_DOMAIN, SITE_NAME, SITE_TAGLINE, SITE_TITLE, SITE_WORDMARK } from './site';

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

  it('uses a stable branded domain for marketing and sharing, independent of deployment', () => {
    expect(SITE_WORDMARK).toBe('MuseVibe.me');
    expect(SITE_DOMAIN).toBe('musevibe.me');
    expect(SITE_BRAND_URL).toBe('https://musevibe.me');
  });

  it('prints the brand and public domain on exported share cards', () => {
    const card = renderToStaticMarkup(createElement(ShareCardTemplate, {
      content: {
        eyebrow: 'Your Current Vibe',
        title: 'Wonder',
        description: 'An example profile',
        color: { light: '#c084fc', dark: '#581c87' },
      },
    }));
    expect(card).toContain(SITE_WORDMARK);
    expect(card).toContain(SITE_DOMAIN);
    expect(card).not.toContain('vercel.app');
    expect(card).not.toContain('spotifun.app');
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
