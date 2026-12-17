# PRD — ExoExplorer Platform v4

> Last updated: 2026-03-12 | Status: **Phase 4 Complete, Phase 5 Planning**

## 1. Summary

ExoExplorer ist eine interaktive Exoplaneten-Forschungsplattform die alle bekannten Exoplaneten (~6.100+) visualisiert, mit Teleskop-Daten von TESS, Gaia und JWST anreichert, und ein Citizen-Science Discovery-System für Transit-Kandidaten bietet. Die Plattform kombiniert NASA/ESA-Daten mit eigenen Scoring-Algorithmen (Habitabilitäts-Score, ESI, Life Potential Index, Research Priority Score) in einem beginner-freundlichen Interface.

## 2. Contacts

| Rolle | Name | Verantwortung |
|-------|------|---------------|
| Product Owner | Erik (Nearik42) | Vision, Prioritäten, Review |
| AI Assistant / Dev | Gooper | Architektur, Implementierung, AI-Support |

## 3. Background

- NASA/ESA Exoplaneten-Katalog wächst rapide (TESS findet ~100+ pro Jahr)
- JWST liefert erstmals echte Atmosphären-Spektren von Exoplaneten
- Bestehende Tools (NASA Archive, Exoplanet.eu) sind tabellarisch und akademisch
- Citizen Science (Planet Hunters, Zooniverse) zeigt Bedarf an interaktiven Tools
- **Differenzierung:** Einzige Plattform die Habitabilität + JWST-Atmosphären + TESS-Discovery + Alien-Design in einem Interface vereint

## 4. Objectives & Key Results

**North Star:** Beginner-freundliche Exoplaneten-Exploration mit wissenschaftlicher Tiefe.

| KR | Metrik | Status |
|----|--------|--------|
| KR1 | 6.100+ Planeten mit interaktiven Visualisierungen | ✅ Done |
| KR2 | Habitabilitäts-Score + ESI für alle Planeten | ✅ Done |
| KR3 | TESS Light Curves für 16+ bestätigte Planeten | ✅ Done |
| KR4 | JWST Atmosphären für 11 Planeten (kuratiert) | ✅ Done |
| KR5 | Discovery Mode mit 1.778 TOI-Kandidaten | ✅ Done |
| KR6 | Vercel Deployment mit Custom Domain | ⬜ Pending |

## 5. Feature Inventory (Was gebaut ist)

### Phase 1: Core Platform ✅
- **Dashboard** (`/`) — Überblick, Stats, Featured Planets
- **Explorer** (`/explorer`) — Filterbarer Planeten-Katalog mit Pagination
- **Rankings** (`/rankings`) — Top-Planeten nach Hab-Score, ESI, Life Potential
- **Planet Detail** (`/planet/[id]`) — Vollständige Planetenseite mit:
  - Procedural Canvas-Planet (Farbe/Textur basierend auf Typ)
  - Planet Properties (beginner-friendly: "Radius: 1.07× Earth" statt "R=1.07")
  - Größenvergleich (Earth vs Planet)
  - Host Star Info (Gaia DR3 Cross-Reference)
  - Star Page (`/star/[hostname]`)
- **Search** — Globale Suche über alle Planeten
- **Favorites** (`/favorites`) — Lokale Favoriten (localStorage)
- **Compare** — Side-by-Side Vergleich von 2+ Planeten

### Phase 2: Multi-Telescope ✅
- **Gaia DR3 Cross-Reference** — Stern-Daten (Distanz, Magnitude, Spektraltyp) via TAP API
- **Research Priority Score** — Composite Score basierend auf Transit-Tiefe, Stern-Helligkeit, Erreichbarkeit
- **Multi-Telescope Tab** auf Planetenseiten

### Phase 3: JWST Atmospheres ✅
- **11 kuratierte JWST-Planeten** (`public/data/jwst-atmospheres.json`)
  - WASP-39 b, WASP-121 b, HD 189733 b, 55 Cancri e, K2-18 b, LHS 1140 b, TRAPPIST-1 b/c/e/f/g
- **Spektrum-Chart** mit 3 Views (Beginner/Standard/Expert) + Erklärungen
- **Life Potential Index** (0-100) — spekulativ aber labeled
- **JWST Badges** auf Planet-Karten
- **Molecule Detection Banner** — "Water ✅, CO₂ ✅, Methane ✅"

### Phase 4: Discovery Mode ✅
- **TOI Explorer** (`/discovery`) — 1.778 TESS Transit-Kandidaten
- **Light Curve Viewer** mit 3 Tabs:
  - Phase-Folded (Hauptansicht)
  - Raw Timeline
  - Individual Transits
- **37 pre-cached Lightcurves** (`public/data/discovery-cache/`)
- **Structured Assessment Panel** — Confidence Scoring für Kandidaten
- **Discovery Summary** (`/discovery/summary`)

### Data & Scoring Engines
- `hab-score.ts` — Habitabilitäts-Score (Temp 40%, Radius 25%, Mass 20%, HZ 15%)
- `life-potential.ts` — Life Potential Index (0-100, JWST-basiert)
- `research-score.ts` — Research Priority Score
- `format-utils.ts` — Zentralisierte beginner-friendly Formatierung

## 6. Design Principles

1. **Beginner-First:** Keine Single-Letter Abbreviations. "Temp: −4°C" statt "T_eq=269K"
2. **Icon + Text Label:** 🌡️ Temp: −4°C, 📏 Radius: 1.07× Earth
3. **Celsius > Kelvin, Light-years > Parsec**
4. **Progressive Disclosure:** Basis-Info sichtbar, Expert-Details klappbar
5. **Space-Ästhetik:** Dunkles Theme, Cyan/Purple Akzente, Glow-Effekte

## 7. Tech Stack (Aktuell)

| Bereich | Technologie |
|---------|-------------|
| Framework | Next.js 16 (App Router, Turbopack) |
| Styling | Tailwind CSS 4 + Custom Space Theme |
| Charts | Canvas 2D (custom), Recharts (Discovery) |
| Planets | Procedural Canvas (ProceduralPlanet.tsx) |
| Animation | Framer Motion |
| Icons | Lucide React |
| Data | NASA TAP API + Gaia DR3 TAP + JWST kuratiert |
| Caching | In-Memory + JSON File Cache |
| Hosting | Self-hosted (`next start` behind a reverse proxy) |

## 8. Backlog (Priorisiert)

| # | Feature | Effort | Impact |
|---|---------|--------|--------|
| 1 | Vercel Deployment + Custom Domain | S | High |
| 2 | More Discovery Lightcurves (200+) | M | Medium |
| 3 | Three.js 3D Planets | L | High |
| 4 | MAST On-Demand JWST Check | M | Medium |
| 5 | AI Transit Detection (ML Model) | XL | High |
| 6 | Classification Game + Achievements | L | Medium |
| 7 | User Accounts + Saved Assessments | L | Medium |

## 9. Integration mit ExoLife

ExoExplorer und ExoLife sind integriert (Monorepo). Siehe `docs/exolife/PRD.md`.
Integrationspunkte:
- "What Could Live Here?" CTA auf Planetenseiten → ExoLife Designer
- Alien Gallery Carousel auf Planetenseiten (47 Seed-Aliens mit Bildern)
- JWST Atmosphären → Biochemie-Filter (nur wissenschaftlich plausible Aliens)
- Dynamic World Generation für ALLE 6.100+ Planeten → ExoLife
