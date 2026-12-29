import { NextRequest, NextResponse } from 'next/server';
import { createListenBrainzSource } from '@/lib/listenbrainz';
import { requireSession, UnauthenticatedError } from '@/lib/session';
import { calculateWeightedVACRSScore } from '@/utils/musicClassification';
import { genreFamilySpread } from '@/utils/improvedClassification';
import { EraSnapshot, ErasResponse, GenreStats, TimeRange } from '@/types';

const RANGES: { timeRange: TimeRange; label: string }[] = [
  { timeRange: 'short_term', label: 'This month' },
  { timeRange: 'medium_term', label: 'About 6 months' },
  { timeRange: 'long_term', label: 'All time' },
];

function snapshot(
  timeRange: TimeRange,
  label: string,
  artists: SpotifyApi.ArtistObjectFull[],
  tracks: SpotifyApi.TrackObjectFull[],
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

export async function GET(request: NextRequest): Promise<NextResponse<ErasResponse | { error: string }>> {
  try {
    const session = requireSession(request);
    const source = createListenBrainzSource(session.username);
    const artists: SpotifyApi.ArtistObjectFull[][] = [];
    const tracks: SpotifyApi.TrackObjectFull[][] = [];
    for (const range of RANGES) {
      artists.push(await source.getTopArtists(range.timeRange, 50));
      tracks.push(await source.getTopTracks(range.timeRange, 50));
    }
    const enriched = await Promise.all(artists.map(list => source.enhanceArtists(list)));
    return NextResponse.json({
      eras: RANGES.map((range, index) => snapshot(
        range.timeRange,
        range.label,
        enriched[index].artists,
        tracks[index],
      )),
    });
  } catch (error) {
    if (error instanceof UnauthenticatedError) {
      return NextResponse.json({ error: 'No access token' }, { status: 401 });
    }
    console.error('Error fetching time ranges:', error);
    return NextResponse.json({ error: 'Failed to fetch time ranges' }, { status: 500 });
  }
}
