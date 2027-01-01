import { timeRangeLabel } from '@/lib/timeRanges';
import type { TimeRange } from '@/types';

export function StatsNotReady({
  timeRange,
  onShowAllTime,
}: {
  timeRange: TimeRange;
  onShowAllTime?: () => void;
}) {
  return (
    <div className="rounded-xl border border-amber-500/30 bg-amber-950/40 px-4 py-3 text-sm text-amber-100">
      <p>
        ListenBrainz has not calculated {timeRangeLabel(timeRange).toLowerCase()} yet.
      </p>
      {timeRange !== 'all_time' && onShowAllTime && (
        <button
          type="button"
          onClick={onShowAllTime}
          className="mt-2 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-950 hover:bg-white"
        >
          Show all time
        </button>
      )}
    </div>
  );
}
