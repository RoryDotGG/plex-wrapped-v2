import { motion } from 'framer-motion';
import { Avatar, Poster, type Scene, hours, int, personOf, titleOf } from '../lib';
import type { Insight, WrappedV2 } from '../types';

type Props<K extends Insight['kind']> = { insight: Extract<Insight, { kind: K }>; data: WrappedV2; scene: Scene; active: boolean };

const pop = (i: number, base = 0.25) => ({
  initial: { opacity: 0, scale: 0.6, y: 20 },
  animate: { opacity: 1, scale: 1, y: 0 },
  transition: { delay: base + i * 0.08, type: 'spring' as const, stiffness: 240, damping: 18 },
});

const FactCard = ({ title, label, value, scene, delay = 0.9 }: { title?: ReturnType<typeof titleOf>; label: string; value: string; scene: Scene; delay?: number }) => (
  <motion.div className="mt-5 flex items-center gap-3 rounded-2xl p-3" style={{ background: scene.soft }} {...pop(0, delay)}>
    <Poster title={title} className="h-14 w-10 shrink-0 rounded" />
    <div className="min-w-0">
      <div className="font-mono text-[10px] uppercase tracking-wider opacity-70">{label}</div>
      <div className="truncate font-display text-xl font-extrabold leading-tight">{value}</div>
    </div>
  </motion.div>
);

const HOUR_TICKS = [0, 6, 12, 18];
const PrimeTime = ({ insight, data, scene }: Props<'primeTime'>) => {
  const max = Math.max(1, ...insight.grid.flat());
  return (
    <div className="w-full">
      <div className="grid gap-[3px]" style={{ gridTemplateColumns: 'auto repeat(24, 1fr)' }}>
        {insight.grid.map((row, d) => [
          <span key={`d${d}`} className="pr-1.5 font-mono text-[10px] leading-none opacity-70 self-center">
            {'MTWTFSS'[d]}
          </span>,
          ...row.map((m, h) => {
            const peak = d === insight.peakDay && h === insight.peakHour;
            return (
              <motion.span
                key={`${d}-${h}`}
                className="aspect-[0.62] rounded-[3px]"
                style={{ background: peak ? scene.fg : scene.accent }}
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: m ? 0.18 + 0.82 * (m / max) : 0.07, scale: peak ? [1, 1.6, 1.25] : 1 }}
                transition={{ delay: 0.2 + h * 0.035 + d * 0.01, duration: peak ? 0.9 : 0.35 }}
              />
            );
          }),
        ])}
      </div>
      <div className="mt-1.5 grid font-mono text-[10px] opacity-60" style={{ gridTemplateColumns: 'auto repeat(4, 1fr)' }}>
        <span className="pr-1.5 opacity-0">M</span>
        {HOUR_TICKS.map((h) => (
          <span key={h}>{h === 0 ? '12am' : h === 12 ? '12pm' : h < 12 ? `${h}am` : `${h - 12}pm`}</span>
        ))}
      </div>
      {insight.latest && (
        <FactCard title={titleOf(data, insight.latest.key)} label={`Latest start · ${insight.latest.time}, ${new Date(`${insight.latest.date}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })}`} value={titleOf(data, insight.latest.key)?.name ?? ''} scene={scene} delay={1.2} />
      )}
    </div>
  );
};

const DAY_MS = 86_400_000;
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The streak as a wall calendar: whole weeks around it, every streak day stamped in order. Long streaks fall back to the year strip. */
const Streak = ({ insight, data, scene }: Props<'streak'>) => {
  const yearStart = Date.UTC(data.year, 0, 1);
  const start = Math.round((Date.parse(insight.start) - yearStart) / DAY_MS);
  const end = start + insight.days - 1;
  const dow = (d: number) => (new Date(yearStart + d * DAY_MS).getUTCDay() + 6) % 7;
  const from = start - dow(start) - 7;
  const to = end + (6 - dow(end)) + 7;
  if ((to - from + 1) / 7 > 7) return <StreakStrip insight={insight} data={data} scene={scene} active />;
  const days = Array.from({ length: to - from + 1 }, (_, k) => from + k);
  return (
    <div className="w-full">
      <div className="mb-1.5 grid grid-cols-7 gap-1.5 text-center font-mono text-[10px] opacity-60">
        {'MTWTFSS'.split('').map((d, i) => (
          <span key={i}>{d}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {days.map((d) => {
          const date = new Date(yearStart + d * DAY_MS);
          const inYear = d >= 0 && d < data.ring.minutes.length;
          const on = d >= start && d <= end;
          const watched = inYear && data.ring.minutes[d] > 0;
          const dom = date.getUTCDate();
          return (
            <motion.span
              key={d}
              className="flex aspect-[1.1] flex-col items-center justify-center rounded-lg font-mono text-[12px] font-bold leading-none"
              style={{
                background: on ? scene.accent : watched ? `${scene.fg}24` : 'transparent',
                color: on ? 'var(--mark-fg)' : undefined,
                boxShadow: on || watched ? undefined : `inset 0 0 0 1.5px ${scene.fg}1f`,
                opacity: inYear ? 1 : 0.3,
              }}
              initial={on ? { scale: 1.8, opacity: 0, rotate: -8 } : { opacity: 0 }}
              animate={{ scale: 1, opacity: inYear ? 1 : 0.3, rotate: 0 }}
              transition={on ? { delay: 0.5 + (d - start) * Math.min(0.09, 1.6 / insight.days), type: 'spring', stiffness: 380, damping: 20 } : { delay: 0.15 + (d - from) * 0.008 }}
            >
              {dom === 1 && <span className="mb-0.5 text-[8px] uppercase opacity-80">{MONTH_SHORT[date.getUTCMonth()]}</span>}
              {dom}
            </motion.span>
          );
        })}
      </div>
      {insight.key && <FactCard title={titleOf(data, insight.key)} label="Kept going by" value={titleOf(data, insight.key)?.name ?? ''} scene={scene} delay={0.6 + insight.days * Math.min(0.09, 1.6 / insight.days)} />}
    </div>
  );
};

const StreakStrip = ({ insight, data, scene }: Props<'streak'>) => {
  const start = Math.round((Date.parse(insight.start) - Date.UTC(data.year, 0, 1)) / 86_400_000);
  const firstDow = (new Date(Date.UTC(data.year, 0, 1)).getUTCDay() + 6) % 7;
  const cells = data.ring.minutes.map((m, i) => ({ m, i, inStreak: i >= start && i < start + insight.days }));
  return (
    <div className="w-full">
      <div className="grid grid-flow-col gap-[2px]" style={{ gridTemplateRows: 'repeat(7, 1fr)' }}>
        {Array.from({ length: firstDow }, (_, i) => (
          <span key={`pad${i}`} />
        ))}
        {cells.map((c) => (
          <motion.span
            key={c.i}
            className="aspect-square rounded-[2px]"
            style={{ background: c.inStreak ? scene.accent : scene.fg }}
            initial={{ opacity: 0 }}
            animate={{ opacity: c.inStreak ? 1 : c.m ? 0.35 : 0.08 }}
            transition={{ delay: c.inStreak ? 0.6 + (c.i - start) * 0.03 : 0.1 + c.i * 0.0015 }}
          />
        ))}
      </div>
      <div className="mt-2 flex justify-between font-mono text-[10px] opacity-60">
        <span>Jan</span>
        <span>Jul</span>
        <span>Dec</span>
      </div>
      {insight.key && <FactCard title={titleOf(data, insight.key)} label="Kept going by" value={titleOf(data, insight.key)?.name ?? ''} scene={scene} delay={1.4} />}
    </div>
  );
};

/** One numbered ticket per episode, torn off in order next to the poster. */
const Binge = ({ insight, data, scene }: Props<'binge'>) => {
  const main = titleOf(data, insight.titleKey);
  const tickets = Math.min(insight.episodes, 24);
  const step = Math.min(0.12, 2 / Math.max(1, tickets));
  return (
    <div className="flex w-full items-start gap-4">
      <motion.div className="shrink-0" initial={{ rotate: -10, y: 40, opacity: 0 }} animate={{ rotate: -4, y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 120, damping: 14 }}>
        <Poster title={main} className="h-56 w-[150px] rounded-xl shadow-2xl" />
      </motion.div>
      <div className="min-w-0 flex-1 pt-1">
        <div className="font-display text-[4.2rem] font-black leading-[0.85] tracking-[-0.03em]">{tickets > 1 ? insight.episodes : `${hours(insight.minutes)}h`}</div>
        <div className="mt-1 font-mono text-[11px] uppercase tracking-[0.14em] opacity-80">{tickets > 1 ? `episodes · ${hours(insight.minutes)}h` : 'in one day'}</div>
        {tickets > 1 && (
          <div className="mt-3 grid grid-cols-5 gap-1.5">
            {Array.from({ length: tickets }, (_, i) => (
              <motion.span
                key={i}
                className="flex aspect-square items-center justify-center rounded-md font-mono text-[11px] font-bold"
                style={{ background: scene.accent, color: 'var(--mark-fg)' }}
                initial={{ opacity: 0, y: -16, rotate: -12 }}
                animate={{ opacity: 1, y: 0, rotate: 0 }}
                transition={{ delay: 0.5 + i * step, type: 'spring', stiffness: 420, damping: 22 }}
              >
                {i === 23 && insight.episodes > 24 ? `+${insight.episodes - 23}` : i + 1}
              </motion.span>
            ))}
          </div>
        )}
        {insight.otherKeys.length > 0 && (
          <div className="mt-3 flex -space-x-3">
            {insight.otherKeys.map((k, i) => (
              <motion.div key={k} {...pop(i, 0.8)}>
                <Poster title={titleOf(data, k)} className="h-14 w-10 rounded-md shadow-md" />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const Split = ({ left, right, share, scene, height = 'h-24' }: { left: string; right: string; share: number; scene: Scene; height?: string }) => (
  <div className="w-full">
    <div className={`flex ${height} w-full overflow-hidden rounded-2xl`} style={{ background: `${scene.fg}1f` }}>
      <motion.div className="h-full" style={{ background: scene.accent }} initial={{ width: 0 }} animate={{ width: `${share * 100}%` }} transition={{ delay: 0.3, duration: 1.1, ease: [0.2, 0.8, 0.2, 1] }} />
    </div>
    <div className="mt-2 flex justify-between font-mono text-xs uppercase tracking-wider opacity-80">
      <span>{left}</span>
      <span>{right}</span>
    </div>
  </div>
);

const Weekend = ({ insight, scene }: Props<'weekend'>) => {
  const days = insight.days;
  if (!days?.length) return <Split left={`Weekends ${Math.round(insight.share * 100)}%`} right="Weekdays" share={insight.share} scene={scene} />;
  const max = Math.max(1, ...days);
  const peak = days.indexOf(max);
  return (
    <div className="w-full">
      <div className="flex h-44 items-end gap-2">
        {days.map((m, d) => (
          <div key={d} className="flex h-full flex-1 flex-col justify-end">
            <motion.div
              className="w-full rounded-t-lg"
              style={{ background: d >= 5 ? scene.accent : `${scene.fg}${d === peak ? 'aa' : '40'}`, transformOrigin: 'bottom' }}
              initial={{ height: 0 }}
              animate={{ height: `${Math.max(3, (m / max) * 100)}%` }}
              transition={{ delay: 0.25 + d * 0.07, duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2 font-mono text-[11px] uppercase">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((l, d) => (
          <span key={l} className={`flex-1 text-center ${d === peak ? 'font-bold' : 'opacity-60'}`}>
            {l}
          </span>
        ))}
      </div>
    </div>
  );
};

const TimeMachine = ({ insight, data, scene }: Props<'timeMachine'>) => {
  const years = insight.years;
  const min = Math.min(...years.map((y) => y.year), insight.serverMedianYear);
  const max = data.year;
  const x = (year: number) => `${((year - min) / Math.max(1, max - min)) * 100}%`;
  const big = Math.max(...years.map((y) => y.minutes));
  return (
    <div className="relative h-40 w-full">
      <div className="absolute left-0 right-0 top-1/2 h-[2px]" style={{ background: `${scene.fg}55` }} />
      {years.map((y, i) => {
        const d = 8 + Math.sqrt(y.minutes / big) * 46;
        return (
          <motion.span
            key={y.year}
            className="absolute top-1/2 rounded-full"
            style={{ left: x(y.year), width: d, height: d, marginLeft: -d / 2, marginTop: -d / 2, background: scene.accent, mixBlendMode: 'multiply', opacity: 0.85 }}
            {...pop(i, 0.2)}
          />
        );
      })}
      {[
        { year: insight.medianYear, label: 'you', top: true },
        { year: insight.serverMedianYear, label: 'server', top: false },
      ].map((m) => (
        <motion.div key={m.label} className="absolute flex flex-col items-center font-mono text-[11px]" style={{ left: x(m.year), transform: 'translateX(-50%)', [m.top ? 'top' : 'bottom']: 0 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }}>
          {m.top && <span className="font-bold">{m.label} {m.year}</span>}
          <span className="h-6 w-[2px]" style={{ background: scene.fg }} />
          {!m.top && <span className="opacity-80">{m.label} {m.year}</span>}
        </motion.div>
      ))}
      <div className="absolute bottom-0 left-0 font-mono text-[11px] opacity-60">{min}</div>
      <div className="absolute bottom-0 right-0 font-mono text-[11px] opacity-60">{max}</div>
    </div>
  );
};

const Dial = ({ share, label, scene, size = 180 }: { share: number; label: string; scene: Scene; size?: number }) => {
  const r = size / 2 - 12;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`${scene.fg}22`} strokeWidth={14} />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={scene.accent} strokeWidth={14} strokeLinecap="round" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - share) }} transition={{ delay: 0.3, duration: 1.4, ease: [0.2, 0.8, 0.2, 1] }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display text-4xl font-black">{Math.round(share * 100)}%</span>
        <span className="max-w-[70%] font-mono text-[10px] uppercase tracking-wider opacity-70">{label}</span>
      </div>
    </div>
  );
};

const WeekOne = ({ insight, data, scene }: Props<'weekOne'>) => {
  const shows = insight.shows ?? [];
  if (!shows.length) {
    return (
      <div className="flex w-full justify-center">
        <Dial share={insight.share} label="of your episodes, within a week of airing" scene={scene} />
      </div>
    );
  }
  return (
    <div className="flex w-full flex-wrap justify-center gap-3">
      {shows.slice(0, 6).map((s, i) => (
        <motion.div key={s.key} className={`relative ${shows.length === 4 ? 'w-[22%]' : 'w-[30%]'}`} {...pop(i, 0.25)}>
          <Poster title={titleOf(data, s.key)} className="aspect-[2/3] w-full rounded-lg shadow-lg" />
          <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 font-mono text-[10px] font-bold" style={{ background: s.key === insight.fastestKey ? scene.fg : scene.accent, color: scene.bg }}>
            {s.key === insight.fastestKey ? `${Math.max(1, Math.round(insight.fastestHours ?? 0))}h after` : `${s.episodes} ep${s.episodes === 1 ? '' : 's'}`}
          </span>
        </motion.div>
      ))}
    </div>
  );
};

const GenreShift = ({ insight, scene }: Props<'genreShift'>) => (
  <div className="grid w-full grid-cols-2 gap-2.5">
    {insight.quarters.map((g, q) => (
      <motion.div key={q} className="rounded-2xl p-3.5" style={{ background: g ? scene.soft : 'transparent', border: g ? 'none' : `2px dashed ${scene.fg}33` }} {...pop(q, 0.25)}>
        <div className="font-mono text-[10px] uppercase tracking-wider opacity-70">{['Jan to Mar', 'Apr to Jun', 'Jul to Sep', 'Oct to Dec'][q]}</div>
        <div className="font-display text-2xl font-extrabold leading-tight">{g ?? 'Quiet'}</div>
      </motion.div>
    ))}
  </div>
);

const Channels = ({ insight, scene }: Props<'channels'>) => {
  const total = insight.networks.reduce((n, x) => n + x.minutes, 0) || 1;
  return (
    <div className="w-full">
      <div className="flex h-36 w-full gap-1 overflow-hidden rounded-3xl">
        {insight.networks.map((n, i) => (
          <motion.div key={n.name} className="relative h-full overflow-hidden" style={{ background: i === 0 ? scene.accent : `${scene.fg}${['', '80', '59', '40', '2b'][i] ?? '20'}` }} initial={{ width: 0 }} animate={{ width: `${(n.minutes / total) * 100}%` }} transition={{ delay: 0.25 + i * 0.12, duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }}>
            {i === 0 && (
              <motion.span className="absolute bottom-3 left-4 whitespace-nowrap font-display text-5xl font-black leading-none tracking-[-0.03em]" style={{ color: 'var(--mark-fg)' }} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }}>
                {n.name}
              </motion.span>
            )}
          </motion.div>
        ))}
      </div>
      <ul className="mt-3 space-y-1">
        {insight.networks.map((n, i) => (
          <motion.li key={n.name} className="flex justify-between font-mono text-sm" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + i * 0.08 }}>
            <span className={i === 0 ? 'font-bold' : ''}>{n.name}</span>
            <span className="opacity-70">{Math.round((n.minutes / total) * 100)}%</span>
          </motion.li>
        ))}
      </ul>
    </div>
  );
};

const Passport = ({ insight, data, scene }: Props<'passport'>) => (
  <div className="w-full">
    <div className="flex flex-wrap justify-center gap-3">
      {insight.languages.map((l, i) => (
        <motion.span
          key={l}
          className="rounded-xl border-[3px] px-4 py-2 font-mono text-lg font-bold uppercase tracking-widest"
          style={{ borderColor: i === 0 ? scene.fg : scene.accent, color: i === 0 ? scene.fg : scene.accent }}
          initial={{ opacity: 0, scale: 2.4, rotate: 0 }}
          animate={{ opacity: 1, scale: 1, rotate: [-9, 6, -4, 8, -6][i % 5] }}
          transition={{ delay: 0.3 + i * 0.25, type: 'spring', stiffness: 400, damping: 15 }}
        >
          {l}
        </motion.span>
      ))}
    </div>
    <div className="mt-6 flex justify-center gap-2.5">
      {insight.foreignKeys.slice(0, 3).map((k, i) => (
        <motion.div key={k} {...pop(i, 1)}>
          <Poster title={titleOf(data, k)} className="h-36 w-24 rounded-lg shadow-lg" />
        </motion.div>
      ))}
    </div>
  </div>
);

const Critic = ({ insight, data, scene }: Props<'critic'>) => {
  const x = (r: number) => `${Math.max(0, Math.min(1, (r - 5) / 5)) * 100}%`;
  return (
    <div className="w-full">
      <div className="relative mx-2 h-20">
        <div className="absolute left-0 right-0 top-1/2 h-2 -translate-y-1/2 rounded-full" style={{ background: `${scene.fg}22` }} />
        {[
          { v: insight.serverAvg, label: 'Server', you: false },
          { v: insight.avg, label: 'You', you: true },
        ].map((m, i) => (
          <motion.div key={m.label} className="absolute top-0 flex -translate-x-1/2 flex-col items-center" initial={{ left: '0%', opacity: 0 }} animate={{ left: x(m.v), opacity: 1 }} transition={{ delay: 0.3 + i * 0.3, duration: 1, ease: [0.2, 0.8, 0.2, 1] }}>
            <span className="font-mono text-xs font-bold">{m.label} {m.v.toFixed(1)}</span>
            <span className="mt-1 h-8 w-8 rounded-full border-4" style={{ background: m.you ? scene.accent : scene.bg, borderColor: scene.fg }} />
          </motion.div>
        ))}
      </div>
      <div className="flex justify-between font-mono text-[10px] opacity-60">
        <span>5</span>
        <span>10</span>
      </div>
      <div className="mt-4 flex justify-between gap-3">
        {[
          { k: insight.worstKey, r: insight.worst, l: 'lowest' },
          { k: insight.bestKey, r: insight.best, l: 'highest' },
        ].map((t, i) => (
          <motion.div key={t.l} className="flex items-center gap-2" {...pop(i, 1)}>
            <Poster title={titleOf(data, t.k)} className="h-16 w-11 rounded-md" />
            <span className="font-mono text-xs">
              {t.l}
              <br />
              <b className="text-base">{t.r.toFixed(1)}</b>
            </span>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

const Rewatch = ({ insight, data }: Props<'rewatch'>) => {
  const copies = Math.min(insight.times, 7);
  const title = titleOf(data, insight.key);
  return (
    <div className="relative flex h-56 w-full items-end justify-center">
      {Array.from({ length: copies }, (_, i) => {
        const spread = (i - (copies - 1) / 2) * 11;
        return (
          <motion.div key={i} className="absolute bottom-0 origin-bottom" initial={{ rotate: 0, opacity: 0 }} animate={{ rotate: spread, opacity: 1 }} transition={{ delay: 0.2 + i * 0.09, type: 'spring', stiffness: 160, damping: 14 }}>
            <Poster title={title} className="h-48 w-32 rounded-xl shadow-xl" />
          </motion.div>
        );
      })}
      <motion.span className="absolute -top-2 right-2 font-display text-7xl font-black" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.9, type: 'spring' }}>
        ×{insight.times}
      </motion.span>
    </div>
  );
};

const Finisher = ({ insight, data, scene }: Props<'finisher'>) => {
  const quits = insight.quits ?? [];
  if (insight.share < insight.serverShare && quits.length) {
    return (
      <ul className="w-full space-y-3">
        {quits.slice(0, 4).map((q, i) => (
          <motion.li key={q.key} className="flex items-center gap-3" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 + i * 0.12 }}>
            <Poster title={titleOf(data, q.key)} className="h-[60px] w-10 shrink-0 rounded-md" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold">{titleOf(data, q.key)?.name}</div>
              <div className="relative mt-1.5 h-2.5 rounded-full" style={{ background: `${scene.fg}22` }}>
                <motion.div className="absolute inset-y-0 left-0 rounded-full" style={{ background: scene.accent }} initial={{ width: 0 }} animate={{ width: `${Math.max(2, q.percent)}%` }} transition={{ delay: 0.5 + i * 0.12, duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }} />
              </div>
            </div>
            <span className="w-14 text-right font-mono text-xs opacity-80">stopped {q.percent}%</span>
          </motion.li>
        ))}
      </ul>
    );
  }
  return <FinisherDials insight={insight} scene={scene} />;
};

const FinisherDials = ({ insight, scene }: Pick<Props<'finisher'>, 'insight' | 'scene'>) => (
  <div className="flex w-full justify-center gap-6">
    <Dial share={insight.share} label="finished" scene={scene} size={170} />
    <div className="self-center opacity-70">
      <Dial share={insight.serverShare} label="server" scene={{ ...scene, accent: scene.fg }} size={110} />
    </div>
  </div>
);

const Clock = ({ minutes, label, scene, size }: { minutes: number; label: string; scene: Scene; size: number }) => {
  const share = Math.min(1, minutes / 60);
  const r = size / 2;
  const a = share * Math.PI * 2 - Math.PI / 2;
  const path = `M ${r} ${r} L ${r} 0 A ${r} ${r} 0 ${share > 0.5 ? 1 : 0} 1 ${r + Math.cos(a) * r} ${r + Math.sin(a) * r} Z`;
  return (
    <div className="flex flex-col items-center gap-2">
      <svg width={size} height={size}>
        <circle cx={r} cy={r} r={r} fill={`${scene.fg}18`} />
        <motion.path d={path} fill={scene.accent} initial={{ scale: 0 }} animate={{ scale: 1 }} style={{ transformOrigin: `${r}px ${r}px` }} transition={{ delay: 0.3, type: 'spring' }} />
        {Array.from({ length: 12 }, (_, i) => {
          const t = (i / 12) * Math.PI * 2;
          const len = i % 3 ? 0.08 : 0.16;
          return <line key={i} x1={r + Math.sin(t) * r * (0.9 - len)} y1={r - Math.cos(t) * r * (0.9 - len)} x2={r + Math.sin(t) * r * 0.9} y2={r - Math.cos(t) * r * 0.9} stroke={scene.fg} strokeOpacity={0.55} strokeWidth={i % 3 ? 1.5 : 3} strokeLinecap="round" />;
        })}
        <motion.line x1={r} y1={r} x2={r} y2={r * 0.22} stroke={scene.fg} strokeWidth={3} strokeLinecap="round" style={{ transformOrigin: `${r}px ${r}px` }} initial={{ rotate: 0 }} animate={{ rotate: share * 360 }} transition={{ delay: 0.3, duration: 1.2, ease: [0.2, 0.8, 0.2, 1] }} />
        <circle cx={r} cy={r} r={4} fill={scene.fg} />
      </svg>
      <span className="font-mono text-xs uppercase tracking-wider">{label}</span>
    </div>
  );
};

const Pauses = ({ insight, data, scene }: Props<'pauses'>) => (
  <div className="w-full">
    <div className="flex items-end justify-center gap-8">
      <Clock minutes={insight.perHour} label="you" scene={scene} size={insight.longest ? 156 : 180} />
      <Clock minutes={insight.serverPerHour} label="server" scene={{ ...scene, accent: scene.fg }} size={insight.longest ? 96 : 112} />
    </div>
    {insight.longest && (
      <FactCard title={titleOf(data, insight.longest.key)} label={`Longest break · ${insight.longest.minutes >= 90 ? `${hours(insight.longest.minutes)}h` : `${insight.longest.minutes} min`}`} value={titleOf(data, insight.longest.key)?.name ?? ''} scene={scene} />
    )}
  </div>
);

const Devices = ({ insight, scene }: Props<'devices'>) => {
  const max = Math.max(...insight.devices.map((d) => d.plays));
  return (
    <ul className="w-full space-y-3">
      {insight.devices.map((d, i) => (
        <motion.li key={d.name} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.1 }}>
          <div className="mb-1 flex items-baseline justify-between gap-3">
            <span className={`truncate font-display font-extrabold leading-tight ${i === 0 ? 'text-3xl' : 'text-lg'}`}>{d.name}</span>
            <span className="shrink-0 font-mono text-xs opacity-75">{int(d.plays)} plays</span>
          </div>
          <div className={`overflow-hidden rounded-full ${i === 0 ? 'h-7' : 'h-4'}`} style={{ background: `${scene.fg}18` }}>
            <motion.div className="h-full rounded-full" style={{ background: i === 0 ? scene.accent : `${scene.fg}66` }} initial={{ width: 0 }} animate={{ width: `${(d.plays / max) * 100}%` }} transition={{ delay: 0.3 + i * 0.1, duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }} />
          </div>
        </motion.li>
      ))}
    </ul>
  );
};

const Graveyard = ({ insight, data, scene }: Props<'graveyard'>) => (
  <div className="grid w-full grid-cols-3 gap-2.5">
    {insight.shows.slice(0, 6).map((s, i) => (
      <motion.div key={s.key} className="flex flex-col items-center overflow-hidden rounded-t-[999px] rounded-b-lg px-2 pb-2 pt-4 text-center" style={{ background: scene.soft }} initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 + i * 0.12, type: 'spring', stiffness: 140, damping: 16 }}>
        <Poster title={titleOf(data, s.key)} className="h-24 w-16 rounded-md grayscale" />
        <span className="mt-1.5 line-clamp-2 text-[11px] font-semibold leading-tight">{titleOf(data, s.key)?.name}</span>
        <span className="font-mono text-[10px] opacity-70">RIP ep {s.episodes}</span>
      </motion.div>
    ))}
  </div>
);

const TopFan = ({ insight, data, scene }: Props<'topFan'>) => {
  const [first, ...rest] = insight.titles;
  const runner = personOf(data, first.runnerUpId);
  return (
    <div className="w-full">
      <div className="flex items-end justify-center gap-4">
        <motion.div className="flex flex-col items-center" {...pop(1, 0.6)}>
          <Avatar person={runner} size={44} />
          <div className="mt-1 flex h-20 w-20 flex-col items-center justify-start rounded-t-xl pt-2" style={{ background: `${scene.fg}22` }}>
            <span className="font-display text-2xl font-black">2</span>
            <span className="font-mono text-[10px]">{hours(first.runnerUpMinutes ?? 0)}h</span>
          </div>
        </motion.div>
        <motion.div className="flex flex-col items-center" {...pop(0, 0.2)}>
          <Poster title={titleOf(data, first.key)} className="mb-2 h-28 w-20 rounded-lg shadow-xl" />
          <Avatar person={data.user} size={56} ring={scene.accent} />
          <div className="mt-1 flex h-28 w-24 flex-col items-center justify-start rounded-t-xl pt-2" style={{ background: scene.accent, color: scene.bg }}>
            <span className="font-display text-4xl font-black">1</span>
            <span className="font-mono text-xs font-bold">{hours(first.minutes)}h</span>
          </div>
        </motion.div>
      </div>
      {rest.length > 0 && (
        <div className="mt-3 flex justify-center gap-1.5">
          {rest.slice(0, 4).map((t, i) => (
            <motion.div key={t.key} {...pop(i, 1)}>
              <Poster title={titleOf(data, t.key)} className="h-14 w-10 rounded" />
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

const Trendsetter = ({ insight, data, scene }: Props<'trendsetter'>) => {
  const followers = [...new Set(insight.titles.flatMap((t) => t.followers))].slice(0, 6);
  return (
    <div className="w-full">
      <div className="flex items-center">
        <motion.div {...pop(0, 0.2)}>
          <Avatar person={data.user} size={68} ring={scene.accent} />
        </motion.div>
        <div className="flex -space-x-2 pl-3">
          {followers.map((id, i) => (
            <motion.div key={id} initial={{ x: -80, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.6 + i * 0.12, type: 'spring', stiffness: 180, damping: 18 }}>
              <Avatar person={personOf(data, id)} size={42} ring={scene.bg} />
            </motion.div>
          ))}
        </div>
      </div>
      <div className="mt-5 flex flex-wrap gap-2.5 pb-2 pr-2">
        {insight.titles.slice(0, 5).map((t, i) => (
          <motion.div key={t.key} className="relative" {...pop(i, 1)}>
            <Poster title={titleOf(data, t.key)} className="h-24 w-16 rounded-md shadow-md" />
            <span className="absolute -bottom-1.5 -right-1.5 rounded-full px-1.5 font-mono text-[10px] font-bold" style={{ background: scene.accent, color: scene.bg }}>
              +{t.followers.length}
            </span>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

const Twin = ({ insight, data, scene }: Props<'twin'>) => (
  <div className="w-full">
    <div className="relative mx-auto flex h-36 w-64 items-center justify-center">
      <motion.div className="absolute flex h-32 w-32 items-center justify-center rounded-full" style={{ background: scene.accent, mixBlendMode: 'multiply' }} initial={{ x: -110 }} animate={{ x: -38 }} transition={{ delay: 0.2, type: 'spring', stiffness: 90, damping: 12 }}>
        <Avatar person={data.user} size={56} />
      </motion.div>
      <motion.div className="absolute flex h-32 w-32 items-center justify-center rounded-full" style={{ background: scene.soft, mixBlendMode: 'multiply' }} initial={{ x: 110 }} animate={{ x: 38 }} transition={{ delay: 0.2, type: 'spring', stiffness: 90, damping: 12 }}>
        <Avatar person={personOf(data, insight.userId)} size={56} />
      </motion.div>
    </div>
    <div className="mt-2 grid grid-cols-4 gap-1.5">
      {insight.sharedKeys.slice(0, 8).map((k, i) => (
        <motion.div key={k} {...pop(i, 0.8)}>
          <Poster title={titleOf(data, k)} className="aspect-[2/3] w-full rounded-md" />
        </motion.div>
      ))}
    </div>
  </div>
);

const Solo = ({ insight, data, scene }: Props<'solo'>) => (
  <div className="w-full">
    <div className="grid grid-cols-4 gap-1.5">
      {insight.keys.slice(0, 8).map((k, i) => (
        <motion.div key={k} {...pop(i, 0.2)}>
          <Poster title={titleOf(data, k)} className="aspect-[2/3] w-full rounded-md" />
        </motion.div>
      ))}
    </div>
    <div className="mt-4">
      <Split left={`Only you ${Math.round(insight.share * 100)}%`} right="Shared" share={insight.share} scene={scene} height="h-8" />
    </div>
  </div>
);

export const KICKERS: Record<Insight['kind'], string> = {
  primeTime: 'Prime time',
  streak: 'On a roll',
  binge: 'The big one',
  weekend: 'Your week',
  timeMachine: 'Time machine',
  weekOne: 'Week one',
  genreShift: 'Mood swings',
  channels: 'Channel surfing',
  passport: 'Passport',
  critic: 'The critic',
  rewatch: 'Again, again',
  finisher: 'Finish line',
  pauses: 'Pause button',
  devices: 'Screen time',
  graveyard: 'The graveyard',
  topFan: 'Number one fan',
  trendsetter: 'Trendsetter',
  twin: 'Screen twin',
  solo: 'Off the map',
};

export const InsightVisual = (props: { insight: Insight; data: WrappedV2; scene: Scene; active: boolean }) => {
  const { insight, ...rest } = props;
  switch (insight.kind) {
    case 'primeTime': return <PrimeTime {...rest} insight={insight} />;
    case 'streak': return <Streak {...rest} insight={insight} />;
    case 'binge': return <Binge {...rest} insight={insight} />;
    case 'weekend': return <Weekend {...rest} insight={insight} />;
    case 'timeMachine': return <TimeMachine {...rest} insight={insight} />;
    case 'weekOne': return <WeekOne {...rest} insight={insight} />;
    case 'genreShift': return <GenreShift {...rest} insight={insight} />;
    case 'channels': return <Channels {...rest} insight={insight} />;
    case 'passport': return <Passport {...rest} insight={insight} />;
    case 'critic': return <Critic {...rest} insight={insight} />;
    case 'rewatch': return <Rewatch {...rest} insight={insight} />;
    case 'finisher': return <Finisher {...rest} insight={insight} />;
    case 'pauses': return <Pauses {...rest} insight={insight} />;
    case 'devices': return <Devices {...rest} insight={insight} />;
    case 'graveyard': return <Graveyard {...rest} insight={insight} />;
    case 'topFan': return <TopFan {...rest} insight={insight} />;
    case 'trendsetter': return <Trendsetter {...rest} insight={insight} />;
    case 'twin': return <Twin {...rest} insight={insight} />;
    case 'solo': return <Solo {...rest} insight={insight} />;
  }
};

