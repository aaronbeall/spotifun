import { Headphones, Users, Music, Clock, Sparkles, Palette, Disc, Disc3, Disc2, TrendingUp, Star, RefreshCw, Heart, ChevronDown, ListMusic, Check, Loader2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Stats, TimeRange, DataMode, PlaylistSelection, PlaylistSummary, PlaylistsResponse, LIKED_SONGS_ID } from '@/types';
import { formatNumber, formatDuration, formatRelativeTime, getGenreColorClass, cn } from "@/utils";
import { analyzePopularity } from "@/utils/popularity";
import { WrappedMusicProfile } from "./WrappedMusicProfile";
import { StatCard } from './StatCard';
import { MetricInfo } from '../MetricInfo';
import { getMetricDescription } from '@/utils/metricDescriptions';
import { noteApiCall } from '@/lib/records/observe';
import { defaultPlaylistSelection, lovedTracksAreOffered } from '@/lib/playlistOffer';
import { artistOutboundUrl, genreOutboundUrl, trackOutboundUrl } from '@/lib/outboundLinks';
import type { PlayWindow } from '@/lib/timeRanges';
import { StatsNotReady } from '@/components/StatsNotReady';
import TimeRangeToggle from '@/components/TimeRangeToggle';
import PlayWindowToggle from '@/components/PlayWindowToggle';
import { playsPerDay } from '@/utils/playsPerDay';

const DATA_MODES = [
  { id: 'recent' as const, label: 'Recently Played', icon: Clock },
  { id: 'topArtists' as const, label: 'Top Artists', icon: Users },
  { id: 'topTracks' as const, label: 'Top Tracks', icon: Music },
] as const;

interface MusicProfileProps {
  stats: Stats;
  isLoadingTimeRange: boolean;
  playLimit: PlayWindow;
  onPlayLimitChange: (limit: PlayWindow) => void;
  timeRange: TimeRange;
  onTimeRangeChange: (range: TimeRange) => void;
  dataMode: DataMode;
  onDataModeChange: (mode: DataMode) => void;
  selectedPlaylist: PlaylistSelection;
  onPlaylistSelect: (playlist: PlaylistSelection) => void;
  onPlaylistResolved: (playlist: PlaylistSelection) => void;
  likedSongsNeedsReconnect: boolean;
  onLikedSongsNeedsReconnect: (needsReconnect: boolean) => void;
  lastFetched: Date | null;
  isRefreshing: boolean;
  onRefresh: () => void;
  /** Example profile has no ListenBrainz playlist list. */
  demo?: boolean;
}

function formatTrackCount(count: number): string {
  return count.toLocaleString('en-US');
}

function PlaylistMark({ playlist, className }: { playlist: PlaylistSelection; className: string }) {
  if (playlist.id === LIKED_SONGS_ID) return <Heart className={className} />;
  if (playlist.image) {
    return <img src={playlist.image} alt="" className={`${className} rounded-sm object-cover`} />;
  }
  return <ListMusic className={className} />;
}

function PlaylistMenuItem({
  playlist,
  selected,
  needsReconnect = false,
  hideCount = false,
  onSelect,
}: {
  playlist: PlaylistSummary;
  selected: boolean;
  needsReconnect?: boolean;
  hideCount?: boolean;
  onSelect: (playlist: PlaylistSelection) => void;
}) {
  return (
    <DropdownMenu.Item
      onSelect={() => {
        if (needsReconnect) {
          window.location.href = '/connect';
          return;
        }
        onSelect(playlist);
      }}
      className="flex items-center gap-2 px-3 py-2 text-sm text-gray-200 hover:bg-gray-700 hover:text-white outline-none cursor-pointer"
    >
      <PlaylistMark playlist={playlist} className="w-4 h-4 shrink-0" />
      <span className="flex-1 truncate">{playlist.name}</span>
      {needsReconnect ? (
        <span className="text-[11px] text-amber-300/80">Reconnect</span>
      ) : hideCount ? null : (
        <span className="text-[11px] text-white/35">{formatTrackCount(playlist.trackCount)}</span>
      )}
      {selected && !needsReconnect && <Check className="w-3.5 h-3.5 text-pink-400 shrink-0" />}
    </DropdownMenu.Item>
  );
}

export default function MusicProfile({ 
  stats, 
  isLoadingTimeRange, 
  playLimit, 
  onPlayLimitChange,
  timeRange,
  onTimeRangeChange,
  dataMode,
  onDataModeChange,
  selectedPlaylist,
  onPlaylistSelect,
  onPlaylistResolved,
  likedSongsNeedsReconnect,
  onLikedSongsNeedsReconnect,
  lastFetched, 
  isRefreshing, 
  onRefresh,
  demo = false,
}: MusicProfileProps) {
  // The switcher can move to the requested source immediately. Card content stays
  // on the last loaded stats until the request finishes, so the section doesn't blank out.
  const displayedMode = stats.mode;
  const playlistSelected = dataMode === 'playlist';
  const isPlaylistMode = displayedMode === 'playlist';
  const isTopMode = displayedMode === 'topArtists' || displayedMode === 'topTracks';
  const countLabel = isPlaylistMode ? 'songs' : 'recent plays';
  const countListLabel = isPlaylistMode ? 'In Playlist' : isTopMode ? 'Top' : 'Recent plays';
  const sourceChanged = dataMode !== displayedMode
    || (dataMode === 'playlist' && selectedPlaylist.id !== stats.playlist?.id);
  const loadingLabel = !sourceChanged
    ? 'Updating'
    : dataMode === 'playlist'
    ? `Loading ${selectedPlaylist.name}`
    : dataMode === 'topArtists'
    ? 'Loading top artists'
    : dataMode === 'topTracks'
    ? 'Loading top tracks'
    : 'Loading recently played';
  const [playlistMenuOpen, setPlaylistMenuOpen] = useState(false);
  const [playlistMenu, setPlaylistMenu] = useState<{
    status: 'idle' | 'loading' | 'ready' | 'error';
    likedSongs: PlaylistSummary | null;
    playlists: PlaylistSummary[];
  }>({ status: 'idle', likedSongs: null, playlists: [] });

  const playlistCountLabel = useMemo(() => {
    const source = stats.playlist;
    if (!source) return 'Playlist';
    if (source.analyzed < source.total) {
      return `${formatTrackCount(source.analyzed)} of ${formatTrackCount(source.total)}`;
    }
    return `${formatTrackCount(source.analyzed)} ${source.analyzed === 1 ? 'track' : 'tracks'}`;
  }, [stats.playlist]);

  const loadPlaylists = async () => {
    if (demo) return;
    if (playlistMenu.status === 'loading' || playlistMenu.status === 'ready') return;
    setPlaylistMenu(menu => ({ ...menu, status: 'loading' }));
    try {
      const response = await fetch('/api/playlists');
      if (response.ok) noteApiCall('playlists', true);
      if (!response.ok) throw new Error('Failed to load playlists');
      const data: PlaylistsResponse = await response.json();
      const likedSongs = lovedTracksAreOffered(data.likedSongs) ? data.likedSongs : null;
      setPlaylistMenu({ status: 'ready', likedSongs, playlists: data.playlists });
      if (data.likedSongsNeedsReconnect) onLikedSongsNeedsReconnect(true);
      const match = data.playlists.find(playlist => playlist.id === selectedPlaylist.id)
        ?? (selectedPlaylist.id === LIKED_SONGS_ID ? likedSongs : null);
      if (match) onPlaylistResolved(match);
      else if (!selectedPlaylist.id || selectedPlaylist.id === LIKED_SONGS_ID) {
        onPlaylistResolved(defaultPlaylistSelection(likedSongs, data.playlists));
      }
    } catch (error) {
      console.error('Error fetching playlists:', error);
      setPlaylistMenu(menu => ({ ...menu, status: 'error' }));
    }
  };

  useEffect(() => {
    void loadPlaylists();
    // Load once so the playlist control can hide empty Loved Tracks before it is opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo]);
  
  // Calculate metrics and labels based on mode
  const { avgMetric, avgMetricLabel, uniquenessDescription, totalListeningLabel } = useMemo(() => {
    if (displayedMode === 'recent') {
      return {
        avgMetric: playsPerDay(stats.recentlyPlayed),
        avgMetricLabel: 'plays per day',
        uniquenessDescription: `${Math.round((stats.overview.uniqueTracks / Math.max(stats.overview.totalPlays, 1)) * 100)}% unique`,
        totalListeningLabel: 'of these tracks'
      };
    }
    if (displayedMode === 'playlist') {
      return {
        avgMetric: null,
        avgMetricLabel: 'in this playlist',
        uniquenessDescription: `${stats.overview.uniqueTracks} tracks`,
        totalListeningLabel: 'in this playlist'
      };
    }
    return {
      avgMetric: null,
      avgMetricLabel: 'ranked by ListenBrainz',
      uniquenessDescription: `${stats.overview.uniqueTracks} tracks`,
      totalListeningLabel: 'total duration'
    };
  }, [displayedMode, stats.overview, stats.recentlyPlayed]);

  const popularity = analyzePopularity(stats.tracks.map(track => track.track));

  // Genre photos from Wikidata when present, otherwise a top artist tagged with that genre
  const genreImages = useMemo(() => {
    const map = new Map<string, string>();
    stats.genres.forEach(genre => {
      if (genre.image) map.set(genre.genre, genre.image);
    });
    stats.artists.forEach(({ artist }) => {
      const imageUrl = artist.images?.[0]?.url;
      if (!imageUrl) return;
      artist.genres?.forEach(genre => {
        if (!map.has(genre)) map.set(genre, imageUrl);
      });
    });
    return map;
  }, [stats.artists, stats.genres]);

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-4 sm:p-6 shadow-2xl border border-gray-700/50 overflow-hidden">
        <div className="relative">
          {/* Decorative elements */}
          <div className="absolute -top-6 -right-6 w-32 h-32 bg-pink-500/10 rounded-full filter blur-3xl"></div>
          <div className="absolute -bottom-8 -left-8 w-40 h-40 bg-blue-500/10 rounded-full filter blur-3xl"></div>

          {/* Data nav */}
          <div className="relative z-10 -mx-4 -mt-4 mb-4 sm:-mx-6 sm:-mt-6 sm:mb-6 bg-black/20 rounded-t-2xl border-b border-white/5 p-3 sm:p-4">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              <div
                role="tablist"
                aria-label="Profile source"
                className="relative flex w-full min-w-0 items-center gap-0.5 rounded-full border border-white/10 bg-white/5 p-1 sm:inline-flex sm:w-auto sm:max-w-full sm:gap-1"
              >
                {DATA_MODES.map(({ id, label, icon: Icon }) => {
                  const isActive = dataMode === id;
                  const showRange = isActive && (id === 'recent' || id === 'topArtists' || id === 'topTracks');
                  return (
                    <div
                      key={id}
                      className={`relative flex min-w-0 items-center rounded-full ${
                        isActive ? 'flex-1 text-white sm:flex-none' : 'shrink-0 text-white/50'
                      }`}
                    >
                      {isActive && (
                        <span className="absolute inset-0 -z-10 rounded-full bg-pink-500 shadow-md" />
                      )}
                      <button
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-label={label}
                        onClick={() => onDataModeChange(id)}
                        disabled={isLoadingTimeRange}
                        className={`relative flex min-w-0 items-center gap-1.5 whitespace-nowrap py-1.5 text-xs font-medium transition-colors focus:outline-none disabled:opacity-50 ${
                          isActive
                            ? 'flex-1 rounded-l-full pl-2.5 pr-1.5 sm:flex-none sm:pl-3'
                            : 'rounded-full px-2.5 hover:text-white/80 sm:px-3'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span className={isActive ? 'truncate' : 'hidden sm:inline'}>{label}</span>
                      </button>
                      {showRange && (
                        <>
                          <span className="h-3 w-px shrink-0 bg-white/30" />
                          {id === 'recent' ? (
                            <PlayWindowToggle
                              value={playLimit}
                              onChange={onPlayLimitChange}
                              disabled={isLoadingTimeRange}
                              embedded
                            />
                          ) : (
                            <TimeRangeToggle
                              value={timeRange}
                              onChange={onTimeRangeChange}
                              disabled={isLoadingTimeRange}
                              embedded
                            />
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
                <div className={`relative flex min-w-0 items-center rounded-full ${
                  playlistSelected ? 'flex-1 text-white sm:flex-none' : 'shrink-0 text-white/50'
                }`}>
                  {playlistSelected && (
                    <span className="absolute inset-0 -z-10 rounded-full bg-pink-500 shadow-md" />
                  )}
                  <button
                    type="button"
                    role="tab"
                    aria-selected={playlistSelected}
                    onClick={() => {
                      if (!selectedPlaylist.id) {
                        setPlaylistMenuOpen(true);
                        void loadPlaylists();
                        return;
                      }
                      onPlaylistSelect(selectedPlaylist);
                    }}
                    disabled={isLoadingTimeRange}
                    data-analytics-label="Selected playlist"
                    aria-label={selectedPlaylist.name}
                    className={`flex min-w-0 items-center gap-1.5 py-1.5 text-xs font-medium transition-colors focus:outline-none disabled:opacity-50 hover:text-white ${
                      playlistSelected ? 'flex-1 rounded-l-full pl-2.5 pr-1.5 sm:flex-none sm:pl-3' : 'rounded-l-full pl-2.5 pr-1 sm:pl-3 sm:pr-1.5'
                    }`}
                  >
                    <PlaylistMark playlist={selectedPlaylist} className="h-3.5 w-3.5 shrink-0" />
                    <span className={`truncate ${playlistSelected ? 'max-w-[7.5rem] sm:max-w-[9rem]' : 'hidden max-w-[9rem] sm:inline'}`}>
                      {selectedPlaylist.name}
                    </span>
                  </button>
                  <span className={`h-3 w-px shrink-0 ${playlistSelected ? 'bg-white/30' : 'bg-white/15'}`} />
                  <DropdownMenu.Root
                    open={playlistMenuOpen}
                    onOpenChange={(open) => {
                      setPlaylistMenuOpen(open);
                      if (open) loadPlaylists();
                    }}
                  >
                    <DropdownMenu.Trigger
                      disabled={isLoadingTimeRange}
                      aria-label="Choose a playlist"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-r-full focus:outline-none disabled:opacity-50 hover:text-white"
                    >
                      <ChevronDown className="h-3.5 w-3.5" />
                    </DropdownMenu.Trigger>
                    <DropdownMenu.Portal>
                      <DropdownMenu.Content
                        align="end"
                        sideOffset={8}
                        data-analytics-redact="Playlist menu item"
                        className="z-50 max-h-80 w-72 overflow-y-auto rounded-lg border border-gray-700 bg-gray-800 py-1 shadow-xl"
                      >
                        {(demo || lovedTracksAreOffered(playlistMenu.likedSongs) || likedSongsNeedsReconnect) && (
                          <>
                            <PlaylistMenuItem
                              playlist={playlistMenu.likedSongs ?? { id: LIKED_SONGS_ID, name: 'Loved Tracks', trackCount: 0 }}
                              selected={selectedPlaylist.id === LIKED_SONGS_ID}
                              needsReconnect={likedSongsNeedsReconnect}
                              hideCount={playlistMenu.likedSongs == null && !likedSongsNeedsReconnect}
                              onSelect={onPlaylistSelect}
                            />
                            <DropdownMenu.Separator className="my-1 h-px bg-gray-700" />
                          </>
                        )}
                        {playlistMenu.status === 'loading' && (
                          <div className="px-3 py-2 text-xs text-white/40">Loading playlists…</div>
                        )}
                        {playlistMenu.status === 'error' && (
                          <div className="px-3 py-2 text-xs text-white/40">Could not load playlists</div>
                        )}
                        {playlistMenu.playlists.map(playlist => (
                          <PlaylistMenuItem
                            key={playlist.id}
                            playlist={playlist}
                            selected={selectedPlaylist.id === playlist.id}
                            onSelect={onPlaylistSelect}
                          />
                        ))}
                        {playlistMenu.status === 'ready' && playlistMenu.playlists.length === 0 && !lovedTracksAreOffered(playlistMenu.likedSongs) && (
                          <div className="px-3 py-2 text-xs text-white/40">No playlists yet</div>
                        )}
                      </DropdownMenu.Content>
                    </DropdownMenu.Portal>
                  </DropdownMenu.Root>
                </div>
              </div>

              {likedSongsNeedsReconnect && (
                <button
                  type="button"
                  onClick={() => { window.location.href = '/connect'; }}
                  className="text-xs text-amber-300/80 hover:text-amber-200 transition-colors"
                >
                  Sign in again to read Loved Tracks
                </button>
              )}

              <div className="flex w-full items-center justify-between gap-3 sm:ml-auto sm:w-auto sm:justify-end">
                <span className="flex min-w-0 items-center gap-1.5 text-xs text-white/40">
                  <Clock className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    {formatDuration(stats.overview.totalDuration)} {totalListeningLabel}
                    {dataMode === 'playlist' ? ` · ${playlistCountLabel}` : ''}
                  </span>
                </span>

                <div className="flex shrink-0 items-center gap-3">
                  <button
                    onClick={onRefresh}
                    disabled={isRefreshing}
                    aria-label="Refresh data"
                    className="flex items-center gap-1.5 text-xs text-white/40 hover:text-white/70 transition-colors disabled:opacity-50"
                  >
                    <RefreshCw className={cn('h-3.5 w-3.5', isRefreshing && 'animate-spin')} />
                    {lastFetched ? formatRelativeTime(lastFetched) : ''}
                  </button>

                  <div className="hidden h-4 w-px bg-white/10 sm:block" />

                  <span className="hidden text-xs text-white/40 sm:inline">
                    {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="relative" aria-busy={isLoadingTimeRange}>
          <div className={isLoadingTimeRange ? 'opacity-70 pointer-events-none select-none transition-opacity' : 'transition-opacity'}>
            {isTopMode && stats.statsCalculated === false ? (
              <div className="mb-6">
                <StatsNotReady timeRange={timeRange} onShowAllTime={() => onTimeRangeChange('all_time')} />
              </div>
            ) : (
            <>
            <div className="mb-6">
              <WrappedMusicProfile
                stats={stats}
                isLoadingTimeRange={isLoadingTimeRange}
                playLimit={playLimit}
                onPlayLimitChange={onPlayLimitChange}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">

          {/* Artist Card */}
          <StatCard
            icon={Users}
            title="Artists"
            value={stats.overview.uniqueArtists}
            description={avgMetric == null ? avgMetricLabel : `${avgMetric} ${avgMetricLabel}`}
            gradient="bg-gradient-to-br from-purple-900/80 to-indigo-900/80"
            iconColor="#a78bfa"
            items={stats.artists
              .sort((a, b) => b.playCount - a.playCount)
              .map(artist => ({
                name: artist.artist.name,
                count: artist.playCount,
                image: artist.artist.images?.[0]?.url,
                seed: `artist:${artist.artist.id}:${artist.artist.name}`,
              }))}
            score={stats.overview.artistDiversity}
            scoreLabel="Diversity"
            scoreMetricKey="artist-diversity"
            listLabel={countListLabel}
            showCounts={!isTopMode}
            countLabel={countLabel}
            mostPlayed={stats.artists
              .sort((a, b) => b.playCount - a.playCount)
              .map(artist => ({
                name: artist.artist.name,
                count: artist.playCount,
                image: artist.artist.images?.[0]?.url,
                seed: `artist:${artist.artist.id}:${artist.artist.name}`,
                url: artistOutboundUrl(artist.artist)
              }))}
          />

          {/* Track Card */}
          <StatCard
            icon={Music}
            title="Tracks"
            value={stats.overview.uniqueTracks}
            description={uniquenessDescription}
            gradient="bg-gradient-to-br from-amber-900/80 to-pink-900/80"
            iconColor="#f59e0b"
            items={stats.tracks
              .sort((a, b) => b.playCount - a.playCount)
              .map(track => ({
                name: track.track.name,
                count: track.playCount,
                image: track.track.album?.images?.[0]?.url,
                seed: `track:${track.track.id}:${track.track.name}`,
              }))}
            score={stats.overview.uniqueTracks / Math.max(stats.overview.totalPlays, 1)}
            scoreLabel="Uniqueness"
            scoreMetricKey="track-uniqueness"
            listLabel={countListLabel}
            showCounts={!isTopMode}
            countLabel={countLabel}
            mostPlayed={stats.tracks
              .sort((a, b) => b.playCount - a.playCount)
              .map(track => ({
                name: track.track.name,
                count: track.playCount,
                image: track.track.album?.images?.[0]?.url,
                seed: `track:${track.track.id}:${track.track.name}`,
                url: trackOutboundUrl(track.track)
              }))}
          />

          {/* Genre Card */}
          <StatCard
            icon={Palette}
            title="Genres"
            value={stats.overview.uniqueGenres}
            description={
              <div className="space-y-0.5">
                <div>{Math.round(stats.overview.genreDiversity * 100)}% diverse</div>
                {stats.overview.genreCoverage !== undefined && (
                  <div className="flex items-center justify-center text-xs text-gray-400">
                    {Math.round(stats.overview.genreCoverage * 100)}% coverage
                    <MetricInfo description={getMetricDescription('genre-coverage')!} />
                  </div>
                )}
              </div>
            }
            gradient="bg-gradient-to-br from-blue-900/80 to-cyan-900/80"
            iconColor="#60a5fa"
            items={stats.genres
              .map((genre, i) => {
                const gradientClass = getGenreColorClass(genre.genre, "gradient");
                const textClass = 'text-white font-semibold';
                return {
                  name: genre.genre,
                  count: genre.playCount,
                  bgClass: `bg-gradient-to-r ${gradientClass}`,
                  textClass: textClass
                };
              })}
            score={stats.overview.genreDiversity}
            scoreLabel="Diversity"
            scoreMetricKey="genre-diversity"
            listLabel={countListLabel}
            showCounts={!isTopMode}
            countLabel={countLabel}
            mostPlayed={stats.genres
              .map(genre => ({
                name: genre.genre,
                count: genre.playCount,
                image: genreImages.get(genre.genre),
                url: genreOutboundUrl(genre.genre)
              }))}
          />

          {/* Popularity Card */}
          <StatCard
            icon={TrendingUp}
            title="Popularity"
            value={`${popularity.range[0]}-${popularity.range[1]}`}
            description={`Average ${stats.overview.averagePopularity}%`}
            gradient="bg-gradient-to-br from-emerald-900/80 to-teal-900/80"
            iconColor="#34d399"
            score={stats.overview.averagePopularity / 100}
            scoreLabel="Average Popularity"
            scoreMetricKey="average-popularity"
            countLabel="popularity"
            badge={{
              label: popularity.label,
              description: popularity.description,
              score: popularity.diversityScore
            }}
            mostPlayed={stats.tracks
              .map(track => track.track)
              .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
              .map(track => ({
                name: track.name,
                count: track.popularity || 0,
                image: track.album?.images?.[0]?.url,
                url: trackOutboundUrl(track)
              }))}
          />
            </div>
            </>
            )}
          </div>
          {isLoadingTimeRange && (
            <div className="absolute inset-x-0 top-4 z-20 flex justify-center pointer-events-none">
              <div
                role="status"
                className="flex items-center gap-2 rounded-full bg-gray-950/85 border border-white/15 px-4 py-2 text-sm text-white shadow-xl backdrop-blur-sm"
              >
                <Loader2 className="w-4 h-4 animate-spin text-pink-400" />
                {loadingLabel}
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 pt-6 border-t border-white/5">
          <div className="flex items-center justify-between text-sm text-white/60">
            <div className="flex items-center gap-2">
              <Disc className="w-4 h-4 text-pink-400" />
              <span>Last updated: {new Date().toLocaleDateString()}</span>
            </div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Powered by ListenBrainz</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
