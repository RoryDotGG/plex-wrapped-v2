import { motion } from 'framer-motion';
import type { CSSProperties } from 'react';

// Flat background layers that give a slide depth without effects: oversized type, tape bands and poster shapes.
// All of them are decorative, sit behind the slide content (z-index -1) and use only the scene's own colours.

const EASE = [0.2, 0.8, 0.2, 1] as const;

/** Oversized type in the scene's soft colour, bleeding off an edge and drifting slowly. */
export const Ghost = ({ text, className = '', style, size = '15rem', delay = 0.1 }: { text: string; className?: string; style?: CSSProperties; size?: string; delay?: number }) => (
  <motion.div
    aria-hidden
    className={`pointer-events-none absolute -z-10 select-none whitespace-nowrap font-display font-black leading-[0.78] ${className}`}
    style={{ color: 'var(--soft)', fontSize: size, letterSpacing: '-0.05em', fontVariationSettings: '"wdth" 75', ...style }}
    initial={{ opacity: 0, x: 60 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ delay, duration: 1.4, ease: EASE }}
  >
    <div className="drift">{text}</div>
  </motion.div>
);

const SEP = '  /  ';

/**
 * A printed band that scrolls forever, wiped in from the left. `tone` picks accent (with the mark text colour) or fg.
 * Items repeat until each half of the loop is wider than the slide.
 */
export const Tape = ({ items, className = '', rotate = -4, tone = 'accent', reverse = false, speed = 28, delay = 0.4, big = false }: { items: string[]; className?: string; rotate?: number; tone?: 'accent' | 'fg' | 'soft'; reverse?: boolean; speed?: number; delay?: number; big?: boolean }) => {
  const clean = items.filter(Boolean);
  if (!clean.length) return null;
  const run = Array.from({ length: Math.max(2, Math.ceil(10 / clean.length)) }, () => clean).flat();
  const colours = { accent: ['var(--accent)', 'var(--mark-fg)'], fg: ['var(--fg)', 'var(--bg)'], soft: ['var(--soft)', 'var(--fg)'] }[tone];
  return (
    <div aria-hidden className={`pointer-events-none absolute -left-[15%] w-[130%] ${className}`} style={{ transform: `rotate(${rotate}deg)` }}>
      <motion.div
        className="overflow-hidden"
        style={{ background: colours[0], color: colours[1] }}
        initial={{ clipPath: 'inset(0 100% 0 0)' }}
        animate={{ clipPath: 'inset(0 0% 0 0)' }}
        transition={{ delay, duration: 0.9, ease: EASE }}
      >
        <div className={`tape-track flex w-max ${big ? 'py-2 font-display text-3xl font-black tracking-[-0.01em]' : 'py-2 font-mono text-[13px] font-bold uppercase tracking-[0.2em]'}`} style={{ animationDuration: `${speed}s`, animationDirection: reverse ? 'reverse' : 'normal' }}>
          {[0, 1].map((half) => (
            <span key={half} className="shrink-0 whitespace-nowrap">
              {run.map((item, i) => (
                <span key={i}>
                  {item}
                  {SEP}
                </span>
              ))}
            </span>
          ))}
        </div>
      </motion.div>
    </div>
  );
};

export type MotifKind = 'rings' | 'orb' | 'stripes' | 'burst' | 'dots' | 'arch';

const burstPath = (points: number, outer: number, inner: number) =>
  Array.from({ length: points * 2 }, (_, i) => {
    const r = i % 2 ? inner : outer;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    return `${i ? 'L' : 'M'}${(50 + Math.cos(a) * r).toFixed(2)} ${(50 + Math.sin(a) * r).toFixed(2)}`;
  }).join(' ') + 'Z';

/** One big flat shape per slide, in the scene's soft colour, cut off by the slide edge like a poster. */
export const Motif = ({ kind, className = '', style }: { kind: MotifKind; className?: string; style?: CSSProperties }) => {
  const base = `pointer-events-none absolute -z-10 ${className}`;
  const soft = 'var(--soft)';
  switch (kind) {
    case 'rings':
      return (
        <svg aria-hidden viewBox="0 0 100 100" className={base} style={{ width: '150%', right: '-75%', top: '18%', ...style }}>
          {[46, 38, 30, 22, 14].map((r, i) => (
            <motion.circle key={r} cx="50" cy="50" r={r} fill="none" stroke={soft} strokeWidth="3.2" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} style={{ transformOrigin: '50px 50px' }} transition={{ delay: 0.15 + i * 0.08, duration: 1.1, ease: EASE }} />
          ))}
        </svg>
      );
    case 'orb':
      return (
        <motion.div aria-hidden className={`${base} rounded-full`} style={{ width: '130%', aspectRatio: '1', right: '-70%', bottom: '-30%', background: soft, ...style }} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1.3, ease: EASE }} />
      );
    case 'stripes':
      return (
        <div aria-hidden className={`${base} inset-x-[-20%] h-[42%]`} style={{ bottom: '-6%', transform: 'rotate(-12deg)', ...style }}>
          {[0, 1, 2, 3, 4].map((i) => (
            <motion.div key={i} className="mb-[4%] h-[14%]" style={{ background: soft }} initial={{ x: '-100%' }} animate={{ x: 0 }} transition={{ delay: 0.1 + i * 0.07, duration: 0.9, ease: EASE }} />
          ))}
        </div>
      );
    case 'burst':
      return (
        <motion.svg aria-hidden viewBox="0 0 100 100" className={base} style={{ width: '120%', left: '-10%', top: '12%', ...style }} initial={{ scale: 0.3, rotate: -40, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ duration: 1.4, ease: EASE }}>
          <g className="spin-slow" style={{ transformOrigin: '50px 50px' }}>
            <path d={burstPath(18, 48, 38)} fill={soft} />
          </g>
        </motion.svg>
      );
    case 'dots':
      return (
        <svg aria-hidden viewBox="0 0 100 100" className={base} style={{ width: '110%', right: '-20%', bottom: '-12%', ...style }}>
          {Array.from({ length: 11 * 11 }, (_, i) => {
            const x = (i % 11) * 10;
            const y = Math.floor(i / 11) * 10;
            const r = Math.max(0, 4.6 * ((x + y) / 200) ** 1.2);
            return r > 0.3 ? <motion.circle key={i} cx={x} cy={y} r={r} fill={soft} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 + (x + y) / 400 }} /> : null;
          })}
        </svg>
      );
    case 'arch':
      return (
        <svg aria-hidden viewBox="0 0 100 50" className={base} style={{ width: '140%', left: '-20%', bottom: '-2%', ...style }}>
          {[48, 38, 28, 18].map((r, i) => (
            <motion.path key={r} d={`M ${50 - r} 50 A ${r} ${r} 0 0 1 ${50 + r} 50`} fill="none" stroke={soft} strokeWidth="6" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.1 + i * 0.1, duration: 1.2, ease: EASE }} />
          ))}
        </svg>
      );
  }
};
