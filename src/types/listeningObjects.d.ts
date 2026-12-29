/**
 * Listening objects used by the stats pipeline and dashboard.
 * Live ListenBrainz data is mapped into these shapes.
 */
declare namespace ListeningApi {
  interface ExternalUrlObject {
    spotify?: string;
  }

  interface ExternalIdObject {
    isrc?: string;
  }

  interface ImageObject {
    height?: number;
    url: string;
    width?: number;
    /** Photographer, archive, or other credit line for free artwork. */
    credit?: string;
    /** Where the image came from, such as Cover Art Archive or Wikimedia Commons. */
    source?: string;
  }

  interface FollowersObject {
    href: string | null;
    total: number;
  }

  interface ArtistObjectSimplified {
    external_urls: ExternalUrlObject;
    href: string;
    id: string;
    name: string;
    type: 'artist';
    uri: string;
  }

  interface ArtistObjectFull extends ArtistObjectSimplified {
    followers: FollowersObject;
    genres: string[];
    images: ImageObject[];
    popularity: number;
  }

  interface AlbumObjectSimplified {
    album_type: 'album' | 'single' | 'compilation';
    artists: ArtistObjectSimplified[];
    external_urls: ExternalUrlObject;
    href: string;
    id: string;
    images: ImageObject[];
    name: string;
    release_date: string;
    release_date_precision: 'year' | 'month' | 'day';
    total_tracks: number;
    type: 'album';
    uri: string;
  }

  interface TrackObjectFull {
    album: AlbumObjectSimplified;
    artists: ArtistObjectSimplified[];
    disc_number: number;
    duration_ms: number;
    explicit: boolean;
    external_ids: ExternalIdObject;
    external_urls: ExternalUrlObject;
    href: string;
    id: string;
    is_local?: boolean;
    name: string;
    popularity: number;
    preview_url: string | null;
    track_number: number;
    type: 'track';
    uri: string;
  }

  interface PlayHistoryObject {
    played_at: string;
    track: TrackObjectFull;
    context?: {
      type: string;
      href: string;
      uri: string;
      external_urls: ExternalUrlObject;
    };
  }
}
