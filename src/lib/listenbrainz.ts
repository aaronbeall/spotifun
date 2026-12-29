/**
 * ListenBrainz client and adapters.
 *
 * Live listening data is mapped into the listening objects the stats
 * pipeline and dashboard already understand. Public reads need no user token.
 */

import { isJunkTag } from '@/utils/junkTags';
import { artistOutboundUrl, recordingOutboundUrl } from '@/lib/outboundLinks';
import {
  coverArtImages,
  coverArtUrl as archiveCoverArtUrl,
  fillTrackFallback,
  isPlaceholderImage,
} from '@/lib/artwork';
import type { TimeRange } from '@/types';
import { LIKED_SONGS_ID, PLAYLIST_ANALYSIS_CAP } from '@/types';
import type { PlaylistCollection } from '@/lib/listeningStats';
import type { PipelineArtist } from '@/lib/listeningStats';
import type { ListeningDataSource } from '@/lib/statsPipeline';

const API_ROOT = 'https://api.listenbrainz.org';
const USER_AGENT = 'Spotifun/0.1 (https://github.com/aaronbeall/spotifun)';
const MIN_INTERVAL_MS = 350;
const CACHE_TTL_MS = 5 * 60 * 1000;
const FETCH_TIMEOUT_MS = 8000;
const MAX_RATE_LIMIT_RETRIES = 2;
const ARTIST_BATCH = 25;
const RECORDING_BATCH = 25;

export class ListenBrainzError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ListenBrainzError';
    this.status = status;
  }
}

export class InvalidPlaylistError extends Error {
  constructor() {
    super('Invalid playlist id');
    this.name = 'InvalidPlaylistError';
  }
}

const PLAYLIST_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function statsRangeFor(timeRange: TimeRange): string {
  if (timeRange === 'short_term') return 'month';
  if (timeRange === 'long_term') return 'all_time';
  return 'half_yearly';
}

export function popularityFromCount(count: number | null | undefined): number {
  if (!count || count <= 0) return 0;
  const scaled = Math.log10(count + 1) / Math.log10(250_000);
  return Math.max(0, Math.min(100, Math.round(scaled * 100)));
}

export function coverArtUrl(releaseMbid?: string | null, caaId?: number | null): string | undefined {
  return archiveCoverArtUrl({ caaReleaseMbid: releaseMbid, caaId });
}

interface CacheEntry {
  expires: number;
  status: number;
  body: unknown;
}

const cache = new Map<string, CacheEntry>();
let nextSlot = 0;
let queue: Promise<void> = Promise.resolve();

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function throttle() {
  const run = queue.then(async () => {
    const wait = Math.max(0, nextSlot - Date.now());
    if (wait) await sleep(wait);
    nextSlot = Date.now() + MIN_INTERVAL_MS;
  });
  queue = run.catch(() => undefined);
  await run;
}

export function parseListenBrainzBody<T>(text: string, contentType?: string | null): T | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const html = trimmed.startsWith('<') || Boolean(contentType && contentType.toLowerCase().includes('text/html'));
  if (html) {
    throw new ListenBrainzError('ListenBrainz returned HTML instead of JSON', 502);
  }
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    throw new ListenBrainzError('ListenBrainz returned invalid JSON', 502);
  }
}

async function lbFetch<T>(
  path: string,
  init?: RequestInit & { cacheKey?: string; rateLimitAttempt?: number },
): Promise<{ status: number; body: T | null }> {
  const url = path.startsWith('http') ? path : `${API_ROOT}${path}`;
  const cacheKey = init?.cacheKey ?? (init?.method && init.method !== 'GET' ? '' : url);
  if (cacheKey) {
    const hit = cache.get(cacheKey);
    if (hit && hit.expires > Date.now()) return { status: hit.status, body: hit.body as T | null };
  }

  await throttle();
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        Accept: 'application/json',
        'User-Agent': USER_AGENT,
        ...(init?.headers ?? {}),
      },
      cache: 'no-store',
      signal: init?.signal ?? AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
  } catch (error) {
    if (error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
      throw new ListenBrainzError('ListenBrainz request timed out', 504);
    }
    throw error;
  }

  if (response.status === 429) {
    const attempt = init?.rateLimitAttempt ?? 0;
    if (attempt >= MAX_RATE_LIMIT_RETRIES) {
      throw new ListenBrainzError('ListenBrainz rate limited the request', 429);
    }
    const reset = Number(response.headers.get('X-RateLimit-Reset-In') || '2');
    await sleep(Math.min(10, Math.max(1, reset)) * 1000);
    return lbFetch<T>(path, { ...init, rateLimitAttempt: attempt + 1 });
  }

  const text = await response.text();
  const body = parseListenBrainzBody<T>(text, response.headers.get('content-type'));
  if (cacheKey && (response.ok || response.status === 204 || response.status === 404)) {
    cache.set(cacheKey, { expires: Date.now() + CACHE_TTL_MS, status: response.status, body });
  }
  return { status: response.status, body };
}

export interface LbArtistCredit {
  artist_credit_name?: string;
  artist_mbid?: string;
  join_phrase?: string;
}

export interface LbMapping {
  artist_mbids?: string[];
  artists?: LbArtistCredit[];
  caa_id?: number;
  caa_release_mbid?: string;
  recording_mbid?: string;
  recording_name?: string;
  release_mbid?: string;
  release_group_mbid?: string;
  url_rels?: { type?: string; url?: string }[];
}

export interface LbListen {
  listened_at?: number;
  recording_msid?: string;
  track_metadata?: {
    artist_name?: string;
    track_name?: string;
    release_name?: string;
    additional_info?: {
      duration_ms?: number;
      artist_mbids?: string[];
      recording_mbid?: string;
    };
    mbid_mapping?: LbMapping;
  };
}

export interface LbStatArtist {
  artist_mbid?: string;
  artist_name: string;
  listen_count?: number;
}

export interface LbStatRecording {
  artist_mbids?: string[];
  artist_name?: string;
  artists?: LbArtistCredit[];
  caa_id?: number;
  caa_release_mbid?: string;
  listen_count?: number;
  recording_mbid?: string;
  release_mbid?: string;
  release_name?: string;
  track_name?: string;
}

interface TagRow {
  tag?: string;
  count?: number;
  genre_mbid?: string;
}

function artistId(name: string, mbid?: string): string {
  return mbid || `artist:${name.trim().toLowerCase()}`;
}

function trackId(listen: LbListen): string {
  const meta = listen.track_metadata;
  return meta?.mbid_mapping?.recording_mbid
    || meta?.additional_info?.recording_mbid
    || listen.recording_msid
    || `track:${meta?.artist_name ?? ''}|${meta?.track_name ?? ''}`;
}

export function artistsFromListen(listen: LbListen): ListeningApi.ArtistObjectSimplified[] {
  const meta = listen.track_metadata;
  const mapped = meta?.mbid_mapping?.artists;
  if (mapped?.length) {
    return mapped.map(artist => ({
      id: artistId(artist.artist_credit_name || meta?.artist_name || 'Unknown artist', artist.artist_mbid),
      name: artist.artist_credit_name || meta?.artist_name || 'Unknown artist',
    })) as ListeningApi.ArtistObjectSimplified[];
  }
  const name = meta?.artist_name || 'Unknown artist';
  const mbid = meta?.mbid_mapping?.artist_mbids?.[0] || meta?.additional_info?.artist_mbids?.[0];
  return [{ id: artistId(name, mbid), name }] as ListeningApi.ArtistObjectSimplified[];
}

export function trackFromListen(listen: LbListen, popularity = 0): ListeningApi.TrackObjectFull {
  const meta = listen.track_metadata ?? {};
  const mapping = meta.mbid_mapping;
  const name = mapping?.recording_name || meta.track_name || 'Unknown track';
  const albumName = meta.release_name || 'Unknown album';
  const artists = artistsFromListen(listen);
  const id = trackId(listen);
  return {
    id,
    name,
    duration_ms: meta.additional_info?.duration_ms || 0,
    popularity,
    artists,
    album: {
      id: mapping?.release_mbid || mapping?.release_group_mbid || albumName,
      name: albumName,
      images: coverArtImages({
        caaReleaseMbid: mapping?.caa_release_mbid,
        caaId: mapping?.caa_id,
        releaseMbid: mapping?.release_mbid,
        releaseGroupMbid: mapping?.release_group_mbid,
      }, `track:${id}:${name}`),
      release_date: '',
    },
    external_urls: {
      spotify: recordingOutboundUrl(mapping?.recording_mbid, name, artists[0]?.name),
    },
  } as ListeningApi.TrackObjectFull;
}

export function playFromListen(listen: LbListen): ListeningApi.PlayHistoryObject {
  const playedAt = listen.listened_at
    ? new Date(listen.listened_at * 1000).toISOString()
    : new Date().toISOString();
  return { played_at: playedAt, track: trackFromListen(listen) } as ListeningApi.PlayHistoryObject;
}

export function trackFromStat(recording: LbStatRecording): ListeningApi.TrackObjectFull {
  const artists = (recording.artists?.length
    ? recording.artists.map(artist => ({
      id: artistId(artist.artist_credit_name || recording.artist_name || 'Unknown artist', artist.artist_mbid),
      name: artist.artist_credit_name || recording.artist_name || 'Unknown artist',
    }))
    : [{
      id: artistId(recording.artist_name || 'Unknown artist', recording.artist_mbids?.[0]),
      name: recording.artist_name || 'Unknown artist',
    }]) as ListeningApi.ArtistObjectSimplified[];
  const id = recording.recording_mbid || `track:${recording.artist_name}|${recording.track_name}`;
  const name = recording.track_name || 'Unknown track';
  return {
    id,
    name,
    duration_ms: 0,
    popularity: 0,
    artists,
    album: {
      id: recording.release_mbid || recording.release_name || 'album',
      name: recording.release_name || 'Unknown album',
      images: coverArtImages({
        caaReleaseMbid: recording.caa_release_mbid,
        caaId: recording.caa_id,
        releaseMbid: recording.release_mbid,
      }, `track:${id}:${name}`),
      release_date: '',
    },
    external_urls: {
      spotify: recordingOutboundUrl(recording.recording_mbid, recording.track_name || 'Unknown track', recording.artist_name),
    },
  } as ListeningApi.TrackObjectFull;
}

export function artistFromStat(artist: LbStatArtist): ListeningApi.ArtistObjectFull {
  const name = artist.artist_name || 'Unknown artist';
  const id = artistId(name, artist.artist_mbid);
  return {
    id,
    name,
    genres: [],
    images: [],
    popularity: 0,
    external_urls: { spotify: artistOutboundUrl({ id, name }) },
  } as unknown as ListeningApi.ArtistObjectFull;
}

export function genresFromTags(tags: TagRow[] | undefined): string[] {
  if (!tags?.length) return [];
  const ranked = [...tags]
    .filter(tag => tag.tag && !isJunkTag(tag.tag))
    .sort((a, b) => {
      const genreBoost = Number(Boolean(b.genre_mbid)) - Number(Boolean(a.genre_mbid));
      if (genreBoost) return genreBoost;
      return (b.count ?? 0) - (a.count ?? 0);
    });
  const seen = new Set<string>();
  const genres: string[] = [];
  for (const tag of ranked) {
    const name = tag.tag!.trim().toLowerCase();
    if (seen.has(name)) continue;
    seen.add(name);
    genres.push(name);
    if (genres.length >= 8) break;
  }
  return genres;
}

function windowStart(timeRange: TimeRange): number | null {
  const now = Math.floor(Date.now() / 1000);
  if (timeRange === 'short_term') return now - 31 * 24 * 60 * 60;
  if (timeRange === 'medium_term') return now - 183 * 24 * 60 * 60;
  return null;
}

async function getJson<T>(path: string): Promise<T | null> {
  const { status, body } = await lbFetch<T>(path);
  if (status === 204 || status === 404) return null;
  if (status < 200 || status >= 300) throw new ListenBrainzError(`ListenBrainz request failed (${status})`, status);
  return body;
}

export async function getListenCount(username: string): Promise<number> {
  const body = await getJson<{ payload?: { count?: number } }>(`/1/user/${encodeURIComponent(username)}/listen-count`);
  if (!body) throw new ListenBrainzError('ListenBrainz user not found', 404);
  return body.payload?.count ?? 0;
}

export async function userExists(username: string): Promise<boolean> {
  const { status } = await lbFetch(`/1/user/${encodeURIComponent(username)}/listen-count`);
  return status === 200;
}

async function fetchListens(username: string, count: number, maxTs?: number): Promise<LbListen[]> {
  const params = new URLSearchParams({ count: String(Math.min(1000, Math.max(1, count))) });
  if (maxTs) params.set('max_ts', String(maxTs));
  const body = await getJson<{ payload?: { listens?: LbListen[] } }>(
    `/1/user/${encodeURIComponent(username)}/listens?${params}`,
  );
  return body?.payload?.listens ?? [];
}

async function fetchListensSince(username: string, since: number | null, cap: number): Promise<LbListen[]> {
  const listens: LbListen[] = [];
  let maxTs: number | undefined;
  while (listens.length < cap) {
    const page = await fetchListens(username, Math.min(1000, cap - listens.length), maxTs);
    if (page.length === 0) break;
    for (const listen of page) {
      if (since && (listen.listened_at ?? 0) < since) return listens;
      listens.push(listen);
      if (listens.length >= cap) break;
    }
    const oldest = page[page.length - 1]?.listened_at;
    if (!oldest || page.length < 25) break;
    maxTs = oldest;
  }
  return listens;
}

async function fetchStatArtists(username: string, timeRange: TimeRange, limit: number): Promise<LbStatArtist[] | null> {
  const body = await getJson<{ payload?: { artists?: LbStatArtist[] } }>(
    `/1/stats/user/${encodeURIComponent(username)}/artists?range=${statsRangeFor(timeRange)}&count=${limit}`,
  );
  return body?.payload?.artists ?? null;
}

async function fetchStatRecordings(username: string, timeRange: TimeRange, limit: number): Promise<LbStatRecording[] | null> {
  const body = await getJson<{ payload?: { recordings?: LbStatRecording[] } }>(
    `/1/stats/user/${encodeURIComponent(username)}/recordings?range=${statsRangeFor(timeRange)}&count=${limit}`,
  );
  return body?.payload?.recordings ?? null;
}

function rankFromListens(listens: LbListen[], limit: number): { tracks: ListeningApi.TrackObjectFull[]; artists: ListeningApi.ArtistObjectFull[] } {
  const trackCounts = new Map<string, { track: ListeningApi.TrackObjectFull; count: number }>();
  const artistCounts = new Map<string, { artist: ListeningApi.ArtistObjectFull; count: number }>();
  for (const listen of listens) {
    const track = trackFromListen(listen);
    const existing = trackCounts.get(track.id);
    if (existing) existing.count += 1;
    else trackCounts.set(track.id, { track, count: 1 });
    for (const artist of track.artists) {
      const current = artistCounts.get(artist.id);
      if (current) current.count += 1;
      else artistCounts.set(artist.id, { artist: artistFromStat({ artist_name: artist.name, artist_mbid: artist.id.startsWith('artist:') ? undefined : artist.id }), count: 1 });
    }
  }
  return {
    tracks: [...trackCounts.values()].sort((a, b) => b.count - a.count).slice(0, limit).map(item => item.track),
    artists: [...artistCounts.values()].sort((a, b) => b.count - a.count).slice(0, limit).map(item => item.artist),
  };
}

async function fetchArtistMetadata(ids: string[]): Promise<Map<string, { name?: string; tags: TagRow[] }>> {
  const result = new Map<string, { name?: string; tags: TagRow[] }>();
  const mbids = ids.filter(id => !id.startsWith('artist:'));
  for (let i = 0; i < mbids.length; i += ARTIST_BATCH) {
    const batch = mbids.slice(i, i + ARTIST_BATCH);
    const body = await getJson<Array<{ artist_mbid?: string; mbid?: string; name?: string; tag?: { artist?: TagRow[] } }>>(
      `/1/metadata/artist/?artist_mbids=${batch.join(',')}&inc=tag`,
    );
    for (const row of body ?? []) {
      const id = row.artist_mbid || row.mbid;
      if (!id) continue;
      result.set(id, { name: row.name, tags: row.tag?.artist ?? [] });
    }
  }
  return result;
}

async function fetchArtistPopularity(ids: string[]): Promise<Map<string, number>> {
  const result = new Map<string, number>();
  const mbids = ids.filter(id => !id.startsWith('artist:'));
  for (let i = 0; i < mbids.length; i += 100) {
    const batch = mbids.slice(i, i + 100);
    const { status, body } = await lbFetch<Array<{ artist_mbid: string; total_user_count?: number | null }>>('/1/popularity/artist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ artist_mbids: batch }),
    });
    if (status !== 200 || !body) continue;
    for (const row of body) result.set(row.artist_mbid, popularityFromCount(row.total_user_count));
  }
  return result;
}

interface RecordingMeta {
  length?: number;
  year?: number;
  date?: string;
  caaId?: number;
  caaReleaseMbid?: string;
  releaseMbid?: string;
  releaseGroupMbid?: string;
}

async function fetchRecordingMetadata(ids: string[]): Promise<Map<string, RecordingMeta>> {
  const result = new Map<string, RecordingMeta>();
  const mbids = ids.filter(id => PLAYLIST_ID_PATTERN.test(id));
  for (let i = 0; i < mbids.length; i += RECORDING_BATCH) {
    const batch = mbids.slice(i, i + RECORDING_BATCH);
    const { status, body } = await lbFetch<Record<string, {
      recording?: { length?: number; first_release_date?: string };
      release?: {
        year?: number;
        date?: string;
        caa_id?: number;
        caa_release_mbid?: string;
        mbid?: string;
        release_group_mbid?: string;
      };
    }>>(
      '/1/metadata/recording/',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recording_mbids: batch, inc: 'release' }),
      },
    );
    if (status !== 200 || !body) continue;
    for (const [id, row] of Object.entries(body)) {
      result.set(id, {
        length: row.recording?.length,
        year: row.release?.year,
        date: row.recording?.first_release_date || row.release?.date,
        caaId: row.release?.caa_id,
        caaReleaseMbid: row.release?.caa_release_mbid,
        releaseMbid: row.release?.mbid,
        releaseGroupMbid: row.release?.release_group_mbid,
      });
    }
  }
  return result;
}

async function fetchRecordingPopularity(ids: string[]): Promise<Map<string, number>> {
  const result = new Map<string, number>();
  const mbids = ids.filter(id => PLAYLIST_ID_PATTERN.test(id));
  for (let i = 0; i < mbids.length; i += 100) {
    const batch = mbids.slice(i, i + 100);
    const { status, body } = await lbFetch<Array<{ recording_mbid: string; total_user_count?: number | null }>>('/1/popularity/recording', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ recording_mbids: batch }),
    });
    if (status !== 200 || !body) continue;
    for (const row of body) result.set(row.recording_mbid, popularityFromCount(row.total_user_count));
  }
  return result;
}

function applyTrackMeta(track: ListeningApi.TrackObjectFull, meta?: RecordingMeta, popularity?: number) {
  if (meta?.length && !track.duration_ms) track.duration_ms = meta.length;
  if (meta?.date) track.album.release_date = meta.date;
  else if (meta?.year) track.album.release_date = String(meta.year);
  if (popularity != null) track.popularity = popularity;
  if (isPlaceholderImage(track.album.images?.[0]) && meta) {
    const images = coverArtImages({
      caaReleaseMbid: meta.caaReleaseMbid,
      caaId: meta.caaId,
      releaseMbid: meta.releaseMbid,
      releaseGroupMbid: meta.releaseGroupMbid,
    }, `track:${track.id}:${track.name}`);
    if (!isPlaceholderImage(images[0])) track.album.images = images;
  }
  fillTrackFallback(track);
}

export async function getNowPlaying(username: string) {
  const body = await getJson<{ payload?: { listens?: LbListen[] } }>(
    `/1/user/${encodeURIComponent(username)}/playing-now`,
  );
  const listen = body?.payload?.listens?.[0];
  if (!listen) return { isPlaying: false, track: null };
  const track = trackFromListen(listen);
  await enrichTracks([track]);
  return {
    isPlaying: true,
    track: {
      id: track.id,
      name: track.name,
      artist: track.artists.map(artist => artist.name).join(', '),
      image: track.album.images[0]?.url,
      url: track.external_urls.spotify || (PLAYLIST_ID_PATTERN.test(track.id) ? `https://listenbrainz.org/recording/${track.id}/` : undefined),
    },
  };
}

interface PlaylistListItem {
  playlist?: {
    identifier?: string;
    title?: string;
    track?: unknown[];
  };
}

function playlistIdFromIdentifier(identifier?: string): string | null {
  if (!identifier) return null;
  const id = identifier.replace(/\/$/, '').split('/').pop() || '';
  return PLAYLIST_ID_PATTERN.test(id) ? id : null;
}

export async function getPlaylistSummaries(username: string) {
  const body = await getJson<{ playlists?: PlaylistListItem[]; playlist_count?: number }>(
    `/1/user/${encodeURIComponent(username)}/playlists?count=100`,
  );
  return (body?.playlists ?? []).flatMap(item => {
    const id = playlistIdFromIdentifier(item.playlist?.identifier);
    if (!id) return [];
    return [{
      id,
      name: item.playlist?.title || 'Playlist',
      trackCount: item.playlist?.track?.length ?? 0,
    }];
  });
}

export async function getLovedSummary(username: string) {
  const body = await getJson<{ total_count?: number }>(
    `/1/feedback/user/${encodeURIComponent(username)}/get-feedback?score=1&count=1`,
  );
  return {
    id: LIKED_SONGS_ID,
    name: 'Loved Tracks',
    trackCount: body?.total_count ?? 0,
  };
}

interface JspfTrack {
  title?: string;
  creator?: string;
  album?: string;
  duration?: number;
  identifier?: string[] | string;
  extension?: Record<string, {
    added_at?: string;
    additional_metadata?: {
      artists?: LbArtistCredit[];
      caa_id?: number;
      caa_release_mbid?: string;
    };
  }>;
}

function recordingIdFromIdentifier(identifier?: string[] | string): string | undefined {
  const value = Array.isArray(identifier) ? identifier[0] : identifier;
  const id = value?.replace(/\/$/, '').split('/').pop();
  return id && PLAYLIST_ID_PATTERN.test(id) ? id : undefined;
}

function trackFromJspf(track: JspfTrack): ListeningApi.TrackObjectFull {
  const extra = track.extension?.['https://musicbrainz.org/doc/jspf#track'];
  const meta = extra?.additional_metadata;
  const artists = (meta?.artists?.length
    ? meta.artists.map(artist => ({
      id: artistId(artist.artist_credit_name || track.creator || 'Unknown artist', artist.artist_mbid),
      name: artist.artist_credit_name || track.creator || 'Unknown artist',
    }))
    : [{ id: artistId(track.creator || 'Unknown artist'), name: track.creator || 'Unknown artist' }]) as ListeningApi.ArtistObjectSimplified[];
  const id = recordingIdFromIdentifier(track.identifier) || `track:${track.creator}|${track.title}`;
  const name = track.title || 'Unknown track';
  return {
    id,
    name,
    duration_ms: track.duration || 0,
    popularity: 0,
    artists,
    album: {
      id: meta?.caa_release_mbid || track.album || 'album',
      name: track.album || 'Unknown album',
      images: coverArtImages({
        caaReleaseMbid: meta?.caa_release_mbid,
        caaId: meta?.caa_id,
      }, `track:${id}:${name}`),
      release_date: '',
    },
    external_urls: {
      spotify: recordingOutboundUrl(recordingIdFromIdentifier(track.identifier), track.title || 'Unknown track', artists[0]?.name),
    },
  } as ListeningApi.TrackObjectFull;
}

export async function getPlaylistCollection(username: string, playlistId: string): Promise<PlaylistCollection> {
  if (playlistId === LIKED_SONGS_ID) return getLovedCollection(username);
  if (!PLAYLIST_ID_PATTERN.test(playlistId)) throw new InvalidPlaylistError();
  const { status, body } = await lbFetch<{ playlist?: { title?: string; track?: JspfTrack[] } }>(`/1/playlist/${playlistId}`);
  if (status === 404 || !body?.playlist) throw new ListenBrainzError('Playlist not found', 404);
  const tracks = (body.playlist.track ?? []).slice(0, PLAYLIST_ANALYSIS_CAP).map(track => ({
    track: trackFromJspf(track),
    addedAt: track.extension?.['https://musicbrainz.org/doc/jspf#track']?.added_at || '',
  }));
  await enrichTracks(tracks.map(item => item.track));
  return {
    id: playlistId,
    name: body.playlist.title || 'Playlist',
    total: body.playlist.track?.length ?? tracks.length,
    tracks,
  };
}

async function enrichTracks(tracks: ListeningApi.TrackObjectFull[]) {
  const missing = tracks.filter(track =>
    !track.duration_ms || !track.album.release_date || !track.popularity || isPlaceholderImage(track.album.images?.[0]),
  );
  if (missing.length === 0) {
    for (const track of tracks) fillTrackFallback(track);
    return;
  }
  const meta = await fetchRecordingMetadata(missing.map(track => track.id));
  const popularity = await fetchRecordingPopularity(missing.map(track => track.id));
  for (const track of missing) applyTrackMeta(track, meta.get(track.id), popularity.get(track.id));
  for (const track of tracks) fillTrackFallback(track);
}

async function getLovedCollection(username: string): Promise<PlaylistCollection> {
  const tracks: PlaylistCollection['tracks'] = [];
  let offset = 0;
  let total = 0;
  while (tracks.length < PLAYLIST_ANALYSIS_CAP) {
    const body = await getJson<{
      feedback?: Array<{ created?: number; recording_mbid?: string; track_metadata?: LbListen['track_metadata'] }>;
      total_count?: number;
    }>(`/1/feedback/user/${encodeURIComponent(username)}/get-feedback?score=1&count=100&offset=${offset}&metadata=true`);
    const page = body?.feedback ?? [];
    total = body?.total_count ?? total;
    if (page.length === 0) break;
    for (const item of page) {
      const listen: LbListen = {
        recording_msid: item.recording_mbid,
        track_metadata: item.track_metadata,
      };
      tracks.push({
        track: trackFromListen(listen),
        addedAt: item.created ? new Date(item.created * 1000).toISOString() : '',
      });
      if (tracks.length >= PLAYLIST_ANALYSIS_CAP) break;
    }
    offset += page.length;
    if (offset >= total) break;
  }
  await enrichTracks(tracks.map(item => item.track));
  return { id: LIKED_SONGS_ID, name: 'Loved Tracks', total, tracks };
}

export function createListenBrainzSource(username: string): ListeningDataSource {
  const source: ListeningDataSource = {
    async getRecentlyPlayed(limit: number) {
      const listens = await fetchListens(username, limit);
      const plays = listens.map(playFromListen);
      const meta = await fetchRecordingMetadata(plays.map(play => play.track.id));
      const popularity = await fetchRecordingPopularity(plays.map(play => play.track.id));
      for (const play of plays) applyTrackMeta(play.track, meta.get(play.track.id), popularity.get(play.track.id));
      for (const play of plays) fillTrackFallback(play.track);
      return plays;
    },

    async getTopTracks(timeRange: TimeRange, limit: number) {
      const stats = await fetchStatRecordings(username, timeRange, limit);
      const tracks = stats?.length
        ? stats.map(trackFromStat)
        : rankFromListens(await fetchListensSince(username, windowStart(timeRange), 1000), limit).tracks;
      const meta = await fetchRecordingMetadata(tracks.map(track => track.id));
      const popularity = await fetchRecordingPopularity(tracks.map(track => track.id));
      for (const track of tracks) applyTrackMeta(track, meta.get(track.id), popularity.get(track.id));
      for (const track of tracks) fillTrackFallback(track);
      return tracks;
    },

    async getTopArtists(timeRange: TimeRange, limit: number) {
      const stats = await fetchStatArtists(username, timeRange, limit);
      if (stats?.length) return stats.map(artistFromStat);
      return rankFromListens(await fetchListensSince(username, windowStart(timeRange), 1000), limit).artists;
    },

    async fetchArtistsByIds(artistIds: string[]) {
      const unique = [...new Set(artistIds)];
      const [metadata, popularity] = await Promise.all([
        fetchArtistMetadata(unique),
        fetchArtistPopularity(unique),
      ]);
      const artists: Record<string, ListeningApi.ArtistObjectFull> = {};
      for (const id of unique) {
        const meta = metadata.get(id);
        artists[id] = {
          id,
          name: meta?.name || id.replace(/^artist:/, ''),
          genres: genresFromTags(meta?.tags),
          images: [],
          popularity: popularity.get(id) ?? 0,
          external_urls: { spotify: artistOutboundUrl({ id, name: meta?.name || id.replace(/^artist:/, '') }) },
        } as unknown as ListeningApi.ArtistObjectFull;
      }
      return artists;
    },

    async enhanceArtists(artists: PipelineArtist[]) {
      const detailed = await source.fetchArtistsByIds(artists.map(artist => artist.id));
      return artists.map(artist => {
        const full = detailed[artist.id];
        const genres = full?.genres?.length ? full.genres : (artist.genres ?? []);
        return {
          ...artist,
          ...full,
          name: artist.name || full?.name || artist.id,
          genres,
          _sourceGenres: genres,
        };
      });
    },
  };

  return source;
}
