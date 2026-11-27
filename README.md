# Plex Wrapped

Single-page Vite + React 19 experience that renders a Plex "Wrapped" summary from an API, including slides, charts, and share/download support.

## Design
The visual system (colour scenes, type, elements, data visuals, motion, copy) is documented in `docs/style-guide.html`. Open it with `npm run dev` at `/docs/style-guide.html`, or straight from disk. Update it in the same change as `lib.tsx`, `index.css` or the components it describes.

## Requirements
- Node 20+
- npm

## Setup
1. Copy `.env.example` to `.env.local` and set values.
2. Install dependencies: `npm install`.
3. Start dev server: `npm run dev`.

## Environment
- `VITE_API_BASE_URL`: Base URL for the API (used for wrapped data, images, and Plex auth start/callback). Production builds read it from `.env.production` (`https://server.wrapped.rory.gg`); set it in `.env.local` for local development.

## Scripts
- `npm run dev`: Start Vite dev server with HMR.
- `npm run build`: Production build (required before release).
- `npm run preview`: Serve the built output locally.
- `npm run deploy`: Build and deploy to Cloudflare Workers static assets (`wrapped.rory.gg`).

## Hosting
The site is static assets on Cloudflare Workers (`wrangler.jsonc`), with single-page-application fallback so `/:userId/:year` and `/auth/plex/callback` serve `index.html`. Static asset requests are free and unlimited on the Workers free plan. GitHub Actions (`.github/workflows/ci.yml`) builds every pull request and deploys `main` on push, then checks the live site. It needs the `CLOUDFLARE_API_TOKEN` repository secret (Edit Cloudflare Workers template, scoped to this account and the `rory.gg` zone). `npm run deploy` still works for a manual deploy after `npx wrangler login`.

## Auth Flow
- The sign-in button calls `${VITE_API_BASE_URL}/auth/plex/start` with `redirect_uri=${window.location.origin}/auth/plex/callback`.
- The callback exchanges the Plex pin at `${VITE_API_BASE_URL}/auth/plex/callback` and then redirects to `/:userId/:year` within this app.
- Set `VITE_API_BASE_URL` to your deployed API host so Plex redirects to your live domain instead of localhost.
