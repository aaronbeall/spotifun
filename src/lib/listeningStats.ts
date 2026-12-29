import { TrackStats, ArtistStats, GenreStats } from '@/types';

export interface CollectionTrack {
  track: ListeningApi.TrackObjectFull;
  addedAt: string;
}

export interface PlaylistCollection {
  id: string;
  name: string;
  image?: string;
  total: number;
  tracks: CollectionTrack[];
}

/** Server-only genre snapshot used by the dev debug panel. Stripped from API responses. */
export type PipelineArtist = ListeningApi.ArtistObjectFull & {
  _sourceGenres?: string[];
};

function getGenres(artist: ListeningApi.ArtistObjectFull | ListeningApi.ArtistObjectSimplified): string[] {
  return 'genres' in artist ? artist.genres || [] : [];
}

export const calculateTrackStats = (
  playHistory: ListeningApi.PlayHistoryObject[],
  artistDetails: Record<string, ListeningApi.ArtistObjectFull> = {}
): TrackStats[] => {
  const trackMap = new Map<string, TrackStats>();

  playHistory.forEach(item => {
    const trackId = item.track.id;
    const playedAt = new Date(item.played_at);
    const artists = item.track.artists.map(artist => artistDetails[artist.id] || artist);

    if (trackMap.has(trackId)) {
      const stats = trackMap.get(trackId)!;
      stats.playCount++;
      stats.totalDuration += item.track.duration_ms;

      if (playedAt < new Date(stats.firstPlayed)) {
        stats.firstPlayed = item.played_at;
      }
      if (playedAt > new Date(stats.lastPlayed)) {
        stats.lastPlayed = item.played_at;
      }
    } else {
      trackMap.set(trackId, {
        track: item.track,
        artists,
        playCount: 1,
        firstPlayed: item.played_at,
        lastPlayed: item.played_at,
        totalDuration: item.track.duration_ms
      });
    }
  });

  return Array.from(trackMap.values())
    .map(stats => ({
      ...stats,
      artists: stats.artists || stats.track.artists.map(artist => artistDetails[artist.id] || artist)
    }))
    .sort((a, b) => b.playCount - a.playCount);
};

export const calculateArtistStats = (
  playHistory: ListeningApi.PlayHistoryObject[],
  artistDetails: Record<string, ListeningApi.ArtistObjectFull> = {}
): ArtistStats[] => {
  const artistMap = new Map<string, ArtistStats & { trackIds: Set<string> }>();

  playHistory.forEach(item => {
    item.track.artists.forEach(artist => {
      const artistId = artist.id;
      const fullArtist = artistDetails[artistId] || artist;

      if (artistMap.has(artistId)) {
        const stats = artistMap.get(artistId)!;
        stats.playCount++;
        stats.totalDuration += item.track.duration_ms;
        stats.trackIds.add(item.track.id);
        stats.uniqueTracks = stats.trackIds.size;
      } else {
        artistMap.set(artistId, {
          artist: fullArtist,
          playCount: 1,
          uniqueTracks: 1,
          totalDuration: item.track.duration_ms,
          genres: fullArtist.genres || [],
          trackIds: new Set([item.track.id])
        });
      }
    });
  });

  return Array.from(artistMap.values())
    .map(stats => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { trackIds: _, ...artistStats } = stats;
      return artistStats;
    })
    .sort((a, b) => b.playCount - a.playCount);
};

export const calculateGenreStats = (
  playHistory: ListeningApi.PlayHistoryObject[],
  artistDetails: Record<string, ListeningApi.ArtistObjectFull> = {}
): GenreStats[] => {
  const genreMap = new Map<string, GenreStats & { trackIds: Set<string>; artistIds: Set<string> }>();

  playHistory.forEach(item => {
    const trackId = item.track.id;

    item.track.artists.forEach(artist => {
      const artistId = artist.id;
      const fullArtist = artistDetails[artistId] || artist;
      const artistGenres = getGenres(fullArtist);

      artistGenres.forEach(genre => {
        if (genreMap.has(genre)) {
          const stats = genreMap.get(genre)!;
          stats.playCount++;
          stats.totalDuration += item.track.duration_ms;
          stats.trackIds.add(trackId);
          stats.artistIds.add(artistId);
          stats.uniqueTracks = stats.trackIds.size;
          stats.uniqueArtists = stats.artistIds.size;
        } else {
          genreMap.set(genre, {
            genre,
            playCount: 1,
            uniqueTracks: 1,
            uniqueArtists: 1,
            totalDuration: item.track.duration_ms,
            trackIds: new Set([trackId]),
            artistIds: new Set([artistId])
          });
        }
      });
    });
  });

  return Array.from(genreMap.values())
    .map(stats => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { trackIds: _, artistIds: __, ...genreStats } = stats;
      return genreStats;
    })
    .sort((a, b) => b.playCount - a.playCount);
};

export const calculateTopGenres = (artists: ListeningApi.ArtistObjectFull[]): Array<{genre: string; count: number}> => {
  const genreCount = new Map<string, number>();

  artists.forEach(artist => {
    artist.genres?.forEach(genre => {
      genreCount.set(genre, (genreCount.get(genre) || 0) + 1);
    });
  });

  return Array.from(genreCount.entries())
    .map(([genre, count]) => ({ genre, count }))
    .sort((a, b) => b.count - a.count);
};

/** Top Tracks mode: each ranked track counts once. Ranked lists have no play counts. */
export const calculateTopTracksStats = (
  topTracks: ListeningApi.TrackObjectFull[],
  artistDetails: Record<string, ListeningApi.ArtistObjectFull> = {}
): {
  trackStats: TrackStats[];
  artistStats: ArtistStats[];
  genreStats: GenreStats[];
  totalWeight: number;
  totalDuration: number;
} => {
  const trackMap = new Map<string, TrackStats>();
  const artistMap = new Map<string, ArtistStats & { trackIds: Set<string> }>();
  const genreMap = new Map<string, GenreStats & { trackIds: Set<string>; artistIds: Set<string> }>();

  let totalWeight = 0;
  let totalDuration = 0;

  topTracks.forEach((track) => {
    totalWeight += 1;
    totalDuration += track.duration_ms;

    const artists = track.artists.map(artist => artistDetails[artist.id] || artist);

    trackMap.set(track.id, {
      track,
      artists,
      playCount: 1,
      firstPlayed: '',
      lastPlayed: '',
      totalDuration: track.duration_ms
    });

    track.artists.forEach(artist => {
      const artistId = artist.id;
      const fullArtist = artistDetails[artistId] || artist;

      if (artistMap.has(artistId)) {
        const stats = artistMap.get(artistId)!;
        stats.playCount += 1;
        stats.totalDuration += track.duration_ms;
        stats.trackIds.add(track.id);
        stats.uniqueTracks = stats.trackIds.size;
      } else {
        artistMap.set(artistId, {
          artist: fullArtist,
          playCount: 1,
          uniqueTracks: 1,
          totalDuration: track.duration_ms,
          genres: fullArtist.genres || [],
          trackIds: new Set([track.id])
        });
      }

      getGenres(fullArtist).forEach(genre => {
        const stats = genreMap.get(genre);
        if (stats) {
          const seenTrack = stats.trackIds.has(track.id);
          stats.trackIds.add(track.id);
          stats.artistIds.add(artistId);
          if (!seenTrack) {
            stats.playCount += 1;
            stats.totalDuration += track.duration_ms;
          }
          stats.uniqueTracks = stats.trackIds.size;
          stats.uniqueArtists = stats.artistIds.size;
        } else {
          genreMap.set(genre, {
            genre,
            playCount: 1,
            uniqueTracks: 1,
            uniqueArtists: 1,
            totalDuration: track.duration_ms,
            trackIds: new Set([track.id]),
            artistIds: new Set([artistId])
          });
        }
      });
    });
  });

  return {
    trackStats: Array.from(trackMap.values()).sort((a, b) => b.playCount - a.playCount),
    artistStats: Array.from(artistMap.values())
      .map(stats => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { trackIds: _, ...artistStats } = stats;
        return { ...artistStats, playCount: Math.round(artistStats.playCount) };
      })
      .sort((a, b) => b.playCount - a.playCount),
    genreStats: Array.from(genreMap.values())
      .map(stats => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { trackIds: _, artistIds: __, ...genreStats } = stats;
        return { ...genreStats, playCount: Math.round(genreStats.playCount) };
      })
      .sort((a, b) => b.playCount - a.playCount),
    totalWeight: Math.round(totalWeight),
    totalDuration
  };
};

/** Top Artists mode. An artist's play count is how many of the listener's top tracks they appear on. */
export const calculateTopArtistsStats = (
  topArtists: ListeningApi.ArtistObjectFull[],
  topTracks: ListeningApi.TrackObjectFull[]
): {
  trackStats: TrackStats[];
  artistStats: ArtistStats[];
  genreStats: GenreStats[];
  totalWeight: number;
  totalDuration: number;
} => {
  const artistMap = new Map<string, ArtistStats & { trackIds: Set<string> }>();
  const trackMap = new Map<string, TrackStats>();
  const genreMap = new Map<string, GenreStats & { trackIds: Set<string>; artistIds: Set<string> }>();

  let totalWeight = 0;
  let totalDuration = 0;

  topArtists.forEach((artist) => {
    totalWeight += 1;

    const artistTracks = topTracks.filter(track =>
      track.artists.some(a => a.id === artist.id)
    );

    artistTracks.forEach(track => {
      totalDuration += track.duration_ms;
    });

    artistMap.set(artist.id, {
      artist,
      playCount: artistTracks.length,
      uniqueTracks: artistTracks.length,
      totalDuration: artistTracks.reduce((sum, t) => sum + t.duration_ms, 0),
      genres: artist.genres || [],
      trackIds: new Set(artistTracks.map(t => t.id))
    });

    artistTracks.forEach((track) => {
      if (trackMap.has(track.id)) return;
      const fullArtists = track.artists
        .map(a => topArtists.find(ta => ta.id === a.id))
        .filter((a): a is ListeningApi.ArtistObjectFull => a !== undefined);

      trackMap.set(track.id, {
        track,
        artists: fullArtists.length > 0 ? fullArtists : [artist],
        playCount: 1,
        firstPlayed: '',
        lastPlayed: '',
        totalDuration: track.duration_ms
      });
    });

    getGenres(artist).forEach(genre => {
      const duration = artistTracks.reduce((sum, t) => sum + t.duration_ms, 0);
      const stats = genreMap.get(genre);
      if (stats) {
        stats.playCount += 1;
        stats.totalDuration += duration;
        artistTracks.forEach(track => stats.trackIds.add(track.id));
        stats.artistIds.add(artist.id);
        stats.uniqueTracks = stats.trackIds.size;
        stats.uniqueArtists = stats.artistIds.size;
      } else {
        genreMap.set(genre, {
          genre,
          playCount: 1,
          uniqueTracks: artistTracks.length,
          uniqueArtists: 1,
          totalDuration: duration,
          trackIds: new Set(artistTracks.map(t => t.id)),
          artistIds: new Set([artist.id])
        });
      }
    });
  });

  return {
    trackStats: Array.from(trackMap.values()).sort((a, b) => b.playCount - a.playCount),
    artistStats: Array.from(artistMap.values())
      .map(stats => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { trackIds: _, ...artistStats } = stats;
        return { ...artistStats, playCount: Math.round(artistStats.playCount) };
      })
      .sort((a, b) => b.playCount - a.playCount),
    genreStats: Array.from(genreMap.values())
      .map(stats => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { trackIds: _, artistIds: __, ...genreStats } = stats;
        return { ...genreStats, playCount: Math.round(genreStats.playCount) };
      })
      .sort((a, b) => b.playCount - a.playCount),
    totalWeight: Math.round(totalWeight),
    totalDuration
  };
};

/**
 * Count plays in a recently-played list. The list is newest first, so the first
 * time a track appears is its latest play.
 */
export function countRecentPlays(playHistory: ListeningApi.PlayHistoryObject[]): {
  tracks: Map<string, { count: number; lastPlayed: string }>;
  artists: Map<string, number>;
} {
  const tracks = new Map<string, { count: number; lastPlayed: string }>();
  const artists = new Map<string, number>();

  for (const item of playHistory) {
    const existing = tracks.get(item.track.id);
    if (existing) {
      existing.count += 1;
    } else {
      tracks.set(item.track.id, { count: 1, lastPlayed: item.played_at });
    }
    for (const artist of item.track.artists) {
      artists.set(artist.id, (artists.get(artist.id) ?? 0) + 1);
    }
  }

  return { tracks, artists };
}
