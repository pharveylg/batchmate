# Batchmate MVP — ToDo

## Batch and chapter spaces with privacy-by-default and organizer onboarding

- Each graduating batch, department, or student organization gets its own dedicated space.
- Any batch representative can register a new batch space with a name, graduation year, and organizer passcode.
- A batch space is private to its members until an organizer explicitly opts in to publish it to the public Alumni Network Map.
- For this MVP, use interactive local demo state; do not imply that passcodes or privacy controls are production-secure.

## Alumni directory, profile details, and cross-batch matching

- Provide a searchable directory filtered by Section/Org, Graduation Year, Location, and Industry.
- When adding an alumnus who already exists in another published batch or org, suggest linking them rather than creating duplicate records.
- Alumni profile fields: required `fullName` and `batchYear`; optional `nickname`, `photoUrl`, `birthYear`, `deathYear`, `sectionOrOrg`, `adviserOrMentor`, `currentCity`, `industryOrRole`, `bioOrTribute`, and `emailOrSocial`.
- `emailOrSocial` is private and visible only inside the batch space.

## Alumni Network Map with search, zoom, and connection highlighting

- Provide a member network view with alumni nodes, section/org clusters, and cross-batch bridges, such as an alumnus in both a batch and a society or a mentor connected to multiple batches.
- Provide a batch overview view of all published batches/chapters and verified links between them.
- Clicking an alumnus highlights their full connection path upward to mentors/advisers and downward to mentees/co-founders.
- Include instant “Find alumnus...” search with recovery for zero results, +/− zoom, and fullscreen mode.
- On the map, memorialized members remain part of the lineage and batch history with a subtle, dignified visual indicator.

## Faculty and staff space, adviser links, and tribute wall

- Provide a persistent Faculty & Staff space at `/b/faculty` for current and retired teachers, administrators, and staff, organized by Department and Years of Service.
- Each graduating batch can link its Class Advisers, Thesis/Org Mentors, and Coaches directly to their profiles in the Faculty space.
- On the Alumni Network Map, a teacher who advised multiple batches appears as a central bridge node connecting those batches.
- Provide a dedicated section in the Gallery/Directory for retirement tributes, teacher appreciation notes, and memorial entries.

## In Memoriam profiles and memorial page

- Every alumnus and faculty/staff profile includes `birthYear` and `deathYear` fields.
- Entering a `deathYear` automatically triggers the In Memoriam badge/tag on that profile and includes them on the dedicated Memorial Page.
- The Memorial Page is a respectful, quiet page honoring deceased classmates, teachers, and staff, with batch/service years, portrait photos, and short tributes.

## Yearbook gallery and homecoming hub

- Gallery: curated throwback photos, graduation portraits, and reunion albums.
- Reunion/Homecoming: event countdown, venue details, RSVP tracking, and optional batch project/scholarship announcements.

## Proposal scope and technical boundary

- The proposed production architecture is Next.js App Router, TypeScript, Tailwind CSS, PostgreSQL with pooled connection and relational + JSONB storage, custom SVG force-directed graph with interactive pan and zoom, per-batch hashed organizer passcodes with rate limiting, and Vercel + managed PostgreSQL.
- The requested deliverable here is an interactive MVP; local demo data is not a production database, persistent account system, secure passcode gate, or actual media upload service.
- Rollout context: Phase 1 is batch registration, organizer passcode gate, Alumni Directory, Section/Org Chart, and In Memoriam support; Phase 2 is opt-in publishing, interactive Member Network, Faculty & Staff space (`/b/faculty`), and verified cross-batch/mentor links; Phase 3 is photo uploads, reunion RSVP, and batch announcements; Phase 4 is official school landing page with batch switcher, search across published batches, and alumni association admin tools. This MVP demonstrates features across those phases with sample data.
