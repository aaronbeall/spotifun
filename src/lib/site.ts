/** Production stays on the legacy domain until the MuseVibe domain is configured. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://spotifun.app').replace(/\/+$/, '');

export const SITE_NAME = 'MuseVibe';

// Public-facing brand; independent of the active deployment and OAuth origin.
export const SITE_WORDMARK = 'MuseVibe.me';
export const SITE_DOMAIN = SITE_WORDMARK.toLowerCase();
export const SITE_BRAND_URL = `https://${SITE_DOMAIN}`;

export const SITE_TAGLINE = 'Discover your inner musical vibe.';
export const SITE_TITLE = `${SITE_NAME} — ${SITE_TAGLINE}`;
export const SITE_DESCRIPTION = `${SITE_TAGLINE} Explore your listening history, genre maps, music vibes and listener persona, unlock achievements, and share what makes your taste unique.`;
