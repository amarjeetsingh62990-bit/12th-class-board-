import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  buildNoCookieEmbedUrl,
  getYouTubeThumbnail,
  parseYouTubeUrl,
  YOUTUBE_AD_BLOCK_CONFIG,
} from '../../utils/youtubeUtils';
import {
  EntertainmentAppId,
  parseInstagramInput,
  parseSpotifyInput,
  SPOTIFY_PRESETS,
} from '../../utils/entertainmentUtils';
import {
  Play,
  Search,
  Link2,
  ShieldCheck,
  PlayCircle,
  Film,
  X,
  Loader2,
  Clapperboard,
  SlidersHorizontal,
  Sparkles,
  Menu,
  Instagram,
  Music2,
  Youtube,
  SkipBack,
  SkipForward,
  Pause,
  Volume2,
  Disc3,
  ArrowLeft,
  Calendar,
  Maximize2,
  Minimize2,
  RotateCw,
  ChevronDown,
  ChevronUp,
  Tv,
  Users,
} from 'lucide-react';

interface FeedVideoItem {
  videoId: string;
  title: string;
  channelTitle: string;
  channelId?: string;
  channelAvatar?: string;
  duration?: string;
  views?: string;
  publishedTime?: string;
  thumbnailUrl: string;
  isShort?: boolean;
}

interface YouTubeChannelCard {
  channelId: string;
  name: string;
  handle: string;
  subscribers: string;
  avatarUrl: string;
  description: string;
}

interface ActiveChannelState {
  id: string;
  name: string;
  handle: string;
  subscribers: string;
  description: string;
  avatarUrl: string;
  bannerUrl: string;
}

interface VideoDetailsMeta {
  videoId: string;
  title: string;
  views: string;
  publishDate: string;
  description: string;
  channelName: string;
  channelId: string;
  channelAvatar: string;
  subscriberCount: string;
}

interface MusicTrackItem {
  id: string;
  videoId?: string;
  isVideoTrack?: boolean;
  title: string;
  artist: string;
  album?: string;
  artworkUrl: string;
  previewUrl: string;
  durationMs: number;
  trackViewUrl?: string;
}

interface MovieThumbnails {
  maxres?: { url?: string };
  high?: { url?: string };
  medium?: { url?: string };
}

interface MovieItem {
  id: string;
  videoId: string;
  title: string;
  year: string;
  channelTitle: string;
  duration: string;
  durationSeconds?: number;
  views?: string;
  thumbnails?: MovieThumbnails;
  posterUrl: string;
}

interface ActivePlayerState {
  videoId?: string | null;
  title: string;
  subtitle: string;
  channelTitle?: string;
  channelId?: string;
  embedUrl: string;
  isShort?: boolean;
}

type MovieCategory = 'latest' | 'hindi' | 'south' | 'hollywood' | 'comedy_action';

const BLOCKED_MOVIE_TITLE_RE =
  /(?:trailer|teaser|promo|clip|scene|review|explained|ending\s*explained|reaction|shorts|song|status|official\s*preview)/i;

const SESSION_PREFIX = 'c12be_v2_ent_';

const APPS_MENU_ITEMS: {
  id: EntertainmentAppId;
  name: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
  badgeBg: string;
  activeBorder: string;
}[] = [
  {
    id: 'youtube',
    name: 'YouTube',
    subtitle: 'Videos, Shorts & Live Search',
    icon: Youtube,
    iconColor: 'text-rose-500',
    badgeBg: 'bg-rose-500/15 border-rose-500/30',
    activeBorder: 'border-rose-500/60 bg-rose-500/10',
  },
  {
    id: 'instagram',
    name: 'Instagram',
    subtitle: 'Reels, Posts & Creators',
    icon: Instagram,
    iconColor: 'text-pink-400',
    badgeBg: 'bg-pink-500/15 border-pink-500/30',
    activeBorder: 'border-pink-500/60 bg-pink-500/10',
  },
  {
    id: 'spotify',
    name: 'Spotify',
    subtitle: 'Live Songs, Artists & Audio',
    icon: Music2,
    iconColor: 'text-emerald-400',
    badgeBg: 'bg-emerald-500/15 border-emerald-500/30',
    activeBorder: 'border-emerald-500/60 bg-emerald-500/10',
  },
  {
    id: 'moviebox',
    name: 'MovieBox / Movies',
    subtitle: 'Full-Length Movies (60+ Mins Only)',
    icon: Film,
    iconColor: 'text-sky-400',
    badgeBg: 'bg-sky-500/15 border-sky-500/30',
    activeBorder: 'border-sky-500/60 bg-sky-500/10',
  },
];

const MOVIE_CATEGORIES: { id: MovieCategory; label: string }[] = [
  { id: 'latest', label: 'Latest / New Releases (2025–2026)' },
  { id: 'hindi', label: 'Full Hindi Movies' },
  { id: 'south', label: 'South Hindi Dubbed' },
  { id: 'hollywood', label: 'Hollywood Hindi' },
  { id: 'comedy_action', label: 'Comedy & Action' },
];

const resolveMovieThumbnailUrl = (movie: MovieItem): string => {
  return (
    movie.thumbnails?.maxres?.url ||
    movie.thumbnails?.high?.url ||
    movie.thumbnails?.medium?.url ||
    movie.posterUrl ||
    (movie.videoId ? `https://i.ytimg.com/vi/${movie.videoId}/hqdefault.jpg` : '')
  );
};

const MoviePosterImage: React.FC<{ movie: MovieItem }> = ({ movie }) => {
  const initialSrc = resolveMovieThumbnailUrl(movie);
  const [imageFailed, setImageFailed] = useState<boolean>(!initialSrc);

  useEffect(() => {
    setImageFailed(!initialSrc);
  }, [initialSrc]);

  const handleImgError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const currentSrc = e.currentTarget.src || '';
    const vid = movie.videoId;
    if (!vid || currentSrc.includes('mqdefault.jpg')) {
      setImageFailed(true);
      return;
    }
    if (currentSrc.includes('maxresdefault.jpg') || currentSrc.includes('hqdefault.jpg')) {
      e.currentTarget.src = `https://i.ytimg.com/vi/${vid}/mqdefault.jpg`;
      return;
    }
    e.currentTarget.src = `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`;
  };

  return (
    <div className="relative aspect-video w-full rounded-t-2xl bg-slate-950 overflow-hidden">
      {imageFailed || !initialSrc ? (
        <div className="w-full h-full bg-gradient-to-br from-slate-900 via-slate-950 to-sky-950/60 flex flex-col items-center justify-center p-3 text-center gap-1.5">
          <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400">
            <Film className="w-5 h-5" />
          </div>
          <p className="text-[11px] font-bold text-slate-200 line-clamp-2 leading-tight px-1">
            {movie.title}
          </p>
        </div>
      ) : (
        <img
          src={initialSrc}
          alt={movie.title}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={handleImgError}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-black/15 to-transparent pointer-events-none" />
      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-slate-950/85 border border-slate-700 text-[10px] font-bold text-emerald-300 flex items-center gap-1">
        <Calendar className="w-2.5 h-2.5" /> {movie.year}
      </span>
      {movie.duration && (
        <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/85 border border-slate-700/70 text-[10px] font-extrabold text-amber-300">
          {movie.duration}
        </span>
      )}
    </div>
  );
};

export const YouTubeTab: React.FC = () => {
  const { showToast, setActiveTab, setActiveView } = useApp();

  // ALWAYS start on the Side Menu first (selectedApp = null, drawerOpen = true)
  const [selectedApp, setSelectedApp] = useState<EntertainmentAppId | null>(null);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(true);

  // --- YOUTUBE STATE ---
  const [category, setCategory] = useState<'all' | 'videos' | 'shorts' | 'music'>(() => {
    try {
      const saved = sessionStorage.getItem(`${SESSION_PREFIX}cat`);
      if (saved === 'all' || saved === 'videos' || saved === 'shorts' || saved === 'music') {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'all';
  });

  const [searchQuery, setSearchQuery] = useState<string>(() => {
    try {
      return sessionStorage.getItem(`${SESSION_PREFIX}query`) || '';
    } catch {
      return '';
    }
  });

  const [linkInput, setLinkInput] = useState<string>(() => {
    try {
      return sessionStorage.getItem(`${SESSION_PREFIX}link`) || '';
    } catch {
      return '';
    }
  });

  const [activePlayer, setActivePlayer] = useState<ActivePlayerState | null>(null);
  const [feedItems, setFeedItems] = useState<FeedVideoItem[]>(() => {
    try {
      const saved = sessionStorage.getItem(`${SESSION_PREFIX}feed_${category}`);
      return saved ? (JSON.parse(saved) as FeedVideoItem[]) : [];
    } catch {
      return [];
    }
  });
  const [searchChannels, setSearchChannels] = useState<YouTubeChannelCard[]>([]);

  const [isLoadingFeed, setIsLoadingFeed] = useState(false);
  const [ytLoadingMore, setYtLoadingMore] = useState(false);
  const [ytPageToken, setYtPageToken] = useState<string | null>(null);
  const [ytHasMore, setYtHasMore] = useState<boolean>(true);
  const [isResolvingLink, setIsResolvingLink] = useState(false);
  const [showLinkBar, setShowLinkBar] = useState(false);
  const [showShieldInfo, setShowShieldInfo] = useState(false);
  const [errorNote, setErrorNote] = useState<string | null>(null);
  const ytSentinelRef = useRef<HTMLDivElement | null>(null);
  const ytFetchingMoreRef = useRef<boolean>(false);
  const ytIframeRef = useRef<HTMLIFrameElement | null>(null);

  // --- YOUTUBE IN-APP CHANNEL PAGE & VIDEO DETAILS / RELATED FEED STATE ---
  const [activeChannel, setActiveChannel] = useState<ActiveChannelState | null>(null);
  const [channelTab, setChannelTab] = useState<'videos' | 'shorts'>('videos');
  const [channelVideos, setChannelVideos] = useState<FeedVideoItem[]>([]);
  const [channelLoading, setChannelLoading] = useState(false);
  const [channelLoadingMore, setChannelLoadingMore] = useState(false);
  const [channelPageToken, setChannelPageToken] = useState<string | null>(null);
  const [channelHasMore, setChannelHasMore] = useState<boolean>(true);
  const [channelError, setChannelError] = useState<string | null>(null);
  const channelSentinelRef = useRef<HTMLDivElement | null>(null);
  const channelFetchingMoreRef = useRef<boolean>(false);

  const [videoDetails, setVideoDetails] = useState<VideoDetailsMeta | null>(null);
  const [videoDetailsLoading, setVideoDetailsLoading] = useState(false);
  const [showVideoDescription, setShowVideoDescription] = useState(false);
  const [relatedVideos, setRelatedVideos] = useState<FeedVideoItem[]>([]);
  const [relatedLoadingMore, setRelatedLoadingMore] = useState(false);
  const [relatedPageToken, setRelatedPageToken] = useState<string | null>(null);
  const [relatedHasMore, setRelatedHasMore] = useState<boolean>(false);
  const relatedSentinelRef = useRef<HTMLDivElement | null>(null);
  const relatedFetchingMoreRef = useRef<boolean>(false);

  // --- LANDSCAPE FULLSCREEN & SCREEN ORIENTATION MODE ---
  const [fullscreenMode, setFullscreenMode] = useState<'youtube' | 'moviebox' | null>(null);
  const ytFullscreenRef = useRef<HTMLDivElement | null>(null);
  const mbFullscreenRef = useRef<HTMLDivElement | null>(null);

  // --- SPOTIFY / MUSIC SEARCH & AUDIO PLAYER STATE ---
  const [spotifyInput, setSpotifyInput] = useState<string>(() => {
    try {
      return sessionStorage.getItem(`${SESSION_PREFIX}sp_input`) || '';
    } catch {
      return '';
    }
  });
  const [musicSongs, setMusicSongs] = useState<MusicTrackItem[]>(() => {
    try {
      const saved = sessionStorage.getItem(`${SESSION_PREFIX}sp_songs`);
      return saved ? (JSON.parse(saved) as MusicTrackItem[]) : [];
    } catch {
      return [];
    }
  });
  const [musicSearching, setMusicSearching] = useState(false);
  const [musicLoadingMore, setMusicLoadingMore] = useState(false);
  const [musicOffset, setMusicOffset] = useState<number>(0);
  const [musicPageToken, setMusicPageToken] = useState<string | null>(null);
  const [musicHasMore, setMusicHasMore] = useState<boolean>(true);
  const [autoPlayNext, setAutoPlayNext] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(`${SESSION_PREFIX}sp_autoplay`) !== 'false';
    } catch {
      return true;
    }
  });
  const [musicError, setMusicError] = useState<string | null>(null);
  const [currentSongIndex, setCurrentSongIndex] = useState<number>(-1);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);
  const [audioDuration, setAudioDuration] = useState(30);
  const [showSpotifyEmbedSection, setShowSpotifyEmbedSection] = useState(false);
  const [fullSongVideoPlayer, setFullSongVideoPlayer] = useState<ActivePlayerState | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const musicActiveQueryRef = useRef<string>(spotifyInput.trim() || 'Arijit Singh');
  const spotifyScrollRef = useRef<HTMLDivElement | null>(null);
  const spotifySentinelRef = useRef<HTMLDivElement | null>(null);
  const musicFetchingMoreRef = useRef<boolean>(false);
  const fullSongPlayerRef = useRef<HTMLDivElement | null>(null);
  const fullSongIframeRef = useRef<HTMLIFrameElement | null>(null);

  const [activeSpotifyEmbed, setActiveSpotifyEmbed] = useState<{
    title: string;
    embedUrl: string;
    externalUrl: string;
  }>(() => {
    try {
      const saved = sessionStorage.getItem(`${SESSION_PREFIX}sp_active`);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    const preset = SPOTIFY_PRESETS[0];
    return {
      title: preset.title,
      embedUrl: `https://open.spotify.com/embed/${preset.type}/${preset.spotifyId}?utm_source=generator&theme=0`,
      externalUrl: `https://open.spotify.com/${preset.type}/${preset.spotifyId}`,
    };
  });

  // --- INSTAGRAM & UNLIMITED REELS STATE ---
  const [igInput, setIgInput] = useState<string>(() => {
    try {
      return sessionStorage.getItem(`${SESSION_PREFIX}ig_input`) || '';
    } catch {
      return '';
    }
  });
  const [activeInstagram, setActiveInstagram] = useState<{
    label: string;
    embedUrl: string | null;
    externalUrl: string;
  }>(() => {
    try {
      const saved = sessionStorage.getItem(`${SESSION_PREFIX}ig_active`);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {
      label: 'Trending Reels',
      embedUrl: null,
      externalUrl: 'https://www.instagram.com/reels/',
    };
  });
  const [igShowFrame, setIgShowFrame] = useState<boolean>(false);
  const [reelsTopic, setReelsTopic] = useState<string>('trending reels india');
  const [reelsItems, setReelsItems] = useState<FeedVideoItem[]>([]);
  const [reelsLoading, setReelsLoading] = useState(false);
  const [reelsLoadingMore, setReelsLoadingMore] = useState(false);
  const [reelsPageToken, setReelsPageToken] = useState<string | null>(null);
  const [reelsHasMore, setReelsHasMore] = useState<boolean>(true);
  const [reelsError, setReelsError] = useState<string | null>(null);
  const [activeReelIndex, setActiveReelIndex] = useState<number>(-1);
  const reelPlayerRef = useRef<HTMLDivElement | null>(null);
  const reelIframeRef = useRef<HTMLIFrameElement | null>(null);
  const reelsSentinelRef = useRef<HTMLDivElement | null>(null);
  const reelsFetchingMoreRef = useRef<boolean>(false);

  // --- MOVIEBOX / FULL-LENGTH MOVIES STATE ---
  const [mbSearchQuery, setMbSearchQuery] = useState<string>(() => {
    try {
      return sessionStorage.getItem(`${SESSION_PREFIX}mb_q`) || '';
    } catch {
      return '';
    }
  });
  const [mbCategory, setMbCategory] = useState<MovieCategory>(() => {
    try {
      const saved = sessionStorage.getItem(`${SESSION_PREFIX}mb_full_cat`);
      if (
        saved === 'latest' ||
        saved === 'hindi' ||
        saved === 'south' ||
        saved === 'hollywood' ||
        saved === 'comedy_action'
      ) {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'latest';
  });
  const [moviesList, setMoviesList] = useState<MovieItem[]>(() => {
    try {
      const saved = sessionStorage.getItem(`${SESSION_PREFIX}mb_full_${mbCategory}`);
      return saved ? (JSON.parse(saved) as MovieItem[]) : [];
    } catch {
      return [];
    }
  });
  const [moviesLoading, setMoviesLoading] = useState(false);
  const [moviesLoadingMore, setMoviesLoadingMore] = useState(false);
  const [moviesPageToken, setMoviesPageToken] = useState<string | null>(null);
  const [moviesHasMore, setMoviesHasMore] = useState<boolean>(true);
  const [moviesError, setMoviesError] = useState<string | null>(null);
  const [activeMoviePlayer, setActiveMoviePlayer] = useState<ActivePlayerState | null>(null);

  const playerRef = useRef<HTMLDivElement | null>(null);
  const moviePlayerRef = useRef<HTMLDivElement | null>(null);
  const movieIframeRef = useRef<HTMLIFrameElement | null>(null);
  const moviesSentinelRef = useRef<HTMLDivElement | null>(null);
  const moviesFetchingMoreRef = useRef<boolean>(false);
  const savedMovieScrollYRef = useRef<number>(0);
  const shouldRestoreMovieScrollRef = useRef<boolean>(false);

  // History API refs for single-step Back navigation (in-app Back button + Android Phone Back)
  const pushedCountRef = useRef<number>(0);
  const ignoreNextPopRef = useRef<boolean>(false);

  const pushHistoryLevel = useCallback((level: number) => {
    try {
      window.history.pushState({ entLevel: level }, '');
      pushedCountRef.current += 1;
    } catch {
      // ignore
    }
  }, []);

  const stopAudioPlayback = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
    }
    setIsAudioPlaying(false);
    setCurrentSongIndex(-1);
  }, []);

  const exitLandscapeFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        const docAny = document as any;
        if (docAny.webkitFullscreenElement && docAny.webkitExitFullscreen) {
          docAny.webkitExitFullscreen();
        }
      }
    } catch {
      // ignore
    }
    try {
      await (screen.orientation as any)?.lock?.('portrait');
    } catch {
      // ignore on desktop/iOS browsers
    }
    try {
      screen.orientation?.unlock?.();
    } catch {
      // ignore
    }
    document.body.style.overflow = '';
    document.body.classList.remove('ent-landscape-fs');
    setFullscreenMode(null);
  }, []);

  const enterLandscapeFullscreen = useCallback(
    async (target: 'youtube' | 'moviebox') => {
      if (fullscreenMode === target) {
        await exitLandscapeFullscreen();
        return;
      }
      pushHistoryLevel(4);
      setFullscreenMode(target);
      document.body.style.overflow = 'hidden';
      document.body.classList.add('ent-landscape-fs');

      const container =
        target === 'youtube' ? ytFullscreenRef.current : mbFullscreenRef.current;
      if (container) {
        try {
          if (container.requestFullscreen) {
            await container.requestFullscreen();
          } else if ((container as any).webkitRequestFullscreen) {
            (container as any).webkitRequestFullscreen();
          }
        } catch {
          // Fixed 100vw x 100vh black container fallback stays active seamlessly
        }
      }
      try {
        await (screen.orientation as any)?.lock?.('landscape');
      } catch {
        // Browsers that don't allow orientation lock still keep full viewport landscape container
      }
    },
    [fullscreenMode, exitLandscapeFullscreen, pushHistoryLevel]
  );

  // Sync native browser fullscreen exit (e.g. Esc key / system gesture)
  useEffect(() => {
    const onFsChange = () => {
      const docAny = document as any;
      const isNativeFs = Boolean(document.fullscreenElement || docAny.webkitFullscreenElement);
      if (!isNativeFs && fullscreenMode !== null) {
        try {
          (screen.orientation as any)?.lock?.('portrait')?.catch?.(() => {});
        } catch {
          // ignore
        }
        try {
          screen.orientation?.unlock?.();
        } catch {
          // ignore
        }
        document.body.style.overflow = '';
        document.body.classList.remove('ent-landscape-fs');
        setFullscreenMode(null);
      }
    };

    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
      document.body.style.overflow = '';
      document.body.classList.remove('ent-landscape-fs');
    };
  }, [fullscreenMode]);

  // Always reset to Side Menu first when Entertainment bottom tab is clicked
  useEffect(() => {
    const handleOpenMenu = () => {
      void exitLandscapeFullscreen();
      setActivePlayer(null);
      setActiveChannel(null);
      setVideoDetails(null);
      setRelatedVideos([]);
      setFullSongVideoPlayer(null);
      setActiveMoviePlayer(null);
      setActiveReelIndex(-1);
      setIgShowFrame(false);
      stopAudioPlayback();
      setSelectedApp(null);
      setDrawerOpen(true);
    };

    window.addEventListener('c12be:open-entertainment-menu', handleOpenMenu);
    return () => window.removeEventListener('c12be:open-entertainment-menu', handleOpenMenu);
  }, [exitLandscapeFullscreen, stopAudioPlayback]);

  // Push initial Level 1 entry so Android Back from Entertainment Side Menu returns cleanly to Home
  useEffect(() => {
    if (window.history.state?.entLevel === undefined) {
      pushHistoryLevel(1);
    }
  }, [pushHistoryLevel]);

  // Latest state ref so popstate & Back button always step back strictly ONE level
  const navStateRef = useRef({
    selectedApp,
    drawerOpen,
    fullscreenMode,
    hasActivePlayer: Boolean(activePlayer),
    hasActiveChannel: Boolean(activeChannel),
    hasSpotifyPlayer: Boolean(fullSongVideoPlayer || currentSongIndex >= 0),
    hasIgFrame: igShowFrame,
    hasReelPlayer: activeReelIndex >= 0,
    hasMoviePlayer: Boolean(activeMoviePlayer),
  });

  useEffect(() => {
    navStateRef.current = {
      selectedApp,
      drawerOpen,
      fullscreenMode,
      hasActivePlayer: Boolean(activePlayer),
      hasActiveChannel: Boolean(activeChannel),
      hasSpotifyPlayer: Boolean(fullSongVideoPlayer || currentSongIndex >= 0),
      hasIgFrame: igShowFrame,
      hasReelPlayer: activeReelIndex >= 0,
      hasMoviePlayer: Boolean(activeMoviePlayer),
    };
  }, [
    selectedApp,
    drawerOpen,
    fullscreenMode,
    activePlayer,
    activeChannel,
    fullSongVideoPlayer,
    currentSongIndex,
    igShowFrame,
    activeReelIndex,
    activeMoviePlayer,
  ]);

  const stepBackOneLevel = useCallback(() => {
    const state = navStateRef.current;

    // Level 4 -> Level 3: Landscape Fullscreen -> Exit to Normal Player
    if (state.fullscreenMode !== null) {
      void exitLandscapeFullscreen();
      return;
    }

    // Level 3 -> Level 2.5 / Level 2: Close active player inside the current app (stay on Channel / Search Results)
    if (state.selectedApp === 'youtube' && state.hasActivePlayer) {
      setActivePlayer(null);
      setVideoDetails(null);
      setRelatedVideos([]);
      return;
    }
    if (state.selectedApp === 'youtube' && state.hasActiveChannel) {
      setActiveChannel(null);
      setChannelVideos([]);
      setChannelPageToken(null);
      return;
    }
    if (state.selectedApp === 'spotify' && state.hasSpotifyPlayer) {
      if (fullSongVideoPlayer) {
        setFullSongVideoPlayer(null);
      } else {
        stopAudioPlayback();
      }
      return;
    }
    if (state.selectedApp === 'instagram' && (state.hasIgFrame || state.hasReelPlayer)) {
      if (state.hasReelPlayer) setActiveReelIndex(-1);
      if (state.hasIgFrame) setIgShowFrame(false);
      return;
    }
    if (state.selectedApp === 'moviebox' && state.hasMoviePlayer) {
      shouldRestoreMovieScrollRef.current = true;
      setActiveMoviePlayer(null);
      return;
    }

    // Level 2 -> Level 1: From any selected App -> return to Entertainment Side Menu (with black backdrop)
    if (state.selectedApp !== null) {
      setSelectedApp(null);
      setDrawerOpen(true);
      return;
    }

    // Level 1 -> Level 0: From Entertainment Side Menu -> return to Home tab
    setDrawerOpen(false);
    setActiveView(null);
    setActiveTab('home');
  }, [exitLandscapeFullscreen, fullSongVideoPlayer, setActiveTab, setActiveView, stopAudioPlayback]);

  // Listen to browser / Android hardware Back button (popstate)
  useEffect(() => {
    const onPopState = () => {
      if (ignoreNextPopRef.current) {
        ignoreNextPopRef.current = false;
        return;
      }
      pushedCountRef.current = Math.max(0, pushedCountRef.current - 1);
      stepBackOneLevel();
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [stepBackOneLevel]);

  const handleInAppBackClick = () => {
    stepBackOneLevel();
    if (pushedCountRef.current > 0) {
      ignoreNextPopRef.current = true;
      pushedCountRef.current -= 1;
      try {
        window.history.back();
      } catch {
        ignoreNextPopRef.current = false;
      }
    }
  };

  // SessionStorage Persistence Effects
  useEffect(() => {
    try {
      sessionStorage.setItem(`${SESSION_PREFIX}cat`, category);
    } catch {
      // ignore
    }
  }, [category]);

  useEffect(() => {
    try {
      sessionStorage.setItem(`${SESSION_PREFIX}query`, searchQuery);
    } catch {
      // ignore
    }
  }, [searchQuery]);

  useEffect(() => {
    try {
      sessionStorage.setItem(`${SESSION_PREFIX}link`, linkInput);
    } catch {
      // ignore
    }
  }, [linkInput]);

  useEffect(() => {
    try {
      sessionStorage.setItem(`${SESSION_PREFIX}sp_input`, spotifyInput);
      sessionStorage.setItem(`${SESSION_PREFIX}sp_active`, JSON.stringify(activeSpotifyEmbed));
      sessionStorage.setItem(`${SESSION_PREFIX}sp_songs`, JSON.stringify(musicSongs));
      sessionStorage.setItem(`${SESSION_PREFIX}sp_autoplay`, String(autoPlayNext));
    } catch {
      // ignore
    }
  }, [spotifyInput, activeSpotifyEmbed, musicSongs, autoPlayNext]);

  useEffect(() => {
    try {
      sessionStorage.setItem(`${SESSION_PREFIX}ig_input`, igInput);
      sessionStorage.setItem(`${SESSION_PREFIX}ig_active`, JSON.stringify(activeInstagram));
    } catch {
      // ignore
    }
  }, [igInput, activeInstagram]);

  useEffect(() => {
    try {
      sessionStorage.setItem(`${SESSION_PREFIX}mb_q`, mbSearchQuery);
      sessionStorage.setItem(`${SESSION_PREFIX}mb_full_cat`, mbCategory);
    } catch {
      // ignore
    }
  }, [mbSearchQuery, mbCategory]);

  // Off-screen Video Player Auto-Pause (disabled during fullscreen rotation)
  useEffect(() => {
    if (fullscreenMode !== null) return;
    const bindings: Array<{
      container: HTMLDivElement | null;
      iframe: HTMLIFrameElement | null;
    }> = [
      { container: playerRef.current, iframe: ytIframeRef.current },
      { container: reelPlayerRef.current, iframe: reelIframeRef.current },
      { container: moviePlayerRef.current, iframe: movieIframeRef.current },
      { container: fullSongPlayerRef.current, iframe: fullSongIframeRef.current },
    ];

    const observers: IntersectionObserver[] = [];
    for (const { container, iframe } of bindings) {
      if (!container || !iframe) continue;
      const obs = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) {
              try {
                iframe.contentWindow?.postMessage(
                  '{"event":"command","func":"pauseVideo","args":""}',
                  '*'
                );
              } catch {
                // ignore
              }
            }
          }
        },
        { threshold: 0.05 }
      );
      obs.observe(container);
      observers.push(obs);
    }

    return () => {
      for (const obs of observers) obs.disconnect();
    };
  }, [activePlayer, activeReelIndex, activeMoviePlayer, fullSongVideoPlayer, selectedApp, fullscreenMode]);

  const scrollToPlayer = () => {
    setTimeout(() => {
      playerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  // --- YOUTUBE UNLIMITED DATA FETCHING & INFINITE SCROLL ---
  const fetchFeed = useCallback(
    async (
      queryText: string,
      cat: 'all' | 'videos' | 'shorts' | 'music',
      pageTokenParam: string | null = null,
      append = false
    ) => {
      if (append) {
        if (ytFetchingMoreRef.current) return;
        ytFetchingMoreRef.current = true;
        setYtLoadingMore(true);
      } else {
        ytFetchingMoreRef.current = false;
        setErrorNote(null);
        setIsLoadingFeed(true);
        setYtPageToken(null);
        setYtHasMore(true);
      }

      try {
        const params = new URLSearchParams();
        params.set('q', queryText.trim());
        params.set('category', cat);
        if (pageTokenParam) {
          params.set('pageToken', pageTokenParam);
        }

        const res = await fetch(`/api/youtube/search?${params.toString()}`);
        const data = await res.json();
        if (!res.ok) {
          if (!append) {
            setErrorNote(data.error || 'Could not load videos right now. Try searching again.');
            setYtHasMore(false);
          }
          return;
        }

        const list: FeedVideoItem[] = Array.isArray(data.videos) ? data.videos : [];
        const channelsList: YouTubeChannelCard[] = Array.isArray(data.channels) ? data.channels : [];
        const nextToken =
          typeof data.nextPageToken === 'string' && data.nextPageToken
            ? data.nextPageToken
            : null;
        setYtPageToken(nextToken);
        setYtHasMore(Boolean(nextToken));

        if (append) {
          setFeedItems((prev) => {
            const seen = new Set(prev.map((v) => v.videoId));
            const uniqueNew = list.filter((v) => {
              if (!v?.videoId || seen.has(v.videoId)) return false;
              seen.add(v.videoId);
              return true;
            });
            return uniqueNew.length > 0 ? [...prev, ...uniqueNew] : prev;
          });
        } else {
          setSearchChannels(channelsList);
          const seen = new Set<string>();
          const deduped = list.filter((v) => {
            if (!v?.videoId || seen.has(v.videoId)) return false;
            seen.add(v.videoId);
            return true;
          });
          setFeedItems(deduped);
          try {
            sessionStorage.setItem(`${SESSION_PREFIX}feed_${cat}`, JSON.stringify(deduped));
          } catch {
            // ignore
          }
          if (deduped.length === 0 && channelsList.length === 0) {
            setErrorNote('No results matched that search. Try a different keyword or paste any link.');
          }
        }
      } catch {
        if (!append) {
          setErrorNote('Unable to connect for live video search. Please check your internet connection.');
        }
      } finally {
        if (append) {
          ytFetchingMoreRef.current = false;
          setYtLoadingMore(false);
        } else {
          setIsLoadingFeed(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    if (selectedApp !== 'youtube' || activeChannel) return;
    void fetchFeed(searchQuery, category, null, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, selectedApp]);

  // YouTube Search Feed Infinite Scroll Observer + 80% Window Scroll Listener
  useEffect(() => {
    if (
      selectedApp !== 'youtube' ||
      activeChannel ||
      activePlayer ||
      !ytHasMore ||
      !ytPageToken ||
      isLoadingFeed ||
      ytLoadingMore
    ) {
      return;
    }

    const triggerNext = () => {
      if (!ytFetchingMoreRef.current && ytPageToken) {
        void fetchFeed(searchQuery, category, ytPageToken, true);
      }
    };

    const sentinel = ytSentinelRef.current;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) triggerNext();
      },
      { rootMargin: '420px 0px' }
    );
    if (sentinel) observer.observe(sentinel);

    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight;
      if (docHeight <= window.innerHeight) return;
      const ratio = (window.scrollY + window.innerHeight) / docHeight;
      if (ratio >= 0.8) triggerNext();
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, [
    selectedApp,
    activeChannel,
    activePlayer,
    ytHasMore,
    ytPageToken,
    isLoadingFeed,
    ytLoadingMore,
    searchQuery,
    category,
    fetchFeed,
  ]);

  // --- IN-APP YOUTUBE VIDEO DETAILS & INFINITE RELATED FEED ---
  const fetchVideoDetails = useCallback(
    async (vid: string, pageTokenParam: string | null = null, append = false) => {
      if (!vid) return;
      if (append) {
        if (relatedFetchingMoreRef.current) return;
        relatedFetchingMoreRef.current = true;
        setRelatedLoadingMore(true);
      } else {
        relatedFetchingMoreRef.current = false;
        setVideoDetailsLoading(true);
        setShowVideoDescription(false);
        setRelatedPageToken(null);
        setRelatedHasMore(false);
      }

      try {
        const params = new URLSearchParams();
        params.set('videoId', vid);
        if (pageTokenParam) params.set('pageToken', pageTokenParam);

        const res = await fetch(`/api/youtube/video-details?${params.toString()}`);
        const data = await res.json();
        if (!res.ok) return;

        if (!append && data.details) {
          setVideoDetails(data.details as VideoDetailsMeta);
          setActivePlayer((prev) =>
            prev
              ? {
                  ...prev,
                  title: data.details.title || prev.title,
                  channelTitle: data.details.channelName || prev.channelTitle,
                  channelId: data.details.channelId || prev.channelId,
                }
              : prev
          );
        }

        const relList: FeedVideoItem[] = Array.isArray(data.relatedVideos)
          ? data.relatedVideos
          : [];
        const nextTok =
          typeof data.nextPageToken === 'string' && data.nextPageToken
            ? data.nextPageToken
            : null;
        setRelatedPageToken(nextTok);
        setRelatedHasMore(Boolean(nextTok));

        if (append) {
          setRelatedVideos((prev) => {
            const seen = new Set(prev.map((r) => r.videoId));
            const uniqueNew = relList.filter((r) => {
              if (!r?.videoId || seen.has(r.videoId)) return false;
              seen.add(r.videoId);
              return true;
            });
            return uniqueNew.length > 0 ? [...prev, ...uniqueNew] : prev;
          });
        } else {
          const seen = new Set<string>();
          setRelatedVideos(
            relList.filter((r) => {
              if (!r?.videoId || seen.has(r.videoId)) return false;
              seen.add(r.videoId);
              return true;
            })
          );
        }
      } catch {
        // Keep playing smoothly even if details lookup fails
      } finally {
        if (append) {
          relatedFetchingMoreRef.current = false;
          setRelatedLoadingMore(false);
        } else {
          setVideoDetailsLoading(false);
        }
      }
    },
    []
  );

  // Infinite Scroll Observer for Related Videos beneath Active YouTube Player
  useEffect(() => {
    if (
      selectedApp !== 'youtube' ||
      !activePlayer?.videoId ||
      fullscreenMode !== null ||
      !relatedHasMore ||
      !relatedPageToken ||
      videoDetailsLoading ||
      relatedLoadingMore
    ) {
      return;
    }

    const vid = activePlayer.videoId;
    const triggerNext = () => {
      if (!relatedFetchingMoreRef.current && relatedPageToken) {
        void fetchVideoDetails(vid, relatedPageToken, true);
      }
    };

    const sentinel = relatedSentinelRef.current;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) triggerNext();
      },
      { rootMargin: '360px 0px' }
    );
    if (sentinel) observer.observe(sentinel);

    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight;
      if (docHeight <= window.innerHeight) return;
      const ratio = (window.scrollY + window.innerHeight) / docHeight;
      if (ratio >= 0.8) triggerNext();
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, [
    selectedApp,
    activePlayer,
    fullscreenMode,
    relatedHasMore,
    relatedPageToken,
    videoDetailsLoading,
    relatedLoadingMore,
    fetchVideoDetails,
  ]);

  // --- IN-APP YOUTUBE CHANNEL EXPLORER ---
  const fetchChannelPage = useCallback(
    async (
      channelIdParam: string,
      channelNameParam: string,
      tab: 'videos' | 'shorts',
      pageTokenParam: string | null = null,
      append = false
    ) => {
      if (append) {
        if (channelFetchingMoreRef.current) return;
        channelFetchingMoreRef.current = true;
        setChannelLoadingMore(true);
      } else {
        channelFetchingMoreRef.current = false;
        setChannelError(null);
        setChannelLoading(true);
        setChannelPageToken(null);
        setChannelHasMore(true);
      }

      try {
        const params = new URLSearchParams();
        if (channelIdParam) params.set('channelId', channelIdParam);
        if (channelNameParam) params.set('channelName', channelNameParam);
        params.set('tab', tab);
        if (pageTokenParam) params.set('pageToken', pageTokenParam);

        const res = await fetch(`/api/youtube/channel?${params.toString()}`);
        const data = await res.json();
        if (!res.ok) {
          if (!append) {
            setChannelError(data.error || 'Unable to load channel right now.');
            setChannelHasMore(false);
          }
          return;
        }

        if (!append && data.channel) {
          setActiveChannel(data.channel as ActiveChannelState);
        }

        const list: FeedVideoItem[] = Array.isArray(data.videos) ? data.videos : [];
        const nextTok =
          typeof data.nextPageToken === 'string' && data.nextPageToken
            ? data.nextPageToken
            : null;
        setChannelPageToken(nextTok);
        setChannelHasMore(Boolean(nextTok));

        if (append) {
          setChannelVideos((prev) => {
            const seen = new Set(prev.map((v) => v.videoId));
            const uniqueNew = list.filter((v) => {
              if (!v?.videoId || seen.has(v.videoId)) return false;
              seen.add(v.videoId);
              return true;
            });
            return uniqueNew.length > 0 ? [...prev, ...uniqueNew] : prev;
          });
        } else {
          const seen = new Set<string>();
          const deduped = list.filter((v) => {
            if (!v?.videoId || seen.has(v.videoId)) return false;
            seen.add(v.videoId);
            return true;
          });
          setChannelVideos(deduped);
          if (deduped.length === 0) {
            setChannelError(
              tab === 'shorts'
                ? 'No Shorts uploaded on this channel yet.'
                : 'No videos found on this channel yet.'
            );
          }
        }
      } catch {
        if (!append) {
          setChannelError('Unable to load channel videos right now.');
        }
      } finally {
        if (append) {
          channelFetchingMoreRef.current = false;
          setChannelLoadingMore(false);
        } else {
          setChannelLoading(false);
        }
      }
    },
    []
  );

  const openChannelPage = useCallback(
    async (channelIdParam?: string, channelNameParam?: string, initialTab: 'videos' | 'shorts' = 'videos') => {
      if (!channelIdParam && !channelNameParam) return;
      if (!activeChannel) pushHistoryLevel(2);
      setActivePlayer(null);
      setVideoDetails(null);
      setRelatedVideos([]);
      setChannelTab(initialTab);
      setActiveChannel({
        id: channelIdParam || '',
        name: channelNameParam || 'Channel',
        handle: '',
        subscribers: '',
        description: '',
        avatarUrl: '',
        bannerUrl: '',
      });
      setChannelVideos([]);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      await fetchChannelPage(channelIdParam || '', channelNameParam || '', initialTab, null, false);
    },
    [activeChannel, fetchChannelPage, pushHistoryLevel]
  );

  // Infinite Scroll Observer for In-App Channel Page
  useEffect(() => {
    if (
      selectedApp !== 'youtube' ||
      !activeChannel ||
      activePlayer ||
      !channelHasMore ||
      !channelPageToken ||
      channelLoading ||
      channelLoadingMore
    ) {
      return;
    }

    const triggerNext = () => {
      if (!channelFetchingMoreRef.current && channelPageToken) {
        void fetchChannelPage(activeChannel.id, activeChannel.name, channelTab, channelPageToken, true);
      }
    };

    const sentinel = channelSentinelRef.current;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) triggerNext();
      },
      { rootMargin: '420px 0px' }
    );
    if (sentinel) observer.observe(sentinel);

    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight;
      if (docHeight <= window.innerHeight) return;
      const ratio = (window.scrollY + window.innerHeight) / docHeight;
      if (ratio >= 0.8) triggerNext();
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, [
    selectedApp,
    activeChannel,
    activePlayer,
    channelTab,
    channelHasMore,
    channelPageToken,
    channelLoading,
    channelLoadingMore,
    fetchChannelPage,
  ]);

  const handlePlayItem = (item: FeedVideoItem) => {
    const embedUrl = buildNoCookieEmbedUrl({
      videoId: item.videoId,
      autoplay: true,
    });
    if (!embedUrl) {
      showToast('Could not open video player.', 'error');
      return;
    }
    if (!activePlayer) pushHistoryLevel(3);
    setActivePlayer({
      videoId: item.videoId,
      title: item.title,
      subtitle: `${item.channelTitle}${item.views ? ` • ${item.views}` : ''}`,
      channelTitle: item.channelTitle,
      channelId: item.channelId,
      embedUrl,
      isShort: Boolean(item.isShort),
    });
    setVideoDetails({
      videoId: item.videoId,
      title: item.title,
      views: item.views || '',
      publishDate: item.publishedTime || '',
      description: '',
      channelName: item.channelTitle,
      channelId: item.channelId || '',
      channelAvatar: item.channelAvatar || '',
      subscriberCount: '',
    });
    setRelatedVideos([]);
    void fetchVideoDetails(item.videoId, null, false);
    scrollToPlayer();
  };

  const handleResolveAndPlayLink = async (overrideUrl?: string) => {
    const raw = (overrideUrl ?? linkInput).trim();
    if (!raw) {
      showToast('Paste any video, Shorts, Reel, or channel URL.', 'error');
      return;
    }

    const parsed = parseYouTubeUrl(raw);
    if (
      !parsed.isValidYouTubeUrl ||
      (!parsed.videoId && !parsed.playlistId && !parsed.channelId && !parsed.channelHandle)
    ) {
      showToast('Please enter a valid video, Shorts, playlist, or channel link.', 'error');
      return;
    }

    if ((parsed.channelId || parsed.channelHandle) && !parsed.videoId && !parsed.playlistId) {
      setSelectedApp('youtube');
      await openChannelPage(parsed.channelId || '', parsed.channelHandle || '');
      return;
    }

    setIsResolvingLink(true);
    setErrorNote(null);

    try {
      const res = await fetch('/api/youtube/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: raw }),
      });
      const data = await res.json();
      const targetVideoId = data.videoId || parsed.videoId;
      const embedUrl = buildNoCookieEmbedUrl({
        videoId: targetVideoId,
        playlistId: data.playlistId || parsed.playlistId,
        channelId: data.channelId || parsed.channelId,
        autoplay: true,
      });

      if (!embedUrl) {
        showToast(data.error || 'Could not play this link.', 'error');
        return;
      }

      if (!activePlayer) pushHistoryLevel(3);
      setActivePlayer({
        videoId: targetVideoId,
        title: data.title || (parsed.isShorts ? 'Short Video' : 'In-App Video'),
        subtitle: `${data.channelTitle || 'Ad-Minimized Player'} • In-App Player`,
        channelTitle: data.channelTitle || 'YouTube',
        channelId: data.channelId || parsed.channelId || undefined,
        embedUrl,
        isShort: Boolean(data.isShorts ?? parsed.isShorts),
      });
      if (targetVideoId) {
        setRelatedVideos([]);
        void fetchVideoDetails(targetVideoId, null, false);
      }
      scrollToPlayer();
    } catch {
      const embedUrl = buildNoCookieEmbedUrl({
        videoId: parsed.videoId,
        playlistId: parsed.playlistId,
        channelId: parsed.channelId,
        autoplay: true,
      });
      if (embedUrl) {
        if (!activePlayer) pushHistoryLevel(3);
        setActivePlayer({
          videoId: parsed.videoId,
          title: parsed.isShorts ? 'Short Video' : 'In-App Video',
          subtitle: 'Ad-Minimized In-App Player',
          embedUrl,
          isShort: parsed.isShorts,
        });
        if (parsed.videoId) {
          setRelatedVideos([]);
          void fetchVideoDetails(parsed.videoId, null, false);
        }
        scrollToPlayer();
      }
    } finally {
      setIsResolvingLink(false);
    }
  };

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = searchQuery.trim();
    const parsed = parseYouTubeUrl(clean);
    if (parsed.isValidYouTubeUrl) {
      await handleResolveAndPlayLink(clean);
      return;
    }
    setActiveChannel(null);
    await fetchFeed(clean, category, null, false);
  };

  // Intercept ANY anchor click inside Entertainment so users NEVER leave the app
  const handleInternalLinkClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const targetEl = e.target as HTMLElement | null;
    const anchor = targetEl?.closest('a') as HTMLAnchorElement | null;
    if (!anchor) return;
    if (anchor.hasAttribute('download')) return;

    const href = anchor.getAttribute('href') || '';
    e.preventDefault();
    e.stopPropagation();

    if (!href || href.startsWith('#')) return;

    const ytParsed = parseYouTubeUrl(href);
    if (ytParsed.isValidYouTubeUrl) {
      setSelectedApp('youtube');
      void handleResolveAndPlayLink(href);
      return;
    }

    const spParsed = parseSpotifyInput(href);
    if (spParsed.isValid && spParsed.embedUrl) {
      setSelectedApp('spotify');
      setActiveSpotifyEmbed({
        title: `Spotify ${spParsed.type || 'Player'}`,
        embedUrl: spParsed.embedUrl,
        externalUrl: spParsed.externalUrl,
      });
      setShowSpotifyEmbedSection(true);
      return;
    }

    const igParsed = parseInstagramInput(href);
    if (igParsed.embedUrl) {
      setSelectedApp('instagram');
      setActiveInstagram({
        label: igParsed.label,
        embedUrl: igParsed.embedUrl,
        externalUrl: igParsed.externalUrl,
      });
      setIgShowFrame(true);
      return;
    }

    showToast('Kept inside app — external browser redirects are disabled.', 'success');
  };

  // --- SPOTIFY / UNLIMITED LIVE MUSIC SEARCH WITH OFFSET PAGINATION ---
  const searchMusic = useCallback(
    async (
      queryText: string,
      offsetParam = 0,
      pageTokenParam: string | null = null,
      append = false
    ) => {
      const q = queryText.trim() || 'Arijit Singh';
      musicActiveQueryRef.current = q;

      if (append) {
        if (musicFetchingMoreRef.current) return;
        musicFetchingMoreRef.current = true;
        setMusicLoadingMore(true);
      } else {
        musicFetchingMoreRef.current = false;
        setMusicSearching(true);
        setMusicError(null);
        setShowSpotifyEmbedSection(false);
        setMusicOffset(0);
        setMusicPageToken(null);
        setMusicHasMore(true);
      }

      try {
        const params = new URLSearchParams();
        params.set('q', q);
        params.set('offset', String(offsetParam));
        if (pageTokenParam) {
          params.set('pageToken', pageTokenParam);
        }

        const res = await fetch(`/api/music/search?${params.toString()}`);
        const data = await res.json();
        if (!res.ok) {
          if (!append) {
            setMusicError(data.error || 'Could not search songs right now.');
            setMusicSongs([]);
            setMusicHasMore(false);
          }
          return;
        }

        const list: MusicTrackItem[] = Array.isArray(data.songs) ? data.songs : [];
        const nextOff = typeof data.nextOffset === 'number' ? data.nextOffset : offsetParam + list.length;
        const nextTok =
          typeof data.nextPageToken === 'string' && data.nextPageToken
            ? data.nextPageToken
            : null;
        setMusicOffset(nextOff);
        setMusicPageToken(nextTok);
        setMusicHasMore(Boolean(data.hasMore));

        if (append) {
          setMusicSongs((prev) => {
            const seen = new Set(prev.map((s) => s.id));
            const uniqueNew = list.filter((s) => {
              if (!s?.id || seen.has(s.id)) return false;
              seen.add(s.id);
              return true;
            });
            return uniqueNew.length > 0 ? [...prev, ...uniqueNew] : prev;
          });
        } else {
          const seen = new Set<string>();
          const deduped = list.filter((s) => {
            if (!s?.id || seen.has(s.id)) return false;
            seen.add(s.id);
            return true;
          });
          setMusicSongs(deduped);
          if (deduped.length === 0) {
            setMusicError(`No matching songs found for "${q}". Try another song or singer name.`);
          }
        }
      } catch {
        if (!append) {
          setMusicError('Unable to fetch songs right now. Please check your connection.');
        }
      } finally {
        if (append) {
          musicFetchingMoreRef.current = false;
          setMusicLoadingMore(false);
        } else {
          setMusicSearching(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    if (selectedApp === 'spotify' && musicSongs.length === 0 && !musicSearching) {
      void searchMusic(spotifyInput || 'Arijit Singh', 0, null, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedApp]);

  // Spotify Infinite Scroll Observer inside scrollable track list
  useEffect(() => {
    if (
      selectedApp !== 'spotify' ||
      showSpotifyEmbedSection ||
      !musicHasMore ||
      musicSearching ||
      musicLoadingMore
    ) {
      return;
    }

    const sentinel = spotifySentinelRef.current;
    const container = spotifyScrollRef.current;
    if (!sentinel || !container) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) && !musicFetchingMoreRef.current) {
          void searchMusic(musicActiveQueryRef.current, musicOffset, musicPageToken, true);
        }
      },
      { root: container, rootMargin: '160px 0px' }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [
    selectedApp,
    showSpotifyEmbedSection,
    musicHasMore,
    musicSearching,
    musicLoadingMore,
    musicOffset,
    musicPageToken,
    searchMusic,
  ]);

  const activeSong =
    currentSongIndex >= 0 && currentSongIndex < musicSongs.length
      ? musicSongs[currentSongIndex]
      : null;

  const playSongAtIndex = (idx: number) => {
    if (idx < 0 || idx >= musicSongs.length) return;
    const track = musicSongs[idx];
    if (currentSongIndex < 0 && !fullSongVideoPlayer) {
      pushHistoryLevel(3);
    }
    setCurrentSongIndex(idx);
    setAudioProgress(0);

    // For unlimited stream tracks past iTunes offset, play inline audio/video stream
    if (track.isVideoTrack && track.videoId && !track.previewUrl) {
      if (audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
      }
      setIsAudioPlaying(false);
      const embedUrl = buildNoCookieEmbedUrl({ videoId: track.videoId, autoplay: true });
      if (embedUrl) {
        setFullSongVideoPlayer({
          title: `${track.title} — ${track.artist}`,
          subtitle: 'Unlimited Stream In-App Player',
          embedUrl,
        });
      }
      return;
    }

    setFullSongVideoPlayer(null);
    if (audioRef.current && track.previewUrl) {
      audioRef.current.src = track.previewUrl;
      audioRef.current.currentTime = 0;
      audioRef.current
        .play()
        .then(() => setIsAudioPlaying(true))
        .catch(() => setIsAudioPlaying(false));
    }
  };

  const togglePlayPauseAudio = () => {
    const audio = audioRef.current;
    if (!audio || !activeSong) return;
    if (activeSong.isVideoTrack && activeSong.videoId && !activeSong.previewUrl) {
      playSongAtIndex(currentSongIndex);
      return;
    }
    if (audio.paused) {
      if (!audio.src && activeSong.previewUrl) audio.src = activeSong.previewUrl;
      audio
        .play()
        .then(() => setIsAudioPlaying(true))
        .catch(() => {});
    } else {
      audio.pause();
      setIsAudioPlaying(false);
    }
  };

  const playNextSong = () => {
    if (musicSongs.length === 0) return;
    const nextIdx = currentSongIndex + 1;
    // Prefetch next unlimited batch when approaching the end of the loaded list
    if (nextIdx >= musicSongs.length - 3 && musicHasMore && !musicFetchingMoreRef.current) {
      void searchMusic(musicActiveQueryRef.current, musicOffset, musicPageToken, true);
    }
    if (nextIdx < musicSongs.length) {
      playSongAtIndex(nextIdx);
    } else {
      playSongAtIndex(0);
    }
  };

  const playPrevSong = () => {
    if (musicSongs.length === 0) return;
    const prevIdx = currentSongIndex - 1 >= 0 ? currentSongIndex - 1 : musicSongs.length - 1;
    playSongAtIndex(prevIdx);
  };

  const handlePlayFullSongInline = async (track: MusicTrackItem) => {
    if (audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
      setIsAudioPlaying(false);
    }
    if (track.videoId) {
      const embedUrl = buildNoCookieEmbedUrl({ videoId: track.videoId, autoplay: true });
      if (embedUrl) {
        if (!fullSongVideoPlayer && currentSongIndex < 0) pushHistoryLevel(3);
        setFullSongVideoPlayer({
          title: `${track.title} — ${track.artist}`,
          subtitle: 'Full Track In-App Audio/Video Player',
          embedUrl,
        });
      }
      return;
    }
    try {
      const res = await fetch(
        `/api/youtube/search?q=${encodeURIComponent(`${track.title} ${track.artist} official audio`)}&category=videos`
      );
      const data = await res.json();
      const first = Array.isArray(data.videos) ? data.videos[0] : null;
      if (first?.videoId) {
        const embedUrl = buildNoCookieEmbedUrl({ videoId: first.videoId, autoplay: true });
        if (embedUrl) {
          if (!fullSongVideoPlayer && currentSongIndex < 0) pushHistoryLevel(3);
          setFullSongVideoPlayer({
            title: `${track.title} — ${track.artist}`,
            subtitle: 'Full Track In-App Audio/Video Player',
            embedUrl,
          });
        }
      }
    } catch {
      // ignore
    }
  };

  const formatAudioTime = (secs: number) => {
    const safe = Math.max(0, Math.floor(secs || 0));
    const m = Math.floor(safe / 60);
    const s = safe % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleSpotifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = spotifyInput.trim();
    const parsed = parseSpotifyInput(trimmed);
    if (parsed.embedUrl) {
      setActiveSpotifyEmbed({
        title: `Spotify ${parsed.type ? parsed.type.charAt(0).toUpperCase() + parsed.type.slice(1) : 'Player'}`,
        embedUrl: parsed.embedUrl,
        externalUrl: parsed.externalUrl,
      });
      setShowSpotifyEmbedSection(true);
      showToast('Loaded inside Spotify embed player!', 'success');
      return;
    }

    await searchMusic(trimmed, 0, null, false);
  };

  // --- INSTAGRAM / UNLIMITED REELS FEED ---
  const fetchReels = useCallback(
    async (topicText: string, pageTokenParam: string | null = null, append = false) => {
      if (append) {
        if (reelsFetchingMoreRef.current) return;
        reelsFetchingMoreRef.current = true;
        setReelsLoadingMore(true);
      } else {
        reelsFetchingMoreRef.current = false;
        setReelsError(null);
        setReelsLoading(true);
        setReelsPageToken(null);
        setReelsHasMore(true);
        setActiveReelIndex(-1);
      }

      try {
        const params = new URLSearchParams();
        params.set('q', topicText.trim());
        if (pageTokenParam) {
          params.set('pageToken', pageTokenParam);
        }

        const res = await fetch(`/api/reels/search?${params.toString()}`);
        const data = await res.json();
        if (!res.ok) {
          if (!append) {
            setReelsError(data.error || 'Could not load Reels right now.');
            setReelsHasMore(false);
          }
          return;
        }

        const list: FeedVideoItem[] = Array.isArray(data.reels) ? data.reels : [];
        const nextToken =
          typeof data.nextPageToken === 'string' && data.nextPageToken
            ? data.nextPageToken
            : null;
        setReelsPageToken(nextToken);
        setReelsHasMore(Boolean(nextToken));

        if (append) {
          setReelsItems((prev) => {
            const seen = new Set(prev.map((r) => r.videoId));
            const uniqueNew = list.filter((r) => {
              if (!r?.videoId || seen.has(r.videoId)) return false;
              seen.add(r.videoId);
              return true;
            });
            return uniqueNew.length > 0 ? [...prev, ...uniqueNew] : prev;
          });
        } else {
          const seen = new Set<string>();
          const deduped = list.filter((r) => {
            if (!r?.videoId || seen.has(r.videoId)) return false;
            seen.add(r.videoId);
            return true;
          });
          setReelsItems(deduped);
          if (deduped.length === 0) {
            setReelsError('No Reels found for that topic. Try another hashtag or creator.');
          }
        }
      } catch {
        if (!append) {
          setReelsError('Unable to load Reels right now. Please check your connection.');
        }
      } finally {
        if (append) {
          reelsFetchingMoreRef.current = false;
          setReelsLoadingMore(false);
        } else {
          setReelsLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    if (selectedApp !== 'instagram') return;
    if (reelsItems.length === 0 && !reelsLoading) {
      void fetchReels(reelsTopic, null, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedApp]);

  // Unlimited Reels Infinite Scroll Observer + 80% Window Scroll Listener
  useEffect(() => {
    if (
      selectedApp !== 'instagram' ||
      !reelsHasMore ||
      !reelsPageToken ||
      reelsLoading ||
      reelsLoadingMore
    ) {
      return;
    }

    const triggerNext = () => {
      if (!reelsFetchingMoreRef.current && reelsPageToken) {
        void fetchReels(reelsTopic, reelsPageToken, true);
      }
    };

    const sentinel = reelsSentinelRef.current;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) triggerNext();
      },
      { rootMargin: '420px 0px' }
    );
    if (sentinel) observer.observe(sentinel);

    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight;
      if (docHeight <= window.innerHeight) return;
      const ratio = (window.scrollY + window.innerHeight) / docHeight;
      if (ratio >= 0.8) triggerNext();
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, [
    selectedApp,
    reelsHasMore,
    reelsPageToken,
    reelsLoading,
    reelsLoadingMore,
    reelsTopic,
    fetchReels,
  ]);

  const handlePlayReelAtIndex = (idx: number) => {
    if (idx < 0 || idx >= reelsItems.length) return;
    if (activeReelIndex < 0) pushHistoryLevel(3);
    setActiveReelIndex(idx);
    setIgShowFrame(false);
    // Prefetch next page when swiping near the end
    if (idx >= reelsItems.length - 4 && reelsHasMore && reelsPageToken && !reelsFetchingMoreRef.current) {
      void fetchReels(reelsTopic, reelsPageToken, true);
    }
    setTimeout(() => {
      reelPlayerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleInstagramSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = igInput.trim();
    const parsed = parseInstagramInput(raw);
    if (parsed.embedUrl) {
      if (!igShowFrame) pushHistoryLevel(3);
      setActiveInstagram({
        label: parsed.label,
        embedUrl: parsed.embedUrl,
        externalUrl: parsed.externalUrl,
      });
      setActiveReelIndex(-1);
      setIgShowFrame(true);
      return;
    }

    const topic = raw || 'trending reels india';
    setIgShowFrame(false);
    setReelsTopic(topic);
    setActiveInstagram({
      label: parsed.label,
      embedUrl: null,
      externalUrl: parsed.externalUrl,
    });
    void fetchReels(topic, null, false);
  };

  // --- MOVIEBOX / FULL-LENGTH MOVIES ONLY SEARCH, INFINITE SCROLL & PLAYBACK ---
  const fetchMovies = useCallback(
    async (
      queryText: string,
      cat: MovieCategory,
      pageTokenParam: string | null = null,
      append = false
    ) => {
      if (append) {
        if (moviesFetchingMoreRef.current) return;
        moviesFetchingMoreRef.current = true;
        setMoviesLoadingMore(true);
      } else {
        moviesFetchingMoreRef.current = false;
        setMoviesError(null);
        setMoviesLoading(true);
        setMoviesPageToken(null);
        setMoviesHasMore(true);
      }

      try {
        const rawTrimmed = queryText.trim();
        const autoFullQuery = rawTrimmed
          ? /\bfull\s+movie\b/i.test(rawTrimmed)
            ? rawTrimmed
            : `${rawTrimmed} full movie`
          : '';

        const params = new URLSearchParams();
        params.set('q', autoFullQuery);
        params.set('category', cat);
        if (pageTokenParam) {
          params.set('pageToken', pageTokenParam);
        }

        const res = await fetch(`/api/movies/search?${params.toString()}`);
        const data = await res.json();
        if (!res.ok) {
          if (!append) {
            setMoviesError(data.error || 'Could not load full-length movies right now.');
            setMoviesList([]);
            setMoviesHasMore(false);
          }
          return;
        }

        const rawList: MovieItem[] = Array.isArray(data.movies) ? data.movies : [];
        const strictFullMovies = rawList.filter(
          (m) =>
            m?.videoId &&
            m?.title &&
            !BLOCKED_MOVIE_TITLE_RE.test(m.title) &&
            (typeof m.durationSeconds !== 'number' || m.durationSeconds >= 3600)
        );

        const nextToken =
          typeof data.nextPageToken === 'string' && data.nextPageToken
            ? data.nextPageToken
            : null;
        setMoviesPageToken(nextToken);
        setMoviesHasMore(Boolean(nextToken));

        if (append) {
          setMoviesList((prev) => {
            const seenIds = new Set(prev.map((item) => item.videoId || item.id));
            const uniqueNew = strictFullMovies.filter((item) => {
              const key = item.videoId || item.id;
              if (!key || seenIds.has(key)) return false;
              seenIds.add(key);
              return true;
            });
            return uniqueNew.length > 0 ? [...prev, ...uniqueNew] : prev;
          });
        } else {
          const seenIds = new Set<string>();
          const dedupedInitial = strictFullMovies.filter((item) => {
            const key = item.videoId || item.id;
            if (!key || seenIds.has(key)) return false;
            seenIds.add(key);
            return true;
          });
          setMoviesList(dedupedInitial);
          try {
            sessionStorage.setItem(
              `${SESSION_PREFIX}mb_full_${cat}`,
              JSON.stringify(dedupedInitial)
            );
          } catch {
            // ignore
          }
          if (dedupedInitial.length === 0 && !nextToken) {
            setMoviesError(
              'No 60+ minute full-length movies matched that search. Try another movie name or category.'
            );
          }
        }
      } catch {
        if (!append) {
          setMoviesError('Unable to fetch full-length movies right now. Please check your connection.');
        }
      } finally {
        if (append) {
          moviesFetchingMoreRef.current = false;
          setMoviesLoadingMore(false);
        } else {
          setMoviesLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    if (selectedApp !== 'moviebox') return;
    void fetchMovies(mbSearchQuery, mbCategory, null, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedApp, mbCategory]);

  // Infinite Scroll observer for MovieBox
  useEffect(() => {
    if (
      selectedApp !== 'moviebox' ||
      !moviesHasMore ||
      !moviesPageToken ||
      moviesLoading ||
      moviesLoadingMore
    ) {
      return;
    }

    const sentinel = moviesSentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries.some((entry) => entry.isIntersecting) &&
          !moviesFetchingMoreRef.current &&
          moviesPageToken
        ) {
          void fetchMovies(mbSearchQuery, mbCategory, moviesPageToken, true);
        }
      },
      { rootMargin: '350px 0px' }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [
    selectedApp,
    moviesHasMore,
    moviesPageToken,
    moviesLoading,
    moviesLoadingMore,
    mbSearchQuery,
    mbCategory,
    fetchMovies,
  ]);

  // Restore exact scroll position when returning from MovieBox full-movie player
  useEffect(() => {
    if (activeMoviePlayer === null && shouldRestoreMovieScrollRef.current) {
      shouldRestoreMovieScrollRef.current = false;
      const targetY = savedMovieScrollYRef.current;
      requestAnimationFrame(() => {
        window.scrollTo({ top: targetY, behavior: 'auto' });
      });
    }
  }, [activeMoviePlayer]);

  const handleMovieSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetchMovies(mbSearchQuery, mbCategory, null, false);
  };

  const handlePlayMovie = (movie: MovieItem) => {
    if (BLOCKED_MOVIE_TITLE_RE.test(movie.title)) {
      showToast('Trailers and short clips are blocked in MovieBox.', 'error');
      return;
    }
    const embedUrl = buildNoCookieEmbedUrl({ videoId: movie.videoId, autoplay: true });
    if (!embedUrl) {
      showToast('Could not open full movie player.', 'error');
      return;
    }
    savedMovieScrollYRef.current = window.scrollY;
    if (!activeMoviePlayer) pushHistoryLevel(3);
    setActiveMoviePlayer({
      title: movie.title,
      subtitle: `${movie.channelTitle} • ${movie.duration || 'Full Movie'} • Official In-App Player`,
      embedUrl,
    });
    setTimeout(() => {
      moviePlayerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const selectAppFromDrawer = (appId: EntertainmentAppId) => {
    if (selectedApp !== appId) {
      pushHistoryLevel(2);
    }
    void exitLandscapeFullscreen();
    setActivePlayer(null);
    setActiveChannel(null);
    setVideoDetails(null);
    setRelatedVideos([]);
    setFullSongVideoPlayer(null);
    setActiveMoviePlayer(null);
    setIgShowFrame(false);
    setSelectedApp(appId);
    setDrawerOpen(false);
  };

  const activeAppMeta = selectedApp
    ? APPS_MENU_ITEMS.find((a) => a.id === selectedApp) || APPS_MENU_ITEMS[0]
    : null;
  const ActiveAppIcon = activeAppMeta?.icon || PlayCircle;

  const quickTopics = [
    'Trending India',
    'Physics Wallah',
    'T-Series',
    'New Hindi Songs',
    'Comedy Videos',
    'Cricket Highlights',
    'Class 12 One Shot',
  ];

  return (
    <div
      onClickCapture={handleInternalLinkClick}
      className={`min-h-[calc(100vh-64px)] pb-24 pt-3 px-4 max-w-2xl mx-auto space-y-4 animate-fade-in text-slate-100 transition-colors ${
        selectedApp === null ? 'bg-black/95' : ''
      }`}
    >
      {/* SOLID DARK/BLACK BACKDROP + SLIDE-OUT SIDE NAVIGATION BAR ("Apps Menu" Drawer) */}
      {drawerOpen && (
        <div
          onClick={() => setDrawerOpen(false)}
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-sm animate-fade-in"
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Apps Menu"
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-slate-950 border-r border-slate-800 shadow-2xl transform transition-transform duration-300 ease-out flex flex-col ${
          drawerOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-4 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/90">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-600/20 border border-rose-500/40 flex items-center justify-center">
              <PlayCircle className="w-5 h-5 text-rose-400" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white">Apps Menu</h3>
              <p className="text-[10px] text-slate-400">Select an Entertainment App</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (selectedApp === null) {
                handleInAppBackClick();
              } else {
                setDrawerOpen(false);
              }
            }}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all"
            aria-label={selectedApp === null ? 'Back to Home' : 'Close Apps Menu'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
          {APPS_MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = selectedApp === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectAppFromDrawer(item.id)}
                className={`w-full text-left p-3.5 rounded-2xl border transition-all flex items-center gap-3 ${
                  isActive
                    ? `${item.activeBorder} shadow-lg`
                    : 'bg-slate-900/80 border-slate-800 hover:bg-slate-900 hover:border-slate-700'
                }`}
              >
                <div
                  className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${item.badgeBg}`}
                >
                  <Icon className={`w-5 h-5 ${item.iconColor}`} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-white">{item.name}</span>
                    {isActive && (
                      <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 truncate mt-0.5">{item.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="p-4 border-t border-slate-800 bg-slate-900/60 space-y-2">
          <button
            type="button"
            onClick={() => {
              setDrawerOpen(false);
              setSelectedApp(null);
              setActiveView(null);
              setActiveTab('home');
            }}
            className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
          </button>
          <p className="text-[10px] text-slate-400 text-center">
            No sign-in required • Clean in-app playback
          </p>
        </div>
      </aside>

      {/* ENTERTAINMENT TOP HEADER WITH BACK ("←") BUTTON & MENU BUTTON IN TOP-LEFT */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {/* Clear In-App Back ("←") Button on Every Entertainment View */}
          <button
            type="button"
            onClick={handleInAppBackClick}
            className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white shadow-sm flex items-center justify-center shrink-0 transition-all"
            title="Go Back"
            aria-label="Go Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          {/* Apps Side Menu Button */}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white shadow-sm flex items-center gap-1.5 shrink-0 transition-all"
            title="Open Apps Menu"
            aria-label="Open Apps Menu"
          >
            <Menu className="w-4 h-4 text-rose-400" />
            <span className="text-xs font-bold hidden sm:inline">Apps</span>
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-xl font-extrabold text-white truncate">Entertainment</h2>
              {activeAppMeta && (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-bold shrink-0 ${activeAppMeta.badgeBg}`}
                >
                  <ActiveAppIcon className={`w-3 h-3 ${activeAppMeta.iconColor}`} />
                  <span className="text-slate-100">{activeAppMeta.name}</span>
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400 truncate">
              {activeAppMeta ? `${activeAppMeta.subtitle} • No sign-in required` : 'Select an app from the menu'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {selectedApp === 'youtube' && (
            <button
              type="button"
              onClick={() => setShowLinkBar((prev) => !prev)}
              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1 transition-all ${
                showLinkBar
                  ? 'bg-rose-600 border-rose-500 text-white'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
              }`}
              title="Paste Video or Shorts Link"
            >
              <Link2 className="w-3.5 h-3.5" /> Link
            </button>
          )}
          {selectedApp !== null && (
            <button
              type="button"
              onClick={() => setShowShieldInfo((prev) => !prev)}
              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1 transition-all ${
                showShieldInfo
                  ? 'bg-emerald-600 border-emerald-500 text-white'
                  : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
              }`}
              title="Clean Mode & Ad-Shield"
            >
              <ShieldCheck className="w-3.5 h-3.5" /> Clean
            </button>
          )}
        </div>
      </div>

      {/* CLEAN MODE / AD-SHIELD INFO PANEL */}
      {showShieldInfo && selectedApp !== null && (
        <div className="bg-slate-900/90 border border-emerald-500/30 rounded-2xl p-3.5 text-xs space-y-1.5 animate-fade-in">
          <div className="flex items-center justify-between">
            <span className="font-bold text-emerald-300 flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5" /> Ad-Minimized In-App Hub Active
            </span>
            <button
              type="button"
              onClick={() => setShowShieldInfo(false)}
              className="text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[11px] text-slate-300 leading-relaxed">
            Videos & Movies play via <code className="text-emerald-300">youtube-nocookie.com</code> with zero sign-in popups, Music searches return instant playable audio, and APK host blocking filters {YOUTUBE_AD_BLOCK_CONFIG.blockedAdHosts.length} ad servers.
          </p>
        </div>
      )}

      {/* ===================================================================== */}
      {/* LEVEL 1: DARK / BLACK APP LAUNCHER SCREEN WHEN NO APP IS SELECTED YET */}
      {/* ===================================================================== */}
      {selectedApp === null && (
        <div className="pt-8 pb-12 flex flex-col items-center justify-center text-center space-y-6">
          <div className="space-y-2 max-w-sm">
            <div className="w-14 h-14 rounded-2xl bg-rose-600/20 border border-rose-500/40 text-rose-400 flex items-center justify-center mx-auto">
              <PlayCircle className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-extrabold text-white">Choose an Entertainment App</h3>
            <p className="text-xs text-slate-400">
              Select YouTube, Instagram, Spotify, or MovieBox / Movies from the side menu to begin.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 w-full max-w-md">
            {APPS_MENU_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectAppFromDrawer(item.id)}
                  className="p-4 rounded-2xl bg-slate-950 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 text-left space-y-2.5 transition-all shadow-lg"
                >
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${item.badgeBg}`}>
                    <Icon className={`w-5 h-5 ${item.iconColor}`} />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-white">{item.name}</p>
                    <p className="text-[11px] text-slate-400 line-clamp-1">{item.subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg"
          >
            <Menu className="w-4 h-4" /> Open Side Apps Menu
          </button>
        </div>
      )}

      {/* ===================================================================== */}
      {/* PLATFORM 1: FULL-FEATURED IN-APP YOUTUBE (SEARCH, CHANNELS, RELATED)  */}
      {/* ===================================================================== */}
      {selectedApp === 'youtube' && (
        <div className="space-y-4">
          <form onSubmit={handleSearchSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search any video, song, Shorts, or channel name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full min-h-[42px] bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-8 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-rose-500 shadow-sm"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveChannel(null);
                    void fetchFeed('', category, null, false);
                  }}
                  className="absolute right-2.5 top-3 text-slate-400 hover:text-white"
                  title="Clear Search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              type="submit"
              disabled={isLoadingFeed}
              className="min-h-[42px] px-4 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 shadow shrink-0"
            >
              {isLoadingFeed ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
              Search
            </button>
          </form>

          {showLinkBar && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleResolveAndPlayLink();
              }}
              className="flex gap-2 bg-slate-900/80 border border-slate-800 rounded-2xl p-2.5 animate-fade-in"
            >
              <div className="relative flex-1">
                <Link2 className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Paste any YouTube video, Shorts, playlist, or channel URL..."
                  value={linkInput}
                  onChange={(e) => setLinkInput(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-rose-500"
                />
              </div>
              <button
                type="submit"
                disabled={isResolvingLink}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 shrink-0"
              >
                {isResolvingLink ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                Play
              </button>
            </form>
          )}

          {/* Category Tabs: Home/Trending, Videos, Shorts, Music */}
          <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1 scrollbar-none">
            <div className="flex gap-1.5 shrink-0">
              {[
                { id: 'all', label: 'Home / Trending', icon: Sparkles },
                { id: 'videos', label: 'Videos', icon: Clapperboard },
                { id: 'shorts', label: 'Shorts', icon: Film },
                { id: 'music', label: 'Music', icon: Music2 },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = !activeChannel && category === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveChannel(null);
                      setCategory(tab.id as 'all' | 'videos' | 'shorts' | 'music');
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
                      active
                        ? 'bg-rose-600 text-white shadow'
                        : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" /> {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {!activeChannel && !activePlayer && (
            <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {quickTopics.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => {
                    setSearchQuery(topic);
                    void fetchFeed(topic, category, null, false);
                  }}
                  className="px-3 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] font-semibold text-slate-300 whitespace-nowrap transition-all"
                >
                  {topic}
                </button>
              ))}
            </div>
          )}

          {/* ACTIVE YOUTUBE PLAYER + LANDSCAPE FULLSCREEN + DETAILS + RELATED FEED */}
          <div ref={playerRef}>
            {activePlayer && (
              <div className="space-y-4">
                <div
                  ref={ytFullscreenRef}
                  className={
                    fullscreenMode === 'youtube'
                      ? 'fixed inset-0 z-[9999] w-screen h-screen bg-black flex flex-col overflow-hidden'
                      : 'bg-slate-900 border border-rose-500/40 rounded-2xl overflow-hidden shadow-2xl'
                  }
                >
                  <div
                    className={`flex items-center justify-between gap-2 px-3.5 py-2 bg-slate-950/95 border-b border-slate-800 ${
                      fullscreenMode === 'youtube' ? 'shrink-0' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        onClick={handleInAppBackClick}
                        className="min-h-[38px] min-w-[38px] px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1 shrink-0"
                        title={fullscreenMode === 'youtube' ? 'Exit Landscape Fullscreen' : 'Back'}
                      >
                        <ArrowLeft className="w-4 h-4" />
                        {fullscreenMode === 'youtube' && <span className="hidden sm:inline">Exit Landscape</span>}
                      </button>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-white truncate">{activePlayer.title}</p>
                        <p className="text-[10px] text-emerald-400 font-semibold truncate">{activePlayer.subtitle}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void enterLandscapeFullscreen('youtube')}
                        className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold flex items-center gap-1.5 shrink-0 shadow"
                        title={fullscreenMode === 'youtube' ? 'Exit Fullscreen' : 'Fullscreen Landscape'}
                      >
                        {fullscreenMode === 'youtube' ? (
                          <>
                            <Minimize2 className="w-3.5 h-3.5" />
                            <span>Normal</span>
                          </>
                        ) : (
                          <>
                            <RotateCw className="w-3.5 h-3.5" />
                            <Maximize2 className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Fullscreen</span>
                          </>
                        )}
                      </button>
                      {fullscreenMode !== 'youtube' && (
                        <button
                          type="button"
                          onClick={() => {
                            setActivePlayer(null);
                            setVideoDetails(null);
                            setRelatedVideos([]);
                          }}
                          className="min-h-[38px] min-w-[38px] p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center shrink-0"
                          title="Close Player"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div
                    className={
                      fullscreenMode === 'youtube'
                        ? 'flex-1 w-full h-full bg-black'
                        : `bg-black mx-auto ${
                            activePlayer.isShort ? 'aspect-[9/16] max-w-[340px]' : 'aspect-video w-full'
                          }`
                    }
                  >
                    <iframe
                      ref={ytIframeRef}
                      key={activePlayer.embedUrl}
                      src={activePlayer.embedUrl}
                      title={activePlayer.title}
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                      allowFullScreen
                      referrerPolicy="strict-origin-when-cross-origin"
                    />
                  </div>
                </div>

                {/* VIDEO DETAILS, CLICKABLE CHANNEL & DESCRIPTION TOGGLE */}
                {fullscreenMode !== 'youtube' && (
                  <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-lg">
                    <div className="space-y-1.5">
                      <h3 className="text-sm sm:text-base font-extrabold text-white leading-snug">
                        {videoDetails?.title || activePlayer.title}
                      </h3>
                      <div className="flex items-center flex-wrap gap-2 text-xs text-slate-400 tabular-nums">
                        {videoDetails?.views && <span>{videoDetails.views}</span>}
                        {videoDetails?.views && videoDetails?.publishDate && (
                          <span aria-hidden="true">·</span>
                        )}
                        {videoDetails?.publishDate && <span>{videoDetails.publishDate}</span>}
                        {videoDetailsLoading && (
                          <span className="inline-flex items-center gap-1 text-rose-400">
                            <Loader2 className="w-3 h-3 animate-spin" /> Loading details...
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Channel Bar inside Video Details */}
                    {(videoDetails?.channelName || activePlayer.channelTitle) && (
                      <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-800">
                        <button
                          type="button"
                          onClick={() =>
                            void openChannelPage(
                              videoDetails?.channelId || activePlayer.channelId,
                              videoDetails?.channelName || activePlayer.channelTitle
                            )
                          }
                          className="flex items-center gap-3 min-w-0 text-left group"
                        >
                          {videoDetails?.channelAvatar ? (
                            <img
                              src={videoDetails.channelAvatar}
                              alt={videoDetails.channelName}
                              referrerPolicy="no-referrer"
                              className="w-10 h-10 rounded-full object-cover border border-slate-700 shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-rose-600/20 border border-rose-500/40 flex items-center justify-center text-rose-400 font-extrabold text-sm shrink-0">
                              {(videoDetails?.channelName || activePlayer.channelTitle || 'Y')
                                .charAt(0)
                                .toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-extrabold text-white group-hover:text-rose-400 truncate transition-colors">
                              {videoDetails?.channelName || activePlayer.channelTitle}
                            </p>
                            <p className="text-[11px] text-slate-400 truncate">
                              {videoDetails?.subscriberCount || 'Tap to view channel videos'}
                            </p>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            void openChannelPage(
                              videoDetails?.channelId || activePlayer.channelId,
                              videoDetails?.channelName || activePlayer.channelTitle
                            )
                          }
                          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-rose-600 border border-slate-700 hover:border-rose-500 text-xs font-bold text-slate-100 whitespace-nowrap shrink-0 transition-all"
                        >
                          Open Channel
                        </button>
                      </div>
                    )}

                    {/* Collapsible Description Box */}
                    {videoDetails?.description && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => setShowVideoDescription((prev) => !prev)}
                          className="w-full px-3 py-2 rounded-xl bg-slate-950/80 hover:bg-slate-950 border border-slate-800 flex items-center justify-between text-xs font-bold text-slate-200 transition-colors"
                        >
                          <span>{showVideoDescription ? 'Hide Description' : 'Show Description'}</span>
                          {showVideoDescription ? (
                            <ChevronUp className="w-4 h-4 text-slate-400" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-400" />
                          )}
                        </button>
                        {showVideoDescription && (
                          <div className="mt-2 p-3 rounded-xl bg-slate-950 border border-slate-800/80 text-xs text-slate-300 whitespace-pre-line leading-relaxed max-h-60 overflow-y-auto">
                            {videoDetails.description}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* INFINITE-SCROLLING RELATED VIDEOS FEED */}
                {fullscreenMode !== 'youtube' && relatedVideos.length > 0 && (
                  <div className="space-y-2.5 pt-1">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-extrabold text-white flex items-center gap-1.5">
                        <Tv className="w-3.5 h-3.5 text-rose-400" />
                        Related Videos ({relatedVideos.length})
                      </h4>
                      <span className="text-[11px] text-slate-500">Scroll for more</span>
                    </div>

                    <div className="space-y-2">
                      {relatedVideos.map((rel) => {
                        const relThumb = rel.thumbnailUrl || getYouTubeThumbnail(rel.videoId);
                        return (
                          <div
                            key={rel.videoId}
                            className="group bg-slate-900/90 hover:bg-slate-800/90 border border-slate-800 hover:border-rose-500/40 rounded-2xl p-2 flex gap-3 transition-all shadow"
                          >
                            <button
                              type="button"
                              onClick={() => handlePlayItem(rel)}
                              className="relative w-36 sm:w-44 aspect-video rounded-xl overflow-hidden bg-slate-950 shrink-0"
                            >
                              <img
                                src={relThumb}
                                alt={rel.title}
                                loading="lazy"
                                decoding="async"
                                referrerPolicy="no-referrer"
                                onError={(e) => {
                                  if (!e.currentTarget.src.includes('mqdefault.jpg') && rel.videoId) {
                                    e.currentTarget.src = `https://i.ytimg.com/vi/${rel.videoId}/mqdefault.jpg`;
                                  }
                                }}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                              {rel.duration && (
                                <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/85 text-[10px] font-bold text-white">
                                  {rel.duration}
                                </span>
                              )}
                            </button>

                            <div className="min-w-0 flex-1 flex flex-col justify-between py-0.5">
                              <button
                                type="button"
                                onClick={() => handlePlayItem(rel)}
                                className="text-left text-xs font-bold text-white hover:text-rose-300 line-clamp-2 leading-snug"
                              >
                                {rel.title}
                              </button>
                              <div className="space-y-0.5">
                                <button
                                  type="button"
                                  onClick={() => void openChannelPage(rel.channelId, rel.channelTitle)}
                                  className="text-[11px] font-semibold text-slate-300 hover:text-rose-400 truncate block text-left"
                                >
                                  {rel.channelTitle}
                                </button>
                                {(rel.views || rel.publishedTime) && (
                                  <p className="text-[10px] text-slate-500 truncate">
                                    {[rel.views, rel.publishedTime].filter(Boolean).join(' · ')}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div ref={relatedSentinelRef} className="py-3 flex flex-col items-center justify-center gap-2">
                      {relatedLoadingMore ? (
                        <div className="flex items-center gap-2 text-xs font-semibold text-rose-400 py-1">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Loading more related videos...</span>
                        </div>
                      ) : relatedHasMore && relatedPageToken && activePlayer.videoId ? (
                        <button
                          type="button"
                          onClick={() =>
                            void fetchVideoDetails(activePlayer.videoId!, relatedPageToken, true)
                          }
                          className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5"
                        >
                          Load More Related ({relatedVideos.length})
                        </button>
                      ) : null}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ================================================================= */}
          {/* IN-APP CHANNEL PAGE EXPLORER                                      */}
          {/* ================================================================= */}
          {activeChannel && !activePlayer && (
            <div className="space-y-4 animate-fade-in">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
                {activeChannel.bannerUrl ? (
                  <div className="h-28 sm:h-36 w-full bg-slate-950 overflow-hidden relative">
                    <img
                      src={activeChannel.bannerUrl}
                      alt={activeChannel.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-black/30" />
                  </div>
                ) : (
                  <div className="h-20 w-full bg-gradient-to-r from-rose-950/70 via-slate-900 to-indigo-950/70" />
                )}

                <div className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {activeChannel.avatarUrl ? (
                        <img
                          src={activeChannel.avatarUrl}
                          alt={activeChannel.name}
                          referrerPolicy="no-referrer"
                          className="w-14 h-14 rounded-full object-cover border-2 border-slate-800 shadow-lg shrink-0"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-full bg-rose-600/20 border-2 border-rose-500/40 flex items-center justify-center text-rose-400 text-lg font-extrabold shrink-0">
                          {activeChannel.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="text-base sm:text-lg font-extrabold text-white truncate">
                          {activeChannel.name}
                        </h3>
                        <p className="text-xs text-slate-400 truncate">
                          {[activeChannel.handle, activeChannel.subscribers].filter(Boolean).join(' · ') ||
                            'YouTube Channel'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveChannel(null);
                        setChannelVideos([]);
                        setChannelPageToken(null);
                      }}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1 shrink-0"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" /> Feed
                    </button>
                  </div>

                  {activeChannel.description && (
                    <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                      {activeChannel.description}
                    </p>
                  )}

                  <div className="flex gap-2 pt-1">
                    {[
                      { id: 'videos', label: 'Channel Videos', icon: Clapperboard },
                      { id: 'shorts', label: 'Channel Shorts', icon: Film },
                    ].map((t) => {
                      const Icon = t.icon;
                      const isTabActive = channelTab === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            const nextTab = t.id as 'videos' | 'shorts';
                            setChannelTab(nextTab);
                            void fetchChannelPage(activeChannel.id, activeChannel.name, nextTab, null, false);
                          }}
                          className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                            isTabActive
                              ? 'bg-rose-600 text-white shadow'
                              : 'bg-slate-950 border border-slate-800 text-slate-300 hover:text-white'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" /> {t.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {channelError && (
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 text-center">
                  {channelError}
                </div>
              )}

              {channelLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[1, 2, 3, 4].map((sk) => (
                    <div
                      key={sk}
                      className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden animate-pulse"
                    >
                      <div className="aspect-video bg-slate-800" />
                      <div className="p-3 space-y-2">
                        <div className="h-3 bg-slate-800 rounded w-4/5" />
                        <div className="h-2.5 bg-slate-800 rounded w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <>
                  <div
                    className={`grid gap-3 ${
                      channelTab === 'shorts' ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'
                    }`}
                  >
                    {channelVideos.map((cv) => {
                      const thumb = cv.thumbnailUrl || getYouTubeThumbnail(cv.videoId);
                      const isShortCard = Boolean(cv.isShort) || channelTab === 'shorts';
                      return (
                        <button
                          key={`${cv.videoId}-${isShortCard ? 'cs' : 'cv'}`}
                          type="button"
                          onClick={() => handlePlayItem(cv)}
                          className="group text-left bg-slate-900 hover:bg-slate-800/90 border border-slate-800 hover:border-rose-500/50 rounded-2xl overflow-hidden transition-all shadow flex flex-col"
                        >
                          <div
                            className={`relative w-full bg-slate-950 overflow-hidden ${
                              isShortCard ? 'aspect-[9/14]' : 'aspect-video'
                            }`}
                          >
                            <img
                              src={thumb}
                              alt={cv.title}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                if (!e.currentTarget.src.includes('mqdefault.jpg') && cv.videoId) {
                                  e.currentTarget.src = `https://i.ytimg.com/vi/${cv.videoId}/mqdefault.jpg`;
                                }
                              }}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <div className="absolute inset-0 bg-black/20 group-hover:bg-black/5 transition-colors flex items-center justify-center">
                              <span className="w-10 h-10 rounded-full bg-rose-600/90 text-white flex items-center justify-center shadow-lg">
                                <Play className="w-4 h-4 fill-current ml-0.5" />
                              </span>
                            </div>
                            {cv.duration && (
                              <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-[10px] font-bold text-white">
                                {isShortCard ? 'SHORTS' : cv.duration}
                              </span>
                            )}
                          </div>
                          <div className="p-3 space-y-1 flex-1 flex flex-col justify-between">
                            <p className="text-xs font-bold text-white line-clamp-2 leading-snug">{cv.title}</p>
                            <p className="text-[11px] text-slate-400 truncate">
                              {[cv.views, cv.publishedTime].filter(Boolean).join(' · ') || activeChannel.name}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div ref={channelSentinelRef} className="py-4 flex flex-col items-center justify-center gap-2">
                    {channelLoadingMore ? (
                      <div className="flex items-center gap-2 text-xs font-semibold text-rose-400 py-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Loading more channel uploads...</span>
                      </div>
                    ) : channelHasMore && channelPageToken ? (
                      <button
                        type="button"
                        onClick={() =>
                          void fetchChannelPage(
                            activeChannel.id,
                            activeChannel.name,
                            channelTab,
                            channelPageToken,
                            true
                          )
                        }
                        className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-2"
                      >
                        Load More ({channelVideos.length} loaded)
                      </button>
                    ) : channelVideos.length > 0 ? (
                      <p className="text-[11px] text-slate-500">
                        Showing all {channelVideos.length} items from {activeChannel.name}
                      </p>
                    ) : null}
                  </div>
                </>
              )}
            </div>
          )}

          {errorNote && !activeChannel && (
            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 text-center">
              {errorNote}
            </div>
          )}

          {/* MAIN SEARCH RESULTS & TRENDING FEED */}
          {!activeChannel && !activePlayer && (
            <>
              {/* Matching Channels Strip (when search query matches YouTube channels) */}
              {searchChannels.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-rose-400" /> Matching Channels
                  </p>
                  <div className="flex gap-2.5 overflow-x-auto pb-1 scrollbar-none">
                    {searchChannels.map((ch) => (
                      <button
                        key={ch.channelId}
                        type="button"
                        onClick={() => void openChannelPage(ch.channelId, ch.name)}
                        className="min-w-[220px] max-w-[250px] p-3 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-rose-500/50 flex items-center gap-3 text-left shrink-0 transition-all shadow"
                      >
                        {ch.avatarUrl ? (
                          <img
                            src={ch.avatarUrl}
                            alt={ch.name}
                            referrerPolicy="no-referrer"
                            className="w-11 h-11 rounded-full object-cover border border-slate-700 shrink-0"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-full bg-rose-600/20 border border-rose-500/40 flex items-center justify-center text-rose-400 font-bold shrink-0">
                            {ch.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-extrabold text-white truncate">{ch.name}</p>
                          <p className="text-[10px] text-slate-400 truncate">
                            {ch.subscribers || 'Open Channel'}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {isLoadingFeed ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[1, 2, 3, 4].map((skeleton) => (
                    <div
                      key={skeleton}
                      className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden animate-pulse"
                    >
                      <div className="aspect-video bg-slate-800" />
                      <div className="p-3 space-y-2">
                        <div className="h-3 bg-slate-800 rounded w-4/5" />
                        <div className="h-2.5 bg-slate-800 rounded w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <>
                  <div
                    className={`grid gap-3 ${
                      category === 'shorts' ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'
                    }`}
                  >
                    {feedItems.map((item) => {
                      const thumb = item.thumbnailUrl || getYouTubeThumbnail(item.videoId);
                      const isShortCard = Boolean(item.isShort) || category === 'shorts';
                      return (
                        <div
                          key={`${item.videoId}-${isShortCard ? 's' : 'v'}`}
                          className="group bg-slate-900 hover:bg-slate-800/90 border border-slate-800 hover:border-rose-500/50 rounded-2xl overflow-hidden transition-all shadow flex flex-col"
                        >
                          <button
                            type="button"
                            onClick={() => handlePlayItem(item)}
                            className={`relative w-full bg-slate-950 overflow-hidden text-left ${
                              isShortCard ? 'aspect-[9/14]' : 'aspect-video'
                            }`}
                          >
                            <img
                              src={thumb}
                              alt={item.title}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                const cur = e.currentTarget.src || '';
                                if (!cur.includes('mqdefault.jpg') && item.videoId) {
                                  e.currentTarget.src = `https://i.ytimg.com/vi/${item.videoId}/mqdefault.jpg`;
                                }
                              }}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <div className="absolute inset-0 bg-black/20 group-hover:bg-black/5 transition-colors flex items-center justify-center">
                              <span className="w-10 h-10 rounded-full bg-rose-600/90 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                                <Play className="w-4 h-4 fill-current ml-0.5" />
                              </span>
                            </div>
                            {item.duration && (
                              <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-[10px] font-bold text-white">
                                {item.isShort ? 'SHORTS' : item.duration}
                              </span>
                            )}
                          </button>

                          <div className="p-3 space-y-1.5 flex-1 flex flex-col justify-between">
                            <button
                              type="button"
                              onClick={() => handlePlayItem(item)}
                              className="text-left text-xs font-bold text-white hover:text-rose-300 line-clamp-2 leading-snug"
                            >
                              {item.title}
                            </button>

                            <div className="flex items-center gap-2 pt-0.5">
                              {item.channelAvatar && (
                                <button
                                  type="button"
                                  onClick={() => void openChannelPage(item.channelId, item.channelTitle)}
                                  className="shrink-0"
                                  title={`Open ${item.channelTitle}`}
                                >
                                  <img
                                    src={item.channelAvatar}
                                    alt={item.channelTitle}
                                    loading="lazy"
                                    referrerPolicy="no-referrer"
                                    className="w-5 h-5 rounded-full object-cover border border-slate-700"
                                  />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => void openChannelPage(item.channelId, item.channelTitle)}
                                className="text-[11px] text-slate-400 hover:text-rose-400 truncate text-left font-medium transition-colors"
                                title={`Open ${item.channelTitle} channel`}
                              >
                                {item.channelTitle}
                                {item.views ? ` · ${item.views}` : ''}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* YouTube Infinite Scroll Sentinel + Fallback Load More Button */}
                  <div ref={ytSentinelRef} className="py-4 flex flex-col items-center justify-center gap-2">
                    {ytLoadingMore ? (
                      <div className="flex items-center gap-2 text-xs font-semibold text-rose-400 py-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Loading more videos & Shorts...</span>
                      </div>
                    ) : ytHasMore && ytPageToken ? (
                      <button
                        type="button"
                        onClick={() => void fetchFeed(searchQuery, category, ytPageToken, true)}
                        className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-2 transition-all shadow"
                      >
                        <Youtube className="w-3.5 h-3.5 text-rose-400" />
                        Load More ({feedItems.length} loaded)
                      </button>
                    ) : feedItems.length > 0 ? (
                      <p className="text-[11px] text-slate-500">
                        Loaded all {feedItems.length} results for this search
                      </p>
                    ) : null}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* PLATFORM 2: SPOTIFY (UNLIMITED SONG SEARCH + AUTO-PLAY NEXT + EMBED)  */}
      {/* ===================================================================== */}
      {selectedApp === 'spotify' && (
        <div className={`space-y-4 ${activeSong ? 'pb-28' : ''}`}>
          <form onSubmit={handleSpotifySubmit} className="flex gap-2">
            <div className="relative flex-1">
              <Music2 className="absolute left-3.5 top-3 w-4 h-4 text-emerald-400" />
              <input
                type="text"
                placeholder="Search any song, singer (Arijit Singh, Khesari Lal...) or paste Spotify link"
                value={spotifyInput}
                onChange={(e) => setSpotifyInput(e.target.value)}
                className="w-full min-h-[42px] bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-8 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-emerald-500"
              />
              {spotifyInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSpotifyInput('');
                    void searchMusic('Arijit Singh', 0, null, false);
                  }}
                  className="absolute right-2.5 top-3 text-slate-400 hover:text-white"
                  title="Clear Search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              type="submit"
              disabled={musicSearching}
              className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 shadow shrink-0"
            >
              {musicSearching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
              Search
            </button>
          </form>

          <div className="flex items-center justify-between gap-2">
            <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {['Arijit Singh', 'Khesari Lal', 'Honey Singh', 'Tum Hi Ho', 'Shreya Ghoshal', 'Lo-Fi Beats'].map(
                (artist) => (
                  <button
                    key={artist}
                    type="button"
                    onClick={() => {
                      setSpotifyInput(artist);
                      void searchMusic(artist, 0, null, false);
                    }}
                    className="px-3 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] font-semibold text-emerald-200 whitespace-nowrap transition-all"
                  >
                    {artist}
                  </button>
                )
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowSpotifyEmbedSection((prev) => !prev)}
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold whitespace-nowrap shrink-0 transition-all ${
                showSpotifyEmbedSection
                  ? 'bg-emerald-600 border-emerald-500 text-white'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              {showSpotifyEmbedSection ? 'Hide Embeds' : 'Spotify Embeds'}
            </button>
          </div>

          <div ref={fullSongPlayerRef}>
            {fullSongVideoPlayer && (
              <div className="bg-slate-900 border border-emerald-500/40 rounded-2xl overflow-hidden shadow-2xl">
                <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-950 border-b border-slate-800">
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={handleInAppBackClick}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 shrink-0"
                      title="Back to Songs"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-white truncate">{fullSongVideoPlayer.title}</p>
                      <p className="text-[10px] text-emerald-400 font-semibold truncate">{fullSongVideoPlayer.subtitle}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFullSongVideoPlayer(null)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="aspect-video w-full bg-black">
                  <iframe
                    ref={fullSongIframeRef}
                    key={fullSongVideoPlayer.embedUrl}
                    src={fullSongVideoPlayer.embedUrl}
                    title={fullSongVideoPlayer.title}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                    allowFullScreen
                  />
                </div>
              </div>
            )}
          </div>

          {!showSpotifyEmbedSection && (
            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
              <div className="px-4 py-2.5 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-white flex items-center gap-1.5">
                  <Disc3 className={`w-4 h-4 text-emerald-400 ${isAudioPlaying ? 'animate-spin' : ''}`} />
                  {musicSearching ? 'Searching songs...' : `Unlimited Songs (${musicSongs.length})`}
                </span>
                <button
                  type="button"
                  onClick={() => setAutoPlayNext((prev) => !prev)}
                  className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold flex items-center gap-1.5 transition-all shrink-0 ${
                    autoPlayNext
                      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                      : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                  title="Automatically play next song when current ends"
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      autoPlayNext ? 'bg-emerald-400' : 'bg-slate-500'
                    }`}
                  />
                  Auto-Play Next: {autoPlayNext ? 'ON' : 'OFF'}
                </button>
              </div>

              {musicSearching ? (
                <div className="p-4 space-y-2.5">
                  {[1, 2, 3, 4, 5].map((sk) => (
                    <div key={sk} className="flex items-center gap-3 animate-pulse">
                      <div className="w-12 h-12 rounded-xl bg-slate-800 shrink-0" />
                      <div className="flex-1 space-y-1.5">
                        <div className="h-3 bg-slate-800 rounded w-3/4" />
                        <div className="h-2.5 bg-slate-800 rounded w-1/2" />
                      </div>
                      <div className="w-16 h-8 rounded-xl bg-slate-800 shrink-0" />
                    </div>
                  ))}
                </div>
              ) : musicError ? (
                <div className="p-6 text-center text-xs text-slate-400">{musicError}</div>
              ) : (
                <div
                  ref={spotifyScrollRef}
                  onScroll={(e) => {
                    const el = e.currentTarget;
                    if (!musicHasMore || musicLoadingMore || musicFetchingMoreRef.current) return;
                    const ratio = (el.scrollTop + el.clientHeight) / Math.max(1, el.scrollHeight);
                    if (ratio >= 0.8) {
                      void searchMusic(musicActiveQueryRef.current, musicOffset, musicPageToken, true);
                    }
                  }}
                  className="max-h-[480px] overflow-y-auto divide-y divide-slate-800/80"
                >
                  {musicSongs.map((song, idx) => {
                    const isCurrent = idx === currentSongIndex;
                    return (
                      <div
                        key={song.id}
                        className={`p-3 flex items-center justify-between gap-3 transition-all ${
                          isCurrent ? 'bg-emerald-500/10' : 'hover:bg-slate-800/50'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <img
                            src={song.artworkUrl}
                            alt={song.title}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              if (song.videoId && !e.currentTarget.src.includes('mqdefault.jpg')) {
                                e.currentTarget.src = `https://i.ytimg.com/vi/${song.videoId}/mqdefault.jpg`;
                              }
                            }}
                            className="w-12 h-12 rounded-xl object-cover border border-slate-800 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <h4
                              className={`text-xs font-extrabold truncate ${
                                isCurrent ? 'text-emerald-300' : 'text-white'
                              }`}
                            >
                              {song.title}
                            </h4>
                            <p className="text-[11px] text-slate-400 truncate mt-0.5">{song.artist}</p>
                            {song.album && <p className="text-[10px] text-slate-500 truncate">{song.album}</p>}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              if (isCurrent && !song.isVideoTrack) {
                                togglePlayPauseAudio();
                              } else {
                                playSongAtIndex(idx);
                              }
                            }}
                            className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow transition-all ${
                              isCurrent && isAudioPlaying
                                ? 'bg-emerald-500 text-slate-950'
                                : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                            }`}
                          >
                            {isCurrent && isAudioPlaying ? (
                              <>
                                <Pause className="w-3.5 h-3.5 fill-current" /> Pause
                              </>
                            ) : (
                              <>
                                <Play className="w-3.5 h-3.5 fill-current" /> Play
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {/* Spotify Infinite Scroll Sentinel + Fallback Load More */}
                  <div ref={spotifySentinelRef} className="p-4 flex flex-col items-center justify-center gap-2">
                    {musicLoadingMore ? (
                      <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Loading more songs & audio clips...</span>
                      </div>
                    ) : musicHasMore ? (
                      <button
                        type="button"
                        onClick={() =>
                          void searchMusic(musicActiveQueryRef.current, musicOffset, musicPageToken, true)
                        }
                        className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5"
                      >
                        <Music2 className="w-3.5 h-3.5 text-emerald-400" />
                        Load More Songs ({musicSongs.length} loaded)
                      </button>
                    ) : musicSongs.length > 0 ? (
                      <p className="text-[11px] text-slate-500">
                        Showing all {musicSongs.length} matching tracks
                      </p>
                    ) : null}
                  </div>
                </div>
              )}
            </div>
          )}

          {showSpotifyEmbedSection && (
            <div className="space-y-3 animate-fade-in">
              <div className="grid grid-cols-2 gap-2.5">
                {SPOTIFY_PRESETS.map((preset) => {
                  const presetEmbed = `https://open.spotify.com/embed/${preset.type}/${preset.spotifyId}?utm_source=generator&theme=0`;
                  const isSelected = activeSpotifyEmbed.embedUrl === presetEmbed;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        setActiveSpotifyEmbed({
                          title: preset.title,
                          embedUrl: presetEmbed,
                          externalUrl: `https://open.spotify.com/${preset.type}/${preset.spotifyId}`,
                        })
                      }
                      className={`text-left p-3 rounded-2xl border transition-all ${
                        isSelected
                          ? 'bg-emerald-500/15 border-emerald-500/50 shadow-lg'
                          : 'bg-slate-900 border-slate-800 hover:border-emerald-500/30'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-white truncate">{preset.title}</span>
                        <Music2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5 truncate">{preset.subtitle}</p>
                    </button>
                  );
                })}
              </div>

              <div className="bg-slate-900 border border-emerald-500/30 rounded-2xl overflow-hidden shadow-2xl">
                <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-950 border-b border-slate-800">
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-white truncate">{activeSpotifyEmbed.title}</p>
                    <p className="text-[10px] text-emerald-400 font-semibold truncate">
                      In-App Spotify Embed Player • Paste any Spotify URL above
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowSpotifyEmbedSection(false)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold shrink-0"
                  >
                    Close Embed
                  </button>
                </div>
                <div className="bg-slate-950 p-2">
                  <iframe
                    key={activeSpotifyEmbed.embedUrl}
                    src={activeSpotifyEmbed.embedUrl}
                    title={activeSpotifyEmbed.title}
                    className="w-full h-[352px] rounded-xl border-0"
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    loading="lazy"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* PLATFORM 3: INSTAGRAM / UNLIMITED REELS & SHORT VIDEOS FEED           */}
      {/* ===================================================================== */}
      {selectedApp === 'instagram' && (
        <div className="space-y-4">
          <form onSubmit={handleInstagramSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <Instagram className="absolute left-3.5 top-3 w-4 h-4 text-pink-400" />
              <input
                type="text"
                placeholder="Search Reels (#topic, @creator) or paste Instagram Reel link..."
                value={igInput}
                onChange={(e) => setIgInput(e.target.value)}
                className="w-full min-h-[42px] bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-8 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-pink-500"
              />
              {igInput && (
                <button
                  type="button"
                  onClick={() => {
                    setIgInput('');
                    setIgShowFrame(false);
                    setReelsTopic('trending reels india');
                    void fetchReels('trending reels india', null, false);
                  }}
                  className="absolute right-2.5 top-3 text-slate-400 hover:text-white"
                  title="Clear Reels Search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              type="submit"
              disabled={reelsLoading}
              className="min-h-[42px] px-4 rounded-xl bg-pink-600 hover:bg-pink-500 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 shadow shrink-0"
            >
              {reelsLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
              Load Reels
            </button>
          </form>

          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {[
              { label: 'Trending Reels', topic: 'trending reels india' },
              { label: 'Viral Shorts', topic: 'viral reels comedy india' },
              { label: '#studymotivation', topic: 'studymotivation' },
              { label: '#sciencefacts', topic: 'sciencefacts' },
              { label: '#comedyreels', topic: 'comedyreels' },
            ].map((chip) => {
              const active = !igShowFrame && reelsTopic === chip.topic;
              return (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => {
                    setIgInput(chip.label);
                    setIgShowFrame(false);
                    setReelsTopic(chip.topic);
                    void fetchReels(chip.topic, null, false);
                  }}
                  className={`px-3 py-1.5 rounded-xl border text-[11px] font-semibold whitespace-nowrap transition-all ${
                    active
                      ? 'bg-pink-600 border-pink-500 text-white shadow'
                      : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-pink-200'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          {/* Direct Pasted Instagram URL Embed Container (only when a direct Instagram URL is pasted) */}
          {igShowFrame && activeInstagram.embedUrl && (
            <div className="bg-slate-900 border border-pink-500/30 rounded-2xl overflow-hidden shadow-2xl">
              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-950 border-b border-slate-800">
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-white truncate">{activeInstagram.label}</p>
                  <p className="text-[10px] text-pink-300 font-semibold truncate">In-App Instagram Reel / Post Embed</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIgShowFrame(false)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold flex items-center gap-1 shrink-0"
                    title="Close Embed"
                  >
                    <X className="w-3.5 h-3.5" /> Close
                  </button>
                </div>
              </div>
              <div className="bg-slate-950 p-3">
                <div className="max-w-sm mx-auto rounded-2xl overflow-hidden border border-slate-800 bg-white">
                  <iframe
                    key={activeInstagram.embedUrl}
                    src={activeInstagram.embedUrl}
                    title={activeInstagram.label}
                    className="w-full h-[520px] border-0"
                    allow="autoplay; clipboard-write; encrypted-media; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              </div>
            </div>
          )}

          {/* Active In-App Portrait Reel Player (With Prev/Next & Off-Screen Pause) */}
          <div ref={reelPlayerRef}>
            {activeReelIndex >= 0 && reelsItems[activeReelIndex] && (
              <div className="bg-slate-900 border border-pink-500/40 rounded-2xl overflow-hidden shadow-2xl">
                <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-950 border-b border-slate-800">
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={handleInAppBackClick}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1 shrink-0"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" /> Back
                    </button>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-white truncate">
                        {reelsItems[activeReelIndex].title}
                      </p>
                      <p className="text-[10px] text-pink-300 font-semibold truncate">
                        Reel #{activeReelIndex + 1} • Unlimited Reels Player
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        handlePlayReelAtIndex(Math.max(0, activeReelIndex - 1))
                      }
                      disabled={activeReelIndex <= 0}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200"
                      title="Previous Reel"
                    >
                      <SkipBack className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (activeReelIndex + 1 < reelsItems.length) {
                          handlePlayReelAtIndex(activeReelIndex + 1);
                        }
                      }}
                      disabled={activeReelIndex + 1 >= reelsItems.length}
                      className="p-1.5 rounded-lg bg-pink-600 hover:bg-pink-500 disabled:opacity-40 text-white"
                      title="Next Reel"
                    >
                      <SkipForward className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveReelIndex(-1)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                      title="Close Reel"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="aspect-[9/16] max-w-[330px] mx-auto bg-black">
                  <iframe
                    ref={reelIframeRef}
                    key={reelsItems[activeReelIndex].videoId}
                    src={
                      buildNoCookieEmbedUrl({
                        videoId: reelsItems[activeReelIndex].videoId,
                        autoplay: true,
                      }) || ''
                    }
                    title={reelsItems[activeReelIndex].title}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                </div>
              </div>
            )}
          </div>

          {reelsError && (
            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 text-center">
              {reelsError}
            </div>
          )}

          {/* Unlimited Reels & Short Videos Feed */}
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1.5 text-pink-300 font-bold">
              <Instagram className="w-3.5 h-3.5" /> Unlimited Reels Feed ({reelsItems.length} loaded)
            </span>
            <span className="text-slate-500">Scroll down for endless Reels</span>
          </div>

          {reelsLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[1, 2, 3, 4, 5, 6].map((sk) => (
                <div
                  key={sk}
                  className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden animate-pulse"
                >
                  <div className="aspect-[9/14] bg-slate-800" />
                  <div className="p-2.5 space-y-1.5">
                    <div className="h-3 bg-slate-800 rounded w-4/5" />
                    <div className="h-2.5 bg-slate-800 rounded w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {reelsItems.map((reel, idx) => {
                  const thumb = reel.thumbnailUrl || getYouTubeThumbnail(reel.videoId);
                  const isPlaying = idx === activeReelIndex;
                  return (
                    <button
                      key={reel.videoId}
                      type="button"
                      onClick={() => handlePlayReelAtIndex(idx)}
                      className={`group text-left bg-slate-900 hover:bg-slate-800/90 border rounded-2xl overflow-hidden transition-all shadow flex flex-col ${
                        isPlaying
                          ? 'border-pink-500 ring-1 ring-pink-500/40'
                          : 'border-slate-800 hover:border-pink-500/50'
                      }`}
                    >
                      <div className="relative aspect-[9/14] w-full bg-slate-950 overflow-hidden">
                        <img
                          src={thumb}
                          alt={reel.title}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            const cur = e.currentTarget.src || '';
                            if (!cur.includes('mqdefault.jpg') && reel.videoId) {
                              e.currentTarget.src = `https://i.ytimg.com/vi/${reel.videoId}/mqdefault.jpg`;
                            }
                          }}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-black/15 to-transparent flex items-center justify-center">
                          <span className="w-10 h-10 rounded-full bg-pink-600/90 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                            <Play className="w-4 h-4 fill-current ml-0.5" />
                          </span>
                        </div>
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-pink-600/85 text-[10px] font-bold text-white">
                          REEL
                        </span>
                        {reel.views && (
                          <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-[10px] font-bold text-slate-200">
                            {reel.views}
                          </span>
                        )}
                      </div>
                      <div className="p-2.5 space-y-1 flex-1 flex flex-col justify-between">
                        <p className="text-xs font-bold text-white line-clamp-2 leading-snug">
                          {reel.title}
                        </p>
                        <p className="text-[10px] text-slate-400 truncate">{reel.channelTitle}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Reels Infinite Scroll Sentinel + Fallback Load More Button */}
              <div ref={reelsSentinelRef} className="py-4 flex flex-col items-center justify-center gap-2">
                {reelsLoadingMore ? (
                  <div className="flex items-center gap-2 text-xs font-semibold text-pink-400 py-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Loading more Reels...</span>
                  </div>
                ) : reelsHasMore && reelsPageToken ? (
                  <button
                    type="button"
                    onClick={() => void fetchReels(reelsTopic, reelsPageToken, true)}
                    className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-2 transition-all shadow"
                  >
                    <Instagram className="w-3.5 h-3.5 text-pink-400" />
                    Load More Reels ({reelsItems.length} loaded)
                  </button>
                ) : reelsItems.length > 0 ? (
                  <p className="text-[11px] text-slate-500">
                    Loaded all {reelsItems.length} Reels for this feed
                  </p>
                ) : null}
              </div>
            </>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* PLATFORM 4: MOVIEBOX / MOVIES (FULL-LENGTH MOVIES 60+ MINS ONLY)      */}
      {/* ===================================================================== */}
      {selectedApp === 'moviebox' && (
        <div className="space-y-4">
          {/* Live Full-Movie Search Bar */}
          <form onSubmit={handleMovieSearchSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <Film className="absolute left-3.5 top-3 w-4 h-4 text-sky-400" />
              <input
                type="text"
                placeholder="Search full movies (e.g. South Hindi, Golmaal, Hera Pheri)..."
                value={mbSearchQuery}
                onChange={(e) => setMbSearchQuery(e.target.value)}
                className="w-full min-h-[42px] bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-8 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-sky-500 shadow-sm"
              />
              {mbSearchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setMbSearchQuery('');
                    void fetchMovies('', mbCategory, null, false);
                  }}
                  className="absolute right-2.5 top-3 text-slate-400 hover:text-white"
                  title="Clear Movie Search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              type="submit"
              disabled={moviesLoading}
              className="min-h-[42px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 shadow shrink-0"
            >
              {moviesLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
              Search
            </button>
          </form>

          {/* Official Full-Length Movies Only Badge + Category Tabs */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1.5 text-emerald-400 font-bold">
                <ShieldCheck className="w-3.5 h-3.5" /> Full-Length Movies Only (60+ Mins • Unlimited Feed)
              </span>
              <span className="hidden sm:inline text-slate-500">Goldmines • Shemaroo • Rajshri • YRF</span>
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {MOVIE_CATEGORIES.map((cat) => {
                const isSelected = mbCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setActiveMoviePlayer(null);
                      setMbCategory(cat.id);
                    }}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                      isSelected
                        ? 'bg-sky-600 text-white shadow'
                        : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Clean In-App Full Movie Player (With Landscape Fullscreen Rotation & Back button) */}
          <div ref={moviePlayerRef}>
            {activeMoviePlayer && (
              <div
                ref={mbFullscreenRef}
                className={
                  fullscreenMode === 'moviebox'
                    ? 'fixed inset-0 z-[9999] w-screen h-screen bg-black flex flex-col overflow-hidden'
                    : 'bg-slate-900 border border-sky-500/40 rounded-2xl overflow-hidden shadow-2xl'
                }
              >
                <div
                  className={`flex items-center justify-between gap-2 px-3.5 py-2 bg-slate-950/95 border-b border-slate-800 ${
                    fullscreenMode === 'moviebox' ? 'shrink-0' : ''
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={handleInAppBackClick}
                      className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1 shrink-0"
                      title={fullscreenMode === 'moviebox' ? 'Exit Landscape Fullscreen' : 'Back to Movies'}
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>{fullscreenMode === 'moviebox' ? 'Exit Landscape' : 'Back'}</span>
                    </button>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-white truncate">{activeMoviePlayer.title}</p>
                      <p className="text-[10px] text-sky-400 font-semibold truncate">{activeMoviePlayer.subtitle}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => void enterLandscapeFullscreen('moviebox')}
                      className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold flex items-center gap-1.5 shrink-0 shadow"
                      title={fullscreenMode === 'moviebox' ? 'Exit Fullscreen' : 'Fullscreen Landscape Movie Mode'}
                    >
                      {fullscreenMode === 'moviebox' ? (
                        <>
                          <Minimize2 className="w-3.5 h-3.5" />
                          <span>Normal</span>
                        </>
                      ) : (
                        <>
                          <RotateCw className="w-3.5 h-3.5" />
                          <Maximize2 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Fullscreen</span>
                        </>
                      )}
                    </button>
                    {fullscreenMode !== 'moviebox' && (
                      <button
                        type="button"
                        onClick={() => {
                          shouldRestoreMovieScrollRef.current = true;
                          setActiveMoviePlayer(null);
                        }}
                        className="min-h-[38px] min-w-[38px] p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center shrink-0"
                        title="Close Movie Player"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
                <div
                  className={
                    fullscreenMode === 'moviebox'
                      ? 'flex-1 w-full h-full bg-black'
                      : 'aspect-video w-full bg-black'
                  }
                >
                  <iframe
                    ref={movieIframeRef}
                    key={activeMoviePlayer.embedUrl}
                    src={activeMoviePlayer.embedUrl}
                    title={activeMoviePlayer.title}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                </div>
              </div>
            )}
          </div>

          {moviesError && (
            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 text-center">
              {moviesError}
            </div>
          )}

          {/* 2-Column Infinite Scroll Full Movie Cards Grid */}
          {moviesLoading ? (
            <div className="grid grid-cols-2 gap-3">
              {[1, 2, 3, 4, 5, 6].map((sk) => (
                <div
                  key={sk}
                  className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden animate-pulse"
                >
                  <div className="aspect-video bg-slate-800 rounded-t-2xl" />
                  <div className="p-3 space-y-2">
                    <div className="h-3 bg-slate-800 rounded w-5/6" />
                    <div className="h-2.5 bg-slate-800 rounded w-1/2" />
                    <div className="h-8 bg-slate-800 rounded-xl w-full mt-2" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                {moviesList.map((movie) => (
                  <div
                    key={movie.videoId || movie.id}
                    onClick={() => handlePlayMovie(movie)}
                    className="cursor-pointer group bg-slate-900 hover:bg-slate-800/90 border border-slate-800 hover:border-sky-500/50 rounded-2xl overflow-hidden transition-all shadow-lg flex flex-col justify-between"
                  >
                    <div>
                      <MoviePosterImage movie={movie} />

                      <div className="p-2.5 pb-1 space-y-1">
                        <h4 className="text-xs font-extrabold text-white line-clamp-2 leading-snug">
                          {movie.title}
                        </h4>
                        <p className="text-[10px] text-slate-400 truncate">
                          {movie.channelTitle}{movie.duration ? ` • ${movie.duration}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="p-2.5 pt-1.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handlePlayMovie(movie);
                        }}
                        className="w-full py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 shadow"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" /> Watch Full Movie
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Infinite Scroll Sentinel + Fallback Load More Spinner/Button */}
              <div ref={moviesSentinelRef} className="py-4 flex flex-col items-center justify-center gap-2">
                {moviesLoadingMore ? (
                  <div className="flex items-center gap-2 text-xs font-semibold text-sky-400 py-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Loading more full-length movies...</span>
                  </div>
                ) : moviesHasMore && moviesPageToken ? (
                  <button
                    type="button"
                    onClick={() => void fetchMovies(mbSearchQuery, mbCategory, moviesPageToken, true)}
                    className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-2 transition-all shadow"
                  >
                    <Film className="w-3.5 h-3.5 text-sky-400" />
                    Load More Movies ({moviesList.length} loaded)
                  </button>
                ) : moviesList.length > 0 ? (
                  <p className="text-[11px] text-slate-500">
                    Showing all {moviesList.length} full-length movies for this search
                  </p>
                ) : null}
              </div>
            </>
          )}
        </div>
      )}

      {/* HIDDEN HTML5 AUDIO ELEMENT FOR INSTANT IN-APP PLAYBACK */}
      <audio
        ref={audioRef}
        onTimeUpdate={(e) => {
          setAudioProgress(e.currentTarget.currentTime);
          if (Number.isFinite(e.currentTarget.duration) && e.currentTarget.duration > 0) {
            setAudioDuration(e.currentTarget.duration);
          }
        }}
        onLoadedMetadata={(e) => {
          if (Number.isFinite(e.currentTarget.duration) && e.currentTarget.duration > 0) {
            setAudioDuration(e.currentTarget.duration);
          }
        }}
        onEnded={() => {
          if (autoPlayNext) {
            playNextSong();
          } else {
            setIsAudioPlaying(false);
          }
        }}
        onPause={() => setIsAudioPlaying(false)}
        onPlay={() => setIsAudioPlaying(true)}
      />

      {/* CLEAN BOTTOM AUDIO PLAYER (SHOWN ABOVE THE 5-TAB BOTTOM BAR WHEN A SONG IS ACTIVE) */}
      {activeSong && selectedApp === 'spotify' && (
        <div className="fixed bottom-[64px] left-0 right-0 z-30 px-3 pb-1 pointer-events-none">
          <div className="max-w-xl mx-auto bg-slate-900/95 backdrop-blur-xl border border-emerald-500/40 rounded-2xl p-3 shadow-2xl pointer-events-auto space-y-2 animate-fade-in">
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <img
                  src={activeSong.artworkUrl}
                  alt={activeSong.title}
                  className="w-10 h-10 rounded-xl object-cover border border-slate-700 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-extrabold text-white truncate">{activeSong.title}</p>
                  <p className="text-[10px] text-emerald-300 font-semibold truncate">{activeSong.artist}</p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={playPrevSong}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition-all"
                  title="Previous Song"
                >
                  <SkipBack className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={togglePlayPauseAudio}
                  className="p-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold shadow transition-all"
                  title={isAudioPlaying ? 'Pause' : 'Play'}
                >
                  {isAudioPlaying ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={playNextSong}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition-all"
                  title="Next Song"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void handlePlayFullSongInline(activeSong)}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-emerald-300 text-[10px] font-bold flex items-center gap-1"
                  title="Play Full Track In-App"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Full
                </button>
                <button
                  type="button"
                  onClick={stopAudioPlayback}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white"
                  title="Close Player"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[10px] font-mono text-slate-400">
              <span className="w-8 text-right">{formatAudioTime(audioProgress)}</span>
              <input
                type="range"
                min={0}
                max={audioDuration || 30}
                step={0.1}
                value={Math.min(audioProgress, audioDuration || 30)}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setAudioProgress(val);
                  if (audioRef.current) {
                    audioRef.current.currentTime = val;
                  }
                }}
                className="flex-1 h-1.5 accent-emerald-500 bg-slate-800 rounded-lg cursor-pointer"
                aria-label="Song progress"
              />
              <span className="w-8">{formatAudioTime(audioDuration)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
