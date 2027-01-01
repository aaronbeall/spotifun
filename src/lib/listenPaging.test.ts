import { describe, expect, it } from 'vitest';
import { pageRankedItems, pageRecentListens } from './listenPaging';

function play(id: string, ts: number): ListeningApi.PlayHistoryObject {
  return {
    played_at: new Date(ts * 1000).toISOString(),
    track: { id, name: id },
  } as ListeningApi.PlayHistoryObject;
}

describe('pageRecentListens', () => {
  it('pages with an exclusive cursor and keeps same-second listens', async () => {
    const history = [
      play('a', 50),
      play('b', 40),
      play('c', 40),
      play('d', 30),
      play('e', 20),
    ];
    const calls: Array<number | undefined> = [];
    const plays = await pageRecentListens(async (count, cursor) => {
      calls.push(cursor?.maxTs);
      return history
        .filter(item => cursor?.maxTs == null || Math.floor(Date.parse(item.played_at) / 1000) < cursor.maxTs)
        .slice(0, count);
    }, 2);

    expect(plays.map(item => item.track.id)).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(calls[0]).toBeUndefined();
    expect(calls.length).toBeGreaterThan(1);
  });

  it('stops when a page adds nothing new', async () => {
    const stuck = [play('a', 10), play('b', 10)];
    let calls = 0;
    const plays = await pageRecentListens(async () => {
      calls++;
      return stuck;
    }, 2);
    expect(plays).toHaveLength(2);
    expect(calls).toBeLessThanOrEqual(3);
  });
});

describe('pageRankedItems', () => {
  it('walks offset until a short page', async () => {
    const ranking = Array.from({ length: 5 }, (_, index) => ({ id: `item-${index}` }));
    const offsets: number[] = [];
    const result = await pageRankedItems(async (count, offset) => {
      offsets.push(offset);
      return { items: ranking.slice(offset, offset + count), calculated: true };
    }, 2);
    expect(result.items.map(item => item.id)).toEqual(ranking.map(item => item.id));
    expect(offsets).toEqual([0, 2, 4]);
  });

  it('stops when the ranking is not calculated', async () => {
    const result = await pageRankedItems(async () => ({ items: [], calculated: false }), 2);
    expect(result).toEqual({ items: [], calculated: false });
  });
});
