import { calculateWeightedVACRSScore } from '@/utils/musicClassification';
import { genreFamilySpread } from '@/utils/improvedClassification';
import type { ListeningActivityResult, ListeningDataSource } from '@/lib/statsPipeline';
import { EraSnapshot, ErasResponse, GenreStats, TimeRange } from '@/types';
import { DEFAULT_LIST_COUNT, ERA_RANGES } from '@/lib/timeRanges';
import { playsPerDayFromActivity } from '@/utils/playsPerDay';

const RANGES = ERA_RANGES;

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
    playsPerDay: null,
  };
}

export async function computeEras(source: ListeningDataSource, now: number = Date.now()): Promise<ErasResponse> {
  const artists: ListeningApi.ArtistObjectFull[][] = [];
  const tracks: ListeningApi.TrackObjectFull[][] = [];
  for (const range of RANGES) {
    artists.push((await source.getTopArtists(range.timeRange, DEFAULT_LIST_COUNT)).items);
    tracks.push((await source.getTopTracks(range.timeRange, DEFAULT_LIST_COUNT)).items);
  }
  const enriched = await Promise.all(artists.map(list => source.enhanceArtists(list)));
  const activity: ListeningActivityResult[] = [];
  for (const range of RANGES) {
    activity.push(await source.getListeningActivity(range.timeRange));
  }
  return {
    eras: RANGES.map((range, index) => {
      const era = snapshot(
        range.timeRange,
        range.label,
        enriched[index],
        tracks[index],
      );
      const listens = activity[index];
      return {
        ...era,
        playsPerDay: listens.calculated
          ? playsPerDayFromActivity(
            listens.buckets,
            range.timeRange,
            now,
            listens.toTs ? listens.toTs * 1000 : undefined,
          )
          : null,
      };
    }),
  };
}
