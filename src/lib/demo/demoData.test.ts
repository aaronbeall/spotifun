import { describe, expect, it } from 'vitest';
import { createDemoDataSource, DEMO_USER, getDemoLovedCollection, getDemoNowPlaying } from './demoData';
import { computeStats } from '@/lib/statsPipeline';
import type { DataMode, TimeRange } from '@/types';

const NOW = Date.parse('2026-11-02T12:00:00Z');

describe('demo data', () => {
  it('is deterministic for a fixed clock', async () => {
    const a = await createDemoDataSource(NOW).getRecentlyPlayed(25);
    const b = await createDemoDataSource(NOW).getRecentlyPlayed(25);
    expect(a).toEqual(b);
  });

  it('returns recent plays newest first, within the requested limit', async () => {
    const plays = await createDemoDataSource(NOW).getRecentlyPlayed(20);
    expect(plays).toHaveLength(20);
    const times = plays.map(p => Date.parse(p.played_at));
    expect([...times].sort((x, y) => y - x)).toEqual(times);
    expect(times[0]).toBeLessThanOrEqual(NOW);
  });

  it('loads the full example history when recent plays ask for all time', async () => {
    const source = createDemoDataSource(NOW);
    const stats = await computeStats(source, { timeRange: 'this_month', limit: 'all', count: 50, mode: 'recent' });
    expect(stats.recentlyPlayed).toHaveLength(120);
    expect(stats.hasOlderPlays).toBe(false);
  });

  it('pages the full demo ranking when the list count is all', async () => {
    const source = createDemoDataSource(NOW);
    const capped = await source.getTopTracks('all_time', 50);
    const full = await computeStats(source, { timeRange: 'all_time', limit: 25, count: 'all', mode: 'topTracks' });
    expect(capped.items).toHaveLength(50);
    expect(full.topTracks.length).toBeGreaterThan(50);
  });

  it('pages older and newer recent plays with exclusive timestamps', async () => {
    const source = createDemoDataSource(NOW);
    const first = await source.getRecentlyPlayed(25);
    const oldest = Math.floor(Date.parse(first[first.length - 1]!.played_at) / 1000);
    const older = await source.getRecentlyPlayed(25, { maxTs: oldest });
    expect(older).toHaveLength(25);
    expect(Date.parse(older[0]!.played_at)).toBeLessThan(Date.parse(first[first.length - 1]!.played_at));
    const newestOlder = Math.floor(Date.parse(older[0]!.played_at) / 1000);
    const newer = await source.getRecentlyPlayed(25, { minTs: newestOlder });
    expect(newer[0]?.played_at).toBe(first[0]?.played_at);
  });

  it('ranks top artists differently per time range', async () => {
    const source = createDemoDataSource(NOW);
    const short = (await source.getTopArtists('this_week', 10)).items.map(a => a.id);
    const long = (await source.getTopArtists('all_time', 10)).items.map(a => a.id);
    expect(short).not.toEqual(long);
  });

  it.each<[TimeRange, DataMode]>([
    ['this_week', 'recent'],
    ['this_month', 'topTracks'],
    ['all_time', 'topArtists'],
  ])('produces a full dashboard dataset (%s, %s)', async (timeRange, mode) => {
    const stats = await computeStats(createDemoDataSource(NOW), { timeRange, limit: 25, count: 50, mode });
    expect(stats.mode).toBe(mode);
    expect(stats.tracks.length).toBeGreaterThan(5);
    expect(stats.artists.length).toBeGreaterThan(5);
    expect(stats.genres.length).toBeGreaterThan(5);
    expect(stats.topArtists.length).toBeGreaterThan(20);
    expect(stats.topTracks).toHaveLength(50);
    expect(stats.topGenres.length).toBeGreaterThan(10);
    expect(stats.overview.genreCoverage).toBeGreaterThan(0.5);
    expect(stats.topTracks.some(t => t.recentPlays > 0)).toBe(true);
  });

  it('serves Loved Tracks from the example catalog', async () => {
    const playlist = getDemoLovedCollection(NOW);
    expect(playlist.name).toBe('Loved Tracks');
    expect(playlist.tracks.length).toBeGreaterThan(10);
    const stats = await computeStats(createDemoDataSource(NOW), {
      timeRange: 'this_month',
      limit: 25,
      count: 50,
      mode: 'playlist',
      playlist,
    });
    expect(stats.mode).toBe('playlist');
    expect(stats.playlist?.name).toBe('Loved Tracks');
    expect(stats.tracks.length).toBe(playlist.tracks.length);
    expect(stats.recentlyPlayed).toHaveLength(25);
  });

  it('reports plays per day for the over-time ranges', async () => {
    const { computeEras } = await import('@/lib/eras');
    const eras = await computeEras(createDemoDataSource(NOW), NOW);
    expect(eras.eras.map(era => era.timeRange)).toEqual(['this_month', 'this_year', 'all_time']);
    for (const era of eras.eras) {
      expect(era.playsPerDay).toBeGreaterThan(0);
    }
  });

  it('has a profile and a now-playing track', () => {
    expect(DEMO_USER.display_name).toBeTruthy();
    expect(getDemoNowPlaying().track?.name).toBeTruthy();
  });

  it('uses generated art and MusicBrainz links', async () => {
    const source = createDemoDataSource(NOW);
    const artists = (await source.getTopArtists('all_time', 50)).items;
    const beachHouse = artists.find(a => a.name === 'Beach House')!;
    expect(beachHouse.images[0].url).toContain('/placeholders/artist.jpg');
    expect(beachHouse.external_urls.spotify).toBe('https://musicbrainz.org/search?query=Beach%20House&type=artist');

    const tracks = (await source.getTopTracks('all_time', 50)).items;
    const spaceSong = tracks.find(t => t.name === 'Space Song')!;
    expect(spaceSong.album.images[0].url).toContain('/placeholders/track.jpg');
    expect(spaceSong.external_urls.spotify).toContain('musicbrainz.org/search');
  });
});
