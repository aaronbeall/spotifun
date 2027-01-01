// App-specific types. Listening objects use the ListeningApi shapes.

export interface TrackStats {
  track: ListeningApi.TrackObjectFull;
  artists: ListeningApi.ArtistObjectFull[];
  playCount: number;
  firstPlayed: string;
  lastPlayed: string;
  totalDuration: number;
}

export interface ArtistStats {
  artist: ListeningApi.ArtistObjectFull;
  playCount: number;
  uniqueTracks: number;
  totalDuration: number;
  genres: string[];
}

export interface GenreStats {
  genre: string;
  playCount: number;
  uniqueTracks: number;
  uniqueArtists: number;
  totalDuration: number;
  image?: string;
  imageCredit?: string;
  /** Image borrowed from a related artist or album, not a dedicated genre photo. */
  relatedArtwork?: boolean;
  /** Browser cache already looked this genre up and found nothing. */
  cachedMiss?: boolean;
}

export interface MusicProfileStats {
  personality: {
    name: string;
    description: string;
    color: string;
    score: number;
  };
  mood: {
    name: string;
    color: string;
    score: number;
  };
  discoveryScore: number;
  consistencyScore: number;
  peakHours: number[];
  averageSessionLength: number;
  primaryGenres: string[];
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  unlocked: boolean;
  progress?: number;
  totalRequired?: number;
  maxProgress?: number;
  color?: string;
}

export interface UserRanking {
  id: string;
  name: string;
  score: number;
  rank: number;
  image?: string;
}

// API Response Types
export interface UserProfile {
  id: string;
  display_name: string;
  images: ListeningApi.ImageObject[];
  email?: string;
  product?: string;
  followers?: {
    total: number;
  };
  /** ListenBrainz listen count. Zero means the account is connected but has no history yet. */
  listenCount?: number;
  name?: string;          // For compatibility with components that might expect a name
  image?: string;         // For compatibility with components that might expect an image URL
}

export interface StatsOverview {
  totalPlays: number;
  uniqueArtists: number;
  uniqueTracks: number;
  uniqueGenres: number;
  totalDuration: number;
  averageSessionLength: number;
  genreDiversity: number;
  artistDiversity: number;
  averagePopularity: number; // 0-100 scale
  genreCoverage?: number; // 0-1 scale: proportion of genre weight successfully classified
}

export type TimeRange =
  | 'this_week'
  | 'week'
  | 'this_month'
  | 'month'
  | 'this_year'
  | 'year'
  | 'all_time';
export type DataMode = 'recent' | 'topArtists' | 'topTracks' | 'playlist';

/** One time range, summarized so a view can be set next to the others. */
export interface EraSnapshot {
  timeRange: TimeRange;
  label: string;
  /** Average popularity, 0–100. Top tracks when they are available, otherwise top artists. */
  popularity: number;
  /** Share of artists outside the biggest genre family, same ratio as the profile overview. */
  genreDiversity: number;
  valence: number;
  arousal: number;
  artists: number;
  tracks: number;
  /** Listens per day across this range, from listening-activity. Null when that range is not calculated. */
  playsPerDay: number | null;
}

export interface ErasResponse {
  eras: EraSnapshot[];
}

/** Loved-tracks library, kept separate from the playlist list. */
export const LIKED_SONGS_ID = 'liked';

/** How many songs from a playlist are included in profile stats. */
export const PLAYLIST_ANALYSIS_CAP = 500;

export interface PlaylistSelection {
  id: string;
  name: string;
  image?: string;
}

export interface PlaylistSummary extends PlaylistSelection {
  trackCount: number;
}

export interface PlaylistsResponse {
  likedSongs: PlaylistSummary | null;
  likedSongsNeedsReconnect: boolean;
  playlists: PlaylistSummary[];
}

/** The collection currently driving playlist mode, including how much of it was analyzed. */
export interface PlaylistAnalysis extends PlaylistSelection {
  total: number;
  analyzed: number;
}

/** A top artist plus how many times they appear in the recent-plays window. */
export interface TopArtistItem extends ListeningApi.ArtistObjectFull {
  recentPlays: number;
}

/** A top track plus how many times it appears in the recent-plays window. */
export interface TopTrackItem extends ListeningApi.TrackObjectFull {
  recentPlays: number;
  /** Latest play in that window. Absent when the track was not played recently. */
  lastPlayed?: string;
}

export interface NowPlaying {
  isPlaying: boolean;
  track: {
    id: string;
    name: string;
    artist: string;
    image?: string;
    url?: string;
  } | null;
}

export interface Stats {
  overview: StatsOverview;
  recentlyPlayed: ListeningApi.PlayHistoryObject[];
  tracks: TrackStats[];
  artists: ArtistStats[];
  genres: GenreStats[];
  topTracks: TopTrackItem[];
  topArtists: TopArtistItem[];
  timeRange: TimeRange;
  topGenres: TopGenre[];
  mode: DataMode;
  /** False when ListenBrainz returned 204 because this range is not calculated yet. */
  statsCalculated: boolean;
  /** True when older listens exist beyond this recent-play page. */
  hasOlderPlays: boolean;
  /** True when this recent-play page is not the newest page. */
  hasNewerPlays: boolean;
  /** Present when `mode` is `playlist`. */
  playlist?: PlaylistAnalysis;
  /** Genre labels from this view that matched neither the taxonomy nor the mood vocabulary. */
  unmatchedGenres?: string[];
  debugGenreData?: ArtistGenreDebugInfo[]; // Dev-only: always returned when NODE_ENV=development
}

/**
 * How a single genre/tag string was resolved:
 * - exact: string is a taxonomy node name
 * - alias: string is a listed alias of a node
 * - partial: a node alias appears as whole words inside the string
 * - keyword: only the last word matched a node
 * - descriptor: not a genre, but a mood/descriptor in the descriptor vocabulary
 * - unknown: nothing matched
 */
export type GenreMatchKind = 'exact' | 'alias' | 'partial' | 'keyword' | 'descriptor' | 'unknown';

export interface GenreTagDebugInfo {
  tag: string;
  source: 'musicbrainz';
  kind: GenreMatchKind;
  /** Taxonomy node the tag resolved to */
  node: string | null;
  /** Node whose scores were actually used (differs from `node` when inherited from a parent) */
  scoresFrom: string | null;
  /** Dropped by the junk-tag filter before classification */
  filteredAsJunk?: boolean;
  usedInScoring: boolean;
}

export interface TopGenre {
  genre: string;
  count: number;
  image?: string;
  imageCredit?: string;
  /** Image borrowed from a related artist or album, not a dedicated genre photo. */
  relatedArtwork?: boolean;
  /** Browser cache already looked this genre up and found nothing. */
  cachedMiss?: boolean;
}

export interface ArtistGenreDebugInfo {
  artistName: string;
  tags: GenreTagDebugInfo[];
  vacrsScores: VACRSScore | null;
  coverage: number; // 0-1 scale
}

export interface VACRSScore {
  valence: number;      // 0 (unpleasant) to 1 (pleasant)
  arousal: number;      // 0 (calm) to 1 (energetic)
  complexity: number;   // 0 (simple) to 1 (complex)
  rawness: number;      // 0 (polished) to 1 (raw)
  socialPresence: number; // 0 (solitary) to 1 (communal)
}

export interface GenreProfile extends VACRSScore {
  aliases: string[];
  description: string;
}

export interface MusicVibe {
  id: string;
  name: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  image?: string;
  color: {
    light: string;
    dark: string;
  };
  targetScore: VACRSScore;
  /**
   * 0–1 rarity from the 12 Nov 2026 coverage sample.
   * 0 is the largest song share. 1 would be a vibe with no classified songs.
   */
  rarity?: number;
}