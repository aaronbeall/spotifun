import { artworkImage, needsArtworkLookup } from '@/lib/artwork';
import { isPlaceholderUrl } from '@/lib/fallbackArt';
import type { Stats } from '@/types';
import {
  HOMEPAGE_ALBUM_ART,
  HOMEPAGE_ARTIST_ART,
  HOMEPAGE_GENRE_ART,
  type HomepageArtwork,
} from '@/lib/demo/homepageArtworkData';

function albumKey(artist: string, album: string): string {
  return `${artist}|${album}`.toLowerCase();
}

function toImage(art: HomepageArtwork): ListeningApi.ImageObject {
  return artworkImage(art.url, art.credit, art.source);
}

function applyArtistArt(artist: ListeningApi.ArtistObjectFull) {
  if (!needsArtworkLookup(artist.images?.[0])) return;
  const art = HOMEPAGE_ARTIST_ART[artist.name];
  if (art) artist.images = [toImage(art)];
}

function applyTrackArt(track: ListeningApi.TrackObjectFull) {
  if (!needsArtworkLookup(track.album?.images?.[0])) return;
  const artist = track.artists[0]?.name;
  const album = track.album?.name;
  if (!artist || !album) return;
  const art = HOMEPAGE_ALBUM_ART[albumKey(artist, album)];
  if (art) track.album.images = [toImage(art)];
}

function applyGenreArt(genre: string, current?: string, credit?: string, relatedArtwork?: boolean): { image?: string; imageCredit?: string; relatedArtwork?: boolean } {
  if (current && !relatedArtwork && !isPlaceholderUrl(current)) return { image: current, imageCredit: credit, relatedArtwork: false };
  const art = HOMEPAGE_GENRE_ART[genre.toLowerCase()];
  if (!art) return { image: current, imageCredit: credit, relatedArtwork };
  return { image: art.url, imageCredit: art.credit, relatedArtwork: false };
}

/** Overlay the hardcoded homepage photos onto the example stats payload. */
export function applyHomepageArtwork(stats: Stats): Stats {
  const next = structuredClone(stats);
  for (const artist of next.topArtists) applyArtistArt(artist);
  for (const item of next.artists) applyArtistArt(item.artist);
  for (const track of next.topTracks) applyTrackArt(track);
  for (const item of next.tracks) applyTrackArt(item.track);
  for (const item of next.recentlyPlayed) applyTrackArt(item.track);
  next.genres = next.genres.map(item => ({ ...item, ...applyGenreArt(item.genre, item.image, item.imageCredit, item.relatedArtwork) }));
  next.topGenres = next.topGenres.map(item => ({ ...item, ...applyGenreArt(item.genre, item.image, item.imageCredit, item.relatedArtwork) }));
  return next;
}
