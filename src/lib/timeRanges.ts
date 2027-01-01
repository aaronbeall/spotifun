import type { TimeRange } from '@/types';

export const TIME_RANGE_OPTIONS: { value: TimeRange; label: string }[] = [
  { value: 'all_time', label: 'All time' },
  { value: 'this_week', label: 'This week' },
  { value: 'week', label: 'Last week' },
  { value: 'this_month', label: 'This month' },
  { value: 'month', label: 'Last month' },
  { value: 'this_year', label: 'This year' },
  { value: 'year', label: 'Last year' },
];

export const DEFAULT_TIME_RANGE: TimeRange = 'this_month';
export const DEFAULT_PLAY_LIMIT = 25;
export const DEFAULT_LIST_COUNT = 50;
export const MAX_LISTENBRAINZ_COUNT = 1000;
export const PLAY_LIMIT_OPTIONS = [25, 50, 100, 500, 1000] as const;
export type PlayWindow = typeof PLAY_LIMIT_OPTIONS[number] | 'all';

export function playWindowLabel(window: PlayWindow): string {
  return window === 'all' ? 'All Time' : String(window);
}

export function isPlayWindow(value: string | null | undefined): value is `${PlayWindow}` {
  return value === 'all' || PLAY_LIMIT_OPTIONS.some(option => String(option) === value);
}

/** Recent-play request size. All Time paints the first ListenBrainz page, then asks for the rest. */
export function playWindowRequestLimit(window: PlayWindow, phase: 'first' | 'rest' = 'first'): number | 'all' {
  if (window !== 'all') return window;
  return phase === 'first' ? MAX_LISTENBRAINZ_COUNT : 'all';
}

export function listCountForRange(range: TimeRange, phase: 'first' | 'rest' = 'rest'): number | 'all' {
  if (range !== 'all_time') return DEFAULT_LIST_COUNT;
  return phase === 'first' ? DEFAULT_LIST_COUNT : 'all';
}
export const ERA_RANGES: { timeRange: TimeRange; label: string }[] = [
  { timeRange: 'this_month', label: 'This month' },
  { timeRange: 'this_year', label: 'This year' },
  { timeRange: 'all_time', label: 'All time' },
];

const RANGE_SET = new Set<string>(TIME_RANGE_OPTIONS.map(option => option.value));

export function isTimeRange(value: string | null | undefined): value is TimeRange {
  return Boolean(value && RANGE_SET.has(value));
}

export function timeRangeLabel(range: TimeRange): string {
  return TIME_RANGE_OPTIONS.find(option => option.value === range)?.label ?? range;
}

export function timeRangePhrase(range: TimeRange): string {
  return timeRangeLabel(range).toLowerCase();
}

export function clampListenBrainzCount(value: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(MAX_LISTENBRAINZ_COUNT, Math.max(1, Math.trunc(value)));
}
