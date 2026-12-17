# ExoLife Explorer — Task Backlog

> Last updated: 2026-03-12

## Completed ✅

| Task | Description |
|------|-------------|
| Project Setup (T1) | /life routes, dependencies, folder structure |
| Data Schema + Planet JSONs (T2) | TypeScript interfaces, 5 planet JSON files |
| Theme System (T3) | World-based theming (ocean, cosmic, volcanic) |
| Planet Profiles (T4) | /life/[planet] pages with conditions, scores, biosignatures |
| MDX Setup (T5) | @next/mdx integration for learn articles |
| 6-Step Alien Designer (T7) | World → Biochemistry → Energy → Complexity → Locomotion → Senses |
| AI Image Generation (T8) | Flux Dev integration, 2 variants per alien |
| Lore Generator (T8b) | Gemini-powered Xenobiology Field Reports |
| Plausibility Scoring | 0-100 score with reasoning |
| Gallery + AlienCard (T9) | Collectible cards with canvas export |
| SQLite DB + API (T10) | better-sqlite3, CRUD operations, image serving |
| Integration A: CTA Button | "What Could Live Here?" on 9 featured planet pages |
| Integration B: Dynamic Worlds | planet-to-world.ts — ANY planet → ExoLife |
| Integration C: JWST Filter | atmosphere-constraints.ts — real data → trait filtering |
| Seed Alien Batch Generation | 47 aliens with Gemini lore + Flux Dev images |
| Alien Gallery Carousel | PlanetAlienGallery on planet detail pages |
| Alien Detail Pages | /life/alien/[id] with full lore + traits |

## Open Backlog

### Priority 1 (Next Sprint)

#### T-LIFE-01: Fix Broken Images on Some Planets
**Size:** S (1-2h) | **Impact:** High
- Some planet pages show broken alien images
- Root cause: image_filename vs id mismatch (partially fixed)
- Verify all 47 aliens load correctly across all planet pages

#### T-LIFE-02: Vercel-Compatible Data Storage
**Size:** M (4-8h) | **Impact:** High (Blocker for deployment)
- SQLite doesn't work on Vercel Serverless
- **Options:**
  - A) Turso (SQLite at the Edge) — ~$0/month for our volume
  - B) Vercel Postgres — $0 hobby tier, 256MB
  - C) Static JSON export — 0 cost, but no dynamic alien creation
  - D) Keep VPS for API, Vercel for frontend
- **Recommendation:** A (Turso) or D (hybrid) — decision needed

#### T-LIFE-03: Complete 3 Missing Seed Aliens
**Size:** S (30min) | **Impact:** Low
- 3 aliens failed batch generation (k2-18-b key mismatch)
- Fix key in seed-aliens.json or re-run with correct world ID

### Priority 2

#### T-LIFE-04: More Seed Aliens (100+ total)
**Size:** M (4-6h) | **Impact:** Medium
- Add more JWST planets: GJ 1214 b, TOI-700 d, LP 791-18 d
- Generate 3 aliens per new world
- Cost: ~$0.075 per alien (Gemini lore + Flux image)

#### T-LIFE-05: Learn Section — MDX Articles
**Size:** M (8-12h) | **Impact:** Medium
- 5 starter articles: Europa, Enceladus, Titan, Mars, TRAPPIST-1e
- Content via AI + Cross-Check process (tested: 95% accuracy)
- MDX with custom components (InfoBox, Tooltip, SourceRef)

#### T-LIFE-06: Ecosystem Mode
**Size:** XL (30-40h) | **Impact:** High
- Design a 3-tier food chain (producer → consumer → predator)
- Each tier constrained by planet conditions
- Ecosystem balance scoring
- Visual food web diagram

### Priority 3

#### T-LIFE-07: 3D Alien Viewer
**Size:** L (20-30h) | **Impact:** High
- Three.js/R3F alien model viewer
- Procedural mesh from trait parameters
- Rotation, zoom, texture mapping
- Would replace/complement 2D images

#### T-LIFE-08: User Accounts + Collections
**Size:** L (16-24h) | **Impact:** Medium
- Auth (NextAuth or Clerk)
- Save aliens to account
- Public profiles + sharing
- Collection achievements

#### T-LIFE-09: Image Model Upgrade
**Size:** S (2-4h) | **Impact:** Medium
- Re-evaluate models quarterly (new releases: Flux Pro 1.2, SD4, etc.)
- Run eval pipeline: `npx tsx scripts/eval/run-all-providers.ts`
- Update `docs/exolife/IMAGE-MODELS.md` with results
- Migration guide in IMAGE-MODELS.md Section 5
