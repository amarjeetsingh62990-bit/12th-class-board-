/**
 * Unrestricted YouTube Link Parser, Privacy-Enhanced Embed Builder,
 * and Ad-Minimized / APK Network-Block Configuration
 */

export const YOUTUBE_AD_BLOCK_CONFIG = {
  privacyDomain: 'https://www.youtube-nocookie.com',
  // Host & path patterns for Android WebView (shouldInterceptRequest) / Capacitor APK ad-blocking:
  blockedAdHosts: [
    'doubleclick.net',
    'googleadservices.com',
    'googlesyndication.com',
    'adservice.google.com',
    'pagead2.googlesyndication.com',
    'ads.youtube.com',
    's0.2mdn.net',
    'static.doubleclick.net',
  ],
  blockedAdPathFragments: [
    '/pagead/',
    '/api/stats/ads',
    '/get_midroll_info',
    '/ptracking',
    '/youtubei/v1/player/ad_break',
  ],
};

export interface ParsedYouTubeLink {
  isValidYouTubeUrl: boolean;
  isShorts: boolean;
  videoId: string | null;
  playlistId: string | null;
  channelId: string | null;
  channelHandle: string | null;
}

export function parseYouTubeUrl(rawUrl: string): ParsedYouTubeLink {
  const trimmed = rawUrl.trim();
  const empty: ParsedYouTubeLink = {
    isValidYouTubeUrl: false,
    isShorts: false,
    videoId: null,
    playlistId: null,
    channelId: null,
    channelHandle: null,
  };

  if (!trimmed) return empty;

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return { ...empty, isValidYouTubeUrl: true, videoId: trimmed };
  }

  let urlObj: URL;
  try {
    urlObj = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
  } catch {
    return empty;
  }

  const host = urlObj.hostname.toLowerCase().replace(/^www\./, '');
  const isYtHost =
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com' ||
    host === 'youtu.be' ||
    host === 'youtube-nocookie.com';

  if (!isYtHost) return empty;

  const pathname = urlObj.pathname;
  const isShorts = pathname.toLowerCase().includes('/shorts/');
  const playlistId = urlObj.searchParams.get('list');
  let videoId: string | null = null;
  let channelId: string | null = null;
  let channelHandle: string | null = null;

  if (host === 'youtu.be') {
    const seg = pathname.split('/').filter(Boolean)[0];
    if (seg && /^[a-zA-Z0-9_-]{11}$/.test(seg)) {
      videoId = seg;
    }
  } else {
    const vParam = urlObj.searchParams.get('v');
    if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
      videoId = vParam;
    } else if (
      pathname.startsWith('/embed/') ||
      pathname.startsWith('/live/') ||
      pathname.startsWith('/v/') ||
      pathname.startsWith('/shorts/')
    ) {
      const seg = pathname.split('/').filter(Boolean)[1];
      if (seg && seg !== 'videoseries' && /^[a-zA-Z0-9_-]{11}$/.test(seg)) {
        videoId = seg;
      }
    } else if (pathname.startsWith('/channel/')) {
      channelId = pathname.split('/').filter(Boolean)[1] || null;
    } else if (pathname.startsWith('/@')) {
      channelHandle = pathname.split('/').filter(Boolean)[0] || null;
    }
  }

  return {
    isValidYouTubeUrl: Boolean(videoId || playlistId || channelId || channelHandle),
    isShorts,
    videoId,
    playlistId,
    channelId,
    channelHandle,
  };
}

export function buildNoCookieEmbedUrl(params: {
  videoId?: string | null;
  playlistId?: string | null;
  channelId?: string | null;
  autoplay?: boolean;
  muted?: boolean;
}): string | null {
  const { videoId, playlistId, channelId, autoplay = true, muted = false } = params;
  const ap = autoplay ? '1' : '0';
  const muteParam = muted ? '&mute=1' : '';

  if (videoId && playlistId) {
    return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?list=${encodeURIComponent(playlistId)}&rel=0&modestbranding=1&autoplay=${ap}&playsinline=1&fs=1&enablejsapi=1${muteParam}`;
  }
  if (videoId) {
    return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?rel=0&modestbranding=1&autoplay=${ap}&playsinline=1&fs=1&enablejsapi=1${muteParam}`;
  }
  if (playlistId) {
    return `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(playlistId)}&rel=0&modestbranding=1&autoplay=${ap}&playsinline=1&fs=1&enablejsapi=1${muteParam}`;
  }
  if (channelId && channelId.startsWith('UC') && channelId.length > 2) {
    const uploadsPlaylistId = `UU${channelId.slice(2)}`;
    return `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(uploadsPlaylistId)}&rel=0&modestbranding=1&autoplay=${ap}&playsinline=1&fs=1&enablejsapi=1${muteParam}`;
  }
  return null;
}

export function getYouTubeThumbnail(videoId?: string | null): string {
  if (!videoId) return '';
  return `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`;
}
