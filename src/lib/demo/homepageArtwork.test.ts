import { describe, expect, it } from 'vitest';
import { applyArtworkFallbacks, isPlaceholderImage } from '@/lib/artwork';
import { createDemoDataSource } from '@/lib/demo/demoData';
import { applyHomepageArtwork } from '@/lib/demo/homepageArtwork';
import { HOMEPAGE_ALBUM_ART, HOMEPAGE_ARTIST_ART, HOMEPAGE_GENRE_ART } from '@/lib/demo/homepageArtworkData';
import { computeStats } from '@/lib/statsPipeline';

const NOW = Date.parse('2026-11-02T12:00:00Z');

async function homepageStats() {
  const stats = applyArtworkFallbacks(await computeStats(createDemoDataSource(NOW), {
    timeRange: 'medium_term',
    limit: 50,
    mode: 'recent',
  }));
  return applyHomepageArtwork(stats);
}

describe('homepage artwork', () => {
  it('hardcodes a real image for every homepage artist, album, and genre placeholder', async () => {
    const stats = await homepageStats();

    for (const artist of stats.topArtists) {
      expect(isPlaceholderImage(artist.images[0]), artist.name).toBe(false);
      expect(artist.images[0]?.credit).toBeTruthy();
    }
    for (const item of stats.artists) {
      expect(isPlaceholderImage(item.artist.images[0]), item.artist.name).toBe(false);
    }
    for (const track of stats.topTracks) {
      expect(isPlaceholderImage(track.album.images[0]), `${track.artists[0]?.name} ${track.album.name}`).toBe(false);
      expect(track.album.images[0]?.credit).toBeTruthy();
    }
    for (const item of stats.tracks) {
      expect(isPlaceholderImage(item.track.album.images[0]), item.track.album.name).toBe(false);
    }
    for (const item of stats.recentlyPlayed) {
      expect(isPlaceholderImage(item.track.album.images[0]), item.track.album.name).toBe(false);
    }
    for (const genre of stats.genres) {
      expect(genre.image?.startsWith('data:image/svg'), genre.genre).toBe(false);
      expect(genre.imageCredit).toBeTruthy();
    }
    for (const genre of stats.topGenres) {
      expect(genre.image?.startsWith('data:image/svg'), genre.genre).toBe(false);
    }
  });

  it('keeps the demo catalog on generated placeholders for the live example path', async () => {
    const stats = applyArtworkFallbacks(await computeStats(createDemoDataSource(NOW), {
      timeRange: 'medium_term',
      limit: 50,
      mode: 'recent',
    }));
    expect(stats.topArtists[0]?.images[0]?.url).toMatch(/^data:image\/svg/);
    expect(stats.topTracks[0]?.album.images[0]?.url).toMatch(/^data:image\/svg/);
    expect(stats.genres[0]?.image).toMatch(/^data:image\/svg/);
  });

  it('only stores Cover Art Archive or Wikimedia Commons URLs', () => {
    const images = [
      ...Object.values(HOMEPAGE_ARTIST_ART),
      ...Object.values(HOMEPAGE_ALBUM_ART),
      ...Object.values(HOMEPAGE_GENRE_ART),
    ];
    expect(images.length).toBeGreaterThan(100);
    for (const image of images) {
      expect(image.url.startsWith('https://coverartarchive.org/') || image.url.includes('wikimedia.org')).toBe(true);
      expect(image.credit).toBeTruthy();
    }
  });
});
