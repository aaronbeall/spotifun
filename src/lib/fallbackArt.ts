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

/** Playful abstract cover art as an inline SVG data URI. */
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
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const FALLBACK_CREDIT = 'Spotifun placeholder art';
