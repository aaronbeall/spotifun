import { describe, expect, it } from 'vitest';
import { calendarRangeBounds, playsPerDay, playsPerDayFromActivity } from './playsPerDay';

const NOW = Date.parse('2026-12-31T12:00:00Z');

describe('playsPerDay', () => {
  it('averages loaded listens across their timestamp span', () => {
    expect(playsPerDay([
      { played_at: '2026-12-30T12:00:00Z' },
      { played_at: '2026-12-31T12:00:00Z' },
    ])).toBe(2);
  });
});

describe('playsPerDayFromActivity', () => {
  it('ignores the previous period that listening-activity also returns', () => {
    const bounds = calendarRangeBounds('this_month', NOW)!;
    const rate = playsPerDayFromActivity([
      { fromTs: Date.parse('2026-11-15T00:00:00Z') / 1000, toTs: Date.parse('2026-11-15T23:59:59Z') / 1000, listenCount: 400 },
      { fromTs: bounds.startMs / 1000, toTs: bounds.startMs / 1000 + 86399, listenCount: 31 },
      { fromTs: Date.parse('2026-12-31T00:00:00Z') / 1000, toTs: Date.parse('2026-12-31T23:59:59Z') / 1000, listenCount: 31 },
    ], 'this_month', NOW);
    expect(rate).toBe(2);
  });

  it('uses the first listen as the start of all time', () => {
    const rate = playsPerDayFromActivity([
      { fromTs: Date.parse('2026-12-30T00:00:00Z') / 1000, toTs: Date.parse('2026-12-30T23:59:59Z') / 1000, listenCount: 0 },
      { fromTs: Date.parse('2026-12-31T00:00:00Z') / 1000, toTs: Date.parse('2026-12-31T23:59:59Z') / 1000, listenCount: 10 },
    ], 'all_time', NOW);
    expect(rate).toBe(10);
  });
});
