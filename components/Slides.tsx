import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { Avatar, MONTHS, Marked, Poster, SCENES, type Scene, hours, int, personOf, plural, titleOf } from '../lib';
import type { Insight, WrappedV2 } from '../types';
import { InsightVisual, KICKERS } from './InsightVisual';
import type { SlideDef } from './Story';
import { SharePanel } from './SharePanel';
import { YearRing } from './YearRing';

const Kicker = ({ children }: { children: ReactNode }) => (
  <motion.div className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] opacity-75" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 0.75, y: 0 }}>
    {children}
  </motion.div>
);

const Headline = ({ text, delay = 0.1, size = 'text-[2.6rem]' }: { text: string; delay?: number; size?: string }) => (
  <h2 className={`mt-2 font-display ${size} font-extrabold leading-[0.98] tracking-[-0.02em] [overflow-wrap:anywhere]`} style={{ fontVariationSettings: '"wdth" 85' }}>
    <Marked text={text} delay={delay} />
  </h2>
);

const Detail = ({ children, delay = 0.9 }: { children: ReactNode; delay?: number }) => (
  <motion.p className="mt-4 max-w-[34ch] text-[15px] leading-snug opacity-85" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 0.85, y: 0 }} transition={{ delay }}>
    {children}
  </motion.p>
);

/** Digits roll into place like a mechanical counter. */
const Odometer = ({ value, className = '' }: { value: string; className?: string }) => (
  <span className={`inline-flex tabular-nums ${className}`} aria-label={value}>
    {value.split('').map((ch, i) =>
      /\d/.test(ch) ? (
        <span key={i} className="relative inline-block h-[1em] overflow-hidden leading-none" aria-hidden>
          <motion.span className="flex flex-col" initial={{ y: 0 }} animate={{ y: `-${(20 + Number(ch)) / 0.3}%` }} transition={{ delay: 0.3 + i * 0.09, duration: 1.8 + i * 0.15, ease: [0.15, 0.85, 0.25, 1] }}>
            {Array.from({ length: 30 }, (_, d) => (
              <span key={d} className="block h-[1em]">
                {d % 10}
              </span>
            ))}
          </motion.span>
        </span>
      ) : (
        <span key={i} className="leading-none" aria-hidden>
          {ch}
        </span>
      ),
    )}
  </span>
);

const shortDate = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });

/** Minutes for the typical (median) person on the server who watched anything. */
const typicalMinutes = (data: WrappedV2) => {
  const m = data.server.leaderboard.map((r) => r.minutes).filter((x) => x > 0).sort((a, b) => a - b);
  if (!m.length) return 0;
  const mid = Math.floor(m.length / 2);
  return m.length % 2 ? m[mid] : (m[mid - 1] + m[mid]) / 2;
};

const versusTypical = (data: WrappedV2) => {
  const typical = typicalMinutes(data);
  if (data.server.people < 3 || !typical) return undefined;
  const ratio = data.totals.minutes / typical;
  if (ratio >= 1.2) return `${ratio >= 10 ? Math.round(ratio) : ratio.toFixed(1)}x the server's typical viewer.`;
  if (ratio <= 0.8) return `The server's typical viewer managed ${hours(typical)} hours.`;
  return `Right in line with the server's typical viewer.`;
};

const repeatTo = <T,>(list: T[], n: number) => (list.length ? Array.from({ length: n }, (_, i) => list[i % list.length]) : []);

const Intro = ({ data, scene }: { data: WrappedV2; scene: Scene }) => {
  const posters = repeatTo(data.wall, 48);
  const columns = [0, 1, 2, 3, 4, 5].map((c) => posters.filter((_, i) => i % 6 === c));
  return (
    <>
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div className="absolute left-1/2 top-1/2 flex gap-3" style={{ width: '170%', transform: 'translate(-50%, -50%) perspective(1100px) rotateX(28deg) rotateZ(-14deg)' }}>
          {columns.map((col, c) => (
            <div key={c} className={`wall-col flex flex-1 flex-col gap-3 ${c % 2 ? 'wall-up' : 'wall-down'}`} style={{ animationDuration: `${38 + c * 5}s` }}>
              {[...col, ...col].map((k, i) => (
                <Poster key={i} title={titleOf(data, k)} className="aspect-[2/3] w-full rounded-lg" />
              ))}
            </div>
          ))}
        </div>
        <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, ${scene.bg}55 0%, ${scene.bg}cc 55%, ${scene.bg} 82%)` }} />
      </div>
      <div className="relative mt-auto">
        <motion.div className="flex items-center gap-3" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <Avatar person={data.user} size={44} ring={scene.accent} />
          <span className="font-mono text-xs uppercase tracking-[0.18em]">{data.user.name}</span>
        </motion.div>
        <h1 className="mt-4 font-display text-[4.4rem] font-black leading-[0.86] tracking-[-0.035em]" style={{ fontVariationSettings: '"wdth" 78' }}>
          <Marked text={`Your *${data.year}* on Plex`} delay={0.45} />
        </h1>
        <motion.p className="mt-4 text-[15px] opacity-80" initial={{ opacity: 0 }} animate={{ opacity: 0.8 }} transition={{ delay: 1.1 }}>
          {int(data.totals.plays)} plays, {plural(data.totals.titles, 'title')}, and a few things you might not have noticed.
        </motion.p>
        <motion.div className="mt-7 inline-flex items-center gap-3 rounded-full py-3 pl-3 pr-6 font-display text-lg font-bold" style={{ background: scene.accent, color: scene.bg }} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.4, type: 'spring' }}>
          <span className="flex h-9 w-9 items-center justify-center rounded-full" style={{ background: scene.bg, color: scene.accent }}>
            <svg width="14" height="16" viewBox="0 0 14 16" aria-hidden>
              <path d="M0 0 L14 8 L0 16 Z" fill="currentColor" />
            </svg>
          </span>
          Tap to play
        </motion.div>
      </div>
    </>
  );
};

const Total = ({ data }: { data: WrappedV2 }) => {
  const h = hours(data.totals.minutes);
  const facts = [
    { v: int(data.totals.plays), l: 'plays' },
    { v: int(data.totals.titles), l: 'titles' },
    { v: int(data.totals.activeDays), l: 'days with something on' },
  ];
  return (
    <div className="my-auto">
      <Kicker>This year you watched</Kicker>
      <div className="mt-3 font-display font-black leading-[0.8] tracking-[-0.05em]" style={{ fontSize: h.length > 4 ? '6.5rem' : '8.5rem', fontVariationSettings: '"wdth" 75' }}>
        <Odometer value={h} />
      </div>
      <div className="font-display text-4xl font-extrabold">hours</div>
      {(data.equivalent || versusTypical(data)) && (
        <Detail delay={2}>
          {data.equivalent && (
            <>
              That's <span className="mark">{data.equivalent.count} {data.equivalent.unit}</span> back to back.{' '}
            </>
          )}
          {versusTypical(data)}
        </Detail>
      )}
      <div className="mt-8 grid grid-cols-3 gap-3">
        {facts.map((f, i) => (
          <motion.div key={f.l} className="rounded-2xl p-3" style={{ background: 'var(--soft)' }} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 2.3 + i * 0.12, type: 'spring' }}>
            <div className="font-display text-3xl font-black">{f.v}</div>
            <div className="text-[11px] leading-tight opacity-75">{f.l}</div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

const Leaderboard = ({ data, scene }: { data: WrappedV2; scene: Scene }) => {
  const { leaderboard, yourRank, people, yourShare } = data.server;
  const rows = leaderboard.slice(0, 7).map((r, i) => ({ ...r, rank: i + 1 }));
  if (yourRank > 7) rows[6] = { id: data.user.id, minutes: data.totals.minutes, rank: yourRank };
  const max = leaderboard[0]?.minutes || 1;
  const headline = yourRank === 1 ? 'You were the *biggest watcher* on the server' : `You came *#${yourRank}* out of ${people}`;
  // The race: how far ahead of the next person, or how far behind the one above.
  const rival = leaderboard[yourRank === 1 ? 1 : yourRank - 2];
  const gap = rival ? Math.abs(data.totals.minutes - rival.minutes) : 0;
  const rivalName = rival ? personOf(data, rival.id).name : '';
  const race = !rival || yourRank < 1 ? '' : yourRank === 1 ? ` ${hours(gap)} hours clear of ${rivalName}.` : ` ${hours(gap)} hours behind ${rivalName}.`;
  return (
    <>
      <Kicker>The leaderboard</Kicker>
      <Headline text={headline} />
      <Detail delay={0.7}>
        {yourShare >= 1 ? `${Math.round(yourShare)}%` : 'Under 1%'} of everything watched on the server this year was you.{race}
      </Detail>
      <ol className="mt-auto space-y-2">
        {rows.map((r, i) => {
          const you = r.id === data.user.id;
          const person = you ? data.user : personOf(data, r.id);
          return (
            <motion.li key={r.id} className="flex items-center gap-2.5" initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.9 + i * 0.09 }}>
              <span className="w-6 text-right font-mono text-xs opacity-70">{r.rank}</span>
              <Avatar person={person} size={30} ring={you ? scene.accent : undefined} />
              <div className="relative h-9 flex-1">
                <motion.div className="absolute inset-y-0 left-0 rounded-lg" style={{ background: you ? scene.accent : `${scene.fg}26` }} initial={{ width: 0 }} animate={{ width: `${Math.max(4, (r.minutes / max) * 100)}%` }} transition={{ delay: 1 + i * 0.09, duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }} />
                <span className="absolute inset-y-0 left-2.5 flex items-center truncate text-sm font-semibold" style={{ color: you ? scene.bg : scene.fg }}>
                  {you ? 'You' : person.name}
                </span>
                <span className="absolute inset-y-0 right-2 flex items-center font-mono text-[11px] opacity-80">{hours(r.minutes)}h</span>
              </div>
            </motion.li>
          );
        })}
      </ol>
    </>
  );
};

const Ring = ({ data, scene, active }: { data: WrappedV2; scene: Scene; active: boolean }) => {
  const months = new Array(12).fill(0);
  data.ring.minutes.forEach((m, d) => (months[new Date(Date.UTC(data.year, 0, 1 + d)).getUTCMonth()] += m));
  const busiest = months.indexOf(Math.max(...months));
  // ring.topKeys holds each day's most-watched title; weight it by that day's minutes for the month's headliner.
  const byKey = new Map<string, number>();
  data.ring.minutes.forEach((m, d) => {
    const k = data.ring.topKeys[d];
    if (k && new Date(Date.UTC(data.year, 0, 1 + d)).getUTCMonth() === busiest) byKey.set(k, (byKey.get(k) ?? 0) + m);
  });
  const headliner = titleOf(data, [...byKey.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]);
  const lastMonth = Number(data.through.slice(5, 7)) - 1;
  const counted = months.map((m, i) => ({ m, i })).filter((x) => x.i <= lastMonth);
  const quiet = counted.reduce((a, b) => (b.m < a.m ? b : a), counted[0]);
  return (
    <>
      <Kicker>Your year, day by day</Kicker>
      <Headline text={`*${MONTHS[busiest]}* was your month`} />
      <Detail delay={0.6}>
        {hours(months[busiest])} hours{headliner ? `, mostly ${headliner.name}` : ''}.{' '}
        {quiet && quiet.i !== busiest ? (quiet.m ? `${MONTHS[quiet.i]} was the quietest, at ${hours(quiet.m)}.` : `You took ${MONTHS[quiet.i]} off entirely.`) : ''} Every spoke is a day.
      </Detail>
      <div className="my-auto pt-4" data-interactive>
        <YearRing data={data} scene={scene} active={active} />
      </div>
      <div className="text-center font-mono text-[11px] uppercase tracking-[0.16em] opacity-60">Drag around the ring</div>
    </>
  );
};

const topLine = (data: WrappedV2) => {
  const [top, next] = data.top;
  const title = titleOf(data, top.key);
  const unit = title?.kind === 'show' ? plural(top.episodes, 'episode') : plural(top.plays, 'play');
  const start = top.first ? `, starting ${shortDate(top.first)}` : '';
  const others = (top.viewers ?? 0) - 1;
  const crowd =
    top.viewers === undefined
      ? ''
      : others === 0
        ? ' Nobody else on the server watched it.'
        : top.rank === 1
          ? ` ${plural(others, 'other person', 'other people')} watched it too. None of them watched more.`
          : ` ${plural(others, 'other person', 'other people')} watched it, and ${top.rank === 2 ? 'one' : top.rank - 1} watched more.`;
  const close = next && next.minutes >= top.minutes * 0.8 ? ` ${titleOf(data, next.key)?.name} ran it close.` : '';
  return `${hours(top.minutes)} hours across ${unit}${start}.${crowd}${close}`;
};

const TopTitle = ({ data }: { data: WrappedV2 }) => {
  const top = data.top[0];
  const title = titleOf(data, top?.key);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-1, 1], [12, -12]), { stiffness: 120, damping: 14 });
  const ry = useSpring(useTransform(mx, [-1, 1], [-16, 16]), { stiffness: 120, damping: 14 });
  if (!top || !title) return null;
  return (
    <div
      className="flex h-full flex-col"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        mx.set(((e.clientX - r.left) / r.width) * 2 - 1);
        my.set(((e.clientY - r.top) / r.height) * 2 - 1);
      }}
      onPointerLeave={() => (mx.set(0), my.set(0))}
    >
      {title.poster && <img src={title.poster} alt="" className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-45 blur-2xl" aria-hidden />}
      <div className="relative">
        <Kicker>Number one</Kicker>
      </div>
      <div className="relative my-auto flex justify-center" style={{ perspective: 900 }}>
        <motion.div style={{ rotateX: rx, rotateY: ry }} initial={{ scale: 0.4, rotate: -20, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 90, damping: 12, delay: 0.2 }}>
          <Poster title={title} className="h-[44vh] max-h-[380px] w-auto rounded-2xl shadow-[0_30px_80px_-10px_rgba(0,0,0,0.6)]" style={{ aspectRatio: '2 / 3' }} />
        </motion.div>
      </div>
      <div className="relative">
        <Headline text={`*${title.name}*`} delay={0.6} size={title.name.length > 22 ? 'text-[2.1rem]' : 'text-[2.7rem]'} />
        <Detail delay={1}>{topLine(data)}</Detail>
      </div>
    </div>
  );
};

const TopFive = ({ data, scene }: { data: WrappedV2; scene: Scene }) => (
  <>
    <Kicker>Your top five</Kicker>
    <ol className="mt-4 space-y-3">
      {data.top.map((t, i) => {
        const title = titleOf(data, t.key);
        return (
          <motion.li key={t.key} className="flex items-center gap-3.5" initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + (data.top.length - 1 - i) * 0.35, type: 'spring', stiffness: 140, damping: 16 }}>
            <span className="w-9 font-display text-5xl font-black leading-none" style={{ color: i === 0 ? scene.accent : undefined }}>
              {i + 1}
            </span>
            <Poster title={title} className="h-[76px] w-[51px] shrink-0 rounded-md shadow-lg" />
            <div className="min-w-0">
              <div className="line-clamp-2 font-display text-xl font-extrabold leading-tight">{title?.name}</div>
              <div className="flex flex-wrap items-center gap-x-2 font-mono text-xs">
                <span className="opacity-70">
                  {hours(t.minutes)}h · {title?.kind === 'show' ? plural(t.episodes, 'episode') : plural(t.plays, 'play')}
                </span>
                {t.viewers > 1 && t.rank === 1 && <span className="rounded-full px-1.5 font-bold" style={{ background: scene.accent, color: scene.bg }}>server #1</span>}
              </div>
            </div>
          </motion.li>
        );
      })}
    </ol>
    {data.topGenres.length > 0 && (
      <div className="mt-auto">
        <div className="mb-2 font-mono text-[11px] uppercase tracking-[0.16em] opacity-70">Mostly</div>
        <div className="flex flex-wrap gap-2">
          {data.topGenres.slice(0, 5).map((g, i) => (
            <motion.span key={g.name} className="rounded-full px-3.5 py-1.5 font-display font-bold" style={{ background: i === 0 ? scene.accent : 'var(--soft)', color: i === 0 ? scene.bg : undefined, fontSize: `${1.25 - i * 0.1}rem` }} initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 2.2 + i * 0.1, type: 'spring' }}>
              {g.name}
            </motion.span>
          ))}
        </div>
      </div>
    )}
  </>
);

const InsightSlide = ({ insight, data, scene, active }: { insight: Insight; data: WrappedV2; scene: Scene; active: boolean }) => (
  <>
    <Kicker>{KICKERS[insight.kind]}</Kicker>
    <Headline text={insight.headline} size={insight.headline.length > 48 ? 'text-[2.1rem]' : 'text-[2.6rem]'} />
    <div className="my-auto py-5">
      <InsightVisual insight={insight} data={data} scene={scene} active={active} />
    </div>
    <motion.p className="text-[15px] leading-snug opacity-85" initial={{ opacity: 0 }} animate={{ opacity: 0.85 }} transition={{ delay: 1.2 }}>
      {insight.detail}
    </motion.p>
  </>
);

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#%&*';
/** Letters shuffle, then lock in from left to right. */
const useScramble = (text: string, ms = 1400) => {
  const [out, setOut] = useState(text.replace(/\S/g, ' '));
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setOut(text);
    let frame = 0;
    const start = performance.now() + 500;
    const tick = (now: number) => {
      const t = Math.max(0, (now - start) / ms);
      const locked = Math.floor(t * text.length);
      setOut(
        text
          .split('')
          .map((c, i) => (i < locked || c === ' ' ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]))
          .join(''),
      );
      if (locked < text.length) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [text, ms]);
  return out;
};

const Burst = ({ scene }: { scene: Scene }) => {
  const bits = useMemo(() => Array.from({ length: 26 }, (_, i) => ({ a: (i / 26) * Math.PI * 2 + Math.random() * 0.3, d: 120 + Math.random() * 140, s: 6 + Math.random() * 10, r: Math.random() * 360 })), []);
  return (
    <div className="pointer-events-none absolute left-1/2 top-[42%]" aria-hidden>
      {bits.map((b, i) => (
        <motion.span key={i} className="absolute block" style={{ width: b.s, height: b.s * 0.5, background: i % 3 ? scene.accent : scene.fg, borderRadius: 2 }} initial={{ x: 0, y: 0, opacity: 0, rotate: 0 }} animate={{ x: Math.cos(b.a) * b.d, y: Math.sin(b.a) * b.d, opacity: [0, 1, 0], rotate: b.r }} transition={{ delay: 1.9, duration: 1.3, ease: 'easeOut' }} />
      ))}
    </div>
  );
};

const PersonaSlide = ({ data, scene }: { data: WrappedV2; scene: Scene }) => {
  const name = useScramble(data.persona.name.toUpperCase());
  return (
    <>
      <Kicker>Put it all together and you are</Kicker>
      <div className="relative my-auto">
        <Burst scene={scene} />
        <h2 className="font-display text-[3.6rem] font-black leading-[0.88] tracking-[-0.03em]" style={{ fontVariationSettings: '"wdth" 75' }} aria-label={data.persona.name}>
          {name}
        </h2>
        <Detail delay={2.1}>{data.persona.line}</Detail>
      </div>
      <div className="grid grid-cols-3 gap-2.5">
        {data.persona.traits.map((t, i) => (
          <motion.div key={t.label} className="rounded-2xl p-3" style={{ background: 'var(--soft)' }} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 2.4 + i * 0.12, type: 'spring' }}>
            <div className="font-display text-xl font-black leading-tight">{t.value}</div>
            <div className="text-[11px] leading-tight opacity-75">{t.label}</div>
          </motion.div>
        ))}
      </div>
    </>
  );
};

const ordinal = (n: number) => ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'][n - 1] ?? `#${n}`;
const serverTopLine = (data: WrappedV2) => {
  const you = data.server.topTitleYou;
  const viewers = data.server.topTitleViewers;
  if (!you) return `The most-shared title of the year, and you're one of ${data.server.people - viewers} who skipped it.`;
  const order = you.order === 1 ? 'You got there first' : `You were ${ordinal(you.order)} to press play`;
  const rank = you.rank === 1 ? 'and nobody watched more' : `and ${you.rank === viewers ? 'watched the least of anyone' : `${ordinal(you.rank)} for hours`}`;
  return `${order}, ${rank}: ${hours(you.minutes)} hours.`;
};

const ServerTop = ({ data }: { data: WrappedV2 }) => {
  const title = titleOf(data, data.server.topTitleKey);
  if (!title) return null;
  const { topTitleViewers: viewers, people } = data.server;
  return (
    <>
      <Kicker>Meanwhile, on the server</Kicker>
      <Headline text={`*${viewers} of ${people}* people watched ${title.name}`} size="text-[2.3rem]" />
      <div className="relative my-auto flex justify-center">
        {[-1, 1, 0].map((side, i) => (
          <motion.div key={side} className="absolute" style={{ zIndex: side === 0 ? 2 : 1 }} initial={{ y: 60, opacity: 0, rotate: 0, x: 0 }} animate={{ y: 0, opacity: side === 0 ? 1 : 0.5, rotate: side * 10, x: side * 70 }} transition={{ delay: 0.4 + i * 0.12, type: 'spring', stiffness: 110, damping: 14 }}>
            <Poster title={title} className="h-56 w-[150px] rounded-xl shadow-2xl" />
          </motion.div>
        ))}
        <div className="h-56" />
      </div>
      <div className="flex flex-wrap justify-center gap-1.5">
        {Array.from({ length: people }, (_, i) => (
          <motion.span key={i} className="h-4 w-4 rounded-full" style={{ background: i < viewers ? 'var(--accent)' : 'color-mix(in srgb, var(--fg) 18%, transparent)' }} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.2 + i * 0.05, type: 'spring' }} />
        ))}
      </div>
      <p className="mt-3 text-center text-[15px] opacity-80">{serverTopLine(data)}</p>
    </>
  );
};

const INSIGHT_SCENES: Scene[] = [SCENES.cobalt, SCENES.mint, SCENES.tomato, SCENES.plum, SCENES.lemon, SCENES.forest, SCENES.blush, SCENES.sky];

export const buildSlides = (data: WrappedV2, onReplay: () => void): SlideDef[] => {
  const slides: SlideDef[] = [{ id: 'intro', scene: SCENES.ink, duration: 0, render: () => <Intro data={data} scene={SCENES.ink} /> }];
  if (!data.totals.minutes) {
    slides.push({ id: 'share', scene: SCENES.ink, duration: 0, render: () => <SharePanel data={data} scene={SCENES.ink} onReplay={onReplay} /> });
    return slides;
  }
  slides.push({ id: 'total', scene: SCENES.amber, duration: 7500, render: () => <Total data={data} /> });
  if (data.server.people > 1) slides.push({ id: 'leaderboard', scene: SCENES.ink, duration: 8000, render: () => <Leaderboard data={data} scene={SCENES.ink} /> });
  slides.push({ id: 'ring', scene: SCENES.plum, duration: 14000, render: (a) => <Ring data={data} scene={SCENES.plum} active={a} /> });
  if (data.top[0]) slides.push({ id: 'top', scene: SCENES.ink, duration: 7000, render: () => <TopTitle data={data} /> });
  if (data.top.length > 1) slides.push({ id: 'top5', scene: SCENES.tomato, duration: 8500, render: () => <TopFive data={data} scene={SCENES.tomato} /> });
  data.insights.forEach((insight, i) => {
    const scene = INSIGHT_SCENES[i % INSIGHT_SCENES.length];
    slides.push({ id: `insight-${insight.kind}`, scene, duration: 9000, render: (a) => <InsightSlide insight={insight} data={data} scene={scene} active={a} /> });
  });
  slides.push({ id: 'persona', scene: SCENES.ink, duration: 9000, render: () => <PersonaSlide data={data} scene={SCENES.ink} /> });
  if (data.server.topTitleKey) slides.push({ id: 'server-top', scene: SCENES.sky, duration: 6500, render: () => <ServerTop data={data} /> });
  slides.push({ id: 'share', scene: SCENES.amber, duration: 0, render: () => <SharePanel data={data} scene={SCENES.amber} onReplay={onReplay} /> });
  return slides;
};
