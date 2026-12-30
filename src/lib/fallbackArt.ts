/** Deterministic placeholder art when a free cover or photo is missing. */

function hashString(value: string): number {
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

function svgUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/** Playful abstract cover art as an inline SVG data URI. Used for genres with no image. */
export function fallbackArt(seed: string): string {
  const rng = createRng(hashString(seed));
  const hue = hashString(seed) % 360;
  const hue2 = (hue + 40 + Math.floor(rng() * 120)) % 360;
  const hue3 = (hue + 180 + Math.floor(rng() * 60)) % 360;
  const style = Math.floor(rng() * 4);
  let shapes = '';
  if (style === 0) {
    for (let i = 0; i < 6; i++) {
      shapes += `<circle cx="${Math.round(rng() * 300)}" cy="${Math.round(rng() * 300)}" r="${Math.round(20 + rng() * 70)}" fill="hsl(${hue3} 90% 70%)" opacity="${(0.35 + rng() * 0.4).toFixed(2)}"/>`;
    }
  } else if (style === 1) {
    for (let i = 0; i < 6; i++) {
      shapes += `<rect x="0" y="${150 + i * 26}" width="300" height="13" fill="hsl(${hue3} 85% ${60 + i * 4}%)" opacity="0.8"/>`;
    }
    shapes += `<circle cx="150" cy="140" r="${Math.round(60 + rng() * 30)}" fill="hsl(${hue2} 95% 70%)"/>`;
  } else if (style === 2) {
    const w = Math.round(rng() * 60);
    shapes += `<path d="M0 ${180 + w} Q75 ${90 + w} 150 ${170 - w} T300 ${150 + w} V300 H0Z" fill="hsl(${hue3} 80% 60%)" opacity="0.85"/>`;
    shapes += `<circle cx="${Math.round(60 + rng() * 180)}" cy="80" r="34" fill="hsl(${hue2} 95% 85%)"/>`;
  } else {
    for (let i = 0; i < 14; i++) {
      const size = Math.round(16 + rng() * 40);
      shapes += `<rect x="${Math.round(rng() * 280)}" y="${Math.round(rng() * 280)}" width="${size}" height="${size}" rx="6" transform="rotate(${Math.round(rng() * 90)} 150 150)" fill="hsl(${(hue3 + i * 25) % 360} 85% 65%)" opacity="0.75"/>`;
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 75% 45%)"/><stop offset="1" stop-color="hsl(${hue2} 70% 30%)"/></linearGradient></defs><rect width="300" height="300" fill="url(#g)"/>${shapes}</svg>`;
  return svgUri(svg);
}

/** Portrait stand-in for an artist with no photo or related cover. */
export function fallbackArtistArt(seed: string): string {
  const rng = createRng(hashString(seed));
  const hue = hashString(seed) % 360;
  const hue2 = (hue + 28 + Math.floor(rng() * 40)) % 360;
  const skin = 18 + Math.floor(rng() * 22);
  const hair = (hue + 200) % 360;
  const shirt = (hue + 140) % 360;
  const tilt = Math.round((rng() - 0.5) * 10);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 42% 28%)"/><stop offset="1" stop-color="hsl(${hue2} 38% 16%)"/></linearGradient><radialGradient id="spot" cx="50%" cy="28%" r="55%"><stop offset="0" stop-color="hsl(${hue} 70% 72%)" stop-opacity="0.55"/><stop offset="1" stop-color="hsl(${hue} 40% 20%)" stop-opacity="0"/></radialGradient></defs><rect width="300" height="300" fill="url(#bg)"/><rect width="300" height="300" fill="url(#spot)"/><circle cx="46" cy="58" r="34" fill="hsl(${hue2} 60% 70%)" opacity="0.18"/><circle cx="258" cy="236" r="48" fill="hsl(${shirt} 55% 60%)" opacity="0.16"/><g transform="rotate(${tilt} 150 168)"><ellipse cx="150" cy="292" rx="108" ry="78" fill="hsl(${shirt} 48% 38%)"/><ellipse cx="150" cy="268" rx="78" ry="42" fill="hsl(${shirt} 42% 30%)"/><rect x="132" y="188" width="36" height="42" rx="12" fill="hsl(${skin} 42% 62%)"/><circle cx="150" cy="142" r="62" fill="hsl(${skin} 46% 68%)"/><path d="M92 138 Q96 78 150 74 Q206 80 210 140 Q188 108 150 112 Q112 110 92 138Z" fill="hsl(${hair} 28% 18%)"/><ellipse cx="128" cy="146" rx="7" ry="9" fill="hsl(${hair} 30% 16%)"/><ellipse cx="172" cy="146" rx="7" ry="9" fill="hsl(${hair} 30% 16%)"/><path d="M132 176 Q150 188 168 176" fill="none" stroke="hsl(${skin} 35% 42%)" stroke-width="4" stroke-linecap="round"/></g></svg>`;
  return svgUri(svg);
}

/** Record-sleeve stand-in for a track or album with no cover. */
export function fallbackTrackArt(seed: string): string {
  const rng = createRng(hashString(seed));
  const hue = hashString(seed) % 360;
  const hue2 = (hue + 36 + Math.floor(rng() * 50)) % 360;
  const label = (hue + 180) % 360;
  const shift = Math.round(rng() * 16);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${hue} 48% 32%)"/><stop offset="1" stop-color="hsl(${hue2} 42% 18%)"/></linearGradient></defs><rect width="300" height="300" fill="url(#bg)"/><rect x="18" y="18" width="264" height="264" rx="10" fill="hsl(${hue} 36% 22%)" opacity="0.55"/><circle cx="${168 + shift}" cy="156" r="108" fill="#161616"/><circle cx="${168 + shift}" cy="156" r="96" fill="none" stroke="#2c2c2c" stroke-width="3"/><circle cx="${168 + shift}" cy="156" r="82" fill="none" stroke="#2a2a2a" stroke-width="2"/><circle cx="${168 + shift}" cy="156" r="68" fill="none" stroke="#333" stroke-width="2"/><circle cx="${168 + shift}" cy="156" r="40" fill="hsl(${label} 62% 48%)"/><circle cx="${168 + shift}" cy="156" r="8" fill="#111"/><rect x="28" y="28" width="118" height="244" rx="6" fill="hsl(${hue2} 50% 42%)"/><rect x="40" y="46" width="94" height="94" rx="4" fill="hsl(${hue} 58% 58%)"/><circle cx="87" cy="93" r="22" fill="hsl(${label} 70% 72%)" opacity="0.85"/><rect x="44" y="160" width="86" height="10" rx="3" fill="hsl(${hue} 30% 86%)" opacity="0.8"/><rect x="44" y="180" width="64" height="8" rx="3" fill="hsl(${hue} 24% 78%)" opacity="0.7"/><rect x="44" y="214" width="72" height="28" rx="4" fill="hsl(${hue2} 40% 28%)"/></svg>`;
  return svgUri(svg);
}

/** Pick the fallback style from the artwork seed. Genres keep the funky shapes. */
export function fallbackArtForSeed(seed: string): string {
  if (seed.startsWith('artist:')) return fallbackArtistArt(seed);
  if (seed.startsWith('track:') || seed.startsWith('album:')) return fallbackTrackArt(seed);
  return fallbackArt(seed);
}

export const FALLBACK_CREDIT = 'Spotifun placeholder art';
