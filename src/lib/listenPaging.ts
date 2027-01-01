import type { ListenCursor, ListeningDataSource, RankedList } from '@/lib/statsPipeline';
import type { TimeRange } from '@/types';

/** ListenBrainz returns at most this many listens or ranked items in one request. */
export const LISTENBRAINZ_PAGE_SIZE = 1000;

/** Stop a runaway pager if the API keeps returning full pages. */
const MAX_LISTEN_PAGES = 500;
const MAX_RANKING_PAGES = 5;

export function listenTimestamp(play: { played_at: string }): number | null {
  const ms = Date.parse(play.played_at);
  if (!Number.isFinite(ms)) return null;
  return Math.floor(ms / 1000);
}

function listenKey(play: ListeningApi.PlayHistoryObject): string {
  return `${play.played_at}|${play.track.id}`;
}

/**
 * Walk recent listens backward with exclusive max_ts.
 * The next cursor is one second after the oldest timestamp on the page, so
 * other listens from that same second are requested again and then deduped.
 * Paging stops on a short page, an empty page, or a page that adds nothing new.
 */
export async function pageRecentListens(
  fetchPage: (count: number, cursor?: ListenCursor) => Promise<ListeningApi.PlayHistoryObject[]>,
  pageSize: number = LISTENBRAINZ_PAGE_SIZE,
): Promise<ListeningApi.PlayHistoryObject[]> {
  const plays: ListeningApi.PlayHistoryObject[] = [];
  const seen = new Set<string>();
  let maxTs: number | undefined;

  for (let page = 0; page < MAX_LISTEN_PAGES; page++) {
    const batch = await fetchPage(pageSize, maxTs ? { maxTs } : undefined);
    if (batch.length === 0) break;

    let added = 0;
    let oldest: number | null = null;
    for (const play of batch) {
      const ts = listenTimestamp(play);
      if (ts != null && (oldest == null || ts < oldest)) oldest = ts;
      const key = listenKey(play);
      if (seen.has(key)) continue;
      seen.add(key);
      plays.push(play);
      added++;
    }

    if (oldest == null || batch.length < pageSize) break;
    if (added === 0) {
      // The inclusive retry of this second added nothing. Step strictly older.
      if (maxTs === oldest + 1) {
        maxTs = oldest;
        continue;
      }
      break;
    }
    const nextMaxTs = oldest + 1;
    maxTs = nextMaxTs;
  }

  return plays;
}

/**
 * Walk a ranked stats list with count and offset.
 * Stops on a short page, an empty page, a page that adds nothing new, or the stored ranking end.
 */
export async function pageRankedItems<T extends { id: string }>(
  fetchPage: (count: number, offset: number) => Promise<RankedList<T>>,
  pageSize: number = LISTENBRAINZ_PAGE_SIZE,
): Promise<RankedList<T>> {
  const items: T[] = [];
  const seen = new Set<string>();

  for (let page = 0; page < MAX_RANKING_PAGES; page++) {
    const result = await fetchPage(pageSize, page * pageSize);
    if (!result.calculated) return { items: [], calculated: false };
    if (result.items.length === 0) break;

    let added = 0;
    for (const item of result.items) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      items.push(item);
      added++;
    }

    if (result.items.length < pageSize || added === 0) break;
  }

  return { items, calculated: true };
}

export async function loadRecentListens(
  source: ListeningDataSource,
  limit: number | 'all',
  cursor?: ListenCursor,
): Promise<ListeningApi.PlayHistoryObject[]> {
  if (limit !== 'all') return source.getRecentlyPlayed(limit, cursor);
  return pageRecentListens((count, nextCursor) => source.getRecentlyPlayed(count, nextCursor));
}

export async function loadRankedTracks(
  source: ListeningDataSource,
  timeRange: TimeRange,
  count: number | 'all',
): Promise<RankedList<ListeningApi.TrackObjectFull>> {
  if (count !== 'all') return source.getTopTracks(timeRange, count);
  return pageRankedItems((pageSize, offset) => source.getTopTracks(timeRange, pageSize, offset));
}

export async function loadRankedArtists(
  source: ListeningDataSource,
  timeRange: TimeRange,
  count: number | 'all',
): Promise<RankedList<ListeningApi.ArtistObjectFull>> {
  if (count !== 'all') return source.getTopArtists(timeRange, count);
  return pageRankedItems((pageSize, offset) => source.getTopArtists(timeRange, pageSize, offset));
}
