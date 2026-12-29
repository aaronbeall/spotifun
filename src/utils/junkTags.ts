/**
 * Junk tags to filter out of MusicBrainz and other tag lists.
 * These are non-musical metadata: nationality, decade, "seen live", and similar.
 */
const JUNK_TAGS = new Set([
  'american', 'british', 'uk', 'english', 'french', 'german', 'canadian', 'australian',
  'swedish', 'norwegian', 'danish', 'finnish', 'icelandic', 'irish', 'scottish', 'welsh',
  'japanese', 'korean', 'chinese', 'taiwanese', 'indian', 'brazilian', 'mexican',
  'spanish', 'italian', 'dutch', 'belgian', 'swiss', 'austrian', 'polish', 'russian',
  'usa', 'europe', 'asia', 'africa', 'america', 'england', 'london', 'new york',

  '60s', '70s', '80s', '90s', '00s', '10s', '20s', 'sixties', 'seventies', 'eighties', 'nineties',
  '1960s', '1970s', '1980s', '1990s', '2000s', '2010s', '2020s',

  'seen live', 'favorite', 'favorites', 'favourite', 'favourites', 'love', 'loved',
  'owned', 'own', 'have', 'want', 'need', 'buy', 'bought', 'concert', 'live',
  'tour', 'festival', 'gig', 'show', 'performance', 'setlist',

  'spotify', 'youtube', 'soundcloud', 'bandcamp', 'itunes', 'apple music',
  'record label', 'indie label', 'major label', 'independent', 'unsigned',

  'music', 'songs', 'artist', 'artists', 'band', 'bands', 'group', 'singer',
  'musician', 'musicians', 'album', 'albums', 'track', 'tracks', 'ep', 'lp',
  'good', 'bad', 'great', 'awesome', 'amazing', 'cool', 'nice', 'best',
  'top', 'popular', 'famous', 'unknown', 'new', 'old', 'classic', 'modern',

  'male', 'female', 'male vocalists', 'female vocalists', 'male vocalist', 'female vocalist',
  'male fronted', 'female fronted', 'male singer', 'female singer',

  'mp3', 'flac', 'vinyl', 'cd', 'cassette', 'digital', 'physical',

  'chill', 'chillout', 'relax', 'relaxing', 'study', 'sleep', 'workout', 'party',
  'driving', 'road trip', 'summer', 'winter', 'spring', 'fall', 'autumn',
  'morning', 'night', 'evening', 'afternoon', 'late night',

  'under 2000 listeners', 'recommended', 'to listen', 'check out', 'discover',
]);

export function isJunkTag(tag: string): boolean {
  const normalized = tag.toLowerCase().trim();

  if (JUNK_TAGS.has(normalized)) {
    return true;
  }

  if (/^(19|20)\d{2}$/.test(normalized)) {
    return true;
  }

  if (/^[a-z]$/.test(normalized)) {
    return true;
  }

  if (normalized.length <= 2) {
    return true;
  }

  return false;
}
