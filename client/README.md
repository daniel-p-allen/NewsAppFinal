# client

The React front end for DEV@Deakin, built with [Vite](https://vite.dev/).

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload on http://localhost:5173 |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serves the built `dist/` on http://localhost:4173 |
| `npm test` | Component tests — Vitest with jsdom, from `tests/` |

## Environment

Vite only exposes variables prefixed `VITE_` to the browser. They are read in
`src/firebase.js` and on the Stripe pages. A `.env` in this directory is
gitignored and is never committed.

Without those Firebase values the app renders but shows no content, because
there is no project to read from. Removing that requirement is the point of the
current rewrite — see `../docs/DESIGN.md`.
