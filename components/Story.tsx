import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { type Scene, sceneVars } from '../lib';

export interface SlideDef {
  id: string;
  scene: Scene;
  /** Milliseconds before auto-advancing; 0 waits for a tap. */
  duration: number;
  render: (active: boolean) => ReactNode;
}

const HOLD_MS = 250;
const SWIPE_PX = 50;

/** Tap right to advance, left to go back, hold to pause, swipe or use the arrow keys. */
export const Story = ({ slides }: { slides: SlideDef[] }) => {
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const [hidden, setHidden] = useState(false);
  const bars = useRef<Array<HTMLSpanElement | null>>([]);
  const elapsed = useRef(0);
  const press = useRef<{ x: number; y: number; t: number; timer: number } | null>(null);
  const slide = slides[index];
  const paused = held || hidden;

  const go = useCallback((delta: number) => setIndex((i) => Math.max(0, Math.min(slides.length - 1, i + delta))), [slides.length]);

  useEffect(() => {
    elapsed.current = 0;
    bars.current.forEach((bar, i) => bar && (bar.style.transform = `scaleX(${i < index ? 1 : 0})`));
  }, [index]);

  useEffect(() => {
    if (paused || !slide.duration) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      elapsed.current += now - last;
      last = now;
      const t = Math.min(1, elapsed.current / slide.duration);
      const bar = bars.current[index];
      if (bar) bar.style.transform = `scaleX(${t})`;
      if (t >= 1) return go(1);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [index, paused, slide.duration, go]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') (e.preventDefault(), go(1));
      if (e.key === 'ArrowLeft') go(-1);
    };
    const onVisibility = () => setHidden(document.hidden);
    window.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [go]);

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('[data-interactive]')) return;
    const timer = window.setTimeout(() => setHeld(true), HOLD_MS);
    press.current = { x: e.clientX, y: e.clientY, t: performance.now(), timer };
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const p = press.current;
    press.current = null;
    if (!p) return;
    window.clearTimeout(p.timer);
    if (held) return setHeld(false);
    const dx = e.clientX - p.x;
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(e.clientY - p.y)) return go(dx < 0 ? 1 : -1);
    const rect = e.currentTarget.getBoundingClientRect();
    go(e.clientX - rect.left < rect.width * 0.3 ? -1 : 1);
  };

  const { scene } = slide;
  return (
    <MotionConfig reducedMotion="user">
      <motion.div className="fixed inset-0 flex items-center justify-center" animate={{ backgroundColor: scene.soft }} transition={{ duration: 0.6 }}>
        <motion.main
          className="story relative h-[100dvh] w-full max-w-[480px] select-none overflow-hidden md:h-[min(100dvh-48px,920px)] md:rounded-[32px] md:shadow-[0_40px_120px_-20px_rgba(0,0,0,0.55)]"
          style={sceneVars(scene)}
          animate={{ backgroundColor: scene.bg, color: scene.fg }}
          transition={{ duration: 0.6 }}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (press.current && window.clearTimeout(press.current.timer), (press.current = null), setHeld(false))}
          onContextMenu={(e) => e.preventDefault()}
          aria-roledescription="story"
        >
          <div className="grain" aria-hidden />
          <div className="absolute inset-x-0 top-0 z-20 flex gap-1 px-3 pt-[max(12px,env(safe-area-inset-top))]" aria-hidden>
            {slides.map((s, i) => (
              <span key={s.id} className="h-[3px] flex-1 overflow-hidden rounded-full" style={{ background: `${scene.fg}33` }}>
                <span ref={(el) => void (bars.current[i] = el)} className="block h-full origin-left rounded-full" style={{ background: scene.fg, transform: `scaleX(${i < index ? 1 : 0})` }} />
              </span>
            ))}
          </div>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.section
              key={slide.id}
              className="absolute inset-0 isolate flex flex-col px-6 pb-[max(28px,env(safe-area-inset-bottom))] pt-14"
              initial={{ opacity: 0, scale: 1.04, filter: 'blur(8px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, scale: 0.96, filter: 'blur(8px)' }}
              transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
              aria-live="polite"
            >
              {slide.render(true)}
            </motion.section>
          </AnimatePresence>
          <AnimatePresence>
            {held && (
              <motion.div className="pointer-events-none absolute bottom-6 left-1/2 z-20 -translate-x-1/2 rounded-full px-3 py-1 font-mono text-[11px] uppercase tracking-widest" style={{ background: `${scene.fg}22` }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                Paused
              </motion.div>
            )}
          </AnimatePresence>
        </motion.main>
      </motion.div>
    </MotionConfig>
  );
};
