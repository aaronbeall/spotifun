const MBID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function musicBrainzSearch(query: string, type: 'artist' | 'recording'): string {
  return `https://musicbrainz.org/search?query=${encodeURIComponent(query)}&type=${type}`;
}

function storedOutboundUrl(url?: string): string | undefined {
  if (!url || /spotify\.com/i.test(url)) return undefined;
  return url;
}

/** ListenBrainz artist page when the id is a MusicBrainz id, otherwise a MusicBrainz search. */
export function artistOutboundUrl(artist: { id: string; name: string; external_urls?: { spotify?: string } }): string {
  const stored = storedOutboundUrl(artist.external_urls?.spotify);
  if (stored) return stored;
  if (MBID_PATTERN.test(artist.id)) return `https://listenbrainz.org/artist/${artist.id}/`;
  return musicBrainzSearch(artist.name, 'artist');
}

/** ListenBrainz recording page when mapping stored one, otherwise a MusicBrainz search. */
export function trackOutboundUrl(track: {
  id: string;
  name: string;
  artists?: { name: string }[];
  external_urls?: { spotify?: string };
}): string {
  const stored = storedOutboundUrl(track.external_urls?.spotify);
  if (stored) return stored;
  const artist = track.artists?.[0]?.name;
  const query = [track.name, artist].filter(Boolean).join(' ');
  return musicBrainzSearch(query, 'recording');
}

export function genreOutboundUrl(genre: string): string {
  return `https://musicbrainz.org/tag/${encodeURIComponent(genre)}`;
}

export function outboundSiteName(url: string): 'ListenBrainz' | 'MusicBrainz' {
  return url.includes('listenbrainz.org') ? 'ListenBrainz' : 'MusicBrainz';
}

export function recordingOutboundUrl(recordingMbid: string | undefined, name: string, artist?: string): string {
  if (recordingMbid && MBID_PATTERN.test(recordingMbid)) {
    return `https://listenbrainz.org/recording/${recordingMbid}/`;
  }
  return musicBrainzSearch([name, artist].filter(Boolean).join(' '), 'recording');
}
