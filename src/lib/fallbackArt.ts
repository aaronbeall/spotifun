/** Generic placeholder art. Artists and tracks use still images. Genres use grainy mesh glow. */

export const PLACEHOLDER_ARTIST_PATH = '/placeholders/artist.jpg';
export const PLACEHOLDER_TRACK_PATH = '/placeholders/track.jpg';

export const FALLBACK_CREDIT = 'Spotifun placeholder art';

export function hashString(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function createRng(seed: number) {
  let state = seed || 1;
  return () => {
    state = Math.imul(state ^ (state >>> 15), 1 | state);
    state ^= state + Math.imul(state ^ (state >>> 7), 61 | state);
    return ((state ^ (state >>> 14)) >>> 0) / 4294967296;
  };
}

function placeholderUrl(path: string, seed: string): string {
  return `${path}?seed=${encodeURIComponent(seed)}`;
}

function svgUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/** Path without the seed query, for matching a stored placeholder URL. */
export function placeholderPathname(url: string): string {
  const trimmed = url.trim();
  const withoutQuery = trimmed.split('?')[0] ?? trimmed;
  try {
    if (withoutQuery.startsWith('http://') || withoutQuery.startsWith('https://')) {
      return new URL(withoutQuery).pathname;
    }
  } catch {
    // Keep the raw path when the URL cannot be parsed.
  }
  return withoutQuery;
}

export function isPlaceholderUrl(url?: string | null): boolean {
  if (!url) return true;
  if (url.startsWith('data:image/svg')) return true;
  const path = placeholderPathname(url);
  return path === PLACEHOLDER_ARTIST_PATH || path === PLACEHOLDER_TRACK_PATH;
}

export function seedFromPlaceholderUrl(url?: string | null): string | undefined {
  if (!url) return undefined;
  const queryIndex = url.indexOf('?');
  if (queryIndex === -1) return undefined;
  return new URLSearchParams(url.slice(queryIndex + 1)).get('seed') ?? undefined;
}

function meshBlob(
  id: string,
  x: number,
  y: number,
  r: number,
  hue: number,
  sat: number,
  light: number,
  alpha: number,
): { def: string; layer: string } {
  const color = `hsl(${hue} ${sat}% ${light}%)`;
  return {
    def: `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="${r}"><stop offset="0" stop-color="${color}" stop-opacity="${alpha}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`,
    layer: `<rect width="300" height="300" fill="url(#${id})"/>`,
  };
}

/** Grainy mesh-glow genre art. Same seed always matches; different genres shift hue and blob layout. */
export function fallbackArt(seed: string): string {
  const hashed = hashString(seed);
  const rng = createRng(hashed);
  const hue = hashed % 360;
  const hue2 = (hue + 28 + Math.floor(rng() * 50)) % 360;
  const hue3 = (hue + 150 + Math.floor(rng() * 40)) % 360;
  const blobs = [
    meshBlob('b0', Math.round(rng() * 300), Math.round(rng() * 300), Math.round(150 + rng() * 70), hue, 62, 52, 0.85),
    meshBlob('b1', Math.round(rng() * 300), Math.round(rng() * 300), Math.round(140 + rng() * 80), hue2, 58, 48, 0.8),
    meshBlob('b2', Math.round(rng() * 300), Math.round(rng() * 300), Math.round(120 + rng() * 70), hue3, 50, 42, 0.55),
    meshBlob('b3', Math.round(rng() * 300), Math.round(rng() * 300), Math.round(110 + rng() * 60), (hue + 80) % 360, 54, 46, 0.5),
  ];
  const grainSeed = hashed % 1000;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><defs>${blobs.map((blob) => blob.def).join('')}<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="${grainSeed}" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter></defs><rect width="300" height="300" fill="hsl(${hue} 28% 10%)"/>${blobs.map((blob) => blob.layer).join('')}<rect width="300" height="300" filter="url(#grain)" opacity="0.18"/></svg>`;
  return svgUri(svg);
}

/** Artist stand-in when no photo or related cover exists. */
export function fallbackArtistArt(seed: string): string {
  return placeholderUrl(PLACEHOLDER_ARTIST_PATH, seed);
}

/** Track or album stand-in when no cover exists. */
export function fallbackTrackArt(seed: string): string {
  return placeholderUrl(PLACEHOLDER_TRACK_PATH, seed);
}

/** Pick the placeholder image from the artwork seed. */
export function fallbackArtForSeed(seed: string): string {
  if (seed.startsWith('artist:')) return fallbackArtistArt(seed);
  if (seed.startsWith('track:') || seed.startsWith('album:')) return fallbackTrackArt(seed);
  return fallbackArt(seed);
}
