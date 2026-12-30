import { describe, expect, it } from 'vitest';
import { applyArtworkFallbacks, fallbackImage, isPlaceholderImage } from '@/lib/artwork';
import { fallbackArtistArt, isPlaceholderUrl } from '@/lib/fallbackArt';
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
      expect(isPlaceholderUrl(genre.image), genre.genre).toBe(false);
      expect(genre.imageCredit).toBeTruthy();
    }
    for (const genre of stats.topGenres) {
      expect(isPlaceholderUrl(genre.image), genre.genre).toBe(false);
    }
  });

  it('fills a missing homepage image from a related cover or the new fallback', async () => {
    const stats = applyArtworkFallbacks(await computeStats(createDemoDataSource(NOW), {
      timeRange: 'medium_term',
      limit: 50,
      mode: 'recent',
    }));
    const artist = stats.topArtists[0]!;
    const track = stats.topTracks.find(item => item.artists[0]?.id === artist.id) ?? stats.topTracks[0]!;
    track.album.images = [{
      url: 'https://coverartarchive.org/release/release-1/front-250',
      width: 300,
      height: 300,
    }];
    const filled = applyArtworkFallbacks(applyHomepageArtwork(stats));
    const homepageArtist = filled.topArtists.find(item => item.id === artist.id);
    expect(isPlaceholderImage(homepageArtist?.images[0])).toBe(false);

    const missing = applyArtworkFallbacks(stats);
    missing.topArtists[0]!.images = [fallbackImage(`artist:${missing.topArtists[0]!.id}:${missing.topArtists[0]!.name}`)];
    for (const item of missing.topTracks) {
      if (item.artists.some(entry => entry.id === missing.topArtists[0]!.id)) {
        item.album.images = [fallbackImage(`track:${item.id}:${item.name}`)];
      }
    }
    const fallbackStats = applyArtworkFallbacks(missing);
    expect(fallbackStats.topArtists[0]?.images[0]?.url).toBe(
      fallbackArtistArt(`artist:${fallbackStats.topArtists[0]!.id}:${fallbackStats.topArtists[0]!.name}`),
    );
  });

  it('keeps the demo catalog on generated placeholders for the live example path', async () => {
    const stats = applyArtworkFallbacks(await computeStats(createDemoDataSource(NOW), {
      timeRange: 'medium_term',
      limit: 50,
      mode: 'recent',
    }));
    expect(stats.topArtists[0]?.images[0]?.url).toContain('/placeholders/artist.jpg');
    expect(stats.topTracks[0]?.album.images[0]?.url).toContain('/placeholders/track.jpg');
    expect(stats.genres[0]?.image).toMatch(/^data:image\/svg\+xml/);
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
