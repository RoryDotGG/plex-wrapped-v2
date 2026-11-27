Repository Guidelines
=====================

Project Structure & Module Organisation
---------------------------------------
- Entry lives in `index.tsx`, rendering `App.tsx` (landing, Plex sign-in callback and the story). Slides, the story player, the year ring and the share image live in `components/`; shared helpers, colour scenes and data fetching live in `lib.tsx`; the payload contract is `types.ts`, kept in step with the server.
- `docs/style-guide.html` documents the design system; keep it in step with `lib.tsx`, `index.css` and `components/` when you change colours, type, elements or motion.
- Vite config sits in `vite.config.ts`; `.env.local` is used for local secrets (keep it untracked).
- The `@/` import alias points to the repository root for tidy imports.

Build, Test, and Development Commands
-------------------------------------
- Install: `npm install`.
- Develop: `npm run dev` (Vite dev server with HMR).
- Production build: `npm run build` (emits optimised assets under `dist/`).
- Preview: `npm run preview` (serves the built output locally).

Coding Style & Naming Conventions
---------------------------------
- TypeScript with React 19; prefer functional components, hooks, and concise props.
- Use PascalCase for components, camelCase for variables/functions, and kebab-case for files except React components (PascalCase).
- Two-space indentation; avoid noisy logs and non-essential comments; keep strings and copy in UK English.
- Reuse shared values from `lib.tsx`/`types.ts`; favour the `@/` alias over relative paths when clearer.

Testing Guidelines
------------------
- No automated tests are defined yet; at minimum, ensure `npm run build` passes before sharing changes.
- When adding tests, co-locate as `<Component>.test.tsx` or in `__tests__/` using the same naming pattern; aim for meaningful coverage of user flows and data formatting.

Commit & Pull Request Guidelines
--------------------------------
- Use Conventional Commits (e.g., `feat: add share card tweaks`, `fix: correct chart tooltip`).
- Keep changes focused and describe intent in the PR summary; link relevant issues and include UI screenshots for visible changes.
- Run `npm run build` (and any added tests) before requesting review; avoid committing secrets or `.env.local` contents.

Security & Configuration Tips
-----------------------------
- Never commit secrets; load runtime values from `.env.local` and document required keys in a secure channel.
- Prefer web-standard APIs and avoid unnecessary dependencies; review third-party additions for license and bundle impact.
