/**
 * Free artwork for live Spotifun data.
 *
 * Tracks use the Cover Art Archive. Artists and genres use Wikidata photos
 * hosted on Wikimedia Commons. Missing or failed lookups fall back to
 * generated placeholder art.
 */

import { FALLBACK_CREDIT, fallbackArtForSeed, isPlaceholderUrl } from '@/lib/fallbackArt';
import type { Stats } from '@/types';

const USER_AGENT = 'Spotifun/0.1 (https://github.com/aaronbeall/spotifun)';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const FETCH_TIMEOUT_MS = 5000;
const MBID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const COVER_ART_CREDIT = 'Cover Art Archive';
export const COMMONS_SOURCE = 'Wikimedia Commons';

interface CacheEntry<T> {
  expires: number;
  value: T;
}

const cache = new Map<string, CacheEntry<unknown>>();

export interface ArtworkImage extends ListeningApi.ImageObject {
  credit?: string;
  source?: string;
  /** Browser cache already looked this item up and found nothing. */
  cachedMiss?: boolean;
  /** Borrowed from a related artist, track, or album. Lookups should still run. */
  related?: boolean;
}

export interface CoverArtIds {
  caaReleaseMbid?: string | null;
  caaId?: number | null;
  releaseMbid?: string | null;
  releaseGroupMbid?: string | null;
}

function cached<T>(key: string): T | undefined {
  const hit = cache.get(key);
  if (!hit) return undefined;
  if (hit.expires < Date.now()) {
    cache.delete(key);
    return undefined;
  }
  return hit.value as T;
}

function store<T>(key: string, value: T): T {
  cache.set(key, { expires: Date.now() + CACHE_TTL_MS, value });
  return value;
}

/** Drop in-memory lookup results so the next fill hits Wikidata, MusicBrainz, and Cover Art Archive again. */
export function clearArtworkLookupCache() {
  cache.clear();
}

function looksLikeHtml(text: string, contentType?: string | null): boolean {
  return text.trim().startsWith('<') || Boolean(contentType && contentType.toLowerCase().includes('text/html'));
}

async function getJson<T>(url: string, init?: RequestInit): Promise<T | null> {
  const key = `json:${url}:${init?.body ?? ''}`;
  const hit = cached<T | null>(key);
  if (hit !== undefined) return hit;
  try {
    const response = await fetch(url, {
      ...init,
      headers: {
        Accept: 'application/json',
        'User-Agent': USER_AGENT,
        ...(init?.headers ?? {}),
      },
      cache: 'no-store',
      signal: init?.signal ?? AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!response.ok) return null;
    const text = await response.text();
    if (!text.trim() || looksLikeHtml(text, response.headers.get('content-type'))) return null;
    return store(key, JSON.parse(text) as T);
  } catch {
    return null;
  }
}

export function artworkImage(url: string, credit: string, source: string): ArtworkImage {
  return { url, width: 300, height: 300, credit, source };
}

export function fallbackImage(seed: string): ArtworkImage {
  return artworkImage(fallbackArtForSeed(seed), FALLBACK_CREDIT, 'Spotifun');
}

export function isPlaceholderImage(image?: ListeningApi.ImageObject | null): boolean {
  if (!image?.url) return true;
  const extra = image as ArtworkImage;
  return extra.source === 'Spotifun' || isPlaceholderUrl(image.url);
}

export function isRelatedImage(image?: ListeningApi.ImageObject | null): boolean {
  return Boolean((image as ArtworkImage | undefined)?.related);
}

/** True when a dedicated photo or cover is still missing, including a borrowed related image. */
export function needsArtworkLookup(image?: ListeningApi.ImageObject | null): boolean {
  return isPlaceholderImage(image) || isRelatedImage(image);
}

function relatedImage(image: ArtworkImage): ArtworkImage {
  return { ...image, related: true };
}

/** Cover Art Archive URL from the ids ListenBrainz or MusicBrainz already know. */
export function coverArtUrl(ids: CoverArtIds): string | undefined {
  if (ids.caaReleaseMbid && ids.caaId) {
    return `https://coverartarchive.org/release/${ids.caaReleaseMbid}/${ids.caaId}-250.jpg`;
  }
  if (ids.caaReleaseMbid) {
    return `https://coverartarchive.org/release/${ids.caaReleaseMbid}/front-250`;
  }
  if (ids.releaseMbid) {
    return `https://coverartarchive.org/release/${ids.releaseMbid}/front-250`;
  }
  if (ids.releaseGroupMbid) {
    return `https://coverartarchive.org/release-group/${ids.releaseGroupMbid}/front-250`;
  }
  return undefined;
}

export function coverArtImages(ids: CoverArtIds, seed: string): ArtworkImage[] {
  const url = coverArtUrl(ids);
  if (url) return [artworkImage(url, COVER_ART_CREDIT, 'Cover Art Archive')];
  return [fallbackImage(seed)];
}

function commonsFileName(imageUrl: string): string | undefined {
  const marker = 'Special:FilePath/';
  const index = imageUrl.indexOf(marker);
  if (index === -1) return undefined;
  return decodeURIComponent(imageUrl.slice(index + marker.length).split('?')[0] ?? '');
}

function commonsThumbUrl(fileName: string): string {
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(fileName)}?width=400`;
}

function stripHtml(value: string): string {
  return value.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function sparqlString(value: string): string {
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

interface SparqlResponse {
  results?: { bindings?: Array<Record<string, { value?: string }>> };
}

async function sparql(query: string): Promise<Array<Record<string, { value?: string }>> | null> {
  const url = `https://query.wikidata.org/sparql?query=${encodeURIComponent(query)}`;
  const body = await getJson<SparqlResponse>(url, {
    headers: { Accept: 'application/sparql-results+json' },
  });
  if (!body) return null;
  return body.results?.bindings ?? [];
}

interface CommonsPage {
  title?: string;
  imageinfo?: Array<{
    thumburl?: string;
    url?: string;
    extmetadata?: Record<string, { value?: string }>;
  }>;
}

async function commonsCredits(fileNames: string[]): Promise<Map<string, ArtworkImage>> {
  const unique = [...new Set(fileNames.filter(Boolean))];
  const result = new Map<string, ArtworkImage>();
  for (let i = 0; i < unique.length; i += 40) {
    const batch = unique.slice(i, i + 40);
    const titles = batch.map(name => `File:${name}`).join('|');
    const url = `https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=400&titles=${encodeURIComponent(titles)}`;
    const body = await getJson<{ query?: { pages?: Record<string, CommonsPage> } }>(url);
    for (const page of Object.values(body?.query?.pages ?? {})) {
      const info = page.imageinfo?.[0];
      const title = page.title?.replace(/^File:/, '');
      if (!title || !info) continue;
      const artist = stripHtml(info.extmetadata?.Artist?.value || '') || 'Wikimedia Commons';
      const license = info.extmetadata?.LicenseShortName?.value || 'see Commons';
      const thumb = (info.thumburl || info.url || commonsThumbUrl(title)).replace(/\?utm_[^#]+/, '');
      result.set(title, artworkImage(thumb, `${artist} / Wikimedia Commons (${license})`, COMMONS_SOURCE));
    }
  }
  for (const name of unique) {
    if (!result.has(name)) {
      result.set(name, artworkImage(commonsThumbUrl(name), 'Wikimedia Commons', COMMONS_SOURCE));
    }
  }
  return result;
}

async function imagesFromCommonsUrls(entries: Array<{ key: string; imageUrl: string }>): Promise<Map<string, ArtworkImage>> {
  const files = entries.flatMap(entry => {
    const name = commonsFileName(entry.imageUrl);
    return name ? [{ key: entry.key, name }] : [];
  });
  const credits = await commonsCredits(files.map(file => file.name));
  const result = new Map<string, ArtworkImage>();
  for (const file of files) {
    const image = credits.get(file.name);
    if (image) result.set(file.key, image);
  }
  return result;
}

export async function lookupArtistImagesByMbid(mbids: string[]): Promise<Map<string, ArtworkImage>> {
  const unique = [...new Set(mbids.filter(id => MBID_PATTERN.test(id)))];
  const result = new Map<string, ArtworkImage>();
  const missing: string[] = [];
  for (const id of unique) {
    const hit = cached<ArtworkImage | null>(`artist-mbid:${id}`);
    if (hit) result.set(id, hit);
    else if (hit === null) continue;
    else missing.push(id);
  }
  for (let i = 0; i < missing.length; i += 40) {
    const batch = missing.slice(i, i + 40);
    const values = batch.map(id => sparqlString(id)).join(' ');
    const rows = await sparql(`
      SELECT ?mbid ?image WHERE {
        VALUES ?mbid { ${values} }
        ?item wdt:P434 ?mbid .
        OPTIONAL { ?item wdt:P18 ?image }
      }
    `);
    if (!rows) continue;
    const found = await imagesFromCommonsUrls(rows.flatMap(row => {
      const mbid = row.mbid?.value;
      const image = row.image?.value;
      return mbid && image ? [{ key: mbid, imageUrl: image }] : [];
    }));
    for (const id of batch) {
      const image = found.get(id) ?? null;
      store(`artist-mbid:${id}`, image);
      if (image) result.set(id, image);
    }
  }
  return result;
}

export async function lookupArtistImagesByName(names: string[]): Promise<Map<string, ArtworkImage>> {
  const unique = [...new Set(names.map(name => name.trim()).filter(Boolean))];
  const result = new Map<string, ArtworkImage>();
  const missing: string[] = [];
  for (const name of unique) {
    const hit = cached<ArtworkImage | null>(`artist-name:${name.toLowerCase()}`);
    if (hit) result.set(name, hit);
    else if (hit === null) continue;
    else missing.push(name);
  }
  for (let i = 0; i < missing.length; i += 20) {
    const batch = missing.slice(i, i + 20);
    const values = batch.map(name => `${sparqlString(name)}@en`).join(' ');
    const rows = await sparql(`
      SELECT ?name ?image WHERE {
        VALUES ?name { ${values} }
        ?item rdfs:label ?name .
        ?item wdt:P434 ?mbid .
        OPTIONAL { ?item wdt:P18 ?image }
      }
    `);
    if (!rows) continue;
    const found = await imagesFromCommonsUrls(rows.flatMap(row => {
      const name = row.name?.value;
      const image = row.image?.value;
      return name && image ? [{ key: name, imageUrl: image }] : [];
    }));
    for (const name of batch) {
      const image = found.get(name) ?? null;
      store(`artist-name:${name.toLowerCase()}`, image);
      if (image) result.set(name, image);
    }
  }
  return result;
}

function genreSearchLabels(genre: string): string[] {
  const trimmed = genre.trim().toLowerCase();
  if (!trimmed) return [];
  return trimmed.endsWith(' music') ? [trimmed] : [trimmed, `${trimmed} music`];
}

export async function lookupGenreImages(genres: string[]): Promise<Map<string, ArtworkImage>> {
  const unique = [...new Set(genres.map(genre => genre.trim().toLowerCase()).filter(Boolean))];
  const result = new Map<string, ArtworkImage>();
  const missing: string[] = [];
  for (const genre of unique) {
    const hit = cached<ArtworkImage | null>(`genre:${genre}`);
    if (hit) result.set(genre, hit);
    else if (hit === null) continue;
    else missing.push(genre);
  }
  for (let i = 0; i < missing.length; i += 20) {
    const batch = missing.slice(i, i + 20);
    const labels = [...new Set(batch.flatMap(genreSearchLabels))];
    const values = labels.map(label => `${sparqlString(label)}@en`).join(' ');
    const rows = await sparql(`
      SELECT ?label ?image WHERE {
        VALUES ?label { ${values} }
        ?item rdfs:label ?label .
        ?item wdt:P31/wdt:P279* wd:Q188451 .
        OPTIONAL { ?item wdt:P18 ?image }
      }
    `);
    if (!rows) continue;
    const byLabel = await imagesFromCommonsUrls(rows.flatMap(row => {
      const label = row.label?.value?.toLowerCase();
      const image = row.image?.value;
      return label && image ? [{ key: label, imageUrl: image }] : [];
    }));
    for (const genre of batch) {
      const image = genreSearchLabels(genre).map(label => byLabel.get(label)).find(Boolean) ?? null;
      store(`genre:${genre}`, image);
      if (image) result.set(genre, image);
    }
  }
  return result;
}

function firstRealImage(images?: ListeningApi.ImageObject[]): ArtworkImage | undefined {
  const image = images?.[0] as ArtworkImage | undefined;
  return image && !isPlaceholderImage(image) ? image : undefined;
}

function applyArtistImage(artist: ListeningApi.ArtistObjectFull, image: ArtworkImage) {
  artist.images = [image];
}

export async function enrichArtistArtwork(artists: ListeningApi.ArtistObjectFull[]): Promise<void> {
  const needing = artists.filter(artist => needsArtworkLookup(artist.images?.[0]) && !(artist.images?.[0] as ArtworkImage | undefined)?.cachedMiss);
  if (needing.length === 0) return;

  const byMbid = await lookupArtistImagesByMbid(needing.map(artist => artist.id));
  const unnamed = needing.filter(artist => !byMbid.has(artist.id));
  const byName = await lookupArtistImagesByName(unnamed.map(artist => artist.name));

  for (const artist of needing) {
    const image = byMbid.get(artist.id) || byName.get(artist.name);
    if (image) applyArtistImage(artist, image);
    else if (artist.images?.[0]) (artist.images[0] as ArtworkImage).cachedMiss = true;
  }
}

function trackCover(track: ListeningApi.TrackObjectFull): ArtworkImage | undefined {
  return firstRealImage(track.album?.images);
}

const MB_INTERVAL_MS = 1100;
let nextMbSlot = 0;

async function throttleMusicBrainz() {
  const wait = Math.max(0, nextMbSlot - Date.now());
  if (wait) await new Promise(resolve => setTimeout(resolve, wait));
  nextMbSlot = Date.now() + MB_INTERVAL_MS;
}

function luceneEscape(value: string): string {
  return value.replace(/([+\-&|!(){}[\]^"~*?:\\/])/g, '\\$1');
}

interface MbRelease {
  id?: string;
  title?: string;
  'release-group'?: { id?: string };
}

interface MbSearchResponse {
  recordings?: Array<{
    score?: number;
    title?: string;
    releases?: MbRelease[];
  }>;
  error?: string;
}

async function musicBrainzSearch(query: string): Promise<MbSearchResponse | null> {
  const url = `https://musicbrainz.org/ws/2/recording/?query=${encodeURIComponent(query)}&fmt=json&limit=5`;
  const key = `json:${url}:`;
  const hit = cached<MbSearchResponse>(key);
  if (hit) return hit;
  await throttleMusicBrainz();
  try {
    const response = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
      cache: 'no-store',
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    // A busy MusicBrainz node is a miss for this load. Retrying 503s is what
    // stretched first paint into a multi-minute hang.
    if (response.status === 503 || !response.ok) return null;
    const text = await response.text();
    if (!text.trim() || looksLikeHtml(text, response.headers.get('content-type'))) return null;
    const body = JSON.parse(text) as MbSearchResponse;
    if (body.error) return null;
    return store(key, body);
  } catch {
    return null;
  }
}

type CoverCheck = 'yes' | 'no' | 'unavailable';

export type TrackCoverLookup =
  | { kind: 'found'; image: ArtworkImage }
  | { kind: 'missing' }
  | { kind: 'unavailable' };

async function coverExists(url: string): Promise<CoverCheck> {
  const key = `caa:${url}`;
  const hit = cached<CoverCheck>(key);
  if (hit === 'yes' || hit === 'no') return hit;
  try {
    // Cover Art Archive answers with a redirect to the image host. A browser
    // hides that redirect when fetch uses redirect: 'manual' (status 0), so
    // follow it and accept the final image response.
    const response = await fetch(url, {
      method: 'HEAD',
      headers: { 'User-Agent': USER_AGENT },
      redirect: 'follow',
      cache: 'no-store',
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (response.status === 404) return store(key, 'no');
    if (!response.ok) return 'unavailable';
    const type = response.headers.get('content-type')?.toLowerCase() ?? '';
    if (type && !type.startsWith('image/') && !type.includes('octet-stream')) return store(key, 'no');
    return store(key, 'yes');
  } catch {
    return 'unavailable';
  }
}

/** Find a Cover Art Archive image by artist and track name when ListenBrainz has no release id. */
export async function lookupTrackCoverByName(artist: string, title: string, release?: string): Promise<TrackCoverLookup> {
  const cacheKey = `track-name:${artist.toLowerCase()}|${title.toLowerCase()}|${(release || '').toLowerCase()}`;
  const hit = cached<ArtworkImage | null>(cacheKey);
  if (hit) return { kind: 'found', image: hit };
  if (hit === null) return { kind: 'missing' };

  const clauses = [
    `recording:"${luceneEscape(title)}"` ,
    `artist:"${luceneEscape(artist)}"`,
  ];
  if (release && release !== 'Unknown album') clauses.push(`release:"${luceneEscape(release)}"`);
  let body = await musicBrainzSearch(clauses.join(' AND '));
  // A failed MusicBrainz request is not an empty result. Do not spend the
  // fallback search on it, and do not remember it as a miss.
  if (!body) return { kind: 'unavailable' };
  if (!body.recordings?.length && release) {
    body = await musicBrainzSearch(`recording:"${luceneEscape(title)}" AND artist:"${luceneEscape(artist)}"`);
    if (!body) return { kind: 'unavailable' };
  }

  const recordings = (body.recordings ?? []).filter(item => (item.score ?? 0) >= 80);
  const releases = recordings.flatMap(item => item.releases ?? []);
  const seen = new Set<string>();
  let sawUnavailable = false;
  for (const item of releases) {
    const candidates = [
      item['release-group']?.id ? coverArtUrl({ releaseGroupMbid: item['release-group']?.id }) : undefined,
      item.id ? coverArtUrl({ releaseMbid: item.id }) : undefined,
    ].filter((url): url is string => Boolean(url));
    for (const url of candidates) {
      if (seen.has(url)) continue;
      seen.add(url);
      const exists = await coverExists(url);
      if (exists === 'yes') {
        const image = artworkImage(url, COVER_ART_CREDIT, 'Cover Art Archive');
        store(cacheKey, image);
        return { kind: 'found', image };
      }
      if (exists === 'unavailable') sawUnavailable = true;
    }
  }
  if (sawUnavailable) return { kind: 'unavailable' };
  store(cacheKey, null);
  return { kind: 'missing' };
}

export async function resolveMissingTrackCovers(tracks: ListeningApi.TrackObjectFull[], cap = 80): Promise<void> {
  const groups = new Map<string, ListeningApi.TrackObjectFull[]>();
  for (const track of tracks) {
    if (!needsArtworkLookup(track.album?.images?.[0]) || (track.album?.images?.[0] as ArtworkImage | undefined)?.cachedMiss) continue;
    const artist = track.artists[0]?.name;
    if (!artist || !track.name) continue;
    const key = `${artist.toLowerCase()}|${track.name.toLowerCase()}`;
    const group = groups.get(key) ?? [];
    group.push(track);
    groups.set(key, group);
  }

  let lookedUp = 0;
  for (const group of groups.values()) {
    if (lookedUp >= cap) break;
    const track = group[0]!;
    const artist = track.artists[0]!.name;
    const release = track.album?.name && track.album.name !== track.name ? track.album.name : undefined;
    const lookup = await lookupTrackCoverByName(artist, track.name, release);
    lookedUp += 1;
    if (lookup.kind === 'unavailable') continue;
    if (lookup.kind === 'missing') {
      for (const copy of group) {
        const current = copy.album.images?.[0] as ArtworkImage | undefined;
        if (current) current.cachedMiss = true;
      }
      continue;
    }
    for (const copy of group) copy.album.images = [lookup.image];
  }
}

export function fillTrackFallback(track: ListeningApi.TrackObjectFull) {
  if (!isPlaceholderImage(track.album?.images?.[0])) return;
  const missed = Boolean((track.album?.images?.[0] as ArtworkImage | undefined)?.cachedMiss);
  track.album.images = [fallbackImage(`track:${track.id}:${track.name}`)];
  if (missed) (track.album.images[0] as ArtworkImage).cachedMiss = true;
}

function albumKey(track: ListeningApi.TrackObjectFull): string | undefined {
  if (track.album?.id) return `id:${track.album.id}`;
  const artist = track.artists[0]?.name?.trim().toLowerCase();
  const album = track.album?.name?.trim().toLowerCase();
  if (!artist || !album) return undefined;
  return `name:${artist}|${album}`;
}

function artistMatchKeys(artist: { id?: string; name?: string }): string[] {
  return [artist.id, artist.name?.trim().toLowerCase()].filter((key): key is string => Boolean(key));
}

function shareAlbumCovers(tracks: ListeningApi.TrackObjectFull[]) {
  const covers = new Map<string, ArtworkImage>();
  for (const track of tracks) {
    const key = albumKey(track);
    const cover = trackCover(track);
    if (key && cover && !covers.has(key)) covers.set(key, cover);
  }
  for (const track of tracks) {
    if (!isPlaceholderImage(track.album?.images?.[0])) continue;
    const key = albumKey(track);
    const cover = key ? covers.get(key) : undefined;
    if (!cover) continue;
    const missed = Boolean((track.album?.images?.[0] as ArtworkImage | undefined)?.cachedMiss);
    track.album.images = [{ ...cover }];
    if (missed) (track.album.images[0] as ArtworkImage).cachedMiss = true;
  }
}

function ownArtistPhoto(artist: ListeningApi.ArtistObjectFull): ArtworkImage | undefined {
  const image = artist.images?.[0] as ArtworkImage | undefined;
  return image && !isPlaceholderImage(image) && !image.related ? image : undefined;
}

function statsArtists(stats: Stats): ListeningApi.ArtistObjectFull[] {
  return [
    ...stats.topArtists,
    ...stats.artists.map(item => item.artist),
  ];
}

function statsTracks(stats: Stats): ListeningApi.TrackObjectFull[] {
  return [
    ...stats.topTracks,
    ...stats.tracks.map(item => item.track),
    ...stats.recentlyPlayed.map(item => item.track),
  ];
}

function genreHasPhoto(image?: string): boolean {
  return Boolean(image) && !isPlaceholderUrl(image);
}

function genreHasOwnPhoto(item: { image?: string; imageCredit?: string; relatedArtwork?: boolean }): boolean {
  return genreHasPhoto(item.image) && !item.relatedArtwork;
}

/** Fill generated placeholders so the dashboard can render before remote art arrives. */
export function applyArtworkFallbacks(stats: Stats): Stats {
  const artists = statsArtists(stats);
  const tracks = statsTracks(stats);
  const coversByArtist = new Map<string, ArtworkImage>();
  const genresByArtist = new Map<string, Set<string>>();

  const rememberGenres = (artist: { id?: string; name?: string }, genres?: string[]) => {
    if (!genres?.length) return;
    for (const key of artistMatchKeys(artist)) {
      const set = genresByArtist.get(key) ?? new Set<string>();
      for (const genre of genres) set.add(genre);
      genresByArtist.set(key, set);
    }
  };

  for (const artist of stats.topArtists) rememberGenres(artist, artist.genres);
  for (const item of stats.artists) rememberGenres(item.artist, [...(item.genres ?? []), ...(item.artist.genres ?? [])]);

  shareAlbumCovers(tracks);

  for (const track of tracks) {
    fillTrackFallback(track);
    const cover = trackCover(track);
    if (!cover) continue;
    for (const artist of track.artists) {
      for (const key of artistMatchKeys(artist)) {
        if (!coversByArtist.has(key)) coversByArtist.set(key, cover);
      }
    }
  }

  for (const artist of artists) {
    if (ownArtistPhoto(artist)) continue;
    const missed = Boolean((artist.images?.[0] as ArtworkImage | undefined)?.cachedMiss);
    const cover = artistMatchKeys(artist).map(key => coversByArtist.get(key)).find(Boolean);
    applyArtistImage(artist, cover ? relatedImage(cover) : fallbackImage(`artist:${artist.id}:${artist.name}`));
    if (missed && artist.images[0]) (artist.images[0] as ArtworkImage).cachedMiss = true;
  }

  const artistHasGenre = (artist: { id?: string; name?: string; genres?: string[] }, genre: string) => {
    if (artist.genres?.includes(genre)) return true;
    return artistMatchKeys(artist).some(key => genresByArtist.get(key)?.has(genre));
  };

  const relatedGenreImage = (genre: string): ArtworkImage | undefined => {
    for (const artist of stats.topArtists) {
      const photo = ownArtistPhoto(artist);
      if (photo && artistHasGenre(artist, genre)) return photo;
    }
    for (const item of stats.artists) {
      const photo = ownArtistPhoto(item.artist);
      if (photo && (item.genres?.includes(genre) || artistHasGenre(item.artist, genre))) return photo;
    }
    for (const track of tracks) {
      const cover = trackCover(track);
      if (!cover) continue;
      if (track.artists.some(artist => artistHasGenre(artist, genre))) return cover;
    }
    for (const artist of artists) {
      const image = artist.images?.[0] as ArtworkImage | undefined;
      if (image && !isPlaceholderImage(image) && artistHasGenre(artist, genre)) return image;
    }
    return undefined;
  };

  const genreImage = (
    genre: string,
    current?: string,
    credit?: string,
    relatedArtwork?: boolean,
    cachedMiss?: boolean,
  ): { image: string; imageCredit?: string; relatedArtwork?: boolean; cachedMiss?: boolean } => {
    if (genreHasOwnPhoto({ image: current, imageCredit: credit, relatedArtwork })) {
      return { image: current!, imageCredit: credit, relatedArtwork: false, cachedMiss };
    }
    const related = relatedGenreImage(genre);
    if (related) {
      return { image: related.url, imageCredit: related.credit, relatedArtwork: true, cachedMiss };
    }
    const image = fallbackImage(`genre:${genre}`);
    return { image: image.url, imageCredit: image.credit, relatedArtwork: false, cachedMiss };
  };

  stats.topGenres = stats.topGenres.map(item => ({
    ...item,
    ...genreImage(item.genre, item.image, item.imageCredit, item.relatedArtwork, item.cachedMiss),
  }));
  stats.genres = stats.genres.map(item => ({
    ...item,
    ...genreImage(item.genre, item.image, item.imageCredit, item.relatedArtwork, item.cachedMiss),
  }));
  return stats;
}

export async function enrichStatsArtwork(
  stats: Stats,
  onProgress?: (stats: Stats) => void,
): Promise<Stats> {
  const artists = statsArtists(stats);
  const tracks = statsTracks(stats);

  await enrichArtistArtwork(artists);
  applyArtworkFallbacks(stats);
  onProgress?.(stats);

  await resolveMissingTrackCovers(tracks);
  applyArtworkFallbacks(stats);
  onProgress?.(stats);

  const genreNeedsLookup = (item: { genre: string; image?: string; imageCredit?: string; relatedArtwork?: boolean; cachedMiss?: boolean }) => {
    if (item.cachedMiss) return false;
    return !genreHasOwnPhoto(item);
  };
  const genreNames = [
    ...stats.topGenres.filter(genreNeedsLookup).map(item => item.genre),
    ...stats.genres.filter(genreNeedsLookup).map(item => item.genre),
  ];
  const genrePhotos = await lookupGenreImages(genreNames);

  stats.topGenres = stats.topGenres.map(item => {
    const photo = genrePhotos.get(item.genre);
    if (photo) return { ...item, image: photo.url, imageCredit: photo.credit, relatedArtwork: false };
    return genreNeedsLookup(item) ? { ...item, cachedMiss: true } : item;
  });
  stats.genres = stats.genres.map(item => {
    const photo = genrePhotos.get(item.genre);
    if (photo) return { ...item, image: photo.url, imageCredit: photo.credit, relatedArtwork: false };
    return genreNeedsLookup(item) ? { ...item, cachedMiss: true } : item;
  });

  applyArtworkFallbacks(stats);
  onProgress?.(stats);
  return stats;
}
