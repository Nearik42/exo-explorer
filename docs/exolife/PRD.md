# PRD — ExoLife Explorer v1

> Last updated: 2026-03-12 | Status: **V1 Complete, Gallery + Integration Live**

## 1. Summary

ExoLife Explorer ist ein Modul innerhalb der ExoExplorer-Plattform das die Frage "Wo könnte außerirdisches Leben existieren?" interaktiv, wissenschaftlich fundiert und visuell erlebbar macht. Nutzer können Habitabilitäts-Profile erkunden, eigene Alien-Lebensformen basierend auf echten Planetenbedingungen designen, KI-generierte Bilder ihrer Aliens erhalten, und eine Sammlung aufbauen.

## 2. Background

- **Europa Clipper** (NASA, gestartet 2024) wird ab ~2030 Daten über Europas Ozean liefern
- **JWST** liefert echte Exoplanet-Atmosphären-Spektren — Biosignaturen werden messbar
- **Kein vergleichbares Produkt** — kein interaktives Astrobiology + Alien Design Tool existiert
- AI-Bildgenerierung macht "Design Your Alien" mit visuellen Ergebnissen möglich

## 3. Objectives & Key Results

**North Star Metric:** "Aliens Designed" — vereint Education, Engagement, Alleinstellungsmerkmal.

| KR | Metrik | Status |
|----|--------|--------|
| KR1 | 9 kuratierte Starter-Welten | ✅ Done |
| KR2 | 6-Step Alien Designer mit AI-Bildern | ✅ Done |
| KR3 | 47 Seed-Aliens mit Lore + Bildern in DB | ✅ Done |
| KR4 | Integration mit ExoExplorer (A+B+C) | ✅ Done |
| KR5 | Alien Detail Pages mit Xenobiology Field Report | ✅ Done |
| KR6 | Gallery mit Filter + Sorting | ✅ Done |

## 4. Feature Inventory (Was gebaut ist)

### ExoLife Landing Page (`/life`) ✅
- 9 kuratierte Welten: Europa, Enceladus, Titan, Mars, TRAPPIST-1e, Proxima b, Kepler-442b, K2-18b, Ganymede
- Habitabilitäts-Scores pro Welt
- Links zu Planet-Profilen und Designer

### Design Your Alien (`/life/design-your-alien`) ✅
- **6-Step Wizard:** World → Biochemistry → Energy → Complexity → Locomotion → Senses
- Jeder Step zeigt nur wissenschaftlich plausible Optionen (Engine-gefiltert)
- **3 deterministische Engines:**
  1. `environment-engine.ts` — Planet → physikalische Constraints (Gravitation, Temp, Druck, Medium)
  2. `adaptation-engine.ts` — Traits → Creature Spec (Größe, Morphologie, Design-Varianten)
  3. `lore-generator.ts` — Traits + Constraints → Xenobiology Field Report (via Gemini/OpenAI)
- **AI Image Generation** via Flux Dev (fal.ai) — 2 Varianten zur Auswahl
- **Plausibility Score** (0-100) mit Reasoning

### Alien Cards & Gallery (`/life/gallery`) ✅
- Collectible Cards (AlienCard.tsx, 325 Zeilen) mit Canvas-Export
- Filter: World, Biochemistry, Complexity
- Sorting: Newest, Oldest, Score High/Low
- Pagination

### Alien Detail Pages (`/life/alien/[id]`) ✅
- Hero-Bild + Trait-Cards (Biochemistry, Energy, Complexity, Locomotion, Senses)
- Plausibility Meter (Fortschrittsbalken)
- **Xenobiology Field Report:**
  - Species Overview
  - Habitat
  - Biology
  - Behavior
  - Fun Fact
- Link zurück zur Gallery + zur Heimatwelt

### Seed Aliens (Batch-Generated) ✅
- 47 pre-generated Aliens über 16 Welten
- Jeder mit: Gemini-generierter Lore + Flux Dev Bild + Plausibility Score
- Gespeichert in SQLite DB (`data/aliens.db`)
- Bilder in `data/aliens/` (~48 PNGs)

### Integration mit ExoExplorer ✅
- **Phase A:** "What Could Live Here?" CTA Button auf 9 featured Planetenseiten
  - `planet-mapping.ts` — Maps Planet-Namen → ExoLife World IDs
- **Phase B:** Dynamic Worlds für ALLE 6.100+ Exoplaneten
  - `planet-to-world.ts` (334 Zeilen) — Konvertiert Planet-Daten → ExoLife World Parameters
  - Temperatur, Radius, Masse → Gravitation, Medium, Biochemie-Optionen
- **Phase C:** JWST Atmosphären → Biochemie-Filter
  - `atmosphere-constraints.ts` (173 Zeilen) — Echte JWST-Detektionen → erlaubte Traits
  - z.B. K2-18b (Water+Methane) → nur Carbon-Biochemie, Wasser-basierte Locomotion
- **Alien Gallery Carousel** auf Planetenseiten
  - `PlanetAlienGallery.tsx` — Horizontales Karussell mit Seed + User Aliens
  - Plausibility Badge (🟢/🟡/🔴) mit Reasoning
  - JWST Filter Banner ("Filtered by real observations")
  - Klick → Alien Detail Page

## 5. Scoring System

### Plausibility Score (0-100)
Berechnet in `alien-plausibility.ts`:
- **Basis:** World Habitability (0-40) — je nach wissenschaftlichen Daten
- **Biochemistry Bonus:** Carbon +15, Silicon +5, Ammonia +3
- **Energy Bonus:** Chemosynthesis +12, Photosynthesis +10, Radiation +5, Thermal +8
- **Complexity Penalty:** Single-cell +15, Colony +10, Multicellular +5, Complex 0
- **Locomotion Bonus:** Sessile +10, Swimming +8, Crawling +5, Floating +3
- **Senses Bonus:** Chemoreception +10, Thermosensing +8, Echolocation +5, Electroreception +3

Labels: 65+ "Highly Plausible" (🟢), 45-64 "Plausible/Speculative" (🟡), <45 "Unlikely" (🔴)

## 6. Image Generation — Model Evaluation & Selection

> Siehe `docs/exolife/IMAGE-MODELS.md` für die vollständige Model-Vergleichsübersicht.

**Aktuell:** Flux Dev (fal.ai) — bester Kompromiss aus Qualität, Kosten und Prompt-Adherence.

## 7. Data Architecture

### SQLite Database (`data/aliens.db`)
```sql
aliens (
  id TEXT PRIMARY KEY,
  params_hash TEXT UNIQUE,        -- SHA-256 der Trait-Kombination
  world, biochemistry, energy, complexity, locomotion, senses TEXT,
  plausibility INTEGER,
  plausibility_label TEXT,
  image_filename TEXT,            -- UUID.png in data/aliens/
  description, lore_name, lore_nickname, lore_summary,
  lore_habitat, lore_biology, lore_behavior, lore_fun_fact TEXT,
  environment_json, creature_spec_json TEXT,
  created_at TEXT
)
```

### Lore Generation
- **Primary:** Google Gemini 2.0 Flash (günstig, schnell, gute Qualität)
- **Fallback:** Deterministische Template-basierte Lore (wenn kein API Key)
- **Format:** Xenobiology Field Report (Name, Nickname, Summary, Habitat, Biology, Behavior, Fun Fact)

## 8. Backlog (Priorisiert)

| # | Feature | Effort | Impact | Status |
|---|---------|--------|--------|--------|
| 1 | Alien Gallery auf mehr Planetenseiten testen | S | Medium | ⬜ |
| 2 | More Seed Aliens (100+) | M | Medium | ⬜ |
| 3 | Ecosystem Mode — 3-Tier Food Chain Design | XL | High | ⬜ |
| 4 | 3D Alien Viewer (Three.js) | L | High | ⬜ |
| 5 | User Accounts + Collection Sharing | L | Medium | ⬜ |
| 6 | Learn Section — MDX Articles über Astrobiologie | M | Medium | ⬜ |
| 7 | Model Upgrade (wenn bessere Modelle verfügbar) | S | Medium | ⬜ |
