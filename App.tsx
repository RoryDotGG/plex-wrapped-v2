import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, ChevronDown, Share2, Crown, Clock, Film, Tv, BarChart2, Loader2, Copy, LogIn, Trophy } from 'lucide-react';
import { Slide } from './components/Slide';
import { API_BASE_URL, DEMO_DATA } from './constants';
import { GenreChart, ActivityChart } from './components/Charts';
import { BigStat, MediaGrid, SpotlightCard, ComparisonView, TasteSpectrum, AchievementsView } from './components/SlideComponents';
import { Background } from './components/Background';
import { MediaItem, WrappedData } from './types';

const SLIDE_COUNT = 11;
const SCROLL_COOLDOWN = 1000; // ms to wait before allowing next scroll

const debugLog = (...args: unknown[]) => {
  console.log('[image-debug]', ...args);
};

const extractRatingKeyFromPath = (image?: string) => {
  if (!image) return undefined;
  const queryMatch = image.match(/[?&]ratingKey=([^&]+)/i)?.[1];
  if (queryMatch) return decodeURIComponent(queryMatch);
  const metadataMatch = image.match(/metadata\/(\d+)/i)?.[1];
  if (metadataMatch) return metadataMatch;
  return undefined;
};

const proxifyImagePath = (image?: string, defaultMediaType?: 'movie' | 'series') => {
  if (!image) return image;
  if (/^https?:\/\//i.test(image)) return image;
  if (image.startsWith(`${API_BASE_URL}/thumbnail`)) return image;

  const ratingKey = extractRatingKeyFromPath(image);
  if (ratingKey) return buildThumbnailUrl(ratingKey, defaultMediaType);

  return image;
};

const proxifyMediaItems = (items: MediaItem[] = [], defaultMediaType?: 'movie' | 'series') =>
  items.map(item => ({ ...item, image: proxifyImagePath(item.image, defaultMediaType ?? (item.mediaType as 'movie' | 'series' | undefined)) }));

const proxifyWrappedData = (wrapped: WrappedData): WrappedData => ({
  ...wrapped,
  topActor: { ...wrapped.topActor, image: proxifyImagePath(wrapped.topActor?.image) },
  topMovies: proxifyMediaItems(applyThumbnails(wrapped.topMovies, 'movie'), 'movie'),
  topShows: proxifyMediaItems(applyThumbnails(wrapped.topShows, 'series'), 'series'),
});

const buildThumbnailUrl = (
  ratingKey?: string,
  mediaType?: 'movie' | 'series' | string,
  width = 600,
  height = 900,
) => {
  if (!ratingKey) return undefined;
  const url = new URL(`${API_BASE_URL}/thumbnail`);
  url.searchParams.set('ratingKey', ratingKey);
  if (mediaType) url.searchParams.set('mediaType', mediaType);
  url.searchParams.set('width', String(width));
  url.searchParams.set('height', String(height));
  return url.toString();
};

const isImageUsable = async (url?: string): Promise<boolean> => {
  if (!url || url.trim().length === 0) return false;

  const checkLength = (len: string | null) => {
    if (!len) return null;
    const n = Number(len);
    return Number.isFinite(n) ? n : null;
  };

  const headController = new AbortController();
  const headTimeout = setTimeout(() => headController.abort(), 3000);

  const tryHead = async () => {
    try {
      const res = await fetch(url, { method: 'HEAD', signal: headController.signal });
      const len = checkLength(res.headers.get('content-length'));
      debugLog('HEAD check', { url, status: res.status, contentLength: len });
      if (!res.ok) return { usable: false, len };
      return { usable: len !== null && len > 0, len };
    } catch (err) {
      debugLog('HEAD failed', { url, err });
      return { usable: false, len: null };
    } finally {
      clearTimeout(headTimeout);
    }
  };

  const headResult = await tryHead();
  if (headResult.usable) return true;

  const getController = new AbortController();
  const getTimeout = setTimeout(() => getController.abort(), 5000);

  try {
    const res = await fetch(url, { method: 'GET', signal: getController.signal });
    const len = checkLength(res.headers.get('content-length'));
    const blob = await res.blob();
    debugLog('GET fallback', { url, status: res.status, contentLength: len, blobSize: blob.size });
    if (!res.ok) return false;
    return blob.size > 0;
  } catch (err) {
    debugLog('GET fallback failed', { url, err });
    return false;
  } finally {
    clearTimeout(getTimeout);
  }
};

const applyThumbnails = (items: MediaItem[] = [], defaultMediaType: 'movie' | 'series') =>
  items.map(item => {
    const key = item.ratingKey ?? item.tvdbId ?? item.sampleRatingKey;
    const thumbUrl = buildThumbnailUrl(key, item.mediaType ?? defaultMediaType);
    if (thumbUrl) return { ...item, image: thumbUrl };
    return item;
  });

type WikiEntityType = 'person' | 'movie' | 'show';

const buildWikipediaTitleCandidates = (title: string, type: WikiEntityType) => {
  const base = title.trim();
  const yearMatch = base.match(/\((\d{4})\)/);
  const year = yearMatch?.[1];
  const cleaned = base.replace(/\(\d{4}\)/, '').trim();

  const candidates: string[] = [base];
  if (cleaned && cleaned !== base) candidates.push(cleaned);

  if (type === 'show') {
    candidates.push(`${cleaned} (TV series)`);
    candidates.push(`${cleaned} (TV Series)`);
    if (year) candidates.push(`${cleaned} (${year} TV series)`);
  }

  if (type === 'movie') {
    candidates.push(`${cleaned} (film)`);
    if (year) candidates.push(`${cleaned} (${year} film)`);
  }

  return Array.from(new Set(candidates.filter(Boolean)));
};

const fetchWikipediaImage = async (title: string, type: WikiEntityType = 'person'): Promise<string | undefined> => {
  if (!title) return undefined;

  const candidates = buildWikipediaTitleCandidates(title, type);

  for (const candidate of candidates) {
    const formattedTitle = candidate.trim().replace(/\s+/g, '_');
    const url = new URL(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(formattedTitle)}`);

    try {
      debugLog('wiki fetch start', { title: formattedTitle });
      const res = await fetch(url.toString(), {
        headers: { Accept: 'application/json' },
      });

      if (!res.ok) continue;

      const json = await res.json();
      const img = json.originalimage?.source ?? json.thumbnail?.source;
      debugLog('wiki fetch success', { title: formattedTitle, hasOriginal: Boolean(json.originalimage?.source), hasThumb: Boolean(json.thumbnail?.source) });
      if (img) return img;
    } catch (err) {
      debugLog('wiki fetch error', { title: formattedTitle, err });
      continue;
    }
  }

  return undefined;
};

const isLikelyPlexEmptyThumb = (url?: string) => {
  if (!url) return false;
  // Common Plex-proxy paths; if we detect the known tiny placeholder, treat as missing.
  return /\/library\/metadata\//.test(url) && /\/thumb\//.test(url);
};

const isPlexThumbProbablyValid = (contentLength: number | null, blobSize: number) => {
  // Many real posters/thumbs are tens/hundreds of KB+. The problematic placeholders tend to be ~1–3 KB.
  // Prefer header content-length when present.
  if (contentLength !== null) return contentLength > 10_000;
  return blobSize > 10_000;
};

const enrichWrappedImages = async (wrapped: WrappedData): Promise<WrappedData> => {
  const [actorExistingUsable] = await Promise.all([
    isImageUsable(wrapped.topActor?.image),
  ]);

  const topMovies = applyThumbnails(wrapped.topMovies, 'movie');
  const topShows = applyThumbnails(wrapped.topShows, 'series');

  let actorImage = wrapped.topActor.image;
  if (!actorExistingUsable) {
    debugLog('actor image missing, fetching', { title: wrapped.topActor?.title });
    const fetchedActor = await fetchWikipediaImage(wrapped.topActor?.title, 'person');
    const fetchedUsable = await isImageUsable(fetchedActor);
    if (fetchedUsable) {
      debugLog('actor image updated', { title: wrapped.topActor?.title, url: fetchedActor });
      actorImage = fetchedActor;
    } else {
      debugLog('actor image fetch unusable', { title: wrapped.topActor?.title });
    }
  }

  return {
    ...wrapped,
    topActor: {
      ...wrapped.topActor,
      image: actorImage,
    },
    topMovies,
    topShows,
  };
};

type AppProps = {
  initialUserId?: string;
  initialYear?: string;
};

const App: React.FC<AppProps> = ({ initialUserId, initialYear }) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [data, setData] = useState<WrappedData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const touchStartY = useRef(0);
  const lastScrollTime = useRef(0);

  const userIdFromPath = initialUserId;
  const yearFromPath = initialYear;
  const displayYear = yearFromPath ?? String(new Date().getFullYear());
  const isShareView = useMemo(() => new URLSearchParams(window.location.search).get('share') === '1', []);

  useEffect(() => {
    const controller = new AbortController();
    const loadingStartedAt = performance.now();
    const minLoadingMs = 700;

    const userId = userIdFromPath;
    const year = yearFromPath;

    if (!userId || !year) {
      setIsLoading(false);
      setError(null);
      setData(null);
      return () => controller.abort();
    }

    const fetchData = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const url = new URL(`${API_BASE_URL}/wrapped/${encodeURIComponent(userId)}`);
        url.searchParams.set('year', year);

        const res = await fetch(url.toString(), {
          signal: controller.signal,
        });

        if (!res.ok) {
          throw new Error(`Request failed with status ${res.status}`);
        }

        const json = await res.json();
        const merged: WrappedData = { ...DEMO_DATA, ...json };
        const mergedWithImages = await enrichWrappedImages(merged);
        setData(proxifyWrappedData(mergedWithImages));
      } catch (err) {
        if ((err as DOMException).name === 'AbortError') return;
        console.error('Failed to load wrapped data', err);
        setError('Unable to load your Wrapped right now.');
        const demoWithImages = await enrichWrappedImages(DEMO_DATA);
        setData(proxifyWrappedData(demoWithImages));
      } finally {
        const elapsed = performance.now() - loadingStartedAt;
        const remaining = Math.max(0, minLoadingMs - elapsed);
        if (remaining > 0) {
          await new Promise(resolve => setTimeout(resolve, remaining));
        }
        setIsLoading(false);
      }
    };

    fetchData();

    return () => controller.abort();
  }, [userIdFromPath, yearFromPath]);

  const changeSlide = useCallback((direction: 'next' | 'prev') => {
    if (isLoading) return; // Prevent navigation while loading

    const now = Date.now();
    if (now - lastScrollTime.current < SCROLL_COOLDOWN) return;

    setActiveSlide(prev => {
      const next = direction === 'next' ? prev + 1 : prev - 1;
      if (next >= 0 && next < SLIDE_COUNT) {
        lastScrollTime.current = now;
        return next;
      }
      return prev;
    });
  }, [isLoading]);

  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      // Threshold for trackpads to avoid jitter
      if (Math.abs(e.deltaY) > 20) {
        if (e.deltaY > 0) changeSlide('next');
        else changeSlide('prev');
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === ' ') {
        e.preventDefault();
        changeSlide('next');
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        changeSlide('prev');
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      touchStartY.current = e.touches[0].clientY;
    };

    const handleTouchEnd = (e: TouchEvent) => {
      const touchEndY = e.changedTouches[0].clientY;
      const diff = touchStartY.current - touchEndY;
      
      if (Math.abs(diff) > 50) { // Swipe threshold
        if (diff > 0) changeSlide('next');
        else changeSlide('prev');
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('touchstart', handleTouchStart);
    window.addEventListener('touchend', handleTouchEnd);

    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [changeSlide]);

  const shareUrl = useMemo(() => {
    const url = new URL(window.location.href);
    url.searchParams.set('share', '1');
    return url.toString();
  }, [userIdFromPath, yearFromPath]);

  const shareMessage = useMemo(
    () => `Check out my Plex Wrapped ${displayYear}`,
    [displayYear]
  );

  const [shareStatus, setShareStatus] = useState<'idle' | 'sharing' | 'copied' | 'error'>('idle');
  const [shareError, setShareError] = useState<string | null>(null);

  const copyShareLink = async () => {
    setShareError(null);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = shareUrl;
        textarea.style.position = 'fixed';
        textarea.style.left = '-9999px';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setShareStatus('copied');
      setTimeout(() => setShareStatus('idle'), 2000);
    } catch (err) {
      console.error('Copy failed', err);
      setShareStatus('error');
      setShareError('Copy failed. Please copy the link manually.');
    }
  };

  const handleShare = async () => {
    if (!data) return;
    setShareError(null);
    setShareStatus('sharing');

    try {
      if (navigator.share) {
        await navigator.share({
          title: `Plex Wrapped ${displayYear}`,
          text: shareMessage,
          url: shareUrl,
        });
        setShareStatus('idle');
        return;
      }
    } catch (err) {
      console.warn('Native share failed', err);
    }

    await copyShareLink();
    setShareStatus(prev => (prev === 'copied' ? 'copied' : 'idle'));
  };

  const startPlexAuth = useCallback(() => {
    const year = String(new Date().getFullYear());
    const redirectUri = encodeURIComponent(`${window.location.origin}/auth/plex/callback`);
    window.location.href = `${API_BASE_URL}/auth/plex/start?redirect_uri=${redirectUri}&year=${encodeURIComponent(year)}`;
  }, []);

  const isPlexCallback = window.location.pathname === '/auth/plex/callback';
  const didRunPlexCallback = useRef(false);

  useEffect(() => {
    if (!isPlexCallback) return;
    if (didRunPlexCallback.current) return;
    didRunPlexCallback.current = true;
    const run = async () => {
      const params = new URLSearchParams(window.location.search);
      const pinId = params.get('pin_id');
      const year = params.get('year') || String(new Date().getFullYear());

      if (!pinId) {
        setError('Missing Plex callback parameters.');
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);

        const url = new URL(`${API_BASE_URL}/auth/plex/callback`);
        url.searchParams.set('pin_id', pinId);
        url.searchParams.set('year', year);

        const res = await fetch(url.toString(), {
          headers: {
            Accept: 'application/json',
          },
        });
        if (!res.ok) throw new Error(`Callback exchange failed: ${res.status}`);

        const json = await res.json();
        const userId = String(json?.userId ?? json?.user_id ?? json?.id ?? '');
        if (!userId) throw new Error('Callback response missing userId');

        window.location.replace(`/${encodeURIComponent(userId)}/${encodeURIComponent(year)}`);
      } catch (err) {
        console.error('Plex callback handling failed', err);
        setError('Plex sign-in failed. Please try again.');
        setIsLoading(false);
      }
    };

    run();
    return;
  }, [isPlexCallback]);

  if (!initialUserId || !initialYear) {
    return (
      <div className="relative w-full h-[100dvh] bg-black text-white font-sans overflow-hidden">
        <Background activeSlide={0} />
        <div className="absolute inset-0 flex items-center justify-center p-6">
          <div className="w-full max-w-md glass-panel rounded-3xl p-8 text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-[var(--plex-orange)] blur-[120px] opacity-10 rounded-full scale-150 pointer-events-none" />

            <div className="relative">
              <div className="w-16 h-16 bg-gradient-to-br from-[var(--plex-orange)] to-[var(--plex-gold)] rounded-2xl mx-auto mb-6 flex items-center justify-center shadow-2xl">
                <Play className="w-8 h-8 text-black fill-black ml-1" />
              </div>
              <h1 className="text-4xl font-display font-bold tracking-tight mb-2">
                Plex <span className="plex-gradient-text">Wrapped</span>
              </h1>
              <p className="text-sm text-gray-300 font-light mb-8">
                {isPlexCallback ? 'Finishing Plex sign-in…' : 'Sign in with Plex to generate your personalised Wrapped.'}
              </p>

              {error && (
                <p className="mb-4 text-xs text-red-300">{error}</p>
              )}

              <button
                className="w-full bg-gradient-to-r from-[var(--plex-orange)] to-[var(--plex-gold)] text-black font-bold py-4 rounded-xl shadow-[0_0_30px_rgba(229,160,13,0.25)] hover:brightness-110 transition"
                onClick={startPlexAuth}
                disabled={isPlexCallback && isLoading}
              >
                {isPlexCallback && isLoading ? 'Signing you in…' : 'Continue with Plex'}
              </button>

              <p className="mt-4 text-xs text-gray-500">
                You’ll be redirected back here after signing in.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-[100dvh] bg-black text-white font-sans overflow-hidden touch-none select-none">
      
      {/* Loading Screen */}
      <AnimatePresence>
        {isLoading && (
          <motion.div
            key="loader"
            className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.8, ease: "easeInOut" } }}
          >
            {/* Animated Logo Container */}
            <div className="relative mb-8">
              {/* Pulsing Glow */}
              <motion.div
                className="absolute inset-0 bg-[var(--plex-orange)] rounded-3xl blur-2xl"
                animate={{
                  opacity: [0.2, 0.6, 0.2],
                  scale: [0.8, 1.2, 0.8],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              />
              {/* Logo Box */}
              <motion.div
                className="relative w-24 h-24 bg-gradient-to-br from-[var(--plex-orange)] to-[#b47d0a] rounded-3xl flex items-center justify-center shadow-2xl z-10 border border-white/10"
                animate={{
                  scale: [1, 1.05, 1],
                  boxShadow: [
                    '0 0 0px rgba(229,160,13,0)',
                    '0 0 30px rgba(229,160,13,0.4)',
                    '0 0 0px rgba(229,160,13,0)'
                  ]
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              >
                <Play className="w-12 h-12 text-black fill-black ml-1" />
              </motion.div>
            </div>

            {/* Loading Text */}
            <motion.div
              className="flex flex-col items-center gap-3"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
               <h2 className="text-2xl font-display font-bold tracking-widest uppercase">
                  Plex <span className="plex-gradient-text">Wrapped</span>
               </h2>
               <div className="flex items-center gap-2 mt-2">
                 <Loader2 className="w-4 h-4 text-gray-500 animate-spin" />
                 <span className="text-xs text-gray-500 font-mono uppercase tracking-[0.2em]">
                   Crunching the numbers...
                 </span>
               </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {!isLoading && error && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 text-center px-6">
          <div className="max-w-sm">
            <p className="text-sm text-red-300 mb-2">{error}</p>
            <p className="text-xs text-gray-400">Showing a demo version instead.</p>
          </div>
        </div>
      )}

      {!isLoading && !data && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 text-center px-6">
          <div className="max-w-sm">
            <p className="text-sm text-gray-300 mb-2">Unable to load your Wrapped right now.</p>
          </div>
        </div>
      )}

      {/* Dynamic Background */}
      <Background activeSlide={activeSlide} />

      {/* Progress Bar */}
      <div className="fixed top-0 left-0 right-0 h-1.5 z-50 bg-white/5 backdrop-blur-sm">
        <motion.div 
          className="h-full bg-gradient-to-r from-[var(--plex-orange)] to-[var(--plex-gold)] origin-left shadow-[0_0_10px_rgba(229,160,13,0.5)]"
          initial={{ width: "0%" }}
          animate={{ width: `${(activeSlide / (SLIDE_COUNT - 1)) * 100}%` }}
          transition={{ duration: 0.5, ease: "circOut" }}
        />
      </div>

      {/* Navigation Indicators */}
      <div className="fixed right-6 top-1/2 -translate-y-1/2 z-40 flex flex-col gap-3 hidden md:flex">
        {Array.from({ length: SLIDE_COUNT }).map((_, idx) => (
          <div 
            key={idx}
            className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${activeSlide === idx ? 'bg-[var(--plex-orange)] scale-150' : 'bg-white/20'}`}
          />
        ))}
      </div>

      {/* Main Slider Container */}
      <motion.div 
        className="w-full h-full"
        animate={{ y: `-${activeSlide * 100}dvh` }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }} // Elegant ease curve
      >

        {data && (
          <>
        {/* Slide 1: Intro */}
        <Slide isActive={activeSlide === 0} className="bg-transparent">
          <div className="text-center z-10 relative">
             <div className="absolute inset-0 bg-[var(--plex-orange)] blur-[100px] opacity-20 rounded-full scale-150 animate-pulse pointer-events-none" />
            <motion.div 
              initial={{ scale: 0, rotate: -90 }} 
              animate={activeSlide === 0 ? { scale: 1, rotate: 0 } : {}} 
              transition={{ type: "spring", stiffness: 200, damping: 20, delay: 0.2 }}
              className="w-32 h-32 bg-gradient-to-br from-[var(--plex-orange)] to-[#b47d0a] rounded-3xl mx-auto mb-10 flex items-center justify-center shadow-[0_0_60px_rgba(229,160,13,0.4)]"
            >
              <Play className="w-16 h-16 text-black fill-black ml-2" />
            </motion.div>
            <h1 className="text-6xl md:text-8xl font-display font-bold mb-4 tracking-tighter leading-tight">
              PLEX<br/>
              <span className="plex-gradient-text">WRAPPED</span>
            </h1>
            <div className="w-20 h-1 bg-white/20 mx-auto rounded-full mb-8" />
            <motion.p 
              className="text-2xl font-light"
              initial={{ opacity: 0 }}
              animate={activeSlide === 0 ? { opacity: 1 } : {}}
              transition={{ delay: 0.8 }}
            >
              Hi, <span className="font-bold text-[var(--plex-gold)]">{data.username}</span>.
            </motion.p>
            <motion.div 
              className="absolute -bottom-32 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 cursor-pointer opacity-50 hover:opacity-100 transition-opacity"
              animate={{ y: [0, 10, 0] }}
              transition={{ repeat: Infinity, duration: 2 }}
              onClick={() => changeSlide('next')}
            >
              <span className="text-xs uppercase tracking-widest">Start</span>
              <ChevronDown className="w-6 h-6" />
            </motion.div>
          </div>
        </Slide>

        {/* Slide 2: Time Stats */}
        <Slide isActive={activeSlide === 1} className="bg-transparent">
          <div className="w-full max-w-xl text-center">
             <div className="inline-flex items-center justify-center p-4 rounded-full bg-white/5 mb-10 border border-white/10 backdrop-blur-sm">
               <Clock className="w-8 h-8 text-[var(--plex-orange)]" />
             </div>
             <BigStat 
               label="Minutes Watched" 
               value={data.totalMinutes.toLocaleString()} 
             />
             <div className="grid grid-cols-2 gap-8 mt-16">
               <BigStat 
                 label="Movies" 
                 value={data.totalMovies} 
                 delay={0.2} 
               />
               <BigStat 
                 label="Episodes" 
                 value={data.totalEpisodes} 
                 delay={0.4} 
               />
             </div>
          </div>
        </Slide>

        {/* Slide 3: Comparative Stats */}
        <Slide isActive={activeSlide === 2} className="bg-transparent">
          <div className="w-full max-w-lg">
             <h2 className="text-4xl font-display font-bold mb-2">Stacking Up</h2>
             <p className="text-teal-200 mb-8 font-light">How you compare to the rest of the world.</p>
             
             <ComparisonView 
               userVal={data.comparative.userMinutes} 
               avgVal={data.comparative.avgMinutes} 
               percent={data.comparative.percentMore} 
             />
             
             <motion.div 
               className="mt-8 text-center"
               initial={{ opacity: 0 }}
               whileInView={{ opacity: 1 }}
               transition={{ delay: 1 }}
             >
                <span className="text-xs font-mono uppercase tracking-widest text-gray-500">Global Rank</span>
                <p className="text-3xl font-bold text-white mt-1">Top {data.comparative.topPercentile}%</p>
             </motion.div>
          </div>
        </Slide>

        {/* Slide 4: Genres */}
        <Slide isActive={activeSlide === 3} className="bg-transparent">
          <div className="w-full max-w-lg">
            <div className="flex flex-col items-start gap-4 mb-8">
              <div className="p-3 bg-purple-500/20 rounded-xl">
                 <BarChart2 className="w-8 h-8 text-purple-400" />
              </div>
              <h2 className="text-4xl font-display font-bold">Your Vibe</h2>
            </div>
            <p className="text-2xl text-gray-300 mb-8 leading-relaxed font-light">
              You really loved <span className="text-purple-400 font-bold">{data.topGenres[0]?.name}</span> this year.
            </p>
            <div className="bg-white/5 p-6 rounded-2xl border border-white/5 backdrop-blur-md shadow-2xl">
                <GenreChart data={data.topGenres} />
            </div>
          </div>
        </Slide>

        {/* Slide 5: Taste Analysis */}
        <Slide isActive={activeSlide === 4} className="bg-transparent">
          <div className="w-full max-w-lg text-center">
            <h2 className="text-4xl font-display font-bold mb-4">Taste Check</h2>
            <p className="text-pink-200 font-light text-xl max-w-sm mx-auto">
              Are you following the crowd, or forging your own path?
            </p>
            
            <TasteSpectrum 
               score={data.taste.nicheScore} 
               label={data.taste.insightText}
               percentile={data.taste.percentile}
            />
            
            <motion.p 
              className="mt-12 text-sm text-gray-400 italic"
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              transition={{ delay: 1.5 }}
            >
              "{data.taste.insightText}"
            </motion.p>
          </div>
        </Slide>

        {/* Slide 6: Top Content */}
        <Slide isActive={activeSlide === 5} className="bg-transparent">
          <div className="flex flex-col gap-8 w-full max-w-2xl items-center">
             <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="flex flex-col items-center">
                    <div className="flex items-center gap-2 mb-4 text-[var(--plex-orange)]">
                        <Film className="w-5 h-5" />
                        <span className="text-sm font-bold tracking-widest uppercase">Movies</span>
                    </div>
                    <MediaGrid title="" items={data.topMovies} defaultMediaType="movie" />
                </div>
                <div className="flex flex-col items-center">
                    <div className="flex items-center gap-2 mb-4 text-pink-500">
                        <Tv className="w-5 h-5" />
                        <span className="text-sm font-bold tracking-widest uppercase">Shows</span>
                    </div>
                    <MediaGrid title="" items={data.topShows} defaultMediaType="series" />
                </div>
             </div>
          </div>
        </Slide>

        {/* Slide 7: Actor Spotlight */}
        <Slide isActive={activeSlide === 6} className="bg-transparent">
          <SpotlightCard item={data.topActor} label="Star of the Year" />
        </Slide>

        {/* Slide 8: Activity */}
        <Slide isActive={activeSlide === 7} className="bg-transparent">
           <div className="w-full max-w-lg text-center relative z-10">
             <h2 className="text-4xl font-display font-bold mb-2">Prime Time</h2>
             <p className="text-blue-200 mb-12">When you were most active</p>
             <div className="h-64 bg-black/20 rounded-xl p-4 backdrop-blur-sm border border-white/5">
                <ActivityChart data={data.watchTimeOfDay} />
             </div>
             <motion.div 
               className="mt-12 p-6 bg-white/5 rounded-2xl text-left border border-white/10 flex items-center gap-4 backdrop-blur-md"
               initial={{ x: -20, opacity: 0 }}
               whileInView={{ x: 0, opacity: 1 }}
               transition={{ delay: 0.5 }}
             >
               <div className="h-12 w-1 bg-[var(--plex-orange)] rounded-full" />
               <div>
                   <h4 className="text-xs uppercase tracking-widest text-gray-400 mb-1">Longest Binge Session</h4>
                   <p className="text-xl font-bold mb-1 truncate max-w-[250px]">{data.longestSession.title}</p>
                   <p className="text-orange-400 text-sm font-mono">
                     {Math.floor(data.longestSession.duration / 60)}h {data.longestSession.duration % 60}m • {data.longestSession.date}
                   </p>
               </div>
             </motion.div>
           </div>
        </Slide>
        
        {/* Slide 9: Achievements (NEW) */}
        <Slide isActive={activeSlide === 8} className="bg-transparent">
           <div className="w-full max-w-lg text-center relative z-10">
             <div className="w-16 h-16 bg-gradient-to-br from-yellow-500 to-yellow-700 rounded-full mx-auto mb-6 flex items-center justify-center shadow-[0_0_30px_rgba(234,179,8,0.4)]">
                <Trophy className="w-8 h-8 text-white" />
             </div>
             <h2 className="text-4xl font-display font-bold mb-2">Trophy Cabinet</h2>
             <p className="text-yellow-200/80 mb-8 font-light">See which badges you earned</p>
             <AchievementsView achievements={data.achievements} />
           </div>
        </Slide>

        {/* Slide 10: Persona */}
        <Slide isActive={activeSlide === 9} className="bg-transparent">
          <div className="relative text-center max-w-2xl mx-auto border-2 border-[var(--plex-orange)]/30 p-10 rounded-3xl bg-black/40 backdrop-blur-xl">
            <motion.div 
              initial={{ scale: 0, rotate: -180 }}
              whileInView={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 100, delay: 0.2 }}
              className="mb-6 inline-block"
            >
              <motion.div
                animate={{ 
                  scale: [1, 1.1, 1],
                  filter: [
                    'drop-shadow(0 0 20px rgba(251,191,36,0.3))',
                    'drop-shadow(0 0 60px rgba(251,191,36,0.8))',
                    'drop-shadow(0 0 20px rgba(251,191,36,0.3))'
                  ]
                }}
                transition={{
                  duration: 3,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
                className="text-9xl"
              >
                {data.persona.icon}
              </motion.div>
            </motion.div>
            <h2 className="text-xl text-[var(--plex-gold)] uppercase tracking-[0.2em] font-bold mb-4">Your {displayYear} Persona</h2>
            <h1 className="text-5xl md:text-7xl font-display font-bold mb-6 text-white leading-none">
              {data.persona.title}
            </h1>
            <p className="text-xl text-gray-300 leading-relaxed font-light">
              {data.persona.description}
            </p>
          </div>
        </Slide>

        {/* Slide 11: Share */}
        <Slide isActive={activeSlide === 10} className="bg-transparent relative">
          {/* Confetti-like background elements */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
             {[...Array(30)].map((_, i) => (
               <motion.div
                 key={i}
                 className="absolute w-2 h-2 rounded-full"
                 initial={{ 
                   x: Math.random() * window.innerWidth, 
                   y: -20, 
                   opacity: 1 
                 }}
                 animate={activeSlide === 10 ? { 
                   y: window.innerHeight + 20, 
                   rotate: 360,
                   opacity: 0
                 } : {}}
                 transition={{ 
                   duration: Math.random() * 3 + 2, 
                   repeat: Infinity, 
                   delay: Math.random() * 2,
                   ease: "linear"
                 }}
                 style={{
                   left: 0,
                   backgroundColor: [
                     '#e5a00d', '#fbbf24', '#a855f7', '#3b82f6'
                   ][Math.floor(Math.random() * 4)]
                 }}
               />
             ))}
          </div>

          <div className="z-10 text-center w-full max-w-sm bg-[#1a1a1a]/80 backdrop-blur-md p-8 rounded-3xl shadow-2xl border border-white/10 relative overflow-hidden">
             {/* Card Shine Effect */}
             <div className="absolute top-[-50%] left-[-50%] w-[200%] h-[200%] bg-gradient-to-b from-white/5 to-transparent rotate-45 pointer-events-none" />
             
             <div className="w-16 h-16 bg-gradient-to-br from-[var(--plex-orange)] to-[var(--plex-gold)] rounded-2xl mx-auto mb-6 flex items-center justify-center shadow-lg">
               <Crown className="w-8 h-8 text-black fill-black" />
             </div>
             <h2 className="text-3xl font-bold mb-2 font-display">Share your recap</h2>
             <p className="text-gray-400 mb-8 text-sm">Send friends a link to this view with your highlights.</p>
             
             <div className="space-y-4 bg-black/50 p-4 rounded-xl mb-6">
               <div className="flex justify-between items-center text-sm">
                 <span className="text-gray-400">Total Minutes</span>
                 <span className="font-mono font-bold text-[var(--plex-gold)]">{data.totalMinutes.toLocaleString()}</span>
               </div>
               <div className="flex justify-between items-center text-sm">
                 <span className="text-gray-400">Top Genre</span>
                 <span className="font-bold">{data.topGenres[0]?.name}</span>
               </div>
               <div className="flex justify-between items-center text-sm">
                 <span className="text-gray-400">Persona</span>
                 <span className="font-bold text-white">{data.persona.title}</span>
               </div>
               <div className="mt-3 p-3 bg-white/5 rounded-lg text-left border border-white/10">
                 <div className="text-[10px] uppercase tracking-widest text-gray-500 font-mono mb-1">Share link</div>
                 <p className="text-sm text-white break-words">{shareUrl}</p>
               </div>
             </div>

             {shareError && (
               <p className="text-xs text-red-300 mb-3">{shareError}</p>
             )}

             <div className="grid grid-cols-2 gap-3">
                 <motion.button 
                   className="w-full bg-white hover:bg-gray-200 text-black font-bold py-4 rounded-xl flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(255,255,255,0.2)] disabled:opacity-70 disabled:cursor-not-allowed col-span-2 md:col-span-1"
                   initial={{ opacity: 0, scale: 0.8 }}
                   animate={activeSlide === 10 ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.8 }}
                   transition={{ delay: 0.5, type: "spring", stiffness: 200, damping: 20 }}
                   whileHover={shareStatus !== 'sharing' ? { scale: 1.02 } : {}}
                   whileTap={shareStatus !== 'sharing' ? { scale: 0.95 } : {}}
                   onClick={handleShare}
                   disabled={shareStatus === 'sharing'}
                 >
                   {shareStatus === 'sharing' ? (
                     <>
                       <Loader2 className="w-5 h-5 animate-spin" />
                       Sharing...
                     </>
                   ) : (
                     <>
                       <Share2 className="w-5 h-5" />
                       Share
                     </>
                   )}
                 </motion.button>

                 <motion.button 
                   className="w-full bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold py-4 rounded-xl flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed col-span-2 md:col-span-1"
                   initial={{ opacity: 0, scale: 0.8 }}
                   animate={activeSlide === 10 ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.8 }}
                   transition={{ delay: 0.6, type: "spring", stiffness: 200, damping: 20 }}
                   whileHover={shareStatus !== 'sharing' ? { scale: 1.02, backgroundColor: 'rgba(255,255,255,0.2)' } : {}}
                   whileTap={shareStatus !== 'sharing' ? { scale: 0.95 } : {}}
                   onClick={copyShareLink}
                   disabled={shareStatus === 'sharing'}
                 >
                   {shareStatus === 'copied' ? (
                     <>
                       <Copy className="w-5 h-5" />
                       Copied!
                     </>
                   ) : (
                     <>
                       <Copy className="w-5 h-5" />
                       Copy link
                     </>
                   )}
                 </motion.button>
             </div>

             {isShareView && (
               <div className="mt-6 p-4 bg-white/5 rounded-xl border border-white/10 text-left">
                 <div className="flex items-center gap-3 mb-3">
                   <LogIn className="w-5 h-5 text-[var(--plex-gold)]" />
                   <div>
                     <p className="text-sm font-semibold text-white">See your own Wrapped</p>
                     <p className="text-xs text-gray-400">Sign in with Plex to generate your personalised recap.</p>
                   </div>
                 </div>
                 <button
                   className="w-full bg-gradient-to-r from-[var(--plex-orange)] to-[var(--plex-gold)] text-black font-bold py-3 rounded-xl shadow-[0_0_20px_rgba(229,160,13,0.35)] hover:brightness-110 transition"
                   onClick={startPlexAuth}
                 >
                   Continue with Plex
                 </button>
               </div>
             )}
          </div>
          <div className="absolute bottom-6 flex flex-col items-center">
            <a
              className="text-[10px] text-gray-600 font-mono tracking-widest mb-2 hover:text-gray-400 transition"
              href="https://rory.gg"
              target="_blank"
              rel="noreferrer"
            >
              Created by rory.gg
            </a>
            <div className="w-1 h-8 bg-gradient-to-b from-gray-800 to-transparent" />
          </div>
        </Slide>

          </>
        )}
      </motion.div>
    </div>
  );
};

export default App;