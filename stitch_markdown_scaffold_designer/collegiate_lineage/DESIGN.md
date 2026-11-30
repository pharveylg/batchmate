---
name: Collegiate Lineage
colors:
  surface: '#f8f9ff'
  surface-dim: '#cbdbf5'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e5eeff'
  surface-container-high: '#dce9ff'
  surface-container-highest: '#d3e4fe'
  on-surface: '#0b1c30'
  on-surface-variant: '#44474d'
  inverse-surface: '#213145'
  inverse-on-surface: '#eaf1ff'
  outline: '#75777e'
  outline-variant: '#c5c6cd'
  surface-tint: '#515f78'
  primary: '#000000'
  on-primary: '#ffffff'
  primary-container: '#0d1c32'
  on-primary-container: '#76849f'
  inverse-primary: '#b9c7e4'
  secondary: '#4059aa'
  on-secondary: '#ffffff'
  secondary-container: '#8fa7fe'
  on-secondary-container: '#1d3989'
  tertiary: '#000000'
  on-tertiary: '#ffffff'
  tertiary-container: '#00174b'
  on-tertiary-container: '#497cff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d6e3ff'
  primary-fixed-dim: '#b9c7e4'
  on-primary-fixed: '#0d1c32'
  on-primary-fixed-variant: '#39475f'
  secondary-fixed: '#dce1ff'
  secondary-fixed-dim: '#b6c4ff'
  on-secondary-fixed: '#00164e'
  on-secondary-fixed-variant: '#264191'
  tertiary-fixed: '#dbe1ff'
  tertiary-fixed-dim: '#b4c5ff'
  on-tertiary-fixed: '#00174b'
  on-tertiary-fixed-variant: '#003ea8'
  background: '#f8f9ff'
  on-background: '#0b1c30'
  surface-variant: '#d3e4fe'
  scholastic-chalk: '#f8fafc'
  vellum-warm: '#f1f5f9'
  graph-node-batch: '#38bdf8'
  graph-node-faculty: '#f59e0b'
  graph-node-memorial: '#94a3b8'
  graph-edge-bridge: '#60a5fa'
  memorial-gold: '#d97706'
  surface-dark: '#070f1e'
typography:
  display-lg:
    fontFamily: Source Serif 4
    fontSize: 48px
    fontWeight: '600'
    lineHeight: 56px
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: Source Serif 4
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-xl:
    fontFamily: Source Serif 4
    fontSize: 36px
    fontWeight: '600'
    lineHeight: 44px
    letterSpacing: -0.015em
  headline-xl-mobile:
    fontFamily: Source Serif 4
    fontSize: 26px
    fontWeight: '600'
    lineHeight: 34px
    letterSpacing: -0.01em
  headline-lg:
    fontFamily: Source Serif 4
    fontSize: 28px
    fontWeight: '600'
    lineHeight: 36px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Source Serif 4
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  title-md:
    fontFamily: Manrope
    fontSize: 16px
    fontWeight: '700'
    lineHeight: 24px
    letterSpacing: 0.01em
  body-lg:
    fontFamily: Manrope
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 26px
  body-md:
    fontFamily: Manrope
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 22px
  body-sm:
    fontFamily: Manrope
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 18px
  label-md:
    fontFamily: Manrope
    fontSize: 13px
    fontWeight: '600'
    lineHeight: 18px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Manrope
    fontSize: 11px
    fontWeight: '700'
    lineHeight: 16px
    letterSpacing: 0.06em
  code-sm:
    fontFamily: Space Mono
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-mobile: 1rem
  margin: 3rem
  margin-mobile: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
  space-2xl: 4rem
---

## Brand & Style

The design system establishes a dignified, collegiate digital aesthetic tailored for lifelong institutional connection, multi-generational networks, and shared heritage. It balances the timeless authority of an elite academic institution with the modern analytical clarity of knowledge-graph tools. The target audience encompasses young graduates navigating early careers, seasoned alumni seeking mentorship avenues, class stewards orchestrating reunions, and faculty serving as intergenerational keystones.

The design movement synthesizes **Modern Academic Minimalism** with **Data-Dense Utility**:
- **Dignified & Trusted:** Evoking historic university libraries, classic yearbooks, and architectural stone arches without slipping into antiquated tropes.
- **Architectural Clarity:** Layouts favor clear bounding rules, disciplined vertical rhythm, and structured content cards over decorative noise.
- **Respectful & Somber Sub-moods:** Visual styling handles joyous homecoming milestones alongside dignified memorial spaces seamlessly through curated tonal accents and serene neutral backgrounds.

## Colors

The palette draws deeply from scholarly heritage: rich ink navy, heraldic cobalt, and warm architectural stone. 

- **Primary (`#0a192f`):** Dense midnight navy used for brand anchors, high-contrast headings, primary button fills, and dark graph canvas modes.
- **Secondary (`#1e3a8a`):** Traditional scholastic blue representing institutional trust; applied to major section dividers, active navigation pills, and interactive states.
- **Tertiary (`#2563eb`):** Vibrant digital cobalt reserved for interactive elements, focus states, verification badges, and real-time hover links.
- **Neutral (`#64748b`):** Balanced slate grey governing metadata, body copy hierarchy, borders, and passive graph edges.

### Named Tokens & Semantic Graph Rules
- **`graph-node-faculty` (`#f59e0b`):** Amber gold signifying faculty, class advisers, and department chairs who act as cross-batch bridge pillars.
- **`graph-node-batch` (`#38bdf8`):** Sky blue for core batch nodes and classmate linkages.
- **`graph-node-memorial` (`#94a3b8`):** Subdued silver-slate for departed alumni and faculty in lineage trees.
- **`memorial-gold` (`#d97706`):** Warm burnished gold for "In Memoriam" badges, ribbon borders, and candle tribute accents.
- **`scholastic-chalk` (`#f8fafc`) & `vellum-warm` (`#f1f5f9`):** Soft, warm neutral backdrops preventing screen glare during dense directory research.

## Typography

The type system blends the historical gravity of **Source Serif 4** with the engineered neutrality of **Manrope**.

- **Editorial Headings (`Source Serif 4`):** Used for batch names, memorial dedications, directory header titles, and narrative homecoming accounts. It imparts a venerable, bookish elegance reminiscent of leather-bound university archives.
- **Operational Interface (`Manrope`):** High legibility at small sizes for complex network metadata, directory filters, passcode input gates, and cross-batch lineage labels.
- **Data & Credentials (`Space Mono`):** Applied exclusively to graduation years (`Batch '98`), steward passcodes, matriculation IDs, and force-directed graph zoom metrics.

## Layout & Spacing

The layout philosophy uses a disciplined **12-column responsive fluid grid** with generous safe margins that mirror university catalog typography.

- **Desktop (>= 1024px):** 12 columns, 1.5rem (`24px`) gutters, and 3rem (`48px`) page margins. Large viewports clamp container widths to a maximum of `1440px` to maintain comfortable eye scanning across directory tables and yearbook card arrays.
- **Graph Workspace:** Graph views (Network Map, Multi-Batch lineage) override standard vertical page flow and expand to an immersive full-bleed canvas (`100vw`, `calc(100vh - 64px)`), floating search, filter, and zoom controls inside docked panel cards.
- **Tablet (768px - 1023px):** 8 columns, 1.25rem gutters, 2rem margins. Cards reflow from 3 or 4 columns down to 2 columns.
- **Mobile (< 768px):** 4 columns, 1rem gutter, 1rem margins. Stacked vertical hierarchy with sticky batch-switcher topbars and compact filter drawers.

## Elevation & Depth

Visual hierarchy uses crisp architectural surface containers and low-contrast borders rather than heavy, floating drop shadows.

- **Level 0 (Base Canvas):** Background layer (`#f8fafc` in light mode; `#070f1e` in network map dark mode).
- **Level 1 (Card & Section Containers):** Pure white `#ffffff` cards framed with a sharp `1px solid rgba(15, 23, 42, 0.08)` border. Minimal ambient shadow: `0 1px 3px rgba(15, 23, 42, 0.04)`.
- **Level 2 (Interactive Cards & Popovers):** Directory profile hover states, dropdown menus, and graph node tooltip previews. Border turns to `1px solid rgba(37, 99, 235, 0.2)` with an ambient shadow of `0 10px 25px -5px rgba(10, 25, 47, 0.08)`.
- **Level 3 (Modal Dialogs & Steward Passcode Gate):** Centered floating dialogs featuring a backdrop blur (`backdrop-filter: blur(8px)`) over a deep navy wash (`rgba(10, 25, 47, 0.7)`), bounded by `1px solid rgba(255, 255, 255, 0.15)`.
- **Obsidian Graph Elevation:** In the network graph, depth is achieved chromatically: inactive batches fade to 20% opacity, active clusters illuminate with subtle radial glows (`box-shadow: 0 0 20px rgba(56, 189, 248, 0.35)`), and cross-batch bridges render as glowing multi-segment SVG splines.

## Shapes

The shape system adopts a **Soft, Tailored Academic Profile** (`roundedness: 1`). Radii are deliberate and structured:
- Standard elements (buttons, inputs, directory cards, table cells): `0.25rem` (`4px`) or `0.375rem` (`6px`).
- Panels, dialog boxes, and yearbook frame cards: `0.5rem` (`8px`).
- Avatars, batch status pills, and graph node points: Circular / fully rounded (`9999px`).
- Keeps the platform feeling dignified and editorial, steering clear of toy-like rounded bubbles.

## Components

### Buttons & Actions
- **Primary Scholastic Button:** Solid `#0a192f` background, `#ffffff` label text, `4px` corner radius, font weight 600. On hover: shifts to `#1e3a8a` with a subtle translate-y of `-1px`.
- **Secondary / Passcode Gate Trigger:** White background, `#0a192f` text, bordered by `1px solid #cbd5e1`. Hover creates a light slate tint `#f1f5f9`.
- **Memorial Action:** Bordered in `#d97706` with muted ivory text, used for leaving tributes and remembrances.

### Directory Cards & Alumnus Profile
- **Alumni Card:** White card base, `1px solid #e2e8f0`. Left or top positioned rectangular portrait with a `4px` radius. Prominent Source Serif 4 title, followed by Manrope metadata tags (Graduation Year, Section/Org, Industry).
- **Faculty / Bridge Badge:** A distinct tag with a subtle amber background (`#fef3c7`), gold text (`#92400e`), and a small academic cap icon indicating cross-batch tenure.
- **In Memoriam Variant:** A card featuring a delicate slate top-rule (`2px solid #94a3b8`), a subtle black/white or sepia portrait frame, and dates rendered in `Space Mono` (`1952 — 2021`) beside an olive branch icon.

### Passcode Gate Modal
- Secure entry card designed with high focus: displays the Batch crest/shield, a headline in `Source Serif 4`, and a mono-spaced 6-character PIN entry field with letterbox dividers. Provides immediate error shake animations and steward bypass guidance.

### Network Graph Canvas (Obsidian Style)
- **Canvas:** Immersive dark theme (`#070f1e`) canvas with an SVG grid pattern (opacity 4%).
- **Nodes:** Clustered circles scaled by cross-batch degree. Faculty nodes highlighted in amber; batchmates in cobalt; memorialized members with a soft halo.
- **Overlay HUD:** Floating top-left search input (`Find alumnus, adviser, or org...`) and bottom-right viewport controls (`+`, `−`, fit-to-screen, batch toggle filter).

### Yearbook Gallery Cards
- Classic photo mat style with `8px` white padding surrounding throwback photographs, accompanied by a typed caption below in `Manrope` with vintage date stamps. Hovering lifts the card slightly and reveals contributor and tagging credits.