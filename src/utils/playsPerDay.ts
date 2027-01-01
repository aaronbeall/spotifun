import type { TimeRange } from '@/types';

export interface ListeningActivityBucket {
  fromTs: number;
  toTs: number;
  listenCount: number;
}

/** Average plays per day across the loaded listen timestamps. */
export function playsPerDay(plays: { played_at: string }[]): number {
  if (plays.length === 0) return 0;
  const times = plays
    .map(play => Date.parse(play.played_at))
    .filter(time => Number.isFinite(time));
  if (times.length === 0) return plays.length;
  const spanDays = (Math.max(...times) - Math.min(...times)) / 86_400_000;
  return Math.round(plays.length / Math.max(spanDays, 1));
}

const DAY_MS = 86_400_000;

function utcDayStart(year: number, month: number, day: number): number {
  return Date.UTC(year, month, day);
}

/** Calendar window for a ListenBrainz range, in UTC. All time starts at the first listen. */
export function calendarRangeBounds(
  range: TimeRange,
  nowMs: number,
  buckets: ListeningActivityBucket[] = [],
): { startMs: number; endMs: number } | null {
  const now = new Date(nowMs);
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const date = now.getUTCDate();
  const weekday = now.getUTCDay();
  const mondayOffset = weekday === 0 ? 6 : weekday - 1;
  const thisMonday = utcDayStart(year, month, date - mondayOffset);

  if (range === 'this_week') return { startMs: thisMonday, endMs: nowMs };
  if (range === 'week') return { startMs: thisMonday - 7 * DAY_MS, endMs: thisMonday };
  if (range === 'this_month') return { startMs: utcDayStart(year, month, 1), endMs: nowMs };
  if (range === 'month') return { startMs: utcDayStart(year, month - 1, 1), endMs: utcDayStart(year, month, 1) };
  if (range === 'this_year') return { startMs: utcDayStart(year, 0, 1), endMs: nowMs };
  if (range === 'year') return { startMs: utcDayStart(year - 1, 0, 1), endMs: utcDayStart(year, 0, 1) };

  const firstListen = buckets
    .filter(bucket => bucket.listenCount > 0)
    .reduce<number | null>((earliest, bucket) => {
      const start = bucket.fromTs * 1000;
      return earliest == null || start < earliest ? start : earliest;
    }, null);
  if (firstListen == null) return null;
  return { startMs: firstListen, endMs: nowMs };
}

/**
 * Plays per day from ListenBrainz listening-activity buckets.
 * Buckets from the previous period are ignored, because that endpoint returns both.
 */
export function playsPerDayFromActivity(
  buckets: ListeningActivityBucket[],
  range: TimeRange,
  nowMs: number = Date.now(),
  coveredUntilMs?: number,
): number | null {
  const bounds = calendarRangeBounds(range, nowMs, buckets);
  if (!bounds) return null;
  const endMs = coveredUntilMs && coveredUntilMs > bounds.startMs
    ? Math.min(bounds.endMs, coveredUntilMs)
    : bounds.endMs;
  const inRange = buckets.filter(bucket => {
    const start = bucket.fromTs * 1000;
    return start >= bounds.startMs && start < endMs;
  });
  if (inRange.length === 0) return null;
  const total = inRange.reduce((sum, bucket) => sum + bucket.listenCount, 0);
  const spanDays = Math.max((endMs - bounds.startMs) / DAY_MS, 1);
  return Math.round(total / spanDays);
}
