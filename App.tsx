import { motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { buildSlides } from './components/Slides';
import { Story } from './components/Story';
import { drawRing } from './components/YearRing';
import { API_BASE_URL, Marked, SCENES, fetchWrapped, sceneVars } from './lib';
import type { WrappedV2 } from './types';

const ink = SCENES.ink;

/** A slowly turning ring of made-up days, for screens with no data yet. */
const DemoRing = ({ size = 320 }: { size?: number }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = c.height = size * dpr;
    ctx.scale(dpr, dpr);
    const minutes = Array.from({ length: 365 }, (_, d) => Math.max(0, Math.sin(d / 9) * 60 + Math.sin(d / 2.3) * 40 + (d % 7 > 4 ? 70 : 20)));
    drawRing(ctx, { minutes, cx: size / 2, cy: size / 2, inner: size * 0.25, outer: size * 0.5 - 4, progress: 1, color: ink.accent, dim: `${ink.fg}22` });
  }, [size]);
  return <canvas ref={canvas} className="spin-slow" style={{ width: size, height: size }} aria-hidden />;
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

const Loading = ({ label }: { label: string }) => (
  <Screen>
    <DemoRing size={200} />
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
  useEffect(() => {
    fetchWrapped(userId, year).then(setData, (e: Error) => setError(e.message));
  }, [userId, year]);
  const slides = useMemo(() => (data ? buildSlides(data, () => setRun((n) => n + 1)) : []), [data]);
  if (error) return <Failure message={error} />;
  if (!data) return <Loading label={`Rewinding ${year}`} />;
  return <Story key={run} slides={slides} />;
};

const App = ({ initialUserId, initialYear }: { initialUserId?: string; initialYear?: string }) => {
  if (window.location.pathname === '/auth/plex/callback') return <PlexCallback />;
  if (initialUserId && initialYear) return <Wrapped userId={initialUserId} year={initialYear} />;
  return <Landing />;
};

export default App;
