import React, { useMemo, useState } from "react";
import { Award, BarChart, Activity, Star, Gem, User, Users, Palette } from "lucide-react";
import { SequenceNavigator } from "./SequenceNavigator";
import { MusicVibes } from "./MusicVibes";
import { SpectrumCard, getVACRSRange } from "./SpectrumCard";
import { SpectrumDimensionBars } from "./SpectrumDimensionBars";
import { Stats } from "@/types";
import { PopularityCard } from "./PopularityCard";
import { PopularityHistogram } from "./PopularityHistogram";
import { PersonaCard } from "./PersonaCard";
import { FlowCardD3, CHART_MODE_TITLES, CHART_MODE_DESCRIPTIONS } from "./FlowCardD3";
import { FlowStreamChart, FlowChartMode, FlowTrack } from "./FlowStreamChart";
import { FlowLegend } from "./FlowLegend";
import { ShareModal } from "../ShareModal";
import { ShareContent } from "../ShareCardTemplate";
import { ImageBadge } from "../ImageBadge";
import { findBestMatchingVibe } from "@/utils/musicVibesAnalyzer";
import { analyzePopularity, getPopularityExtremes } from "@/utils/popularity";
import { getUserPersona, personaPortraitSrc } from "@/utils/musicPersonas";
import { darkenHex } from "@/utils/color";
import { CARD_THEMES } from "@/utils/cardThemes";
import { trackCardView } from "@/lib/analytics";

interface WrappedMusicProfileProps {
  stats: Stats;
  isLoadingTimeRange: boolean;
  playLimit: import('@/lib/timeRanges').PlayWindow;
  onPlayLimitChange: (limit: import('@/lib/timeRanges').PlayWindow) => void;
}

const CARD_ITEMS = [
  { label: "Vibes", icon: Award },
  { label: "Spectrum", icon: BarChart },
  { label: "Flow", icon: Activity },
  { label: "Popularity", icon: Star },
  { label: "Persona", icon: User },
];

function CircularVisual({ children, glow }: { children: React.ReactNode; glow: string }) {
  return (
    <div
      className="w-48 h-48 rounded-full overflow-hidden border-4 border-white/10"
      style={{ boxShadow: `0 0 60px ${glow}50` }}
    >
      {children}
    </div>
  );
}

export function WrappedMusicProfile({ stats, isLoadingTimeRange, playLimit, onPlayLimitChange }: WrappedMusicProfileProps) {
  const [currentCard, setCurrentCard] = useState(0);
  const [shareOpen, setShareOpen] = useState(false);
  const [flowChartMode, setFlowChartMode] = useState<FlowChartMode>('genres');

  const showCollectionCounts = stats.mode === 'recent' || stats.mode === 'playlist';
  const countLabel = stats.mode === 'playlist' ? 'songs' : 'recent plays';

  const recentlyPlayedGenres = useMemo(() => stats.recentlyPlayed.map(t => {
    const artistId = t.track.artists[0]?.id;
    const fullArtist = artistId ? stats.artists.find(a => a.artist.id === artistId) : undefined;
    return fullArtist ? fullArtist.genres : [];
  }), [stats]);

  const flowTracks: FlowTrack[] = useMemo(() => {
    if (stats.mode === 'playlist') {
      return stats.tracks.map((t, index) => {
        const artistId = t.track.artists[0]?.id;
        const fullArtist = artistId ? stats.artists.find(a => a.artist.id === artistId) : undefined;
        const addedAt = t.lastPlayed || t.firstPlayed;
        return {
          playedAt: addedAt && !Number.isNaN(Date.parse(addedAt))
            ? addedAt
            : new Date(Date.now() - index * 1000).toISOString(),
          genres: fullArtist?.genres || [],
          track: t.track.name,
          artist: t.track.artists?.[0]?.name || "",
          image: t.track.album?.images?.[0]?.url,
        };
      });
    }

    return stats.recentlyPlayed.map((t, i) => ({
      playedAt: t.played_at,
      genres: recentlyPlayedGenres[i] || [],
      track: t.track.name,
      artist: t.track.artists?.[0]?.name || "",
      image: t.track.album?.images?.[0]?.url,
    }));
  }, [stats, recentlyPlayedGenres]);

  const genreImages = useMemo(() => {
    const genreMap = new Map<string, string>();

    stats.tracks.forEach(t => {
      t.track.artists.forEach(artist => {
        const fullArtist = stats.artists.find(a => a.artist.id === artist.id);
        if (fullArtist) {
          fullArtist.genres.forEach(genre => {
            if (!genreMap.has(genre) && t.track.album?.images?.[0]?.url) {
              genreMap.set(genre, t.track.album.images[0].url);
            }
          });
        }
      });
    });
    return genreMap;
  }, [stats]);

  const topArtist = useMemo(() => stats.artists.length > 0 ? {
    name: stats.artists[0].artist.name,
    image: stats.artists[0].artist.images?.[0]?.url,
    ...(showCollectionCounts ? { count: stats.artists[0].playCount } : {}),
  } : undefined, [stats, showCollectionCounts]);

  const topGenre = useMemo(() => stats.genres.length > 0 ? {
    name: stats.genres[0].genre,
    ...(showCollectionCounts ? { count: stats.genres[0].playCount } : {}),
    image: stats.genres[0].image || genreImages.get(stats.genres[0].genre),
  } : undefined, [stats, genreImages, showCollectionCounts]);

  // A purpose-built summary of whichever card is active, used to render the
  // shareable graphic (not a screenshot of the live interactive card). Each
  // case reuses the same visual component the live card renders, rather than
  // re-creating the chart/emblem.
  const shareContent = useMemo((): ShareContent => {
    const vibeEyebrow = stats.mode === 'playlist'
      ? 'Your Playlist Vibe'
      : stats.mode === 'recent'
      ? 'Your Current Vibe'
      : 'Your Top Vibe';
    switch (currentCard) {
      case 0: {
        const { vibe, matchPercentage } = findBestMatchingVibe(stats.genres);
        return {
          eyebrow: vibeEyebrow,
          title: vibe.name,
          value: `${Math.round(matchPercentage)}% Match`,
          description: vibe.description,
          rarity: vibe.rarity,
          color: vibe.color,
          visual: (
            <div className="flex items-center justify-center gap-3">
              {topArtist && (
                <ImageBadge
                  {...topArtist}
                  title="Top Artist"
                  color="#a78bfa"
                  icon={Users}
                  className="scale-90 mt-9"
                  countLabel={countLabel}
                />
              )}
              {vibe.image && (
                <CircularVisual glow={vibe.color.light}>
                  <img src={vibe.image} alt={vibe.name} className="w-full h-full object-cover" />
                </CircularVisual>
              )}
              {topGenre && (
                <ImageBadge
                  {...topGenre}
                  title="Top Genre"
                  color="#60a5fa"
                  icon={Palette}
                  className="scale-90 mt-9"
                  countLabel={countLabel}
                />
              )}
            </div>
          ),
        };
      }
      case 1: {
        const { rangeScore } = getVACRSRange(stats.genres);
        return {
          eyebrow: 'Genre Spectrum',
          title: 'Sonic Range',
          value: `${Math.round(rangeScore)}%`,
          description: 'How your listening spreads across valence, arousal, complexity, rawness, and social presence.',
          color: CARD_THEMES.spectrum,
          visual: <SpectrumDimensionBars genreStats={stats.genres} interactive={false} compact showPlayCounts={showCollectionCounts} countLabel={countLabel} />,
        };
      }
      case 2: {
        return {
          eyebrow: 'Listening Flow',
          title: CHART_MODE_TITLES[flowChartMode],
          description: stats.mode === 'playlist'
            ? 'How this playlist shifts as songs were added.'
            : stats.mode === 'recent'
            ? CHART_MODE_DESCRIPTIONS[flowChartMode]
            : flowChartMode === 'genres'
            ? 'Tracks how your top genres ebb and flow across this list.'
            : CHART_MODE_DESCRIPTIONS[flowChartMode],
          color: CARD_THEMES.flow,
          visual: (
            <div className="flex flex-col items-center gap-4">
              <FlowStreamChart tracks={flowTracks} chartMode={flowChartMode} width={480} height={260} />
              <FlowLegend tracks={flowTracks} chartMode={flowChartMode} />
            </div>
          ),
        };
      }
      case 3: {
        const tracks = stats.tracks.map(t => t.track);
        if (tracks.length === 0) {
          return {
            eyebrow: 'Track Popularity',
            title: 'No tracks',
            description: 'Not enough songs to analyze popularity.',
            color: CARD_THEMES.popularity,
          };
        }
        const popularity = analyzePopularity(tracks);
        const { mostPopularTrack, leastPopularTrack, mostPopularCount, leastPopularCount } = getPopularityExtremes(tracks);
        return {
          eyebrow: 'Track Popularity',
          title: popularity.label,
          value: `${popularity.range[0]}–${popularity.range[1]}% range`,
          description: popularity.description,
          color: CARD_THEMES.popularity,
          visual: (
            <div className="flex items-center justify-center gap-3">
              <ImageBadge
                title="Most Niche"
                name={leastPopularTrack.name}
                subtitle={leastPopularTrack.artists?.[0]?.name}
                image={leastPopularTrack.album?.images?.[0]?.url}
                count={leastPopularCount}
                countLabel="tracks"
                color="#818cf8"
                icon={Gem}
                className="scale-75"
                percent={Math.round(leastPopularTrack.popularity || 0)}
              />
              <div className="flex flex-col items-center">
                <PopularityHistogram tracks={tracks} interactive={false} />
                <div className="flex justify-between w-full mt-2 text-xs text-white/60" style={{ maxWidth: 320 }}>
                  <span className="text-left">Niche</span>
                  <span className="text-right">Popular</span>
                </div>
              </div>
              <ImageBadge
                title="Most Popular"
                name={mostPopularTrack.name}
                subtitle={mostPopularTrack.artists?.[0]?.name}
                image={mostPopularTrack.album?.images?.[0]?.url}
                count={mostPopularCount}
                countLabel="tracks"
                color="#f472b6"
                icon={Star}
                className="scale-75"
                percent={Math.round(mostPopularTrack.popularity || 0)}
              />
            </div>
          ),
        };
      }
      case 4:
      default: {
        const persona = getUserPersona(stats);
        const colors = { light: persona.color, dark: darkenHex(persona.color, 0.6) };
        return {
          eyebrow: 'Your Listener Persona',
          title: persona.name,
          description: persona.description,
          rarity: persona.rarity,
          color: colors,
          visual: (
            <CircularVisual glow={colors.light}>
              <img src={personaPortraitSrc(persona.id)} alt="" className="h-full w-full object-cover" />
            </CircularVisual>
          ),
        };
      }
    }
  }, [currentCard, stats, flowTracks, topArtist, topGenre, flowChartMode, showCollectionCounts, countLabel]);

  const openShare = () => setShareOpen(true);

  return (
    <div className="space-y-6">
      <SequenceNavigator
        current={currentCard}
        setCurrent={(index: number) => {
          setCurrentCard(index);
          trackCardView(CARD_ITEMS[index]?.label ?? String(index), { source: stats.mode });
        }}
        items={CARD_ITEMS}
        className="mb-2"
      />
      <div>
        {stats.mode === 'playlist' && stats.tracks.length === 0 ? (
          <p className="text-sm text-white/50 py-8 text-center">This playlist has no songs to analyze.</p>
        ) : (
          <>
            {currentCard === 0 && (
              <MusicVibes
                genreStats={stats.genres}
                topArtist={topArtist}
                topGenre={topGenre}
                onShare={openShare}
                mode={stats.mode}
              />
            )}
            {currentCard === 1 && (
              <SpectrumCard genreStats={stats.genres} onShare={openShare} stats={stats} />
            )}
            {currentCard === 2 && (
              <FlowCardD3 tracks={flowTracks} onShare={openShare} onChartModeChange={setFlowChartMode} mode={stats.mode} />
            )}
            {currentCard === 3 && (
              <PopularityCard tracks={stats.tracks.map(t => t.track)} onShare={openShare} stats={stats} />
            )}
            {currentCard === 4 && (
              <PersonaCard stats={stats} onShare={openShare} />
            )}
          </>
        )}
      </div>

      <ShareModal content={shareOpen ? shareContent : null} onClose={() => setShareOpen(false)} />
    </div>
  );
}
