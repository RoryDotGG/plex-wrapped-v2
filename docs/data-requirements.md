# Wrapped payload (version 2)

`GET /wrapped/:userId?year=YYYY` returns one precomputed `WrappedV2` object. The contract lives in
`types.ts` here and `src/wrapped/types.ts` in plex-wrapped-server; change both together.

## Shape

- `user`, `year`, `through` (last day covered, `YYYY-MM-DD`) and `tz` (default `Europe/London`).
- `totals`: minutes, plays, movies, episodes, distinct titles and shows, and days with any watching.
- `equivalent`: an optional "that's N of X" comparison for the total.
- `server`: total minutes, people, your rank and share (a percentage), the full leaderboard (your
  row by your user ID, everyone else by place, such as `#3`, with their name length), and the
  title the most people watched.
- `ring`: one entry per day of the year with minutes watched and that day's most watched title.
- `top` (five titles), `wall` (up to 40 title keys for the poster wall) and `topGenres`.
- `insights`: up to seven of the eighteen kinds below, ranked by how unusual they are for you.
- `persona`: a name, a one-line description and three trait stats drawn from the top insights.
- `titles` and `people`: dictionaries the rest of the payload refers to by key, so each poster URL
  and name appears once. Title keys are `m{tvdbId}` or `s{tvdbId}`, falling back to slugs.

Copy strings mark the phrase to highlight with `*asterisks*`.

## Insights

Each insight has a `score` (0 to 1), `headline`, `detail`, a summary `stat` and kind-specific data
for its visual: `binge`, `primeTime`, `streak`, `weekend`, `timeMachine`, `weekOne`, `genreShift`,
`critic`, `rewatch`, `finisher`, `pauses`, `devices`, `graveyard`, `topFan`, `trendsetter`, `twin`,
`channels` and `passport`.

Scores compare you with everyone on the server who has at least ten plays that year, so the same
habit can rank highly on one server and not at all on another.

## Data rules

- A play counts for at most 110% of its runtime (4 hours for a film or 90 minutes for an episode
  when the runtime is unknown), which stops grouped or abandoned sessions inflating totals.
- Days and hours use `tz`, including the year boundary.
- Copies of the same title merge by TVDB ID. Titles deleted from Plex are matched by a TVDB search
  for posters, year, language, network and genres.
- The leaderboard shows only your own name; everyone else is anonymous. Social insights still show
  usernames, and `people` carries only the people they name.
- No payload contains anyone else's Plex user ID, since the ID alone opens their Wrapped. Social
  insights refer to people by payload-local keys (`p1`, `p2` and so on).
- Poster URLs are TVDB artwork, which allows cross-origin use, so the share image can draw them.
