Plex Wrapped – Backend Data Requirements
========================================

Overview
--------
The frontend consumes a single `WrappedData` payload per user/year to render all 11 slides and the exportable share card. The payload must arrive fully aggregated and display-ready; the UI performs no statistical computation beyond formatting.

Top-Level Schema (from `types.ts`)
-----------------------------------
- `username: string` — display name.
- `totalMinutes: number` — total watch time in minutes (all content).
- `totalMovies: number` — movie play count (or distinct movies; stay consistent).
- `totalEpisodes: number` — episode play count.
- `topGenres: { name: string; percent: number; color: string }[]` — sorted desc by `percent`; sum ≈100; `color` is hex for chart bars.
- `comparative: { userMinutes: number; avgMinutes: number; percentMore: number; topPercentile: number }`.
- `taste: { nicheScore: number; insightText: string; percentile: number }`.
- `achievements: Achievement[]` where `Achievement = { id: string; title: string; description: string; icon: string; unlocked: boolean; rarity?: 'Common' | 'Rare' | 'Epic' | 'Legendary' }`.
- `topActor: MediaItem` where `MediaItem = { title: string; image: string; subtitle?: string; value?: string | number }`.
- `longestSession: { duration: number; date: string; title: string }` — `duration` minutes; `date` short label (e.g., "Nov 24").
- `topMovies: MediaItem[]` — length 3; poster `image` (CORS-safe), `title`, `value` like “3 plays”.
- `topShows: MediaItem[]` — length 3; same shape; `value` like “18 eps”.
- `watchTimeOfDay: { hour: string; value: number }[]` — ordered buckets (strings like “6am”, “9pm”); `value` is activity score or minute count.
- `persona: { title: string; description: string; icon: string }`.

Slide-by-Slide Data Usage
-------------------------
1. Intro: `username`.
2. Time Stats: `totalMinutes`, `totalMovies`, `totalEpisodes`.
3. Comparative: `comparative.userMinutes`, `avgMinutes`, `percentMore`, `topPercentile`.
4. Genres: `topGenres[0].name` headline; full `topGenres` for bar chart.
5. Taste: `taste.nicheScore`, `taste.insightText`, `taste.percentile`.
6. Top Content: `topMovies` (3) and `topShows` (3) grids.
7. Actor Spotlight: `topActor.title`, `topActor.image`, optional `subtitle`.
8. Activity: `watchTimeOfDay` series; `longestSession.duration`, `date`, `title`.
9. Achievements: full `achievements`; unlocked state drives visuals and counts.
10. Persona: `persona.icon`, `title`, `description`.
11. Share + ShareCard: `totalMinutes`, `topGenres[0].name`, `persona.title`, `comparative.topPercentile`, `taste.nicheScore`, `topActor.title`, unlocked achievement count.

Constraints & Expectations
--------------------------
- Units: durations in minutes; UI derives hours.
- Ordering: `topGenres`, `topMovies`, `topShows`, `watchTimeOfDay` should arrive pre-sorted for display.
- Images: absolute, CORS-allowed URLs; posters ≥300×450; actor image ~400×600; required for `html2canvas` export.
- Percents: `topGenres.percent`, `taste.nicheScore`, `taste.percentile`, `comparative.topPercentile` are 0–100; `comparative.percentMore` may be negative if below average.
- Achievements: include locked entries (`unlocked: false`) with `rarity` to maintain grid density; `icon` is a short emoji/string.
- Persona: `icon` single glyph; `description` short sentence; `title` concise.
- Year: UI currently hardcodes “2024”; consider adding `year: number` in API response for future-proofing.
- Localisation: strings rendered as provided; backend should deliver pre-localised text if needed.

Sample Payload
--------------
```json
{
  "username": "MediaMogul",
  "totalMinutes": 124500,
  "totalMovies": 142,
  "totalEpisodes": 893,
  "topGenres": [
    { "name": "Sci-Fi", "percent": 42, "color": "#e5a00d" },
    { "name": "Drama", "percent": 25, "color": "#a855f7" },
    { "name": "Action", "percent": 18, "color": "#3b82f6" },
    { "name": "Comedy", "percent": 15, "color": "#ec4899" }
  ],
  "comparative": { "userMinutes": 124500, "avgMinutes": 45000, "percentMore": 176, "topPercentile": 1 },
  "taste": { "nicheScore": 72, "insightText": "Your love for 80s Cyberpunk is rare.", "percentile": 85 },
  "achievements": [
    { "id": "no-sleep", "title": "Vampire", "description": "Watched content between 3AM and 5AM.", "icon": "🧛", "unlocked": true, "rarity": "Rare" },
    { "id": "completionist", "title": "The Completionist", "description": "Finished 5 TV Shows completely.", "icon": "🏁", "unlocked": false, "rarity": "Legendary" }
  ],
  "topActor": { "title": "Pedro Pascal", "image": "https://example.com/actor.jpg", "subtitle": "Appeared in 42 hours of your content" },
  "longestSession": { "duration": 380, "date": "Nov 24", "title": "The Lord of the Rings: Return of the King" },
  "topMovies": [
    { "title": "Dune: Part Two", "image": "https://example.com/dune.jpg", "value": "3 plays" }
  ],
  "topShows": [
    { "title": "The Bear", "image": "https://example.com/bear.jpg", "value": "18 eps" }
  ],
  "watchTimeOfDay": [
    { "hour": "6am", "value": 5 },
    { "hour": "9pm", "value": 100 }
  ],
  "persona": { "title": "The Binge Lord", "description": "Sleep is for the weak. You consumed entire seasons in single sittings.", "icon": "👑" }
}
```

API Delivery Notes
------------------
- Provide an endpoint like `GET /wrapped/:userId?year=2024` returning the payload above.
- Ensure poster/actor URLs are CORS-friendly; otherwise `html2canvas` export will fail.
- Keep numeric fields as numbers; formatting (commas, hours) is handled on the client.
- Include locked achievements to keep the grid stable; front-end handles locked visuals.
