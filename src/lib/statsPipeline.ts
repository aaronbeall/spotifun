import {
  calculateTrackStats, calculateArtistStats, calculateGenreStats, calculateTopGenres,
  calculateTopTracksStats, calculateTopArtistsStats, countRecentPlays
} from '@/lib/listeningStats';
import type { PipelineArtist, PlaylistCollection } from '@/lib/listeningStats';
import { Stats, TimeRange, DataMode, ArtistGenreDebugInfo, GenreTagDebugInfo, TopArtistItem, TopTrackItem, PlaylistAnalysis } from '@/types';
import { genreFamilySpread } from '@/utils/improvedClassification';

/**
 * Where the stats pipeline gets its raw listening data. The live implementation
 * reads ListenBrainz; demo mode serves a made-up dataset with the same shapes.
 */
export interface ListeningDataSource {
  getRecentlyPlayed(limit: number): Promise<ListeningApi.PlayHistoryObject[]>;
  getTopTracks(timeRange: TimeRange, limit: number): Promise<ListeningApi.TrackObjectFull[]>;
  getTopArtists(timeRange: TimeRange, limit: number): Promise<ListeningApi.ArtistObjectFull[]>;
  fetchArtistsByIds(artistIds: string[]): Promise<Record<string, ListeningApi.ArtistObjectFull>>;
  /** Fills in artist details such as genre tags. */
  enhanceArtists(artists: PipelineArtist[]): Promise<PipelineArtist[]>;
}

export interface ComputeStatsOptions {
  timeRange: TimeRange;
  limit: number;
  mode: DataMode;
  /** Attach the genre debug data used by the dev-only debug panel */
  includeDebug?: boolean;
  /** Required when `mode` is `playlist`. Absent collections are analyzed as empty. */
  playlist?: PlaylistCollection | null;
}

/** Turns raw listening data into the `Stats` object the dashboard renders. */
export async function computeStats(source: ListeningDataSource, options: ComputeStatsOptions): Promise<Stats> {
  const { timeRange, limit, mode } = options;

  const [recentlyPlayed, topTracksRaw, topArtistsRaw] = await Promise.all([
    source.getRecentlyPlayed(limit),
    source.getTopTracks(timeRange, 50),
    source.getTopArtists(timeRange, 50)
  ]);

  const enhance = async (artists: ListeningApi.ArtistObjectFull[]) => source.enhanceArtists(artists);
  const fetchEnhancedArtistsById = async (artistIds: string[]) => {
    const raw = await source.fetchArtistsByIds(artistIds);
    const enhanced = await enhance(Object.values(raw));
    return Object.fromEntries(enhanced.map(artist => [artist.id, artist]));
  };

  const enhancedTopArtists = await enhance(topArtistsRaw);

  const recentPlays = countRecentPlays(recentlyPlayed);
  const topArtists: TopArtistItem[] = enhancedTopArtists.map(artist => ({
    ...artist,
    recentPlays: recentPlays.artists.get(artist.id) ?? 0
  }));
  const topTracks: TopTrackItem[] = topTracksRaw.map(track => {
    const plays = recentPlays.tracks.get(track.id);
    return {
      ...track,
      recentPlays: plays?.count ?? 0,
      ...(plays ? { lastPlayed: plays.lastPlayed } : {})
    };
  });

  const topGenres = calculateTopGenres(topArtists);

  let trackStats, artistStats, genreStats, totalPlays, totalDuration, averagePopularity;
  let playlistAnalysis: PlaylistAnalysis | undefined;

  switch (mode) {
    case 'topTracks': {
      const artistIds = Array.from(new Set(
        topTracks.flatMap(track => track.artists.map(artist => artist.id))
      ));
      const topTracksArtistsById = await fetchEnhancedArtistsById(artistIds);

      const statsResult = calculateTopTracksStats(topTracks, topTracksArtistsById);
      trackStats = statsResult.trackStats;
      artistStats = statsResult.artistStats;
      genreStats = statsResult.genreStats;
      totalPlays = statsResult.totalWeight;
      totalDuration = statsResult.totalDuration;

      const totalPopularityTracks = topTracks.reduce((sum, track) => sum + (track.popularity || 0), 0);
      averagePopularity = topTracks.length > 0 ? Math.round(totalPopularityTracks / topTracks.length) : 0;
      break;
    }
    case 'topArtists': {
      const statsResult = calculateTopArtistsStats(topArtists, topTracks);
      trackStats = statsResult.trackStats;
      artistStats = statsResult.artistStats;
      genreStats = statsResult.genreStats;
      totalPlays = statsResult.totalWeight;
      totalDuration = statsResult.totalDuration;

      const totalPopularityArtists = trackStats.reduce((sum, track) => sum + (track.track.popularity || 0), 0);
      averagePopularity = trackStats.length > 0 ? Math.round(totalPopularityArtists / trackStats.length) : 0;
      break;
    }
    case 'playlist': {
      const collection = options.playlist ?? { id: 'liked', name: 'Liked Songs', total: 0, tracks: [] };
      const artistIds = Array.from(new Set(
        collection.tracks.flatMap(item => item.track.artists.map(artist => artist.id).filter(Boolean))
      ));
      const playlistArtistsById = await fetchEnhancedArtistsById(artistIds);
      const addedAtById = new Map(collection.tracks.map(item => [item.track.id, item.addedAt]));
      const statsResult = calculateTopTracksStats(
        collection.tracks.map(item => item.track),
        playlistArtistsById
      );
      trackStats = statsResult.trackStats.map(stat => {
        const addedAt = addedAtById.get(stat.track.id);
        return addedAt ? { ...stat, firstPlayed: addedAt, lastPlayed: addedAt } : stat;
      });
      artistStats = statsResult.artistStats;
      genreStats = statsResult.genreStats;
      totalPlays = statsResult.totalWeight;
      totalDuration = statsResult.totalDuration;
      const totalPopularity = collection.tracks.reduce((sum, item) => sum + (item.track.popularity || 0), 0);
      averagePopularity = collection.tracks.length > 0 ? Math.round(totalPopularity / collection.tracks.length) : 0;
      playlistAnalysis = {
        id: collection.id,
        name: collection.name,
        ...(collection.image ? { image: collection.image } : {}),
        total: collection.total,
        analyzed: trackStats.length,
      };
      break;
    }
    case 'recent':
    default: {
      const artistIds = Array.from(new Set(
        recentlyPlayed.flatMap(item => item.track.artists.map(artist => artist.id))
      ));
      const recentlyPlayedArtistsById = await fetchEnhancedArtistsById(artistIds);

      trackStats = calculateTrackStats(recentlyPlayed, recentlyPlayedArtistsById);
      artistStats = calculateArtistStats(recentlyPlayed, recentlyPlayedArtistsById);
      genreStats = calculateGenreStats(recentlyPlayed, recentlyPlayedArtistsById);
      totalPlays = recentlyPlayed.length;
      totalDuration = recentlyPlayed.reduce((sum, item) => sum + item.track.duration_ms, 0);

      const totalPopularityRecent = recentlyPlayed.reduce((sum, item) => sum + (item.track.popularity || 0), 0);
      averagePopularity = totalPlays > 0 ? Math.round(totalPopularityRecent / totalPlays) : 0;
      break;
    }
  }

  const stats: Stats = {
    overview: {
      totalPlays,
      uniqueArtists: artistStats.length,
      uniqueTracks: trackStats.length,
      uniqueGenres: genreStats.length,
      totalDuration,
      averageSessionLength: totalDuration / Math.max(totalPlays, 1) / 60000,
      genreDiversity: genreFamilySpread(artistStats.map(artist => artist.genres)),
      artistDiversity: artistStats.length / Math.max(totalPlays, 1),
      averagePopularity,
      genreCoverage: 0
    },
    recentlyPlayed,
    tracks: trackStats,
    artists: artistStats,
    genres: genreStats,
    topTracks,
    topArtists,
    topGenres,
    timeRange,
    mode,
    ...(playlistAnalysis ? { playlist: playlistAnalysis } : {}),
  };

  const { calculateWeightedVACRSScoreWithCoverage } = await import('@/utils/musicClassification');
  const coverageResult = calculateWeightedVACRSScoreWithCoverage(genreStats);
  stats.overview.genreCoverage = coverageResult.coverage;

  const { unmatchedGenreNames } = await import('@/utils/improvedClassification');
  stats.unmatchedGenres = unmatchedGenreNames(genreStats.map(genre => genre.genre));

  if (options.includeDebug) {
    const { classifyGenresWithDetails } = await import('@/utils/musicClassification');
    const { explainGenreMatch } = await import('@/utils/improvedClassification');
    const { isJunkTag } = await import('@/utils/junkTags');

    const debugData: ArtistGenreDebugInfo[] = artistStats.map(({ artist }) => {
      const { genres = [], _sourceGenres } = artist as PipelineArtist;
      const sourceGenres = _sourceGenres ?? genres;
      const classifications = classifyGenresWithDetails(genres);

      const tags: GenreTagDebugInfo[] = sourceGenres.map(tag => {
        const explanation = explainGenreMatch(tag);
        return {
          tag,
          source: 'musicbrainz',
          ...explanation,
          filteredAsJunk: isJunkTag(tag),
          usedInScoring: explanation.scoresFrom !== null
        };
      });

      return {
        artistName: artist.name,
        tags,
        vacrsScores: classifications.scores,
        coverage: classifications.coverage
      };
    });
    stats.debugGenreData = debugData;
  }

  return stats;
}

/** Drops server-only fields (e.g. `_sourceGenres`) from the response */
export const stripInternalFields = (key: string, value: unknown) => key.startsWith('_') ? undefined : value;

/** Reads and clamps the stats query params shared by the live and demo endpoints. */
export function parseStatsParams(searchParams: URLSearchParams) {
  const timeRange = (searchParams.get('timeRange') as TimeRange) || 'medium_term';
  const limit = Math.min(50, Math.max(5, parseInt(searchParams.get('limit') || '50', 10)));
  const mode = (searchParams.get('mode') as DataMode) || 'recent';
  return { timeRange, limit, mode };
}
