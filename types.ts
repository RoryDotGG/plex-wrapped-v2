export interface MediaItem {
  title: string;
  image: string;
  subtitle?: string;
  value?: string | number;
  ratingKey?: string;
  tvdbId?: string;
  mediaType?: 'movie' | 'series' | 'episode' | string;
  sampleTitle?: string;
  sampleRatingKey?: string;
  sampleMediaType?: string;
}

export interface ComparativeStats {
  userMinutes: number;
  avgMinutes: number;
  percentMore: number;
  topPercentile: number;
}

export interface TasteStats {
  nicheScore: number; // 0-100
  insightText: string;
  percentile: number;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  rarity?: 'Common' | 'Rare' | 'Epic' | 'Legendary';
}

export interface WrappedData {
  username: string;
  totalMinutes: number;
  totalMovies: number;
  totalEpisodes: number;
  topGenres: { name: string; percent: number; color: string }[];
  comparative: ComparativeStats;
  taste: TasteStats;
  achievements: Achievement[];
  topActor: MediaItem;
  longestSession: {
    duration: number; // in minutes
    date: string;
    title: string;
  };
  topMovies: MediaItem[];
  topShows: MediaItem[];
  watchTimeOfDay: { hour: string; value: number }[];
  persona: {
    title: string;
    description: string;
    icon: string;
  };
}