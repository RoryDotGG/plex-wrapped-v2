# Plex Wrapped

Single-page Vite + React 19 experience that renders a Plex "Wrapped" summary from an API, including slides, charts, and share/download support.

## Requirements
- Node 20+
- npm

## Setup
1. Copy `.env.example` to `.env.local` and set values.
2. Install dependencies: `npm install`.
3. Start dev server: `npm run dev`.

## Environment
- `VITE_API_BASE_URL`: Base URL for the API (used for wrapped data, images, and Plex auth start/callback). Must match the host you want Plex to redirect back to; avoid leaving this as `http://localhost:3000` in production.

## Scripts
- `npm run dev`: Start Vite dev server with HMR.
- `npm run build`: Production build (required before release).
- `npm run preview`: Serve the built output locally.

## Auth Flow
- The sign-in button calls `${VITE_API_BASE_URL}/auth/plex/start` with `redirect_uri=${window.location.origin}/auth/plex/callback`.
- The callback exchanges the Plex pin at `${VITE_API_BASE_URL}/auth/plex/callback` and then redirects to `/:userId/:year` within this app.
- Set `VITE_API_BASE_URL` to your deployed API host so Plex redirects to your live domain instead of localhost.
