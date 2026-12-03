// The Wrapped payload (version 2). Copied from plex-wrapped-server src/wrapped/types.ts; change both together.
// Copy strings mark the highlighted phrase with *asterisks*.

export type TitleKind = "movie" | "show";

export interface TitleRef {
  name: string;
  kind: TitleKind;
  year?: number;
  poster?: string;
}

export interface Person {
  name: string;
  avatar?: string;
}

export interface Stat {
  value: string;
  label: string;
}

interface InsightBase {
  /** 0 to 1: how unusual this is for you compared with everyone else on the server. */
  score: number;
  headline: string;
  detail: string;
  stat: Stat;
}

export type Insight = InsightBase &
  (
    | { kind: "binge"; date: string; minutes: number; titleKey: string; episodes: number; otherKeys: string[]; rank: number }
    | { kind: "primeTime"; grid: number[][]; peakDay: number; peakHour: number; lateShare: number; latest?: { date: string; time: string; key: string } }
    | { kind: "streak"; days: number; start: string; end: string; key: string; minutes: number; rank: number }
    | { kind: "weekend"; share: number; serverShare: number; days: number[] }
    | { kind: "timeMachine"; medianYear: number; serverMedianYear: number; thisYearShare: number; oldestKey: string; years: Array<{ year: number; minutes: number }> }
    | { kind: "weekOne"; episodes: number; share: number; shows: Array<{ key: string; episodes: number }>; fastestKey?: string; fastestHours?: number }
    | { kind: "genreShift"; quarters: Array<string | null> }
    | { kind: "critic"; avg: number; serverAvg: number; bestKey: string; best: number; worstKey: string; worst: number }
    | { kind: "rewatch"; key: string; times: number; minutes: number; first: string; last: string; rank: number }
    | { kind: "finisher"; share: number; serverShare: number; quits: Array<{ key: string; percent: number }> }
    | { kind: "pauses"; perHour: number; serverPerHour: number; longest?: { key: string; minutes: number } }
    | { kind: "devices"; count: number; devices: Array<{ name: string; plays: number }> }
    | { kind: "graveyard"; shows: Array<{ key: string; episodes: number }> }
    | { kind: "topFan"; titles: Array<{ key: string; minutes: number; runnerUpId?: string; runnerUpMinutes?: number }> }
    | { kind: "trendsetter"; titles: Array<{ key: string; followers: string[]; leadDays: number }> }
    | { kind: "twin"; userId: string; sharedKeys: string[]; sharedCount: number; overlap: number }
    | { kind: "solo"; count: number; total: number; share: number; keys: string[] }
    | { kind: "channels"; network: string; share: number; networks: Array<{ name: string; minutes: number }> }
    | { kind: "passport"; languages: string[]; foreignShare: number; foreignKeys: string[] }
  );

export type InsightKind = Insight["kind"];

export interface TopTitle {
  key: string;
  minutes: number;
  plays: number;
  episodes: number;
  /** First play, YYYY-MM-DD in `tz`. */
  first: string;
  /** People on the server who watched it, you included. */
  viewers: number;
  /** Your place among them by minutes watched (1 = most). */
  rank: number;
}

export interface WrappedV2 {
  version: 2;
  year: number;
  /** Last day covered, YYYY-MM-DD in `tz`. */
  through: string;
  tz: string;
  user: Person & { id: string };
  totals: { minutes: number; plays: number; movies: number; episodes: number; titles: number; shows: number; activeDays: number };
  equivalent?: { count: number; unit: string };
  server: {
    minutes: number;
    people: number;
    yourRank: number;
    yourShare: number;
    /** Your row has your ID; everyone else's is their place ("#3") so no one else's Plex ID is exposed. */
    leaderboard: Array<{ id: string; minutes: number; nameLength: number }>;
    topTitleKey?: string;
    topTitleViewers: number;
    /** Set if you watched the server's top title: your minutes, rank by minutes, and order you started it in (1 = first). */
    topTitleYou?: { minutes: number; rank: number; order: number };
  };
  /** One entry per day of the year in `tz`: minutes watched and the title you watched most that day. */
  ring: { minutes: number[]; topKeys: Array<string | null> };
  top: TopTitle[];
  /** Title keys for the poster wall, most watched first. */
  wall: string[];
  topGenres: Array<{ name: string; minutes: number }>;
  insights: Insight[];
  persona: { name: string; line: string; traits: Stat[] };
  titles: Record<string, TitleRef>;
  people: Record<string, Person>;
}
