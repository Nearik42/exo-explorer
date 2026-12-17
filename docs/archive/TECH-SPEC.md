# Tech Spec — ExoExplorer Dashboard v1

## 1. Architecture Overview

```
┌─────────────────────────────────────────────────┐
│                   Browser                        │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐ │
│  │  Dashboard  │  │  Explorer  │  │  Rankings  │ │
│  │  (Charts)   │  │  (Detail)  │  │  (Table)   │ │
│  └──────┬─────┘  └──────┬─────┘  └──────┬─────┘ │
│         └───────────┬───┘───────────────┘        │
│              React Components (shadcn/ui)         │
└─────────────────────┬───────────────────────────┘
                      │
┌─────────────────────┴───────────────────────────┐
│              Next.js API Routes                   │
│  /api/planets  /api/planets/[id]  /api/hab-score │
└─────────────────────┬───────────────────────────┘
                      │
┌─────────────────────┴───────────────────────────┐
│         NASA Exoplanet Archive TAP API            │
│    https://exoplanetarchive.ipac.caltech.edu      │
└──────────────────────────────────────────────────┘
```

**Datenfluss:**
1. Next.js API Route fetcht Daten von NASA TAP API (server-side)
2. Daten werden gecacht (in-memory, 24h TTL)
3. React-Frontend rendert Charts + Planet-Cards
4. Hab-Score wird server-side berechnet

## 2. Tech Stack + ADRs

### ADR-001: Framework — Next.js 15
**Kontext:** Wir wollen ein modernes, hübsches Web-Dashboard. Streamlit sieht generisch aus.
**Optionen:**
- A) Streamlit — ✅ Schnell (1-2 Tage) / ❌ Ugly, kein Custom Design / 💰 Low effort
- B) Next.js 15 — ✅ Modernes UI, Dark Theme, Animationen / ❌ Mehr Aufwand / 💰 Medium effort
- C) Astro — ✅ Leicht, schnell / ❌ Weniger React-Ökosystem / 💰 Low-medium effort
**⭐ Empfehlung:** B) Next.js 15 (App Router)
**Konsequenzen:** Braucht Node.js, React-Kenntnisse (AI-assisted), mehr Setup

### ADR-002: UI Library — shadcn/ui + Tailwind CSS v4
**Kontext:** "Modern und hübsch" ist Kernziel. Space-Ästhetik.
**Optionen:**
- A) shadcn/ui — ✅ State of the Art 2026, beautiful dark mode / ❌ Setup nötig / 💰 Free
- B) Material UI — ✅ Bewährt / ❌ Sieht nach Google aus, nicht nach Space / 💰 Free
- C) Chakra UI — ✅ Gut / ❌ Weniger modern / 💰 Free
**⭐ Empfehlung:** A) shadcn/ui + Tailwind CSS
**Konsequenzen:** Copy-paste Components, sehr anpassbar, Dark Theme nativ

### ADR-003: Charts — Recharts
**Kontext:** Interaktive Scatter Plots für 6.100+ Datenpunkte.
**Optionen:**
- A) Recharts — ✅ React-native, performant, gut für Scatter / ❌ Weniger fancy als D3 / 💰 Free
- B) D3.js — ✅ Maximale Kontrolle / ❌ Steile Lernkurve, verbose / 💰 Free
- C) Plotly.js — ✅ Feature-reich / ❌ Bundle-Größe riesig (3MB+) / 💰 Free
- D) visx (Airbnb) — ✅ React + D3 sweet spot / ❌ Weniger Doku / 💰 Free
**⭐ Empfehlung:** A) Recharts (einfach, performant, React-native)
**Konsequenzen:** Für 6.100 Punkte reicht es. Upgrade auf visx/D3 wenn nötig.

### ADR-004: Planeten-Visualisierung
**Kontext:** Planeten sollen "hübsch" aussehen, nicht nur als Dots in Charts.
**Optionen:**
- A) CSS-Kreise mit Gradienten — ✅ Einfach, performant / ❌ Nicht fotorealistisch / 💰 Zero
- B) Canvas 2D — ✅ Mehr Kontrolle, Texturen möglich / ❌ Mehr Code / 💰 Low
- C) Three.js/R3F — ✅ 3D-Planeten, atemberaubend / ❌ Overkill für V1 / 💰 High effort
**⭐ Empfehlung:** A) CSS-Kreise für V1, mit Glow-Effekten + Farbcodierung nach Planetentyp
  - Hot Jupiter: Rot-Orange Gradient + Glow
  - Super-Earth: Grün-Blau
  - Ice Giant: Blau-Weiß
  - Gas Giant: Orange-Braun (Jupiter-Style)
  - Earth-like: Blau-Grün
**Konsequenzen:** Sieht gut aus, performant. 3D als V2-Upgrade möglich.

### ADR-005: Daten-Caching
**Kontext:** NASA API braucht ~2s pro Request. Nicht bei jedem Page Load.
**Optionen:**
- A) In-Memory Cache (Node.js) — ✅ Einfach / ❌ Verliert bei Restart / 💰 Zero
- B) SQLite — ✅ Persistent / ❌ Overhead für MVP / 💰 Low
- C) Redis — ✅ Schnell / ❌ Extra Service / 💰 Medium
**⭐ Empfehlung:** A) In-Memory + JSON-File Fallback
**Konsequenzen:** Erster Load langsam (~2s), danach instant. Restart = 1x neu fetchen.

## 3. Dependency Matrix

| Package | Version | Purpose | Maintenance |
|---------|---------|---------|-------------|
| next | 15.x | Framework | ✅ Aktiv (Vercel) |
| react | 19.x | UI | ✅ Aktiv (Meta) |
| tailwindcss | 4.x | Styling | ✅ Aktiv |
| shadcn/ui | latest | Components | ✅ Aktiv |
| recharts | 2.x | Charts | ✅ Aktiv |
| framer-motion | 12.x | Animationen | ✅ Aktiv |
| lucide-react | latest | Icons | ✅ Aktiv |

**Keine bekannten Inkompatibilitäten.** Alle Packages sind React 19 compatible.

## 4. File/Folder Struktur

```
exo-explorer/
├── src/
│   ├── app/
│   │   ├── layout.tsx          # Dark theme, Space-font, global styles
│   │   ├── page.tsx            # Dashboard (Home)
│   │   ├── explorer/
│   │   │   └── page.tsx        # Alle Planeten durchsuchen
│   │   ├── rankings/
│   │   │   └── page.tsx        # Habitabilitäts-Ranking
│   │   ├── planet/
│   │   │   └── [id]/
│   │   │       └── page.tsx    # Planet-Detail-Seite
│   │   └── api/
│   │       ├── planets/
│   │       │   └── route.ts    # GET /api/planets (cached NASA data)
│   │       └── hab-score/
│   │           └── route.ts    # GET /api/hab-score (rankings)
│   ├── components/
│   │   ├── ui/                 # shadcn/ui components
│   │   ├── charts/
│   │   │   ├── MassRadiusChart.tsx
│   │   │   ├── TempRadiusChart.tsx
│   │   │   └── DiscoveryTimeline.tsx
│   │   ├── planets/
│   │   │   ├── PlanetCard.tsx       # Hübsche Planet-Karte
│   │   │   ├── PlanetOrb.tsx        # CSS Planet-Visualisierung
│   │   │   ├── PlanetDetail.tsx     # Detail-Ansicht
│   │   │   └── PlanetTypeIcon.tsx   # Typ-basiertes Icon
│   │   ├── layout/
│   │   │   ├── Navbar.tsx
│   │   │   ├── Sidebar.tsx
│   │   │   └── Footer.tsx
│   │   └── filters/
│   │       ├── YearFilter.tsx
│   │       ├── MethodFilter.tsx
│   │       └── StarTypeFilter.tsx
│   ├── lib/
│   │   ├── nasa-api.ts         # NASA TAP API Client
│   │   ├── hab-score.ts        # Habitabilitäts-Score Berechnung
│   │   ├── planet-types.ts     # Klassifikation (Hot Jupiter, Super-Earth, etc.)
│   │   ├── cache.ts            # In-Memory Cache
│   │   └── types.ts            # TypeScript Types
│   └── styles/
│       └── globals.css         # Tailwind + Custom Space-Styles
├── public/
│   └── fonts/                  # Space-Mono oder ähnliche Fonts
├── package.json
├── tailwind.config.ts
├── next.config.ts
└── tsconfig.json
```

## 5. API Shapes

### NASA TAP API Query
```
GET https://exoplanetarchive.ipac.caltech.edu/TAP/sync?
  query=SELECT pl_name,pl_rade,pl_bmasse,pl_orbper,pl_eqt,
    sy_dist,disc_year,discoverymethod,st_spectype,
    pl_orbsmax,st_teff,st_rad,st_mass
  FROM pscomppars
  &format=json
```

### Internal API: GET /api/planets
```typescript
interface Planet {
  id: string;              // pl_name slugified
  name: string;            // pl_name
  radius: number | null;   // pl_rade (Erdradien)
  mass: number | null;     // pl_bmasse (Erdmassen)
  period: number | null;   // pl_orbper (Tage)
  temperature: number | null; // pl_eqt (Kelvin)
  distance: number | null; // sy_dist (Parsec)
  discoveryYear: number;   // disc_year
  discoveryMethod: string; // discoverymethod
  starType: string | null; // st_spectype
  semiMajorAxis: number | null; // pl_orbsmax (AU)
  starTemp: number | null; // st_teff (K)
  starRadius: number | null; // st_rad (Sonnenradien)
  type: PlanetType;        // Berechnet (s.u.)
  habScore: number | null; // 0-100
}

type PlanetType =
  | 'hot-jupiter'    // R > 6, T > 1000K
  | 'gas-giant'      // R > 6
  | 'neptune-like'   // R 2-6
  | 'super-earth'    // R 1.25-2
  | 'earth-like'     // R 0.5-1.25
  | 'sub-earth';     // R < 0.5
```

### Habitabilitäts-Score Algorithmus
```typescript
function calculateHabScore(planet: Planet): number {
  let score = 0;

  // Temperatur (40%) — optimal 200-330K, Erde=255K
  if (planet.temperature) {
    const tempDiff = Math.abs(planet.temperature - 265);
    score += Math.max(0, 40 - (tempDiff / 65) * 40);
  }

  // Radius (25%) — optimal 0.5-2.0 Erdradien
  if (planet.radius) {
    if (planet.radius >= 0.5 && planet.radius <= 2.0) {
      const radiusPenalty = Math.abs(planet.radius - 1.0);
      score += Math.max(0, 25 - radiusPenalty * 25);
    }
  }

  // Masse (20%) — optimal 0.1-10 Erdmassen
  if (planet.mass) {
    if (planet.mass >= 0.1 && planet.mass <= 10) {
      score += 20 * (1 - Math.log10(planet.mass + 1) / Math.log10(11));
    }
  }

  // Orbit in HZ (15%) — basierend auf Stern-Luminosität
  if (planet.semiMajorAxis && planet.starTemp && planet.starRadius) {
    const luminosity = Math.pow(planet.starRadius, 2) *
                       Math.pow(planet.starTemp / 5778, 4);
    const hzInner = Math.sqrt(luminosity / 1.1);
    const hzOuter = Math.sqrt(luminosity / 0.53);
    if (planet.semiMajorAxis >= hzInner && planet.semiMajorAxis <= hzOuter) {
      score += 15;
    }
  }

  return Math.round(score);
}
```

## 6. Design Konzept

### Farbpalette (Dark Space Theme)
- Background: `#0a0a1a` (Deep Space Black-Blue)
- Surface: `#12122a` (Dark Navy)
- Accent: `#6366f1` (Indigo — wie Sternlicht)
- Highlight: `#22d3ee` (Cyan — wie Nebula)
- Text: `#e2e8f0` (Soft White)
- Danger/Hot: `#ef4444` (Red)
- Success/Hab: `#22c55e` (Green)

### Planet-Orb Styles (CSS)
```css
.planet-orb {
  border-radius: 50%;
  box-shadow: 0 0 20px rgba(var(--planet-color), 0.4),
              inset -8px -4px 12px rgba(0,0,0,0.5);
  background: radial-gradient(circle at 30% 30%,
    var(--planet-highlight), var(--planet-color), var(--planet-shadow));
}

.planet-hot-jupiter {
  --planet-color: #f97316;
  --planet-highlight: #fbbf24;
  --planet-shadow: #7c2d12;
}

.planet-earth-like {
  --planet-color: #3b82f6;
  --planet-highlight: #93c5fd;
  --planet-shadow: #1e3a5f;
}
```

### Animationen
- Charts: Framer Motion fade-in auf Scroll
- Planet-Orbs: Subtle rotate Animation (CSS)
- Hover: Scale + Glow-Intensität erhöhen
- Page Transitions: Smooth fade

## 7. Build Order

| # | Task | Geschätzter Aufwand | Abhängigkeiten |
|---|------|-------------------|----------------|
| 1 | Next.js Projekt Setup + shadcn/ui + Tailwind | 30 min | — |
| 2 | NASA API Client + Caching | 1-2h | — |
| 3 | TypeScript Types + Planet Classification | 1h | #2 |
| 4 | Habitabilitäts-Score Algorithmus | 1-2h | #3 |
| 5 | Layout (Navbar, Dark Theme, Space-Font) | 1-2h | #1 |
| 6 | Dashboard Page (MassRadius + TempRadius Charts) | 2-3h | #2, #5 |
| 7 | Planet-Orb CSS Component | 1-2h | #3 |
| 8 | Explorer Page (Filter + Planet-Grid) | 2-3h | #3, #7 |
| 9 | Rankings Page (Hab-Score Table) | 1-2h | #4 |
| 10 | Planet Detail Page | 2-3h | #3, #7 |
| 11 | Animationen + Polish | 2-3h | #6-#10 |
| 12 | Responsive + Final Tweaks | 1-2h | #11 |

**Gesamt: ~15-25h Entwicklungszeit (1-2 Wochen)**

## 8. Risiken + Mitigationen

| Risiko | Mitigation |
|--------|-----------|
| Recharts bei 6.100 Punkten langsam | Canvas-Renderer aktivieren, oder nur gefilterte Daten |
| NASA API Downtime | JSON-File Fallback lokal |
| Hab-Score wissenschaftlich anfechtbar | Transparent dokumentieren, Quellen verlinken |
| Scope Creep (3D, Animationen) | Strict V1 Scope, V2 für Extras |
