import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';
import type { Person, TitleRef, WrappedV2 } from './types';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';

export const fetchWrapped = async (userId: string, year: string): Promise<WrappedV2> => {
  const res = await fetch(`${API_BASE_URL}/wrapped/${encodeURIComponent(userId)}?year=${encodeURIComponent(year)}`);
  if (!res.ok) throw new Error(`The Wrapped server answered ${res.status}`);
  const data = (await res.json()) as WrappedV2;
  if (data.version !== 2) throw new Error('The Wrapped server sent an older format');
  return data;
};

/** One colour scene per slide: background, text, highlight, and a softer tint of the background. */
export interface Scene {
  bg: string;
  fg: string;
  accent: string;
  soft: string;
}

/** WCAG 2 relative luminance of a `#rrggbb` colour. */
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
/** CSS variables for a scene, including the text colour with the most contrast on the accent. */
export const sceneVars = (s: Scene) => {
  const markFg = contrast(s.bg, s.accent) >= contrast(s.fg, s.accent) ? s.bg : s.fg;
  return { '--bg': s.bg, '--fg': s.fg, '--accent': s.accent, '--soft': s.soft, '--mark-fg': markFg } as React.CSSProperties;
};

export const SCENES = {
  ink: { bg: '#121015', fg: '#f6f1e7', accent: '#e5a00d', soft: '#2b2731' },
  amber: { bg: '#e5a00d', fg: '#1b1204', accent: '#fff4d8', soft: '#f2c254' },
  tomato: { bg: '#ff5b37', fg: '#260700', accent: '#fff0b8', soft: '#ff8a6c' },
  cobalt: { bg: '#2b4bff', fg: '#f3f1ff', accent: '#ffd43b', soft: '#5a74ff' },
  mint: { bg: '#bff3d6', fg: '#08341f', accent: '#ff5b37', soft: '#93e6b9' },
  plum: { bg: '#3a1142', fg: '#ffd9f2', accent: '#ff8bd9', soft: '#5a2463' },
  lemon: { bg: '#f4ee6a', fg: '#1d1a02', accent: '#2b4bff', soft: '#e3d93a' },
  forest: { bg: '#0f3b2c', fg: '#e8ffef', accent: '#bff3d6', soft: '#1d5641' },
  blush: { bg: '#ffc7da', fg: '#3a0a1d', accent: '#2b4bff', soft: '#ffa3c2' },
  sky: { bg: '#a3d9ff', fg: '#03263d', accent: '#ff5b37', soft: '#7cc6ff' },
} satisfies Record<string, Scene>;

const numberFormat = new Intl.NumberFormat('en-GB');
export const int = (n: number) => numberFormat.format(Math.round(n));
export const hours = (minutes: number) => (minutes >= 600 ? int(minutes / 60) : String(Math.round(minutes / 6) / 10));
export const plural = (n: number, word: string, many = `${word}s`) => `${int(n)} ${n === 1 ? word : many}`;
export const titleOf = (data: WrappedV2, key?: string | null): TitleRef | undefined => (key ? data.titles[key] : undefined);
export const personOf = (data: WrappedV2, id?: string): Person => (id && data.people[id]) || { name: id ?? 'someone' };
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Renders copy with *marked* phrases highlighted, word by word when animated. */
export const Marked = ({ text, animate = true, delay = 0 }: { text: string; animate?: boolean; delay?: number }) => {
  const reduce = useReducedMotion();
  const parts = text.split(/(\*[^*]+\*)/).filter(Boolean);
  let index = 0;
  return (
    <>
      {parts.map((part, i) => {
        const marked = part.startsWith('*') && part.endsWith('*');
        const words = marked ? [part.slice(1, -1)] : part.split(/(\s+)/);
        return words.map((word, j) => {
          if (!word.trim()) return word;
          const n = index++;
          return (
            <motion.span
              key={`${i}-${j}`}
              className={marked ? 'mark' : 'inline-block'}
              initial={animate && !reduce ? { opacity: 0, y: '0.5em', rotate: 2 } : false}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ delay: delay + n * 0.06, type: 'spring', stiffness: 260, damping: 22 }}
            >
              {word}
            </motion.span>
          );
        });
      })}
    </>
  );
};

/** Counts from 0 to `to` over `ms` once `run` is true. */
export const useCountUp = (to: number, run: boolean, ms = 1400) => {
  const reduce = useReducedMotion();
  const [value, setValue] = useState(reduce ? to : 0);
  useEffect(() => {
    if (!run || reduce) {
      setValue(reduce ? to : 0);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      setValue(to * (1 - Math.pow(1 - t, 4)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to, run, ms, reduce]);
  return value;
};

export const Poster = ({ title, className = '', style }: { title?: TitleRef; className?: string; style?: React.CSSProperties }) => {
  const [failed, setFailed] = useState(false);
  if (title?.poster && !failed) {
    return (
      <img
        src={title.poster}
        alt={title.name}
        crossOrigin="anonymous"
        loading="lazy"
        draggable={false}
        onError={() => setFailed(true)}
        className={`poster object-cover ${className}`}
        style={style}
      />
    );
  }
  return (
    <div className={`poster poster-fallback ${className}`} style={style} role="img" aria-label={title?.name ?? 'Untitled'}>
      <span>{title?.name ?? 'Untitled'}</span>
    </div>
  );
};

export const Avatar = ({ person, size = 40, ring }: { person: Person; size?: number; ring?: string }) => {
  const [failed, setFailed] = useState(false);
  const initials = person.name.replace(/[^a-z0-9]/gi, ' ').trim().slice(0, 2).toUpperCase() || '?';
  const style = { width: size, height: size, boxShadow: ring ? `0 0 0 3px ${ring}` : undefined };
  if (person.avatar && !failed) {
    return <img src={person.avatar} alt="" className="avatar" style={style} onError={() => setFailed(true)} draggable={false} />;
  }
  return (
    <span className="avatar avatar-fallback" style={{ ...style, fontSize: size * 0.38 }} aria-hidden>
      {initials}
    </span>
  );
};
