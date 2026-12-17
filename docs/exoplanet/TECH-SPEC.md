# Tech Spec — ExoExplorer Platform v4

> Last updated: 2026-03-12

## 1. Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         Browser                              │
│                                                              │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌────────────┐  │
│  │ Dashboard │  │ Explorer │  │ Planet   │  │ Discovery  │  │
│  │ /         │  │ /explorer│  │ /planet/ │  │ /discovery │  │
│  │           │  │          │  │ [id]     │  │            │  │
│  └─────┬─────┘  └─────┬────┘  └─────┬────┘  └─────┬──────┘  │
│        └────────┬──────┘─────────────┘─────────────┘         │
│                 │                                             │
│  ┌──────────────┴───────────────────────────────────────┐    │
│  │  Shared: Navbar, ProceduralPlanet, Charts, format-utils│   │
│  └──────────────┬───────────────────────────────────────┘    │
└─────────────────┼────────────────────────────────────────────┘
                  │
┌─────────────────┴────────────────────────────────────────────┐
│                    Next.js 16 API Routes                      │
│  /api/planets         — NASA TAP Query + Cache                │
│  /api/planet          — Single Planet Lookup                  │
│  /api/planets/chart   — Optimized Chart Data                  │
│  /api/star            — Gaia DR3 Cross-Reference              │
│  /api/hab-score       — Habitability Score                    │
│  /api/refresh         — Cache Invalidation                    │
└─────────────────┬────────────────────────────────────────────┘
                  │
┌─────────────────┴────────────────────────────────────────────┐
│                    External Data Sources                       │
│  NASA Exoplanet Archive (TAP) │ Gaia DR3 (TAP)               │
│  JWST (curated JSON)          │ TESS TOI (cached)             │
└──────────────────────────────────────────────────────────────┘
```

## 2. Tech Stack

| Bereich | Technologie | Version | ADR |
|---------|-------------|---------|-----|
| Framework | Next.js | 16.x | App Router + Turbopack |
| Language | TypeScript | 5.x | Strict Mode |
| Styling | Tailwind CSS | 4.x | Custom Space Theme (`space-bg`, `space-accent`, etc.) |
| Animation | Framer Motion | 12.x | Page transitions, chart animations |
| Charts | Canvas 2D (custom) | — | Performanter als Recharts für 6.100+ Punkte |
| Charts (Discovery) | Recharts | 2.x | Light curves, assessment charts |
| Icons | Lucide React | latest | Konsistentes Icon-System |
| URL State | nuqs | latest | Shareable filter states |
| MDX | @next/mdx | latest | Learn-Artikel (ExoLife) |

### ADR Updates (vs. Original Spec)
- **ADR-001:** Next.js 15 → **Next.js 16** (mit Turbopack, async params)
- **ADR-003:** Recharts → **Canvas 2D** für Haupt-Charts (Performance bei 6.100 Punkten)
- **ADR-004:** CSS-Kreise → **Procedural Canvas** (`ProceduralPlanet.tsx`) mit Typ-basierten Texturen

## 3. Data Pipeline

### NASA Exoplanet Archive
- **Endpoint:** `https://exoplanetarchive.ipac.caltech.edu/TAP/sync`
- **Query:** ADQL via TAP API (JSON response)
- **Cache:** In-Memory (24h TTL) + JSON File Fallback (`public/data/planets-cache.json`)
- **Fields:** pl_name, hostname, pl_rade, pl_bmasse, pl_eqt, pl_orbper, pl_orbsmax, disc_year, discoverymethod, sy_dist, st_teff, st_rad, st_mass

### Gaia DR3
- **Endpoint:** `https://gea.esac.esa.int/tap-server/tap/sync`
- **Cross-Reference:** Star name → Gaia source_id → Parallax, Magnitudes, Spectral Type
- **Implementation:** `gaia-api.ts`

### JWST Atmospheres
- **Source:** Kuratierte Datenbank (`public/data/jwst-atmospheres.json`)
- **11 Planeten** mit detektierten Molekülen, Referenzen, Surface Temp
- **Update-Prozess:** Manuell bei neuen JWST-Veröffentlichungen

### TESS Discovery
- **TOI Catalog:** 1.778 Kandidaten (gecacht)
- **Light Curves:** 37 pre-cached in `public/data/discovery-cache/`
- **Format:** `{toi, tid, period_days, transit_depth_pct, raw: {time, flux}, binned: {phase, flux}}`

## 4. Scoring Algorithmen

### Habitability Score (`hab-score.ts`)
```
Score = T_weight(40%) + R_weight(25%) + M_weight(20%) + HZ_weight(15%)
T_weight: Gaussian around 200-330K
R_weight: Gaussian around 0.5-2.0 R_earth
M_weight: Gaussian around 0.1-10 M_earth
HZ_weight: Binary (in/out) based on orbit + star luminosity
```

### ESI — Earth Similarity Index
```
ESI = (1 - |R-1|/max)^w_R × (1 - |ρ-1|/max)^w_ρ × (1 - |T-288|/max)^w_T × (1 - |v_e-1|/max)^w_v
```

### Research Priority Score (`research-score.ts`)
Composite of: Transit depth, Star brightness (V-mag), JWST feasibility, Existing TESS data

### Life Potential Index (`life-potential.ts`)
0-100, based on: Temperature range, Atmosphere indicators, Water potential, Energy sources
**Always labeled as "Speculative"**

## 5. Key File Structure

```
src/
├── app/
│   ├── page.tsx                    # Dashboard
│   ├── explorer/page.tsx           # Planet catalog
│   ├── rankings/page.tsx           # Top planets
│   ├── favorites/page.tsx          # Saved planets
│   ├── planet/[id]/page.tsx        # Planet detail (1,100 lines)
│   ├── star/[hostname]/page.tsx    # Star detail
│   ├── discovery/page.tsx          # TOI Explorer
│   ├── discovery/summary/page.tsx  # Discovery summary
│   └── api/                        # API routes
├── components/
│   ├── charts/                     # MassRadius, TempRadius, LightCurve, Timeline
│   ├── planets/                    # PlanetCard, PlanetOrb, ProceduralPlanet
│   ├── atmosphere/                 # JWST Section, Spectrum Chart, Life Potential
│   ├── discovery/                  # Candidate List/Detail, Assessment, LightCurve
│   └── layout/Navbar.tsx
├── lib/
│   ├── nasa-api.ts                 # NASA TAP client
│   ├── gaia-api.ts                 # Gaia DR3 client
│   ├── hab-score.ts                # Habitability scoring
│   ├── life-potential.ts           # Life Potential Index
│   ├── research-score.ts           # Research Priority
│   ├── format-utils.ts             # Beginner-friendly formatting
│   ├── jwst-data.ts                # JWST data loader
│   ├── lightcurve-data.ts          # TESS lightcurve loader
│   ├── discovery-data.ts           # TOI catalog
│   └── types.ts                    # Shared TypeScript types
└── data/
    └── life/                       # → see ExoLife Tech Spec
```

## 6. Performance Considerations

- **Canvas Charts** statt SVG/Recharts für 6.100+ Datenpunkte
- **Pagination** (50/page) in Explorer
- **In-Memory Cache** für NASA API (verhindert redundante Requests)
- **JSON File Cache** als Fallback (kein Cold Start nach Restart)
- **Image Optimization:** ProceduralPlanet rendert einmal, cached in Canvas

## 7. Deployment

### Aktuell: self-hosted
- `next start` behind an nginx reverse proxy with TLS (see `docs/DEPLOYMENT.md`)

### Geplant: Vercel
- Automatic deployments from `main` branch
- Environment: `NEXT_PUBLIC_*` für Client-side Config
- Edge Functions für API Routes
- **Caveat:** SQLite (ExoLife DB) funktioniert nicht auf Vercel Serverless
  - Option A: Turso (SQLite at the Edge)
  - Option B: Vercel Postgres
  - Option C: Static export der Alien-Daten als JSON
