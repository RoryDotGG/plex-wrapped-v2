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
    | { kind: "binge"; date: string; minutes: number; titleKey: string; episodes: number; otherKeys: string[] }
    | { kind: "primeTime"; grid: number[][]; peakDay: number; peakHour: number; lateShare: number }
    | { kind: "streak"; days: number; start: string; end: string }
    | { kind: "weekend"; share: number; serverShare: number }
    | { kind: "timeMachine"; medianYear: number; serverMedianYear: number; thisYearShare: number; oldestKey: string; years: Array<{ year: number; minutes: number }> }
    | { kind: "weekOne"; episodes: number; share: number; fastestKey?: string; fastestHours?: number }
    | { kind: "genreShift"; quarters: Array<string | null> }
    | { kind: "critic"; avg: number; serverAvg: number; bestKey: string; best: number; worstKey: string; worst: number }
    | { kind: "rewatch"; key: string; times: number }
    | { kind: "finisher"; share: number; serverShare: number; quitKey?: string }
    | { kind: "pauses"; perHour: number; serverPerHour: number }
    | { kind: "devices"; count: number; devices: Array<{ name: string; plays: number }> }
    | { kind: "graveyard"; shows: Array<{ key: string; episodes: number }> }
    | { kind: "topFan"; titles: Array<{ key: string; minutes: number; runnerUpId?: string; runnerUpMinutes?: number }> }
    | { kind: "trendsetter"; titles: Array<{ key: string; followers: string[] }> }
    | { kind: "twin"; userId: string; sharedKeys: string[]; overlap: number }
    | { kind: "channels"; network: string; share: number; networks: Array<{ name: string; minutes: number }> }
    | { kind: "passport"; languages: string[]; foreignShare: number; foreignKeys: string[] }
  );

export type InsightKind = Insight["kind"];

export interface TopTitle {
  key: string;
  minutes: number;
  plays: number;
  episodes: number;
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
    leaderboard: Array<{ id: string; minutes: number }>;
    topTitleKey?: string;
    topTitleViewers: number;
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
