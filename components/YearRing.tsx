import { useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { Poster, type Scene, hours, titleOf } from '../lib';
import type { WrappedV2 } from '../types';

interface RingStyle {
  minutes: number[];
  cx: number;
  cy: number;
  inner: number;
  outer: number;
  progress: number;
  color: string;
  dim: string;
  highlight?: number;
  highlightColor?: string;
  labels?: string;
  labelRadius?: number;
}

const MONTH_LETTERS = 'JFMAMJJASOND';

/** Draws one spoke per day around a circle; shared by the slide and the share poster. */
export const drawRing = (ctx: CanvasRenderingContext2D, s: RingStyle) => {
  const n = s.minutes.length;
  const max = Math.max(1, ...s.minutes);
  const span = s.outer - s.inner;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1.2, ((2 * Math.PI * s.inner) / n) * 0.62);
  const shown = Math.floor(n * s.progress);
  for (let i = 0; i < shown; i++) {
    const m = s.minutes[i];
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const len = m > 0 ? 4 + Math.sqrt(m / max) * (span - 4) : 1.5;
    ctx.strokeStyle = i === s.highlight ? s.highlightColor ?? s.color : m > 0 ? s.color : s.dim;
    ctx.beginPath();
    ctx.moveTo(s.cx + Math.cos(a) * s.inner, s.cy + Math.sin(a) * s.inner);
    ctx.lineTo(s.cx + Math.cos(a) * (s.inner + len), s.cy + Math.sin(a) * (s.inner + len));
    ctx.stroke();
  }
  if (s.labels) {
    ctx.fillStyle = s.labels;
    ctx.font = `600 ${Math.max(9, Math.round(s.inner * 0.1))}px "Geist Mono", ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let mo = 0; mo < 12; mo++) {
      const a = (mo / 12) * Math.PI * 2 - Math.PI / 2 + Math.PI / 12;
      const r = s.labelRadius ?? s.inner * 0.84;
      ctx.fillText(MONTH_LETTERS[mo], s.cx + Math.cos(a) * r, s.cy + Math.sin(a) * r);
    }
  }
};

const dayLabel = (year: number, day: number) =>
  new Date(Date.UTC(year, 0, 1 + day)).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

export const YearRing = ({ data, scene, active }: { data: WrappedV2; scene: Scene; active: boolean }) => {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();
  const [size, setSize] = useState(300);
  const [progress, setProgress] = useState(reduce ? 1 : 0);
  const minutes = data.ring.minutes;
  const busiest = minutes.indexOf(Math.max(...minutes));
  const [hover, setHover] = useState<number | null>(null);
  const day = hover ?? busiest;

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setSize(Math.min(entry.contentRect.width, 420)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!active || reduce) {
      setProgress(reduce ? 1 : 0);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 1800);
      setProgress(1 - Math.pow(1 - t, 3));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, reduce]);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = c.height = size * dpr;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    drawRing(ctx, {
      minutes,
      cx: size / 2,
      cy: size / 2,
      inner: size * 0.25,
      outer: size * 0.5 - 16,
      labelRadius: size * 0.5 - 6,
      progress,
      color: scene.accent,
      dim: `${scene.fg}26`,
      highlight: day,
      highlightColor: scene.fg,
      labels: `${scene.fg}99`,
    });
  }, [size, progress, minutes, scene, day]);

  const pick = (e: React.PointerEvent) => {
    const rect = canvas.current!.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    if (Math.hypot(x, y) < rect.width * 0.18) return setHover(null);
    const angle = (Math.atan2(y, x) + Math.PI / 2 + Math.PI * 2) % (Math.PI * 2);
    setHover(Math.min(minutes.length - 1, Math.floor((angle / (Math.PI * 2)) * minutes.length)));
  };

  const title = titleOf(data, data.ring.topKeys[day]);
  return (
    <div ref={wrap} className="relative mx-auto w-full" style={{ maxWidth: 420, height: size }}>
      <canvas
        ref={canvas}
        className="absolute inset-0 touch-none"
        style={{ width: size, height: size, cursor: 'crosshair' }}
        onPointerDown={(e) => (e.stopPropagation(), e.currentTarget.setPointerCapture(e.pointerId), pick(e))}
        onPointerMove={(e) => (e.pointerType === 'mouse' || e.buttons) && pick(e)}
        onPointerUp={(e) => e.stopPropagation()}
        onPointerLeave={() => setHover(null)}
        aria-label={`Your year as a ring of ${minutes.length} days. Busiest day: ${dayLabel(data.year, busiest)}.`}
        role="img"
      />
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center" style={{ padding: size * 0.3 }}>
        {title && <Poster title={title} className="mb-1.5 rounded-md shadow-lg" style={{ width: size * 0.12, height: size * 0.18 }} />}
        <div className="font-mono text-[11px] uppercase tracking-[0.12em] opacity-70">{dayLabel(data.year, day)}</div>
        <div className="font-display text-2xl font-extrabold leading-none">{minutes[day] ? `${hours(minutes[day])}h` : 'Nothing'}</div>
        <div className="mt-0.5 line-clamp-2 text-[11px] leading-tight opacity-80">{title?.name ?? 'a night off'}</div>
      </div>
    </div>
  );
};
