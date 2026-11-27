import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { buildSlides } from './components/Slides';
import { Story } from './components/Story';
import { drawRing } from './components/YearRing';
import { API_BASE_URL, Marked, SCENES, fetchWrapped, sceneVars } from './lib';
import type { WrappedV2 } from './types';

const ink = SCENES.ink;

const DEMO_DAYS = Array.from({ length: 365 }, (_, d) => Math.max(0, Math.sin(d / 9) * 60 + Math.sin(d / 2.3) * 40 + (d % 7 > 4 ? 70 : 20)));
const DEMO_MAX = Math.max(...DEMO_DAYS);
const DEMO_PHASE = DEMO_DAYS.map((_, d) => ((Math.sin(d * 12.9898) * 43758.5453) % 1) * Math.PI * 2);

/** The made-up year at `t` seconds: swells travel round the ring and each spoke flickers like an audio bar. */
const demoWave = (t: number) =>
  DEMO_DAYS.map((m, d) => {
    const a = (d / DEMO_DAYS.length) * Math.PI * 2;
    const swell = 0.5 + 0.25 * Math.sin(3 * a - t * 0.4) + 0.15 * Math.sin(5 * a + t * 0.6) + 0.1 * Math.sin(11 * a - t * 0.9);
    return swell ** 3 * (0.55 + 0.45 * (m / DEMO_MAX)) * (0.8 + 0.2 * Math.sin(t * 1.5 + DEMO_PHASE[d]));
  });

/** Ms the waves keep playing after the data lands, so the story doesn't cut in abruptly. */
const SETTLE_MS = 800;

/**
 * A ring of made-up days that pulses like a waveform, for screens with no data yet.
 * Once `settle` is set, the waveform plays on for a beat, then `onSettled` fires.
 */
const DemoRing = ({ size = 320, settle = false, onSettled }: { size?: number; settle?: boolean; onSettled?: () => void }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();
  const settled = useRef(onSettled);
  settled.current = onSettled;
  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = c.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const draw = (t: number) => {
      ctx.clearRect(0, 0, size, size);
      drawRing(ctx, { minutes: demoWave(t), cx: size / 2, cy: size / 2, inner: size * 0.25, outer: size * 0.5 - 4, progress: 1, color: ink.accent, dim: `${ink.fg}22` });
    };
    if (reduce) {
      draw(0);
      if (settle) settled.current?.();
      return;
    }
    const start = performance.now();
    let frame = 0;
    let fired = false;
    const tick = (now: number) => {
      draw(now / 1000);
      if (settle && !fired && now - start >= SETTLE_MS) {
        fired = true;
        settled.current?.();
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [size, reduce, settle]);
  return <canvas ref={canvas} style={{ width: size, height: size }} aria-hidden />;
};

const Screen = ({ children }: { children: React.ReactNode }) => (
  <main className="story relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden px-6 text-center" style={{ ...sceneVars(ink), background: ink.bg, color: ink.fg }}>
    <div className="grain" aria-hidden />
    {children}
  </main>
);

const startPlexAuth = () => {
  const year = String(new Date().getFullYear());
  const redirectUri = encodeURIComponent(`${window.location.origin}/auth/plex/callback`);
  window.location.href = `${API_BASE_URL}/auth/plex/start?redirect_uri=${redirectUri}&year=${encodeURIComponent(year)}`;
};

const Landing = () => (
  <Screen>
    <div className="relative">
      <DemoRing />
      <div className="absolute inset-0 flex items-center justify-center font-display text-5xl font-black">{new Date().getFullYear()}</div>
    </div>
    <h1 className="mt-6 font-display text-[3.6rem] font-black leading-[0.9] tracking-[-0.03em]" style={{ fontVariationSettings: '"wdth" 78' }}>
      <Marked text="Your year on *Plex*" />
    </h1>
    <p className="mt-4 max-w-[30ch] opacity-80">Every play, every late night, every show you swore was the last one. Sign in to see yours.</p>
    <motion.button type="button" onClick={startPlexAuth} className="mt-8 rounded-full px-7 py-4 font-display text-lg font-bold" style={{ background: ink.accent, color: ink.bg }} whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
      Sign in with Plex
    </motion.button>
  </Screen>
);

const Loading = ({ label, settle, onSettled }: { label: string; settle?: boolean; onSettled?: () => void }) => (
  <Screen>
    <DemoRing size={200} settle={settle} onSettled={onSettled} />
    <p className="mt-6 font-mono text-xs uppercase tracking-[0.18em] opacity-70">{label}</p>
  </Screen>
);

const Failure = ({ message }: { message: string }) => (
  <Screen>
    <h1 className="font-display text-4xl font-black">That didn't load</h1>
    <p className="mt-3 max-w-[34ch] opacity-80">{message}</p>
    <button type="button" onClick={() => window.location.assign('/')} className="mt-6 rounded-full px-6 py-3 font-display font-bold" style={{ background: ink.accent, color: ink.bg }}>
      Start again
    </button>
  </Screen>
);

const PlexCallback = () => {
  const [error, setError] = useState('');
  const ran = useRef(false);
  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    const params = new URLSearchParams(window.location.search);
    const pinId = params.get('pin_id');
    const year = params.get('year') || String(new Date().getFullYear());
    if (!pinId) return setError('Plex did not send the sign-in details back.');
    const url = new URL(`${API_BASE_URL}/auth/plex/callback`, window.location.origin);
    url.searchParams.set('pin_id', pinId);
    url.searchParams.set('year', year);
    fetch(url, { headers: { Accept: 'application/json' } })
      .then(async (res) => {
        if (!res.ok) throw new Error(`Sign-in exchange failed: ${res.status}`);
        const json = (await res.json()) as { userId?: string | number };
        if (!json.userId) throw new Error('Sign-in response had no user');
        window.location.replace(`/${encodeURIComponent(String(json.userId))}/${encodeURIComponent(year)}`);
      })
      .catch(() => setError('Plex sign-in failed. Please try again.'));
  }, []);
  return error ? <Failure message={error} /> : <Loading label="Signing you in" />;
};

const Wrapped = ({ userId, year }: { userId: string; year: string }) => {
  const [data, setData] = useState<WrappedV2 | null>(null);
  const [error, setError] = useState('');
  const [run, setRun] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const reduce = useReducedMotion();
  useEffect(() => {
    fetchWrapped(userId, year).then(setData, (e: Error) => setError(e.message));
  }, [userId, year]);
  const slides = useMemo(() => (data ? buildSlides(data, () => setRun((n) => n + 1)) : []), [data]);
  if (error) return <Failure message={error} />;
  // The loading ring plays on for a beat after the data lands, then leaves like a slide change.
  return (
    <>
      {revealed && <Story key={run} slides={slides} />}
      <AnimatePresence>
        {!revealed && (
          <motion.div key="loading" className="fixed inset-0 z-[60]" exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, filter: 'blur(8px)' }} transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}>
            <Loading label={`Rewinding ${year}`} settle={!!data} onSettled={() => setRevealed(true)} />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

const App = ({ initialUserId, initialYear }: { initialUserId?: string; initialYear?: string }) => {
  if (window.location.pathname === '/auth/plex/callback') return <PlexCallback />;
  if (initialUserId && initialYear) return <Wrapped userId={initialUserId} year={initialYear} />;
  return <Landing />;
};

export default App;
