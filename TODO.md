# myBatchMate — Roadmap and status

This began as the MVP brief (local demo data). The app now runs on Supabase with real accounts, so each section
below lists what was built and what is still open. For the current state of the code and database, see
[`HANDOFF.md`](HANDOFF.md).

Legend: ✅ done · ◻ open

## Batch and chapter spaces (privacy by default)

- ✅ Each graduating batch has its own space; any member can start the space for their batch year.
- ✅ Private until an organizer publishes it to the network map.
- ✅ Organizer (admin) role with several admins per space; auto-join for people who create a profile with that batch year; join requests otherwise.
- ✅ Spaces now sit inside a school/community (find, request to join, owner approval, auto-approve through the school link).
- ◻ Department and student-organization spaces (only graduating batches exist today).
- ◻ Organizer passcodes were dropped in favour of accounts and roles.

## Directory, profiles and cross-batch matching

- ✅ Searchable directory with filters (batch year, connection, section, industry, location); compact cards.
- ✅ Duplicate suggestions when adding someone who already exists; claim-your-profile flow; edit and remove from Edit profile.
- ✅ Profile fields including birth year, Year of Death, section (searchable list), adviser/mentor, city, industry, bio; contact details stay private to the batch space.
- ✅ "Studied here" option for people who were part of a class but may have finished elsewhere (tag, years, where they went next, hide option, directory filter).
- ◻ Merge tool for near-duplicate section and location spellings (the filters hide spelling variants but the stored text is unchanged).

## Network maps

- ✅ Animated, draggable network map with search, zoom, full screen, connection highlighting and faculty bridge lines; dark constellation style.
- ✅ Overview preview map with full screen.
- ✅ Batch space Map tab is a fixed section org chart (section headers on top, member cards below, full screen, click to open profiles).
- ✅ Memorialized members stay on the maps with a gold ✦.
- ◻ Org-chart layout for the Network map's "Batches & sections" view.
- ◻ Keyboard-friendly alternative for the draggable map beyond the existing "View as a list".

## Faculty and staff, adviser links, tributes

- ✅ Faculty & staff space with departments and years of service; adviser links from alumni profiles; bridge nodes on maps.
- ✅ Owners, admins and the person who added an entry can remove it.
- ✅ Tribute wall / "Leave a light" on memorial entries.

## In Memoriam

- ✅ Year of Death (alumni and faculty) adds the In Memoriam mark across directory, maps and the Memorial page.

## Gallery, Homecoming and reunions

- ✅ Gallery (yearbook and memories); school Homecoming page with countdown, details, posts and poster upload.
- ✅ Reunion planner per batch: overview and poster, committees, finances (entries, receipts as image or PDF, payment QR codes), guest/RSVP tracking.
- ◻ Real payments are out of scope; figures are records kept by organizers.

## Accounts, onboarding and support

- ✅ Email + password and Google sign-in; guided three-step sign-up; install guide (iOS and Android); feedback to the admin; account deletion.
- ◻ Complete an end-to-end sign-up test (email confirmation, profile auto-creation, joining the batch).
- ◻ Help / contact link; Privacy and Terms pages exist at `/privacy` and `/terms`.

## Quality and accessibility (from the UX audit)

- ✅ Shared modal behaviour (focus, Tab trap, Esc), page titles, nav landmark, contrast and 16 px inputs on phones, mobile overflow fixes, permission-gated controls.
- ◻ Re-audit the live signed-in app (finance entry add/edit/delete as an organizer, member vs organizer views, real phones, screen reader).
- ◻ Signed-in 404 view for unknown routes.

## Production architecture (current)

Vite + React SPA on Vercel, Supabase (Postgres with RLS, auth, private storage), Google OAuth. The original
proposal (Next.js, hashed organizer passcodes with rate limiting) was not used. Phase 4 ideas still open: an
official school landing page with a batch switcher, search across published batches, and alumni-association
admin tools.
