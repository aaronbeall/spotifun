import { EraSnapshot, Stats, TimeRange } from '@/types';
import { timeRangePhrase } from '@/lib/timeRanges';
import { calculateWeightedVACRSScore } from './musicClassification';
import { playsPerDay } from './playsPerDay';
import { getUserPersona, personaPortraitSrc } from './musicPersonas';

export type StoryKind =
  | 'persona'
  | 'replay'
  | 'once'
  | 'run'
  | 'hour'
  | 'window'
  | 'years'
  | 'built'
  | 'drift'
  | 'length'
  | 'lead'
  | 'empty';

export interface StorySlide {
  id: string;
  kind: StoryKind;
  kicker: string;
  headline: string;
  detail: string;
  accent?: string;
  /** 0–1 rarity when the slide is a vibe or persona. */
  rarity?: number;
  hour?: number;
  hourCount?: number;
  hourTotal?: number;
  /** Minute of the day for each recent play, midnight = 0. One entry per song. */
  plays?: number[];
  runCount?: number;
  replayCount?: number;
  yearFrom?: number;
  yearTo?: number;
  yearFromTitle?: string;
  yearToTitle?: string;
  earlyPopularity?: number;
  latePopularity?: number;
  /** One cover, portrait, or artist photo when the slide is about a single thing. */
  image?: string;
  /** Several covers when the slide compares or samples the view. */
  images?: string[];
}

export type FindingKind = 'replay' | 'streak' | 'deepcut' | 'span' | 'coverage';

export interface Finding {
  id: string;
  kind: FindingKind;
  hit: boolean;
  title: string;
  fact: string;
  detail: string;
  count?: number;
  from?: number;
  to?: number;
  name?: string;
  artist?: string;
  percent?: number;
  image?: string;
  images?: string[];
}

export interface ViewSnapshot {
  label: string;
  popularity: number;
  genreDiversity: number;
  valence: number;
  arousal: number;
  /** Plays per day for the open view. Null when that view has no listen window. */
  playsPerDay: number | null;
  /** False when the open view has no songs or artists to plot. */
  plot: boolean;
}

export type ShiftMetric = 'popularity' | 'genreDiversity' | 'valence' | 'arousal';

export interface ShiftRead {
  sentence: string;
  standout: ShiftMetric | null;
  baselineLabel: string;
  deltas: Record<ShiftMetric, number>;
}

const YEAR_STORY_SPAN = 8;
const YEAR_FINDING_SPAN = 20;
const DEEP_CUT = 20;
const REPLAY_FINDING = 3;
const STREAK_FINDING = 5;
const COVERAGE_LINE = 0.8;

function releaseYear(track: ListeningApi.TrackObjectFull): number | null {
  const raw = track.album?.release_date;
  if (!raw || raw.length < 4) return null;
  const year = parseInt(raw.slice(0, 4), 10);
  if (!Number.isFinite(year) || year < 1900 || year > new Date().getFullYear() + 1) return null;
  return year;
}

function formatDuration(ms: number): string {
  const minutes = Math.round(ms / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (days > 0) return `${days} ${days === 1 ? 'day' : 'days'}`;
  if (hours > 0) {
    const remain = minutes % 60;
    return remain > 0 ? `${hours}h ${remain}m` : `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
  }
  return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
}

function formatSpan(ms: number): string {
  const minutes = Math.max(1, Math.round(ms / 60000));
  if (minutes < 90) return `${minutes} minutes`;
  const hours = Math.round(ms / 3600000);
  if (hours < 36) return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
  const days = Math.round(ms / 86400000);
  if (days < 60) return `${days} days`;
  const months = Math.round(days / 30.44);
  if (months < 24) return `${months} months`;
  const years = Math.round(days / 365.25);
  return `${years} ${years === 1 ? 'year' : 'years'}`;
}

export function formatHour(hour: number): string {
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const h = hour % 12 || 12;
  return `${h} ${suffix}`;
}

function formatWhen(ms: number): string {
  return new Date(ms).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function hasMusic(stats: Stats): boolean {
  return stats.tracks.length > 0 || stats.artists.length > 0 || stats.recentlyPlayed.length > 0;
}

function albumArt(track: { album?: { images?: Array<{ url?: string | null }> } } | undefined): string | undefined {
  const url = track?.album?.images?.[0]?.url;
  return url || undefined;
}

function artistArt(stats: Stats, id: string, name: string): string | undefined {
  const listed = stats.artists.find(item => item.artist.id === id || item.artist.name === name);
  const listedImage = listed?.artist.images?.[0]?.url;
  if (listedImage) return listedImage;
  const top = stats.topArtists.find(artist => artist.id === id || artist.name === name);
  if (top?.images?.[0]?.url) return top.images[0].url;
  const played = stats.recentlyPlayed.find(item => item.track.artists.some(artist => artist.id === id || artist.name === name));
  return albumArt(played?.track);
}

function sampleAlbumArts(stats: Stats, limit: number): string[] {
  const images: string[] = [];
  const push = (url?: string) => {
    if (url && !images.includes(url) && images.length < limit) images.push(url);
  };
  for (const item of stats.tracks) push(albumArt(item.track));
  if (images.length === 0) {
    for (const item of stats.recentlyPlayed) push(albumArt(item.track));
  }
  return images;
}

function genreArts(stats: Stats, limit = 4): string[] {
  const images: string[] = [];
  const push = (url?: string) => {
    if (url && !images.includes(url) && images.length < limit) images.push(url);
  };
  for (const { genre } of stats.topGenres) {
    const match = stats.artists.find(item => item.genres.includes(genre) || item.artist.genres?.includes(genre));
    push(match?.artist.images?.[0]?.url);
  }
  if (images.length === 0) {
    for (const artist of stats.topArtists) push(artist.images?.[0]?.url);
  }
  return images;
}

function longestRun(stats: Stats): { count: number; name: string; id: string } {
  let best = { count: 0, name: '', id: '' };
  let run = 0;
  let id = '';
  let name = '';
  for (const item of stats.recentlyPlayed) {
    const artist = item.track.artists[0];
    if (artist && artist.id === id) {
      run += 1;
    } else {
      id = artist?.id ?? '';
      name = artist?.name ?? '';
      run = artist ? 1 : 0;
    }
    if (run > best.count) best = { count: run, name, id };
  }
  return best;
}

function playTimestamps(stats: Stats): number[] {
  return stats.recentlyPlayed
    .map(item => Date.parse(item.played_at))
    .filter(time => Number.isFinite(time));
}

function addedTimestamps(stats: Stats): { at: number; popularity: number; image?: string }[] {
  return stats.tracks
    .map(item => ({
      at: Date.parse(item.firstPlayed),
      popularity: item.track.popularity ?? 0,
      image: albumArt(item.track),
    }))
    .filter(item => Number.isFinite(item.at))
    .sort((a, b) => a.at - b.at);
}

function datedTracks(stats: Stats): { year: number; title: string; image?: string }[] {
  return stats.tracks.flatMap(item => {
    const year = releaseYear(item.track);
    return year == null ? [] : [{ year, title: item.track.name, image: albumArt(item.track) }];
  });
}

function personaSlide(stats: Stats): StorySlide {
  const persona = getUserPersona(stats);
  return {
    id: 'persona',
    kind: 'persona',
    kicker: 'The persona for this view',
    headline: persona.name,
    detail: persona.description,
    accent: persona.color,
    rarity: persona.rarity,
    image: personaPortraitSrc(persona.id),
  };
}

function replaySlide(stats: Stats): StorySlide | null {
  if (stats.tracks.length === 0) return null;
  const ranked = [...stats.tracks].sort((a, b) => b.playCount - a.playCount);
  const top = ranked[0];
  const oneOffs = stats.tracks.filter(track => track.playCount === 1).length;
  if (top.playCount < 2) {
    return {
      id: 'once',
      kind: 'once',
      kicker: 'Repeats in this window',
      headline: 'Once each',
      detail: `All ${stats.tracks.length} songs show up a single time.`,
      images: sampleAlbumArts(stats, 5),
    };
  }
  return {
    id: 'replay',
    kind: 'replay',
    kicker: 'On repeat',
    headline: top.track.name,
    detail: `${top.playCount} recent ${top.playCount === 1 ? 'play' : 'plays'} in these ${stats.overview.totalPlays}. ${oneOffs} ${oneOffs === 1 ? 'song shows' : 'songs show'} up once.`,
    replayCount: top.playCount,
    image: albumArt(top.track),
  };
}

function runSlide(stats: Stats): StorySlide | null {
  const run = longestRun(stats);
  if (run.count < 3 || !run.name) return null;
  return {
    id: 'run',
    kind: 'run',
    kicker: 'Back to back',
    headline: run.name,
    detail: `${run.count} recent plays in a row, with no other artist between them.`,
    runCount: run.count,
    image: artistArt(stats, run.id, run.name),
  };
}

function hourSlide(stats: Stats): StorySlide | null {
  const stamps = playTimestamps(stats);
  if (stamps.length < 3) return null;
  const hours = new Array<number>(24).fill(0);
  for (const stamp of stamps) hours[new Date(stamp).getHours()] += 1;
  let hour = 0;
  for (let i = 1; i < 24; i += 1) {
    if (hours[i] > hours[hour]) hour = i;
  }
  const count = hours[hour];
  if (count < 3 && count / stamps.length < 0.2) return null;
  return {
    id: 'hour',
    kind: 'hour',
    kicker: 'When these recent plays happened',
    headline: formatHour(hour),
    detail: `${count} of ${stamps.length} recent plays fall in that hour.`,
    hour,
    hourCount: count,
    hourTotal: stamps.length,
    plays: stamps.map(stamp => {
      const date = new Date(stamp);
      return date.getHours() * 60 + date.getMinutes();
    }),
  };
}

function windowSlide(stats: Stats): StorySlide | null {
  const stamps = playTimestamps(stats);
  if (stamps.length < 2) return null;
  const min = Math.min(...stamps);
  const max = Math.max(...stamps);
  if (max - min < 60_000) return null;
  const ordered = [...stats.recentlyPlayed].sort((a, b) => Date.parse(a.played_at) - Date.parse(b.played_at));
  const ends = [albumArt(ordered[0]?.track), albumArt(ordered[ordered.length - 1]?.track)].filter((url): url is string => Boolean(url));
  return {
    id: 'window',
    kind: 'window',
    kicker: 'How long this window is',
    headline: formatSpan(max - min),
    detail: `From ${formatWhen(min)} to ${formatWhen(max)}.`,
    images: [...new Set(ends)],
  };
}

function yearsSlide(stats: Stats): StorySlide | null {
  const dated = datedTracks(stats);
  if (dated.length < 2) return null;
  const oldest = dated.reduce((a, b) => (a.year <= b.year ? a : b));
  const newest = dated.reduce((a, b) => (a.year >= b.year ? a : b));
  if (newest.year - oldest.year < YEAR_STORY_SPAN) return null;
  return {
    id: 'years',
    kind: 'years',
    kicker: 'Release years in this view',
    headline: `${oldest.year} → ${newest.year}`,
    detail: `${newest.year - oldest.year} years from the oldest song here to the newest.`,
    yearFrom: oldest.year,
    yearTo: newest.year,
    yearFromTitle: oldest.title,
    yearToTitle: newest.title,
    images: [oldest.image, newest.image].filter((url): url is string => Boolean(url)),
  };
}

function lengthSlide(stats: Stats): StorySlide | null {
  if (stats.overview.totalDuration <= 0) return null;
  return {
    id: 'length',
    kind: 'length',
    kicker: 'Length of these tracks',
    headline: formatDuration(stats.overview.totalDuration),
    detail: 'The songs added together. This is not time spent listening.',
    images: sampleAlbumArts(stats, 6),
  };
}

function builtSlide(stats: Stats): StorySlide | null {
  const dated = addedTimestamps(stats);
  if (dated.length < 2) return null;
  const span = dated[dated.length - 1].at - dated[0].at;
  const images = [dated[0].image, dated[dated.length - 1].image].filter((url): url is string => Boolean(url));
  if (span < 12 * 60 * 60 * 1000) {
    return {
      id: 'built',
      kind: 'built',
      kicker: 'How it was collected',
      headline: 'One sitting',
      detail: `The dated songs were added between ${formatWhen(dated[0].at)} and ${formatWhen(dated[dated.length - 1].at)}.`,
      images: [...new Set(images)],
    };
  }
  return {
    id: 'built',
    kind: 'built',
    kicker: 'How it was collected',
    headline: formatSpan(span),
    detail: `From ${formatWhen(dated[0].at)} to ${formatWhen(dated[dated.length - 1].at)}.`,
    images: [...new Set(images)],
  };
}

function driftSlide(stats: Stats): StorySlide | null {
  const dated = addedTimestamps(stats);
  if (dated.length < 4) return null;
  const mid = Math.floor(dated.length / 2);
  const mean = (items: { popularity: number }[]) =>
    Math.round(items.reduce((sum, item) => sum + item.popularity, 0) / items.length);
  const earlyHalf = dated.slice(0, mid);
  const lateHalf = dated.slice(mid);
  const early = mean(earlyHalf);
  const late = mean(lateHalf);
  const images = [earlyHalf.find(item => item.image)?.image, lateHalf.find(item => item.image)?.image]
    .filter((url): url is string => Boolean(url));
  const delta = late - early;
  let headline = 'Same band';
  let detail = `Earlier songs average ${early}. Later songs average ${late}.`;
  if (delta <= -5) {
    headline = `${early - late} points more niche`;
    detail = `Songs added later average ${late}, against ${early} for the earlier half.`;
  } else if (delta >= 5) {
    headline = `${late - early} points more mainstream`;
    detail = `Songs added later average ${late}, against ${early} for the earlier half.`;
  }
  return {
    id: 'drift',
    kind: 'drift',
    kicker: 'Earlier adds against later ones',
    headline,
    detail,
    earlyPopularity: early,
    latePopularity: late,
    images: [...new Set(images)],
  };
}

/** The artist who leads a track-based view. Absent on an artist list, a tie, or a single appearance. */
function leadArtistSlide(stats: Stats): StorySlide | null {
  if (stats.mode === 'topArtists' || stats.artists.length === 0) return null;
  const ranked = [...stats.artists].sort((a, b) => b.playCount - a.playCount);
  const lead = ranked[0];
  const next = ranked[1];
  if (!lead || lead.playCount < 2) return null;
  if (next && next.playCount === lead.playCount) return null;

  const total = stats.mode === 'recent' ? stats.overview.totalPlays : stats.tracks.length;
  if (total < 2) return null;
  const noun = stats.mode === 'recent'
    ? `${total} recent ${total === 1 ? 'play' : 'plays'}`
    : `${total} ${total === 1 ? 'song' : 'songs'}`;
  const image = lead.artist.images?.[0]?.url || artistArt(stats, lead.artist.id, lead.artist.name);

  return {
    id: 'lead',
    kind: 'lead',
    kicker: 'Top artist',
    headline: lead.artist.name,
    detail: lead.playCount === total ? `Every one of these ${noun}.` : `${lead.playCount} of these ${noun}.`,
    image,
  };
}

export function buildStorySlides(stats: Stats): StorySlide[] {
  if (!hasMusic(stats)) {
    return [{
      id: 'empty',
      kind: 'empty',
      kicker: 'This view',
      headline: 'Nothing to read',
      detail: stats.mode === 'playlist'
        ? 'This playlist has no songs to analyze.'
        : 'There are no songs in this view yet.',
    }];
  }

  const slides: StorySlide[] = [personaSlide(stats)];
  const lead = leadArtistSlide(stats);
  if (lead) slides.push(lead);
  if (stats.mode === 'recent') {
    const replay = replaySlide(stats);
    const run = runSlide(stats);
    const hour = hourSlide(stats);
    const window = windowSlide(stats);
    if (replay) slides.push(replay);
    if (run) slides.push(run);
    if (hour) slides.push(hour);
    if (window) slides.push(window);
  }
  if (stats.mode === 'playlist') {
    const built = builtSlide(stats);
    const drift = driftSlide(stats);
    if (built) slides.push(built);
    if (drift) slides.push(drift);
  }
  const years = yearsSlide(stats);
  const length = lengthSlide(stats);
  if (years) slides.push(years);
  if (length) slides.push(length);
  return slides;
}

export function viewScope(stats: Stats): string {
  if (stats.mode === 'playlist') {
    return stats.playlist?.name ? `In ${stats.playlist.name}` : 'In this playlist';
  }
  if (stats.mode === 'recent') {
    const n = stats.recentlyPlayed.length;
    return `In these ${n} recent ${n === 1 ? 'play' : 'plays'}`;
  }
  const range = timeRangePhrase(stats.timeRange);
  return stats.mode === 'topArtists' ? `In your ${range} artists` : `In your ${range} tracks`;
}

export function buildFindings(stats: Stats): Finding[] {
  if (!hasMusic(stats)) return [];
  const findings: Finding[] = [];

  if (stats.mode === 'recent' && stats.tracks.length > 0) {
    const top = [...stats.tracks].sort((a, b) => b.playCount - a.playCount)[0];
    const hit = top.playCount >= REPLAY_FINDING;
    findings.push({
      id: 'replay',
      kind: 'replay',
      hit,
      title: 'Replay',
      fact: hit
        ? `${top.playCount} recent plays of “${top.track.name}”`
        : `Most played recently is “${top.track.name}”, ${top.playCount} ${top.playCount === 1 ? 'time' : 'times'}`,
      detail: hit
        ? `In these ${stats.overview.totalPlays} recent plays. The mark is ${REPLAY_FINDING}.`
        : `Nothing in this window reaches ${REPLAY_FINDING} recent plays.`,
      count: top.playCount,
      name: top.track.name,
      artist: top.track.artists[0]?.name,
      image: albumArt(top.track),
    });

    const run = longestRun(stats);
    const streak = run.count >= STREAK_FINDING;
    findings.push({
      id: 'streak',
      kind: 'streak',
      hit: streak,
      title: 'Streak',
      fact: run.name
        ? `${run.count} recent ${run.name} ${run.count === 1 ? 'play' : 'plays'} in a row`
        : 'No artist run',
      detail: streak
        ? `Consecutive plays, with nobody else in between. The mark is ${STREAK_FINDING}.`
        : `The longest run in this window is ${run.count}. The mark is ${STREAK_FINDING}.`,
      count: run.count,
      name: run.name,
      image: run.id ? artistArt(stats, run.id, run.name) : undefined,
    });
  }

  if (stats.tracks.length > 0) {
    const lowest = [...stats.tracks].sort((a, b) => (a.track.popularity ?? 0) - (b.track.popularity ?? 0))[0];
    const popularity = lowest.track.popularity ?? 0;
    const hit = popularity < DEEP_CUT;
    findings.push({
      id: 'deepcut',
      kind: 'deepcut',
      hit,
      title: 'Deep cut',
      fact: `“${lowest.track.name}” at popularity ${popularity}`,
      detail: hit
        ? `Under ${DEEP_CUT} on the 0–100 popularity scale.`
        : `The lowest song here is ${popularity}. A deep cut is under ${DEEP_CUT}.`,
      count: popularity,
      name: lowest.track.name,
      artist: lowest.track.artists[0]?.name,
      image: albumArt(lowest.track),
    });
  }

  const dated = datedTracks(stats);
  if (dated.length >= 2) {
    const oldest = dated.reduce((a, b) => (a.year <= b.year ? a : b));
    const newest = dated.reduce((a, b) => (a.year >= b.year ? a : b));
    const span = newest.year - oldest.year;
    const hit = span >= YEAR_FINDING_SPAN;
    findings.push({
      id: 'span',
      kind: 'span',
      hit,
      title: 'Year span',
      fact: `${oldest.year} to ${newest.year}`,
      detail: hit
        ? `${span} years between the oldest and newest release here.`
        : `${span} years between releases. The mark is ${YEAR_FINDING_SPAN}.`,
      from: oldest.year,
      to: newest.year,
      count: span,
      images: [oldest.image, newest.image].filter((url): url is string => Boolean(url)),
    });
  }

  const coverage = stats.overview.genreCoverage ?? 0;
  const percent = Math.round(coverage * 100);
  const covered = coverage >= COVERAGE_LINE;
  findings.push({
    id: 'coverage',
    kind: 'coverage',
    hit: covered,
    title: 'Genre coverage',
    fact: `${percent}% of the genre weight mapped`,
    detail: covered
      ? 'Enough of the tags landed on a known trait to clear 80%.'
      : 'The mark is 80% of genre weight on a known trait.',
    percent,
    images: genreArts(stats),
  });

  return findings;
}

function viewLabel(stats: Stats): string {
  if (stats.mode === 'recent') return 'Recent plays';
  if (stats.mode === 'playlist') return stats.playlist?.name ?? 'This playlist';
  if (stats.mode === 'topArtists') return 'These artists';
  return 'These tracks';
}

export function currentViewSnapshot(stats: Stats): ViewSnapshot {
  const weighted = calculateWeightedVACRSScore(stats.genres);
  return {
    label: viewLabel(stats),
    popularity: stats.overview.averagePopularity,
    genreDiversity: stats.overview.genreDiversity,
    valence: weighted.valence,
    arousal: weighted.arousal,
    playsPerDay: stats.mode === 'recent' ? playsPerDay(stats.recentlyPlayed) : null,
    plot: hasMusic(stats),
  };
}

function baselineNoun(range: TimeRange): string {
  return `your top artists from ${timeRangePhrase(range)}`;
}

function leanPhrase(metric: ShiftMetric, delta: number): string {
  if (metric === 'popularity') {
    const points = Math.abs(Math.round(delta));
    return `${points} ${points === 1 ? 'point' : 'points'} more ${delta < 0 ? 'niche' : 'mainstream'}`;
  }
  if (metric === 'genreDiversity') {
    return delta < 0 ? 'toward a tighter genre spread' : 'toward a wider genre spread';
  }
  if (metric === 'valence') return delta < 0 ? 'darker' : 'brighter';
  return delta < 0 ? 'calmer' : 'more energetic';
}

export function readShift(current: ViewSnapshot, eras: EraSnapshot[], stats: Stats): ShiftRead | null {
  const populated = eras.filter(era => era.artists > 0 || era.tracks > 0);
  if (populated.length === 0) return null;

  const sameRange = stats.mode === 'topArtists' || stats.mode === 'topTracks' ? stats.timeRange : null;
  const preferred = sameRange === 'all_time' ? 'this_month' : 'all_time';
  const baseline = populated.find(era => era.timeRange === preferred)
    ?? populated.find(era => era.timeRange !== sameRange)
    ?? populated[0];

  const deltas: Record<ShiftMetric, number> = {
    popularity: current.popularity - baseline.popularity,
    genreDiversity: current.genreDiversity - baseline.genreDiversity,
    valence: current.valence - baseline.valence,
    arousal: current.arousal - baseline.arousal,
  };

  const noun = baselineNoun(baseline.timeRange);
  if (!current.plot) {
    return {
      sentence: `This view has no songs to set next to ${noun}.`,
      standout: null,
      baselineLabel: baseline.label,
      deltas,
    };
  }

  const magnitude: Record<ShiftMetric, number> = {
    popularity: Math.abs(deltas.popularity) / 100,
    genreDiversity: Math.abs(deltas.genreDiversity),
    valence: Math.abs(deltas.valence),
    arousal: Math.abs(deltas.arousal),
  };
  const ranked = (Object.keys(magnitude) as ShiftMetric[])
    .filter(metric => magnitude[metric] >= 0.08)
    .sort((a, b) => magnitude[b] - magnitude[a]);

  if (ranked.length === 0) {
    return {
      sentence: `This view sits close to ${noun} on popularity, genre spread, mood, and energy.`,
      standout: null,
      baselineLabel: baseline.label,
      deltas,
    };
  }

  const phrases = ranked
    .slice(0, 2)
    .sort((a, b) => Number(a === 'genreDiversity') - Number(b === 'genreDiversity'))
    .map(metric => leanPhrase(metric, deltas[metric]));
  const joined = phrases.length === 2 ? `${phrases[0]} and ${phrases[1]}` : phrases[0];
  return {
    sentence: `Against ${noun}, this view leans ${joined}.`,
    standout: ranked[0],
    baselineLabel: baseline.label,
    deltas,
  };
}
