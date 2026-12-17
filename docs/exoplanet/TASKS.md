# ExoExplorer — Task Backlog

> Last updated: 2026-03-12

## Completed ✅

| Task | Phase | Description |
|------|-------|-------------|
| Dashboard + Explorer + Rankings | P1 | Core platform with 6,100+ planets |
| Planet Detail Pages | P1 | Full planet info, procedural orbs, Earth comparison |
| Search + Favorites + Compare | P1 | Global search, localStorage favorites, side-by-side |
| Procedural Canvas Planets | P1.5 | Type-based textures (Hot Jupiter, Ice Giant, etc.) |
| ESI + Hab-Score | P1.5 | Earth Similarity Index + custom Habitability Score |
| Beginner-friendly Labels | P1.5 | format-utils.ts — "Radius: 1.07× Earth" pattern |
| Gaia DR3 Cross-Reference | P2 | Star data via TAP API |
| Star Pages | P2 | /star/[hostname] with Gaia data |
| Research Priority Score | P2 | Composite score for observation feasibility |
| JWST Atmospheres (11 planets) | P3 | Curated DB + Spectrum Charts + Life Potential |
| Spectrum Chart (3 views) | P3 | Beginner/Standard/Expert with explanations |
| TESS Light Curves (16 planets) | P3 | Real NASA data, phase-folded + raw |
| Discovery Mode (1,778 TOIs) | P4 | TOI Explorer + Light Curve Viewer |
| 37 Pre-cached Lightcurves | P4 | discovery-cache/ with binned + raw data |
| Assessment Panel | P4 | Structured confidence scoring |

## Open Backlog

### Priority 1 (Next Sprint)

#### T-EX-01: Vercel Deployment
**Size:** S (2-4h) | **Impact:** High
- Configure Vercel project with environment variables
- Handle SQLite → need Turso or JSON export for ExoLife data
- Custom domain setup
- **Blocker:** SQLite doesn't work on Vercel Serverless (see ExoLife tasks)

#### T-EX-02: Batch Cache 200+ Lightcurves
**Size:** M (4-8h) | **Impact:** Medium
- Extend discovery-cache from 37 → 200+ candidates
- Priority: highest signal-to-noise TOIs first
- Script: Python lightkurve → JSON pipeline

### Priority 2

#### T-EX-03: Three.js 3D Planets
**Size:** L (16-24h) | **Impact:** High
- React Three Fiber integration
- Interactive globe with rotation
- Atmosphere glow, cloud layers, rings
- Type-based appearances (lava world, ocean world, etc.)

#### T-EX-04: MAST On-Demand JWST Check
**Size:** M (6-10h) | **Impact:** Medium
- Button on planet pages: "Check JWST Archive"
- Query MAST API for observations
- Show available datasets + links

### Priority 3

#### T-EX-05: AI Transit Detection
**Size:** XL (40h+) | **Impact:** High
- ML model trained on confirmed transits
- Apply to non-TOI star data
- Classification confidence + explanation

#### T-EX-06: Gamification
**Size:** L (20-30h) | **Impact:** Medium
- Classification game (real/fake transit)
- Training mode with known examples
- Achievements + leaderboard
- User accounts required

#### T-EX-07: Mobile Optimization Pass
**Size:** M (8-12h) | **Impact:** Medium
- Touch interactions for charts
- Responsive tables → cards
- Mobile navigation improvements
