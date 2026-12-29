import { calculateWeightedVACRSScore } from '@/utils/musicClassification';
import { genreFamilySpread } from '@/utils/improvedClassification';
import type { ListeningDataSource } from '@/lib/statsPipeline';
import { EraSnapshot, ErasResponse, GenreStats, TimeRange } from '@/types';

const RANGES: { timeRange: TimeRange; label: string }[] = [
  { timeRange: 'short_term', label: 'This month' },
  { timeRange: 'medium_term', label: 'About 6 months' },
  { timeRange: 'long_term', label: 'All time' },
];

function snapshot(
  timeRange: TimeRange,
  label: string,
  artists: ListeningApi.ArtistObjectFull[],
  tracks: ListeningApi.TrackObjectFull[],
): EraSnapshot {
  const genreMap = new Map<string, GenreStats>();
  for (const artist of artists) {
    for (const genre of artist.genres ?? []) {
      const existing = genreMap.get(genre);
      if (existing) {
        existing.playCount += 1;
        existing.uniqueArtists += 1;
      } else {
        genreMap.set(genre, {
          genre,
          playCount: 1,
          uniqueTracks: 0,
          uniqueArtists: 1,
          totalDuration: 0,
        });
      }
    }
  }

  const genreStats = [...genreMap.values()];
  const vacrs = calculateWeightedVACRSScore(genreStats);
  const popularitySource = tracks.length > 0 ? tracks : null;
  const popularity = popularitySource
    ? Math.round(popularitySource.reduce((sum, track) => sum + (track.popularity || 0), 0) / popularitySource.length)
    : artists.length > 0
      ? Math.round(artists.reduce((sum, artist) => sum + (artist.popularity || 0), 0) / artists.length)
      : 0;

  return {
    timeRange,
    label,
    popularity,
    genreDiversity: genreFamilySpread(artists.map(artist => artist.genres ?? [])),
    valence: vacrs.valence,
    arousal: vacrs.arousal,
    artists: artists.length,
    tracks: tracks.length,
  };
}

export async function computeEras(source: ListeningDataSource): Promise<ErasResponse> {
  const artists: ListeningApi.ArtistObjectFull[][] = [];
  const tracks: ListeningApi.TrackObjectFull[][] = [];
  for (const range of RANGES) {
    artists.push(await source.getTopArtists(range.timeRange, 50));
    tracks.push(await source.getTopTracks(range.timeRange, 50));
  }
  const enriched = await Promise.all(artists.map(list => source.enhanceArtists(list)));
  return {
    eras: RANGES.map((range, index) => snapshot(
      range.timeRange,
      range.label,
      enriched[index],
      tracks[index],
    )),
  };
}
