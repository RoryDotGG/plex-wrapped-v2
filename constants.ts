import { WrappedData } from './types';

export const DEMO_DATA: WrappedData = {
  username: "MediaMogul",
  totalMinutes: 124500,
  totalMovies: 142,
  totalEpisodes: 893,
  topGenres: [
    { name: "Sci-Fi", percent: 42, color: "#e5a00d" },
    { name: "Drama", percent: 25, color: "#a855f7" },
    { name: "Action", percent: 18, color: "#3b82f6" },
    { name: "Comedy", percent: 15, color: "#ec4899" },
  ],
  comparative: {
    userMinutes: 124500,
    avgMinutes: 45000,
    percentMore: 176,
    topPercentile: 1
  },
  taste: {
    nicheScore: 72,
    insightText: "Your love for 80s Cyberpunk is rare.",
    percentile: 85
  },
  achievements: [
    {
      id: 'no-sleep',
      title: "Vampire",
      description: "Watched content between 3AM and 5AM.",
      icon: "🧛",
      unlocked: true,
      rarity: "Rare"
    },
    {
      id: 'marathon',
      title: "Marathon Runner",
      description: "Watched 5+ hours in a single session.",
      icon: "🏃‍♂️",
      unlocked: true,
      rarity: "Epic"
    },
    {
      id: 'weekend-warrior',
      title: "Weekend Warrior",
      description: "Watched 10+ movies on weekends.",
      icon: "⚔️",
      unlocked: true,
      rarity: "Common"
    },
    {
      id: 'genre-master',
      title: "Sci-Fi Scholar",
      description: "Watched 50+ Sci-Fi titles.",
      icon: "👽",
      unlocked: true,
      rarity: "Rare"
    },
    {
      id: 'completionist',
      title: "The Completionist",
      description: "Finished 5 TV Shows completely.",
      icon: "🏁",
      unlocked: false,
      rarity: "Legendary"
    },
    {
      id: 'early-bird',
      title: "Early Bird",
      description: "Started a movie before 8AM.",
      icon: "🌅",
      unlocked: false,
      rarity: "Common"
    }
  ],
  topActor: {
    title: "Pedro Pascal",
    image: "https://picsum.photos/400/600?random=1",
    subtitle: "Appeared in 42 hours of your content",
    sampleTitle: "The Mandalorian",
    sampleRatingKey: "the-mandalorian-s01e01",
    sampleMediaType: "episode",
    ratingKey: "person-pedro-pascal",
    mediaType: "person",
  },
  longestSession: {
    duration: 380,
    date: "Nov 24",
    title: "The Lord of the Rings: Return of the King",
  },
  topMovies: [
    { title: "Dune: Part Two", image: "", value: "3 plays", ratingKey: "dune-part-two", mediaType: "movie" },
    { title: "Oppenheimer", image: "", value: "2 plays", ratingKey: "oppenheimer-2023", mediaType: "movie" },
    { title: "Spider-Man: ATSV", image: "", value: "2 plays", ratingKey: "spider-man-across-the-spider-verse", mediaType: "movie" },
  ],
  topShows: [
    { title: "The Bear", image: "", value: "18 eps", ratingKey: "the-bear", mediaType: "series" },
    { title: "Succession", image: "", value: "10 eps", ratingKey: "succession", mediaType: "series" },
    { title: "Severance", image: "", value: "9 eps", ratingKey: "severance", mediaType: "series" },
  ],
  watchTimeOfDay: [
    { hour: "6am", value: 5 },
    { hour: "9am", value: 10 },
    { hour: "12pm", value: 25 },
    { hour: "3pm", value: 15 },
    { hour: "6pm", value: 80 },
    { hour: "9pm", value: 100 },
    { hour: "12am", value: 40 },
    { hour: "3am", value: 10 },
  ],
  persona: {
    title: "The Binge Lord",
    description: "Sleep is for the weak. You consumed entire seasons in single sittings.",
    icon: "👑",
  },
};

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
