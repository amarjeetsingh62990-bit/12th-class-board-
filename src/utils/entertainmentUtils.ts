export type EntertainmentAppId = 'youtube' | 'instagram' | 'spotify' | 'moviebox';

export interface ParsedSpotifyUrl {
  isValid: boolean;
  type: 'track' | 'album' | 'playlist' | 'episode' | 'show' | 'artist' | null;
  id: string | null;
  embedUrl: string | null;
  externalUrl: string;
}

export function parseSpotifyInput(rawInput: string): ParsedSpotifyUrl {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      isValid: false,
      type: null,
      id: null,
      embedUrl: null,
      externalUrl: 'https://open.spotify.com',
    };
  }

  // Handle spotify:track:ID or spotify:playlist:ID URIs
  const uriMatch = trimmed.match(/^spotify:(track|album|playlist|episode|show|artist):([a-zA-Z0-9]+)$/i);
  if (uriMatch) {
    const type = uriMatch[1].toLowerCase() as ParsedSpotifyUrl['type'];
    const id = uriMatch[2];
    return {
      isValid: true,
      type,
      id,
      embedUrl: `https://open.spotify.com/embed/${type}/${id}?utm_source=generator&theme=0`,
      externalUrl: `https://open.spotify.com/${type}/${id}`,
    };
  }

  try {
    const urlObj = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const host = urlObj.hostname.toLowerCase();
    if (host.includes('spotify.com')) {
      const segments = urlObj.pathname.split('/').filter(Boolean);
      // Handle optional locale prefix like /intl-en/track/ID
      const cleanSegments = segments[0]?.startsWith('intl-') ? segments.slice(1) : segments;
      const candidateType = cleanSegments[0]?.toLowerCase();
      const candidateId = cleanSegments[1];
      if (
        candidateId &&
        (candidateType === 'track' ||
          candidateType === 'album' ||
          candidateType === 'playlist' ||
          candidateType === 'episode' ||
          candidateType === 'show' ||
          candidateType === 'artist')
      ) {
        return {
          isValid: true,
          type: candidateType,
          id: candidateId,
          embedUrl: `https://open.spotify.com/embed/${candidateType}/${candidateId}?utm_source=generator&theme=0`,
          externalUrl: `https://open.spotify.com/${candidateType}/${candidateId}`,
        };
      }
      return {
        isValid: true,
        type: null,
        id: null,
        embedUrl: null,
        externalUrl: urlObj.toString(),
      };
    }
  } catch {
    // Not a URL — treat as search query
  }

  return {
    isValid: false,
    type: null,
    id: null,
    embedUrl: null,
    externalUrl: `https://open.spotify.com/search/${encodeURIComponent(trimmed)}`,
  };
}

export interface ParsedInstagramInput {
  isEmbeddable: boolean;
  embedUrl: string | null;
  externalUrl: string;
  label: string;
}

export function parseInstagramInput(rawInput: string): ParsedInstagramInput {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      isEmbeddable: false,
      embedUrl: null,
      externalUrl: 'https://www.instagram.com/reels/',
      label: 'Instagram Reels',
    };
  }

  if (trimmed.startsWith('@')) {
    const handle = trimmed.slice(1).replace(/[^a-zA-Z0-9._]/g, '');
    return {
      isEmbeddable: false,
      embedUrl: null,
      externalUrl: `https://www.instagram.com/${handle}/`,
      label: `@${handle}`,
    };
  }

  try {
    const urlObj = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const host = urlObj.hostname.toLowerCase();
    if (host.includes('instagram.com') || host.includes('instagr.am')) {
      const segments = urlObj.pathname.split('/').filter(Boolean);
      const kind = segments[0]?.toLowerCase();
      const code = segments[1];
      if (code && (kind === 'reel' || kind === 'reels' || kind === 'p' || kind === 'tv')) {
        const canonicalKind = kind === 'reels' ? 'reel' : kind;
        return {
          isEmbeddable: true,
          embedUrl: `https://www.instagram.com/${canonicalKind}/${encodeURIComponent(code)}/embed/captioned/`,
          externalUrl: `https://www.instagram.com/${canonicalKind}/${encodeURIComponent(code)}/`,
          label: canonicalKind === 'reel' ? 'Instagram Reel' : 'Instagram Post',
        };
      }
      return {
        isEmbeddable: false,
        embedUrl: null,
        externalUrl: urlObj.toString(),
        label: segments[0] ? `@${segments[0]}` : 'Instagram',
      };
    }
  } catch {
    // Keyword search fallback
  }

  const tagSlug = trimmed.toLowerCase().replace(/^#/, '').replace(/\s+/g, '');
  return {
    isEmbeddable: false,
    embedUrl: null,
    externalUrl: `https://www.instagram.com/explore/tags/${encodeURIComponent(tagSlug)}/`,
    label: `#${tagSlug}`,
  };
}

export interface SpotifyPreset {
  id: string;
  title: string;
  subtitle: string;
  type: 'playlist' | 'album' | 'track';
  spotifyId: string;
}

export const SPOTIFY_PRESETS: SpotifyPreset[] = [
  {
    id: 'lofi-beats',
    title: 'Lo-Fi Study Beats',
    subtitle: 'Chill instrumental focus music',
    type: 'playlist',
    spotifyId: '37i9dQZF1DX8Uebhn9wzrS',
  },
  {
    id: 'deep-focus',
    title: 'Deep Focus',
    subtitle: 'Calm ambient & study concentration',
    type: 'playlist',
    spotifyId: '37i9dQZF1DWZeKCadgRdKQ',
  },
  {
    id: 'hindi-hits',
    title: 'Hot Hits Hindi',
    subtitle: 'Trending Bollywood & Hindi tracks',
    type: 'playlist',
    spotifyId: '37i9dQZF1DX0XUfTFmNBRM',
  },
  {
    id: 'top-hits',
    title: "Today's Top Hits",
    subtitle: 'Global chart-toppers & pop',
    type: 'playlist',
    spotifyId: '37i9dQZF1DXcBWIGoYBM5M',
  },
];

export const MOVIEBOX_DEFAULT_URL = 'https://moviebox.ng';
