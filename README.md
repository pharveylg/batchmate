# Batchmate — Alumni Network

Interactive MVP of a private-first alumni community: batch spaces, directory, network map,
faculty & staff, In Memoriam, gallery and homecoming. Data is saved in the browser (no backend yet).

React 19 · Vite 7 · Tailwind 4 · wouter

## Develop

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm check      # type-check
pnpm build      # outputs dist/
```

## Deploy (Git + Vercel)

1. Push this repo to GitHub.
2. In Vercel: **Add New → Project → Import** the repo. `vercel.json` sets the framework
   (Vite), build command and SPA rewrites — no extra settings needed.
3. Every push to `main` deploys to production; other branches get preview URLs.

No environment variables are required.
