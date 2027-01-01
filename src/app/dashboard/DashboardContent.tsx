'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Award, BarChart3, BookOpen, ChevronDown, Coffee, History, LayoutGrid, Library, Mail, Medal, Star, TrendingUp, Users, Clock, Headphones, LogOut, Settings, User, Info, Sparkles } from 'lucide-react';
import { formatDuration, formatNumber, getGenreColorMap, getGenreColorClass } from '@/utils';
import Image from 'next/image';
import { SITE_WORDMARK } from '@/lib/site';
import FunStats from '@/components/features/FunStats';
import TimeRangeToggle from '@/components/TimeRangeToggle';
import Rankings from '@/components/features/Rankings';
import MusicProfile from '@/components/features/MusicProfile';
import { PlayOverlay } from '@/components/PlayOverlay';
import { ArtworkImg } from '@/components/ArtworkImg';
import { NowPlayingWidget } from '@/components/NowPlayingWidget';
import { GenreDebugPanel } from '@/components/GenreDebugPanel';
import { usePersistedToggle } from '@/hooks/usePersistedToggle';
import { AnimatePresence } from 'framer-motion';
import { AchievementPopup, scrollToSection, type ToastReveal } from '@/components/AchievementPopup';
import { RankMark } from '@/components/RankMark';
import { SectionShareButton } from '@/components/SectionShareButton';
import { SettingsDialog } from '@/components/SettingsDialog';
import { SamplePlaylistDialog } from '@/components/SamplePlaylistDialog';
import { SectionJumpMenu, type SectionLink } from '@/components/SectionJumpMenu';
import { ShareModal } from '@/components/ShareModal';
import { topArtistsShare, topGenresShare, topTracksShare } from '@/components/shareLists';
import { ListenBrainzEmptyState } from '@/components/ListenBrainzEmptyState';
import { StatsNotReady } from '@/components/StatsNotReady';
import { DEFAULT_PLAY_LIMIT, DEFAULT_TIME_RANGE, listCountForRange, playWindowRequestLimit, type PlayWindow } from '@/lib/timeRanges';
import type { ShareContent } from '@/components/ShareCardTemplate';
import { AchievementBoard } from '@/components/features/AchievementBoard';
import { TipNudge } from '@/components/TipJar';
import { TIP_URL } from '@/lib/tips';
import { UnlockBoard, UnlockMeter } from '@/components/features/UnlockBoard';
import { trackEvent, trackListExpand, trackProfileResult, trackOutboundOpen, trackUnlock, trackViewChange, type ProfileContext } from '@/lib/analytics';
import { artistOutboundUrl, genreOutboundUrl, outboundSiteName, trackOutboundUrl } from '@/lib/outboundLinks';
import { findBestMatchingVibe } from '@/utils/musicVibesAnalyzer';
import { getUserPersona } from '@/utils/musicPersonas';
import { noteApiCall, observeLogin, observeStatsResult, resetObservation, setActiveUser, type JournalNews } from '@/lib/records/observe';

import { UserProfile, Stats, TimeRange, DataMode, PlaylistSelection, LIKED_SONGS_ID } from '@/types';
import { PLAYLIST_PLACEHOLDER } from '@/lib/playlistOffer';
import { applyCachedArtwork } from '@/lib/artworkCache';
import { clearClientArtworkCache, fillStatsArtwork } from '@/lib/artworkClient';
import { ListeningLoader } from '@/components/ListeningLoader';

const STATS_TIMEOUT_MS = 30_000;

function fetchWithTimeout(input: string, timeoutMs = STATS_TIMEOUT_MS) {
  return fetch(input, { signal: AbortSignal.timeout(timeoutMs) });
}

function isTimeoutError(error: unknown) {
  return error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
}

interface DashboardContentProps {
  /** Render a made-up listener from the /api/demo endpoints instead of the signed-in ListenBrainz account */
  demo?: boolean;
}

const DASHBOARD_SECTIONS: SectionLink[] = [
  { id: 'profile', label: 'Profile', icon: Award, iconClass: 'text-pink-400' },
  { id: 'artists', label: 'Artists', icon: Star, iconClass: 'text-yellow-400' },
  { id: 'tracks', label: 'Tracks', icon: TrendingUp, iconClass: 'text-green-400' },
  { id: 'genres', label: 'Genres', icon: BarChart3, iconClass: 'text-purple-400' },
  { id: 'story', label: 'Story', icon: BookOpen, iconClass: 'text-sky-300' },
  { id: 'collection', label: 'Collection', icon: LayoutGrid, iconClass: 'text-fuchsia-300' },
  { id: 'badges', label: 'Badges', icon: Medal, iconClass: 'text-amber-300' },
  { id: 'time', label: 'Over time', icon: History, iconClass: 'text-cyan-300' },
];

export default function DashboardContent({ demo = false }: DashboardContentProps) {
  const apiBase = demo ? '/api/demo' : '/api';
  const [user, setUser] = useState<UserProfile | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isLoadingTimeRange, setIsLoadingTimeRange] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastFetched, setLastFetched] = useState<Date | null>(null);
  const [timeRange, setTimeRange] = useState<TimeRange>(DEFAULT_TIME_RANGE);
  const [listTimeRange, setListTimeRange] = useState<TimeRange>(DEFAULT_TIME_RANGE);
  const [rankedLists, setRankedLists] = useState<Pick<Stats, 'topArtists' | 'topTracks' | 'topGenres'> | null>(null);
  const [listStatsCalculated, setListStatsCalculated] = useState(true);
  const [isLoadingLists, setIsLoadingLists] = useState(false);
  const [playLimit, setPlayLimit] = useState<PlayWindow>(DEFAULT_PLAY_LIMIT);
  const [dataMode, setDataMode] = useState<DataMode>('recent');
  const [selectedPlaylist, setSelectedPlaylist] = useState<PlaylistSelection>(
    demo ? { id: LIKED_SONGS_ID, name: 'Loved Tracks' } : PLAYLIST_PLACEHOLDER,
  );
  const [likedSongsNeedsReconnect, setLikedSongsNeedsReconnect] = useState(false);
  const [leavingForConnect, setLeavingForConnect] = useState(false);
  const [showAllArtists, setShowAllArtists] = useState(false);
  const [showAllTracks, setShowAllTracks] = useState(false);
  const [showAllGenres, setShowAllGenres] = useState(false);
  const router = useRouter();

  // Constants for number of items to show
  const ARTISTS_TO_SHOW = 8;
  const TRACKS_TO_SHOW = 16;
  const GENRES_TO_SHOW = 12;

  const isDev = process.env.NODE_ENV === 'development';
  const [debugPanelEnabled, setDebugPanelEnabled] = usePersistedToggle('spotifun.debugPanel', false);
  const [debugPanelOpen, setDebugPanelOpen] = useState(false);
  const [news, setNews] = useState<JournalNews | null>(null);
  const revealNonce = useRef(0);
  const [collectionReveal, setCollectionReveal] = useState<{ kind: 'persona' | 'vibe'; key: string; nonce: number } | null>(null);
  const [badgeReveal, setBadgeReveal] = useState<{ id: string; nonce: number } | null>(null);
  const [listShare, setListShare] = useState<ShareContent | null>(null);
  const [badgeShare, setBadgeShare] = useState<ShareContent | null>(null);
  const [badgeCounts, setBadgeCounts] = useState<{ found: number; total: number } | null>(null);
  const onBadgeCounts = useCallback((found: number, total: number) => {
    setBadgeCounts(current => current?.found === found && current?.total === total ? current : { found, total });
  }, []);
  const [journalTick, setJournalTick] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sampleDialogOpen, setSampleDialogOpen] = useState(false);
  const [sampleId, setSampleId] = useState<string | null>(null);
  const [sampleName, setSampleName] = useState<string | null>(null);
  const sampleIdRef = useRef<string | null>(null);
  const sampleRequest = useRef(0);
  const artworkFill = useRef(0);
  const profileBeforeSample = useRef<{ mode: DataMode; playlist: PlaylistSelection } | null>(null);

  const profileContext = useCallback((overrides: Partial<ProfileContext> = {}): ProfileContext => ({
    source: dataMode === 'playlist' && selectedPlaylist.id === LIKED_SONGS_ID ? 'liked' : dataMode,
    time_range: timeRange,
    play_limit: playLimit,
    is_example: demo,
    ...overrides,
  }), [dataMode, selectedPlaylist.id, timeRange, playLimit, demo]);

  const acceptStats = useCallback((statsData: Stats, options?: { replaceLists?: boolean; record?: boolean }) => {
    const painted = applyCachedArtwork(statsData);
    setStats(painted);
    const ticket = ++artworkFill.current;
    void fillStatsArtwork(painted, next => {
      if (ticket !== artworkFill.current) return;
      setStats(next);
      setRankedLists(current => {
        if (options?.replaceLists || current == null || listTimeRange === next.timeRange) {
          setListStatsCalculated(next.statsCalculated !== false);
          return {
            topArtists: next.topArtists,
            topTracks: next.topTracks,
            topGenres: next.topGenres,
          };
        }
        return current;
      });
    }).catch(error => console.error('Could not fill artwork', error));
    if (options?.record !== false && statsData.tracks.length > 0) {
      try {
        const persona = getUserPersona(statsData);
        const vibe = findBestMatchingVibe(statsData.genres).vibe;
        const source = statsData.mode === 'playlist' && statsData.playlist?.id === LIKED_SONGS_ID ? 'liked' : statsData.mode;
        trackProfileResult({
          persona_id: persona.id,
          persona_name: persona.name,
          vibe_id: vibe.id,
          vibe_name: vibe.name,
          track_count: statsData.tracks.length,
          genre_count: statsData.genres.length,
        }, { source, time_range: statsData.timeRange, is_example: demo });
      } catch (error) {
        console.error('Could not describe this profile for analytics', error);
      }
    }
    setRankedLists(current => options?.replaceLists || current == null ? {
      topArtists: painted.topArtists,
      topTracks: painted.topTracks,
      topGenres: painted.topGenres,
    } : current);
    if (options?.replaceLists || listTimeRange === painted.timeRange) {
      setListStatsCalculated(painted.statsCalculated !== false);
    }
    setLastFetched(new Date());
    if (demo || options?.record === false) return;
    void observeStatsResult(painted)
      .then(next => {
        for (const unlock of next.unlocks) trackUnlock(unlock.kind, unlock.key, unlock.name);
        for (const achievement of next.achievements) trackUnlock('badge', achievement.id, achievement.title);
        if (next.unlocks.length > 0 || next.achievements.length > 0) setNews(next);
        setJournalTick(tick => tick + 1);
      })
      .catch(error => console.error('Could not record this look', error));
  }, [demo, listTimeRange]);

  const buildStatsUrl = useCallback((
    range: TimeRange,
    limit: PlayWindow,
    mode: DataMode,
    playlistId: string = selectedPlaylist.id,
    phase: 'first' | 'rest' = 'rest',
  ) => {
    const params = new URLSearchParams({
      timeRange: range,
      limit: String(playWindowRequestLimit(limit, phase)),
      count: String(listCountForRange(range, phase)),
      mode,
    });
    if (mode === 'playlist') params.set('playlist', playlistId);
    return `${apiBase}/stats?${params}`;
  }, [apiBase, selectedPlaylist.id]);

  const fetchStatsPhase = useCallback(async (
    range: TimeRange,
    limit: PlayWindow,
    mode: DataMode,
    playlistId: string,
    phase: 'first' | 'rest',
  ) => {
    const timeoutMs = phase === 'rest' || limit === 'all' || range === 'all_time' ? 120_000 : STATS_TIMEOUT_MS;
    return fetchWithTimeout(buildStatsUrl(range, limit, mode, playlistId, phase), timeoutMs);
  }, [buildStatsUrl]);

  const fetchAll = useCallback(async (range: TimeRange, limit: PlayWindow, mode: DataMode, replaceLists = false) => {
    const [userResponse, statsResponse] = await Promise.all([
      fetchWithTimeout(`${apiBase}/user`),
      fetchStatsPhase(range, limit, mode, selectedPlaylist.id, 'first'),
    ]);

    if (userResponse.status === 401 && !demo) {
      setLeavingForConnect(true);
      router.replace('/connect');
      return;
    }

    if (userResponse.ok) {
      const userData = await userResponse.json();
      setUser(userData);
      if (!demo) {
        setActiveUser(userData.id);
        void observeLogin(userData).finally(() => setJournalTick(tick => tick + 1));
      }
    } else if (!demo) {
      noteApiCall('user', false);
    }

    if (statsResponse.ok) {
      const first = await statsResponse.json() as Stats;
      acceptStats(first, replaceLists ? { replaceLists: true } : undefined);
      const needsRest = (limit === 'all' && first.hasOlderPlays) || range === 'all_time';
      if (needsRest) {
        const restResponse = await fetchStatsPhase(range, limit, mode, selectedPlaylist.id, 'rest');
        if (restResponse.ok) acceptStats(await restResponse.json(), replaceLists ? { replaceLists: true } : undefined);
        else if (!demo) noteApiCall('stats', false);
      }
    } else if (!demo) {
      noteApiCall('stats', false);
      setLastFetched(new Date());
    }
  }, [apiBase, acceptStats, demo, fetchStatsPhase, router, selectedPlaylist.id]);

  const clearSample = useCallback(() => {
    const wasActive = sampleIdRef.current !== null;
    sampleRequest.current += 1;
    sampleIdRef.current = null;
    setSampleId(null);
    setSampleName(null);
    if (wasActive) {
      const previous = profileBeforeSample.current?.playlist;
      setSelectedPlaylist(previous?.id ? previous : (demo ? { id: LIKED_SONGS_ID, name: 'Loved Tracks' } : PLAYLIST_PLACEHOLDER));
    }
    return wasActive;
  }, [demo]);

  const loadSample = useCallback(async (id: string) => {
    const request = ++sampleRequest.current;
    if (!sampleIdRef.current) profileBeforeSample.current = { mode: dataMode, playlist: selectedPlaylist };
    const response = await fetchWithTimeout(`/api/dev/sample-playlists?id=${encodeURIComponent(id)}`);
    if (!response.ok) throw new Error('sample');
    const statsData: Stats = await response.json();
    if (request !== sampleRequest.current) return;
    sampleIdRef.current = id;
    const name = statsData.playlist?.name ?? 'Sample playlist';
    setSampleId(id);
    setSampleName(name);
    setSelectedPlaylist({ id: statsData.playlist?.id ?? id, name });
    setDataMode('playlist');
    acceptStats(statsData, { replaceLists: true, record: false });
  }, [acceptStats, dataMode, selectedPlaylist]);

  useEffect(() => {
    fetchAll(timeRange, playLimit, dataMode)
      .catch((error) => {
        console.error('Error fetching data:', error);
        if (isTimeoutError(error)) return;
        router.push(demo ? '/' : '/connect');
      })
      .finally(() => setIsInitialLoading(false));
    // Only run once on mount — timeRange/playLimit/dataMode changes are handled by their own handlers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      if (sampleIdRef.current) await loadSample(sampleIdRef.current);
      else await fetchAll(timeRange, playLimit, dataMode);
    } catch (error) {
      console.error('Error refreshing data:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  const modeBeforeSample = () => {
    const mode = profileBeforeSample.current?.mode;
    return !mode || mode === 'playlist' ? 'recent' : mode;
  };

  const handleTimeRangeChange = async (newTimeRange: TimeRange) => {
    if (timeRange === newTimeRange && !sampleIdRef.current) return;
    trackViewChange('time_range', newTimeRange, profileContext({ time_range: newTimeRange }));

    const leavingSample = sampleIdRef.current !== null;
    const mode = leavingSample ? modeBeforeSample() : dataMode;
    clearSample();
    if (leavingSample) setDataMode(mode);
    setTimeRange(newTimeRange);
    setIsLoadingTimeRange(true);

    try {
      const response = await fetchStatsPhase(newTimeRange, playLimit, mode, selectedPlaylist.id, 'first');
      if (response.ok) {
        const first = await response.json() as Stats;
        acceptStats(first, leavingSample ? { replaceLists: true } : undefined);
        if ((playLimit === 'all' && first.hasOlderPlays) || newTimeRange === 'all_time') {
          const rest = await fetchStatsPhase(newTimeRange, playLimit, mode, selectedPlaylist.id, 'rest');
          if (rest.ok) acceptStats(await rest.json(), leavingSample ? { replaceLists: true } : undefined);
          else if (!demo) noteApiCall('stats', false);
        }
      } else if (!demo) {
        noteApiCall('stats', false);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setIsLoadingTimeRange(false);
    }
  };

  const handleListTimeRangeChange = async (newTimeRange: TimeRange) => {
    if (sampleIdRef.current || listTimeRange === newTimeRange) return;
    trackViewChange('list_time_range', newTimeRange, profileContext());

    setListTimeRange(newTimeRange);
    setIsLoadingLists(true);

    try {
      const response = await fetchStatsPhase(newTimeRange, playLimit, 'topArtists', selectedPlaylist.id, 'first');
      if (response.ok) {
        const data: Stats = await response.json();
        const painted = applyCachedArtwork(data);
        setRankedLists({
          topArtists: painted.topArtists,
          topTracks: painted.topTracks,
          topGenres: painted.topGenres,
        });
        setListStatsCalculated(painted.statsCalculated !== false);
        const ticket = ++artworkFill.current;
        void fillStatsArtwork(painted, next => {
          if (ticket !== artworkFill.current) return;
          setRankedLists({
            topArtists: next.topArtists,
            topTracks: next.topTracks,
            topGenres: next.topGenres,
          });
        }).catch(error => console.error('Could not fill artwork', error));
        if (newTimeRange === 'all_time') {
          const rest = await fetchStatsPhase(newTimeRange, playLimit, 'topArtists', selectedPlaylist.id, 'rest');
          if (rest.ok) {
            const full: Stats = await rest.json();
            const paintedFull = applyCachedArtwork(full);
            setRankedLists({
              topArtists: paintedFull.topArtists,
              topTracks: paintedFull.topTracks,
              topGenres: paintedFull.topGenres,
            });
            setListStatsCalculated(paintedFull.statsCalculated !== false);
            const fullTicket = ++artworkFill.current;
            void fillStatsArtwork(paintedFull, next => {
              if (fullTicket !== artworkFill.current) return;
              setRankedLists({
                topArtists: next.topArtists,
                topTracks: next.topTracks,
                topGenres: next.topGenres,
              });
            }).catch(error => console.error('Could not fill artwork', error));
          } else if (!demo) {
            noteApiCall('stats', false);
          }
        }
      } else if (!demo) {
        noteApiCall('stats', false);
      }
    } catch (error) {
      console.error('Error fetching ranked lists:', error);
    } finally {
      setIsLoadingLists(false);
    }
  };

  const handlePlaylistSelect = async (playlist: PlaylistSelection) => {
    const leavingSample = sampleIdRef.current !== null;
    if (!playlist.id) return;
    if (playlist.id === LIKED_SONGS_ID && likedSongsNeedsReconnect) {
      window.location.href = '/connect';
      return;
    }
    if (!leavingSample && dataMode === 'playlist' && selectedPlaylist.id === playlist.id) return;
    const playlistSource = playlist.id === LIKED_SONGS_ID ? 'liked' : 'playlist';
    trackViewChange('source', playlistSource, profileContext({ source: playlistSource }));

    const previousMode = dataMode;
    const previousPlaylist = selectedPlaylist;
    clearSample();
    setSelectedPlaylist(playlist);
    setDataMode('playlist');
    setIsLoadingTimeRange(true);

    try {
      const response = await fetchStatsPhase(timeRange, playLimit, 'playlist', playlist.id, 'first');
      if (response.status === 403 && playlist.id === LIKED_SONGS_ID) {
        setLikedSongsNeedsReconnect(true);
        setSelectedPlaylist(previousPlaylist);
        setDataMode(previousMode);
        return;
      }
      if (!response.ok) {
        console.error('Error fetching playlist stats:', response.status);
        if (!demo) noteApiCall('stats', false);
        setSelectedPlaylist(previousPlaylist);
        setDataMode(previousMode);
        return;
      }
      const first = await response.json() as Stats;
      acceptStats(first, leavingSample ? { replaceLists: true } : undefined);
      if ((playLimit === 'all' && first.hasOlderPlays) || timeRange === 'all_time') {
        const rest = await fetchStatsPhase(timeRange, playLimit, 'playlist', playlist.id, 'rest');
        if (rest.ok) acceptStats(await rest.json(), leavingSample ? { replaceLists: true } : undefined);
        else if (!demo) noteApiCall('stats', false);
      }
    } catch (error) {
      console.error('Error fetching playlist stats:', error);
      setSelectedPlaylist(previousPlaylist);
      setDataMode(previousMode);
    } finally {
      setIsLoadingTimeRange(false);
    }
  };

  const handleDataModeChange = async (newMode: DataMode) => {
    if (newMode === 'playlist' || (dataMode === newMode && !sampleIdRef.current)) return;
    trackViewChange('source', newMode, profileContext({ source: newMode }));

    const leavingSample = clearSample();
    setDataMode(newMode);
    setIsLoadingTimeRange(true);

    try {
      const response = await fetchStatsPhase(timeRange, playLimit, newMode, selectedPlaylist.id, 'first');
      if (response.ok) {
        const first = await response.json() as Stats;
        acceptStats(first, leavingSample ? { replaceLists: true } : undefined);
        if ((playLimit === 'all' && first.hasOlderPlays) || timeRange === 'all_time') {
          const rest = await fetchStatsPhase(timeRange, playLimit, newMode, selectedPlaylist.id, 'rest');
          if (rest.ok) acceptStats(await rest.json(), leavingSample ? { replaceLists: true } : undefined);
          else if (!demo) noteApiCall('stats', false);
        }
      } else if (!demo) {
        noteApiCall('stats', false);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setIsLoadingTimeRange(false);
    }
  };

  // Format number and duration functions are now imported from @/utils

  // Genre photos from Wikidata when present, otherwise a top artist tagged with that genre
  const genreImages = useMemo(() => {
    const map = new Map<string, string>();
    const genres = rankedLists?.topGenres ?? stats?.topGenres ?? [];
    genres.forEach(item => {
      if (item.image) map.set(item.genre, item.image);
    });
    const artists = rankedLists?.topArtists ?? stats?.topArtists ?? [];
    artists.forEach(artist => {
      const imageUrl = artist.images?.[0]?.url;
      if (!imageUrl) return;
      artist.genres?.forEach(genre => {
        if (!map.has(genre)) map.set(genre, imageUrl);
      });
    });
    return map;
  }, [rankedLists, stats]);

  // Ticks periodically just to force a re-render, so the "last fetched"
  // relative-time label (e.g. "5m ago") stays fresh without user interaction.
  const [, setClockTick] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => setClockTick(t => t + 1), 30000);
    return () => clearInterval(interval);
  }, []);

  const sections = useMemo(
    () => demo ? DASHBOARD_SECTIONS.filter(section => section.id !== 'collection' && section.id !== 'badges') : DASHBOARD_SECTIONS,
    [demo],
  );

  if (isInitialLoading || leavingForConnect) {
    return <ListeningLoader demo={demo} />;
  }

  const handleLogout = () => {
    setActiveUser(null);
    localStorage.removeItem('token');
    window.location.href = demo ? '/' : '/api/auth/logout';
  };

  const handleJournalCleared = () => {
    resetObservation();
    setNews(null);
    setCollectionReveal(null);
    setBadgeReveal(null);
    setJournalTick(tick => tick + 1);
  };

  const revealToastItem = (item: ToastReveal) => {
    void (async () => {
      await scrollToSection(item.section);
      revealNonce.current += 1;
      if (item.section === 'collection') {
        setCollectionReveal({ kind: item.kind, key: item.key, nonce: revealNonce.current });
        return;
      }
      setBadgeReveal({ id: item.id, nonce: revealNonce.current });
    })();
  };

  const handleArtworkCacheCleared = async () => {
    clearClientArtworkCache();
    setIsRefreshing(true);
    try {
      if (sampleIdRef.current) {
        await loadSample(sampleIdRef.current);
        return;
      }
      await fetchAll(timeRange, playLimit, dataMode, true);
      if (listTimeRange === timeRange) return;
      const response = await fetchStatsPhase(listTimeRange, playLimit, 'topArtists', selectedPlaylist.id, listTimeRange === 'all_time' ? 'rest' : 'first');
      if (!response.ok) {
        if (!demo) noteApiCall('stats', false);
        return;
      }
      const data: Stats = await response.json();
      const painted = applyCachedArtwork(data);
      setRankedLists({
        topArtists: painted.topArtists,
        topTracks: painted.topTracks,
        topGenres: painted.topGenres,
      });
      setListStatsCalculated(painted.statsCalculated !== false);
      const ticket = ++artworkFill.current;
      void fillStatsArtwork(painted, next => {
        if (ticket !== artworkFill.current) return;
        setRankedLists({
          topArtists: next.topArtists,
          topTracks: next.topTracks,
          topGenres: next.topGenres,
        });
      }).catch(error => console.error('Could not fill artwork', error));
    } catch (error) {
      console.error('Error reloading artwork after clearing the image cache:', error);
      throw error;
    } finally {
      setIsRefreshing(false);
    }
  };

  if (!demo && user && (user.listenCount ?? 0) === 0) {
    return <ListenBrainzEmptyState username={user.display_name || user.id} />;
  }

  if (!user || !stats) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center p-6">
        <div className="text-center max-w-md">
          <h2 className="text-2xl font-bold text-white mb-4">Unable to load your data</h2>
          <p className="text-gray-300 mb-6">
            We couldn&apos;t load your ListenBrainz history. Refresh the page to try again.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
            >
              Refresh Page
            </button>
            <Link
              href="/"
              className="px-6 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors text-center"
            >
              Return Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const lists = rankedLists ?? stats;
  const listShareStats: Stats = { ...stats, ...lists, timeRange: listTimeRange, mode: 'topArtists' };

  return (
    <div className="min-h-screen bg-gray-900">
      {/* Header - Always visible */}
      <div className="bg-gray-800 shadow-lg border-b border-gray-700 sticky top-0 z-40">
        <div className="container mx-auto px-3 py-2.5 sm:px-4 sm:py-4">
          <div className="flex items-center gap-2 sm:gap-4">
            <Link href="/" aria-label="MuseVibe home" className="flex items-center gap-3 shrink-0">
              <div className="relative w-9 h-9 sm:w-10 sm:h-10">
                <Image
                  src="/musevibe-logo.png"
                  alt=""
                  fill
                  className="object-contain"
                  sizes="40px"
                />
              </div>
              <span className="hidden sm:inline text-2xl font-black tracking-tight text-violet-300">
                {SITE_WORDMARK}
              </span>
            </Link>

            <div className="flex-1 flex justify-center min-w-0">
              <NowPlayingWidget endpoint={`${apiBase}/player/current`} />
            </div>

            <SectionJumpMenu sections={sections} />

            <div className="flex items-center bg-gray-900/60 border border-gray-700/50 rounded-full p-1 sm:p-1.5 shrink-0">
              <DropdownMenu.Root>
                <DropdownMenu.Trigger asChild>
                  <button
                    className="flex items-center gap-2 rounded-full sm:pr-2 py-0.5 hover:bg-gray-700/50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500"
                    aria-label="Account menu"
                  >
                    {user.images?.[0]?.url ? (
                      <div className="relative w-8 h-8 rounded-full overflow-hidden border-2 border-green-500 shrink-0">
                        <Image
                          src={user.images[0].url}
                          alt={user.display_name || 'Profile'}
                          fill
                          className="object-cover"
                          sizes="32px"
                        />
                      </div>
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-green-900/30 border-2 border-green-500 flex items-center justify-center shrink-0">
                        <User className="w-4 h-4 text-green-400" />
                      </div>
                    )}
                    <span className="text-sm text-gray-200 hidden sm:inline">
                      {user.display_name?.split(' ')[0]}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-gray-400 hidden sm:inline" />
                  </button>
                </DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                  <DropdownMenu.Content
                    align="end"
                    sideOffset={8}
                    className="min-w-[240px] bg-gray-800 border border-gray-700 rounded-lg shadow-xl py-1 z-50"
                  >
                    <div className="px-3 py-2 text-sm text-gray-300 border-b border-gray-700">
                      Welcome, {user.display_name}
                    </div>
                    <DropdownMenu.Item asChild>
                      <Link
                        href="/about"
                        className="flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:bg-gray-700 hover:text-white transition-colors cursor-pointer outline-none"
                      >
                        <Info className="w-4 h-4" />
                        About
                      </Link>
                    </DropdownMenu.Item>
                    <DropdownMenu.Item
                      onSelect={() => setSettingsOpen(true)}
                      className="flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:bg-gray-700 hover:text-white transition-colors cursor-pointer outline-none"
                    >
                      <Settings className="w-4 h-4" />
                      Settings
                    </DropdownMenu.Item>
                    {isDev && (
                      <DropdownMenu.Item
                        onSelect={() => setSampleDialogOpen(true)}
                        className="flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:bg-gray-700 hover:text-white transition-colors cursor-pointer outline-none"
                      >
                        <Library className="w-4 h-4" />
                        Sample playlists
                      </DropdownMenu.Item>
                    )}
                    <DropdownMenu.Item asChild>
                      <a
                        href={TIP_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => trackEvent('tip', { action: 'click', placement: 'menu' })}
                        className="flex items-center gap-2 px-3 py-2 text-sm text-amber-200 hover:bg-gray-700 hover:text-amber-100 transition-colors cursor-pointer outline-none"
                      >
                        <Coffee className="w-4 h-4" />
                        Tip jar
                      </a>
                    </DropdownMenu.Item>
                    <DropdownMenu.Item asChild>
                      <a
                        href="mailto:support@metamodernmonkey.com?subject=MuseVibe%20feedback"
                        className="flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:bg-gray-700 hover:text-white transition-colors cursor-pointer outline-none"
                      >
                        <Mail className="w-4 h-4" />
                        Feedback
                      </a>
                    </DropdownMenu.Item>
                    <DropdownMenu.Item
                      onSelect={handleLogout}
                      className="flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:bg-gray-700 hover:text-white transition-colors cursor-pointer outline-none"
                    >
                      <LogOut className="w-4 h-4" />
                      {demo ? 'Back to home' : 'Logout'}
                    </DropdownMenu.Item>
                  </DropdownMenu.Content>
                </DropdownMenu.Portal>
              </DropdownMenu.Root>
            </div>
          </div>
        </div>
      </div>

      {sampleName && (
        <div className="border-b border-amber-500/30 bg-amber-950/80 text-amber-100">
          <div className="container mx-auto px-4 py-2 flex flex-col sm:flex-row items-center justify-center gap-x-4 gap-y-1.5 text-sm text-center">
            <span>Dev sample: {sampleName}. Frozen coverage tracks, scored with the current model.</span>
            <button
              type="button"
              onClick={() => {
                const returnMode = modeBeforeSample();
                clearSample();
                setDataMode(returnMode);
                setIsLoadingTimeRange(true);
                fetchAll(timeRange, playLimit, returnMode, true)
                  .catch(error => console.error('Error leaving sample playlist:', error))
                  .finally(() => setIsLoadingTimeRange(false));
              }}
              className="shrink-0 rounded-full bg-amber-100 px-3 py-1 font-semibold text-amber-950 hover:bg-white transition-colors"
            >
              Back to this profile
            </button>
          </div>
        </div>
      )}

      {demo && (
        <div className="bg-gradient-to-r from-violet-600 via-fuchsia-600 to-green-500 text-white">
          <div className="container mx-auto px-4 py-2.5 flex flex-col sm:flex-row items-center justify-center gap-x-4 gap-y-1.5 text-sm text-center">
            <span className="flex items-center gap-2 font-medium">
              <Sparkles className="w-4 h-4 shrink-0" />
              You&apos;re peeking at {user.display_name}&apos;s profile. Sam is pretend, but the music is real.
            </span>
            <a
              href="/connect"
              className="shrink-0 rounded-full bg-white/95 text-gray-900 font-semibold px-3 py-1 hover:bg-white transition-colors"
            >
              See your own stats
            </a>
          </div>
        </div>
      )}

      <div className="container mx-auto px-3 py-5 sm:px-4 sm:py-8">
        {/* Recently Played Stats */}
        <div id="profile" className="mb-6 sm:mb-8 scroll-mt-20 sm:scroll-mt-24">
          <MusicProfile
            stats={stats}
            isLoadingTimeRange={isLoadingTimeRange}
            playLimit={playLimit}
            lastFetched={lastFetched}
            isRefreshing={isRefreshing}
            onRefresh={handleRefresh}
            timeRange={timeRange}
            onTimeRangeChange={handleTimeRangeChange}
            dataMode={dataMode}
            onDataModeChange={handleDataModeChange}
            selectedPlaylist={selectedPlaylist}
            onPlaylistSelect={handlePlaylistSelect}
            onPlaylistResolved={setSelectedPlaylist}
            likedSongsNeedsReconnect={likedSongsNeedsReconnect}
            onLikedSongsNeedsReconnect={setLikedSongsNeedsReconnect}
            demo={demo}
            onPlayLimitChange={async (newLimit) => {
              trackViewChange('play_limit', String(newLimit), profileContext({ play_limit: newLimit }));
              const leavingSample = sampleIdRef.current !== null;
              const mode = leavingSample ? modeBeforeSample() : dataMode;
              clearSample();
              if (leavingSample) setDataMode(mode);
              setPlayLimit(newLimit);
              setIsLoadingTimeRange(true);
              try {
                const response = await fetchStatsPhase(timeRange, newLimit, mode, selectedPlaylist.id, 'first');
                if (response.ok) {
                  const first = await response.json() as Stats;
                  acceptStats(first, leavingSample ? { replaceLists: true } : undefined);
                  if ((newLimit === 'all' && first.hasOlderPlays) || timeRange === 'all_time') {
                    const rest = await fetchStatsPhase(timeRange, newLimit, mode, selectedPlaylist.id, 'rest');
                    if (rest.ok) acceptStats(await rest.json(), leavingSample ? { replaceLists: true } : undefined);
                    else if (!demo) noteApiCall('stats', false);
                  }
                } else if (!demo) {
                  noteApiCall('stats', false);
                }
              } catch (error) {
                console.error('Error fetching stats with new limit:', error);
              } finally {
                setIsLoadingTimeRange(false);
              }
            }}
          />
        </div>

        {/* Top Artists */}
        <div id="artists" className="scroll-mt-20 sm:scroll-mt-24 bg-gray-800 rounded-xl p-4 sm:p-6 shadow-lg border border-gray-700 mb-6 sm:mb-8">
          <div className="mb-4 sm:mb-6 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Star className="w-5 h-5 text-yellow-400" />
              Top Artists
            </h2>
            <div className="flex items-center gap-2">
              {lists.topArtists.length > 0 && (
                <SectionShareButton onClick={() => setListShare(topArtistsShare(listShareStats))} />
              )}
              <TimeRangeToggle
                value={listTimeRange}
                onChange={handleListTimeRangeChange}
                disabled={isLoadingLists || sampleName !== null}
                isLoading={isLoadingLists}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6 mb-4">
            {lists.topArtists.slice(0, showAllArtists ? lists.topArtists.length : ARTISTS_TO_SHOW).map((artist, index) => {
              const recentPlays = artist.recentPlays;
              const imageUrl = artist.images?.[0]?.url;
              const artistUrl = artistOutboundUrl(artist);

              return (
                <a
                  key={artist.id}
                  href={artistUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${artist.name} on ${outboundSiteName(artistUrl)}`}
                  onClick={() => trackOutboundOpen('artist')}
                  className="group relative block h-36 sm:h-48 rounded-xl overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1"
                >
                  <ArtworkImg
                    src={imageUrl}
                    alt={artist.name}
                    seed={`artist:${artist.id}:${artist.name}`}
                    title={artist.images?.[0]?.credit}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <PlayOverlay />
                  {index < 3 && (
                    <div className="absolute top-2 left-2 sm:top-3 sm:left-3 z-10">
                      <RankMark rank={(index + 1) as 1 | 2 | 3} />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex flex-col justify-end p-3 sm:p-4">
                      <h3 className="font-bold text-white text-base leading-tight sm:text-lg line-clamp-2">{artist.name}</h3>
                      {recentPlays > 0 && (
                        <p className="text-xs sm:text-sm text-gray-300">
                          {recentPlays} recent {recentPlays === 1 ? 'play' : 'plays'}
                        </p>
                      )}
                  </div>
                </a>
              );
            })}
          </div>
          {listStatsCalculated === false ? (
            <StatsNotReady timeRange={listTimeRange} onShowAllTime={() => handleListTimeRangeChange('all_time')} />
          ) : lists.topArtists.length === 0 && (
            <p className="text-sm text-gray-400">No artists in this range. Try All time if the latest listens are older.</p>
          )}
          {lists.topArtists.length > ARTISTS_TO_SHOW && (
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                onClick={() => { trackListExpand('artists', !showAllArtists); setShowAllArtists(!showAllArtists); }}
                className="text-sm text-gray-300 hover:text-white px-4 py-2 rounded-full border border-gray-600 hover:border-gray-400 transition-colors bg-gray-800/50 hover:bg-gray-700/50"
              >
                {showAllArtists ? 'Show Less' : `Show All ${lists.topArtists.length} Artists`}
              </button>
            </div>
          )}
        </div>

        {/* Top Tracks */}
        <div id="tracks" className="scroll-mt-20 sm:scroll-mt-24 bg-gray-800 rounded-xl p-4 sm:p-6 shadow-lg border border-gray-700 mb-6 sm:mb-8">
          <div className="mb-4 sm:mb-6 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-green-400" />
              Top Tracks
            </h2>
            <div className="flex items-center gap-2">
              {lists.topTracks.length > 0 && (
                <SectionShareButton onClick={() => setListShare(topTracksShare(listShareStats))} />
              )}
              <TimeRangeToggle
                value={listTimeRange}
                onChange={handleListTimeRangeChange}
                disabled={isLoadingLists || sampleName !== null}
                isLoading={isLoadingLists}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-4 mb-4">
            {lists.topTracks.slice(0, showAllTracks ? lists.topTracks.length : TRACKS_TO_SHOW).map((track, index) => {
              const recentPlays = track.recentPlays;
              const lastPlayed = track.lastPlayed ? new Date(track.lastPlayed) : null;
              const daysAgo = lastPlayed ? Math.floor((Date.now() - lastPlayed.getTime()) / (1000 * 60 * 60 * 24)) : null;
              const albumImage = track.album?.images?.[0]?.url;
              const trackUrl = trackOutboundUrl(track);

              return (
                <a
                  key={track.id}
                  href={trackUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${track.name} on ${outboundSiteName(trackUrl)}`}
                  onClick={() => trackOutboundOpen('track')}
                  className="group relative block h-24 sm:h-32 rounded-xl overflow-hidden bg-gray-700/50 hover:bg-gray-700 transition-all duration-300"
                >
                  <div className="absolute inset-0 flex items-center p-3 gap-3 sm:p-4 sm:gap-4">
                    <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-lg bg-gray-600 flex items-center justify-center overflow-hidden shrink-0">
                      <ArtworkImg
                        src={albumImage}
                        alt={track.album.name}
                        seed={`track:${track.id}:${track.name}`}
                        title={track.album?.images?.[0]?.credit}
                        className="w-full h-full object-cover rounded-lg shadow-md"
                      />
                      <PlayOverlay size="sm" />
                    </div>
                    <div className={`flex-1 min-w-0 ${index < 3 ? 'pr-5' : ''}`}>
                      <h3 className="font-medium text-white truncate">{track.name}</h3>
                      <p className="text-sm text-gray-300 truncate">
                        {track.artists.map(a => a.name).join(', ')}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        {recentPlays > 0 && (
                          <span className="text-xs bg-green-900/50 text-green-300 px-2 py-0.5 rounded-full">
                            {recentPlays} recent {recentPlays === 1 ? 'play' : 'plays'}
                          </span>
                        )}
                        {daysAgo !== null && (
                          <span className="text-xs bg-gray-700/80 text-gray-300 px-2 py-0.5 rounded-full">
                            {daysAgo === 0 ? 'Today' : `${daysAgo}d ago`}
                          </span>
                        )}
                      </div>
                    </div>
                    {index < 3 && (
                      <div className="absolute top-2 right-2 z-10">
                        <RankMark rank={(index + 1) as 1 | 2 | 3} size="sm" />
                      </div>
                    )}
                  </div>
                </a>
              );
            })}
          </div>
          {listStatsCalculated === false ? (
            <StatsNotReady timeRange={listTimeRange} onShowAllTime={() => handleListTimeRangeChange('all_time')} />
          ) : lists.topTracks.length === 0 && (
            <p className="text-sm text-gray-400">No tracks in this range. Try All time if the latest listens are older.</p>
          )}
          {lists.topTracks.length > TRACKS_TO_SHOW && (
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                onClick={() => { trackListExpand('tracks', !showAllTracks); setShowAllTracks(!showAllTracks); }}
                className="text-sm text-gray-300 hover:text-white px-4 py-2 rounded-full border border-gray-600 hover:border-gray-400 transition-colors bg-gray-800/50 hover:bg-gray-700/50"
              >
                {showAllTracks ? 'Show Less' : `Show All ${lists.topTracks.length} Tracks`}
              </button>
            </div>
          )}
        </div>

        {/* Top Genres */}
        <div id="genres" className="scroll-mt-20 sm:scroll-mt-24 bg-gray-800 rounded-xl p-4 sm:p-6 shadow-lg border border-gray-700 mb-6 sm:mb-8">
          <div className="mb-4 sm:mb-6 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-purple-400" />
              Top Genres
            </h2>
            <div className="flex items-center gap-2">
              {lists.topGenres.length > 0 && (
                <SectionShareButton onClick={() => setListShare(topGenresShare(listShareStats, genreImages))} />
              )}
              <TimeRangeToggle
                value={listTimeRange}
                onChange={handleListTimeRangeChange}
                disabled={isLoadingLists || sampleName !== null}
                isLoading={isLoadingLists}
              />
            </div>
          </div>

          {/* Genre Cards Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-4 mb-4">
            {lists.topGenres.slice(0, showAllGenres ? lists.topGenres.length : GENRES_TO_SHOW).map(({ genre, count, image, imageCredit }, index) => {
              const colorClass = getGenreColorClass(genre, 'bg');
              const percentage = Math.round((count / lists.topGenres[0]?.count) * 100);
              const imageUrl = image || genreImages.get(genre);

              return (
                <a
                  key={genre}
                  href={genreOutboundUrl(genre)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${genre} on MusicBrainz`}
                  onClick={() => trackOutboundOpen('genre')}
                  className="relative bg-gray-800/40 hover:bg-gray-800/80 border border-gray-700/50 rounded-lg p-3 sm:p-4 transition-colors group block"
                >
                  {index < 3 && (
                    <div className="absolute top-2 right-2 z-10">
                      <RankMark rank={(index + 1) as 1 | 2 | 3} size="sm" />
                    </div>
                  )}
                  <div className="flex items-center gap-2 sm:gap-3 mb-2">
                    <div className="relative w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-gray-700 flex items-center justify-center overflow-hidden shrink-0">
                      <ArtworkImg
                        src={imageUrl}
                        alt={genre}
                        seed={`genre:${genre}`}
                        title={imageCredit}
                        className="w-full h-full object-cover"
                      />
                      <PlayOverlay size="sm" />
                    </div>
                    <div className={`min-w-0 flex-1 ${index < 3 ? 'pr-6' : ''}`}>
                      <h3 className="text-sm sm:text-base font-medium text-white capitalize truncate">
                        {genre}
                      </h3>
                      <span className="text-xs text-gray-300">
                        {count} {count === 1 ? 'artist' : 'artists'}
                      </span>
                    </div>
                  </div>

                  <div className="w-full bg-gray-700/50 rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${colorClass}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </a>
              );
            })}
          </div>

          {listStatsCalculated === false ? (
            <StatsNotReady timeRange={listTimeRange} onShowAllTime={() => handleListTimeRangeChange('all_time')} />
          ) : lists.topGenres.length === 0 && (
            <p className="text-sm text-gray-400">No genres in this range. Try All time if the latest listens are older.</p>
          )}

          {/* Show More/Less Button */}
          {lists.topGenres.length > GENRES_TO_SHOW && (
            <div className="mt-6 flex justify-center">
              <button
                onClick={() => { trackListExpand('genres', !showAllGenres); setShowAllGenres(!showAllGenres); }}
                className="text-sm text-gray-300 hover:text-white px-4 py-2 rounded-full border border-gray-600 hover:border-gray-400 transition-colors bg-gray-800/50 hover:bg-gray-700/50"
              >
                {showAllGenres ? 'Show Less' : `Show All ${lists.topGenres.length} Genres`}
              </button>
            </div>
          )}
        </div>

        <div id="story" className="mb-6 sm:mb-8 scroll-mt-20 sm:scroll-mt-24">
          <FunStats stats={stats} onShare={setListShare} />
        </div>

        {!demo && (
          <div className="mb-6 space-y-6 sm:mb-8 sm:space-y-8">
            <div id="collection" className="scroll-mt-20 sm:scroll-mt-24 rounded-2xl border border-gray-700 bg-gray-800 p-4 shadow-lg sm:p-8">
              <h2 className="flex items-center gap-2 text-2xl font-bold text-white">
                <LayoutGrid className="h-6 w-6 text-fuchsia-300" />
                Collection
              </h2>
              <p className="mt-1 mb-6 text-sm text-gray-400">
                Vibes and personas this account has landed on. Personas you have not found stay hidden.
              </p>
              <UnlockBoard userId={user.id} refreshKey={journalTick} openRequest={collectionReveal} />
            </div>
            <div id="badges" className="scroll-mt-20 sm:scroll-mt-24 rounded-2xl border border-gray-700 bg-gray-800 p-4 shadow-lg sm:p-8">
              <div className="mb-6 flex items-start justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-2xl font-bold text-white">
                    <Medal className="h-6 w-6 text-amber-300" />
                    Badges
                  </h2>
                  <p className="mt-1 text-sm text-gray-400">
                    For this ListenBrainz account, on this browser. Another account signed in here keeps its own.
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {badgeCounts && badgeCounts.total > 0 && (
                    <UnlockMeter found={badgeCounts.found} total={badgeCounts.total} accent="#fbbf24" label="badges" />
                  )}
                  {badgeShare && (
                    <SectionShareButton onClick={() => setListShare(badgeShare)} />
                  )}
                </div>
              </div>
              <AchievementBoard userId={user.id} refreshKey={journalTick} onShareContent={setBadgeShare} onCounts={onBadgeCounts} openRequest={badgeReveal} />
            </div>
          </div>
        )}

        {/* Rankings */}
        <div id="time" className="mb-6 sm:mb-8 scroll-mt-20 sm:scroll-mt-24">
          <Rankings stats={stats} demo={demo} onShare={setListShare} />
        </div>

      </div>

      <AnimatePresence>
        {news && (
          <AchievementPopup
            key="unlock-toast"
            news={news}
            onClose={() => setNews(null)}
            onReveal={revealToastItem}
          />
        )}
      </AnimatePresence>
      <ShareModal content={listShare} onClose={() => setListShare(null)} />
      <TipNudge enabled={!demo} />
      {isDev && (
        <SamplePlaylistDialog
          open={sampleDialogOpen}
          activeId={sampleId}
          onLoad={loadSample}
          onClose={() => setSampleDialogOpen(false)}
        />
      )}
      {user && (
        <SettingsDialog
          open={settingsOpen}
          demo={demo}
          isDev={isDev}
          displayName={user.display_name || 'this account'}
          userId={user.id}
          journalTick={journalTick}
          debugPanelEnabled={debugPanelEnabled}
          onDebugChange={setDebugPanelEnabled}
          onJournalCleared={handleJournalCleared}
          onArtworkCacheCleared={handleArtworkCacheCleared}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {isDev && debugPanelEnabled && (
        <GenreDebugPanel
          debugData={stats.debugGenreData}
          overallCoverage={stats.overview.genreCoverage}
          isLoading={isLoadingTimeRange}
          isOpen={debugPanelOpen}
          onOpenChange={setDebugPanelOpen}
        />
      )}
    </div>
  );
}
