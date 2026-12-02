# myBatchMate — Alumni Network

A private-first alumni community. Each school (or other community) has its own space with batch spaces,
a directory, network maps, faculty & staff, In Memoriam, a gallery, a school Homecoming page and a per-batch
reunion planner. Live at https://mybatchmate.vercel.app.

React 19 · Vite · Tailwind 4 · wouter · Supabase (auth, Postgres with row-level security, private storage)

> New here? Read [`HANDOFF.md`](HANDOFF.md) for the current state, conventions and open items.

## What it does

- **Sign-up and sign-in:** guided three-step sign-up (name, class, login) with a "what to expect" welcome and a
  check-your-email screen; email + password or Google. Profiles are created from the sign-up answers.
- **Communities:** schools are found with *Find school/community*. Owners approve join requests, or members who
  come through the school link are let in automatically (owners can turn that off).
- **Batch spaces:** one per graduating class, private until an organizer publishes it to the network map. Spaces
  have admins (organizers), a members list, a gallery, a fixed section org chart (Map tab) and a reunion planner
  with committees, finances (entries, receipts, payment QR codes, images or PDF) and a guest list.
- **People:** searchable directory with filters (batch year, connection, section, industry, location). Profiles can
  be claimed, edited or removed. Alumni are *graduated* or *studied here for a while* (they may have finished
  elsewhere). Year of Death marks In Memoriam entries, which also appear on the Memorial page.
- **Maps:** animated, draggable network map and Overview preview, both with full screen; faculty bridge lines
  between batches. Batch spaces use a fixed section org chart instead.
- **Faculty & staff**, **Gallery**, **Homecoming** (school-level, with poster) and **Feedback** to the admin.
- **Installable (PWA):** install guide for iPhone/iPad and Android.

## Develop

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm check      # type-check (same as: cd client && npx tsc --noEmit)
pnpm build      # outputs dist/
```

`pnpm` may not be on every shell's PATH; `npm run dev|check|build` works the same.

### Environment

Copy `.env.example` to `.env.local` and fill in the two **public** values from the Supabase project
(URL and publishable key). The same two variables must be set in Vercel (Settings → Environment Variables).
Never put a secret or service key in these files.

## Backend (Supabase)

- App schema `batchmate`, private helper schema `batchmate_private`. Migrations are numbered
  `batchmate_01` … `batchmate_25` and are applied through the Supabase tooling; there are no SQL files in this repo,
  so list them with the Supabase dashboard or CLI before changing the schema.
- Access is enforced by row-level security and security-definer functions; the browser only holds the public key.
- Storage buckets (all private, signed links): `batchmate-avatars`, `batchmate-memories`, `batchmate-receipts`
  (images and PDF), `batchmate-posters`.
- Some rules are enforced by triggers (for example a person or batch space cannot move to another community).
  See `HANDOFF.md` section 3.

## Deploy (Git + Vercel)

1. Push to the project's GitHub repository.
2. Vercel imports the repo; `vercel.json` sets the framework (Vite), build command and SPA rewrites.
3. Every push to `main` deploys to production; other branches get preview URLs.
4. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in the Vercel project.

## Project layout

```
client/src/pages/        Home.tsx (most pages), Homecoming, Gallery, Legal, CSS (theme.css is imported last and wins)
client/src/components/   AuthGate, SignUpFlow, BatchmateShell, NetworkGraph, SectionOrgChart, ReunionPlanner, ...
client/src/hooks/        useBatchmateData.ts (all data loading and changes)
client/src/lib/          forceLayout, names, attendance, mapPeople, receipts, supabase
client/public/           manifest, service worker, robots.txt, logo
```
