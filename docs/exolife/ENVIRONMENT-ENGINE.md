# ExoLife Environment & Physics Engine — Complete Reference

> Last updated: 2026-03-13
> Files: `src/lib/life/environment-engine.ts`, `src/lib/life/habitat-niche.ts`, `src/lib/life/alien-plausibility.ts`

## Architecture Overview

```
NASA Exoplanet Archive (API)
    │
    ▼
Planet Data (radius, mass, temp, star type, etc.)
    │
    ├──► Environment Engine ──► EnvironmentConstraints
    │       (physics derivation)     │
    │                                ├──► Alien Designer Wizard (constrains trait options)
    │                                ├──► Plausibility Engine (scores trait combinations)
    │                                └──► Lore Generator (Gemini prompt context)
    │
    ├──► Habitat Niche System ──► HabitatNiche
    │       (bridges planet↔organism)    │
    │                                    ├──► Alien Detail Page (explains conditions)
    │                                    └──► Planet Detail Page (shows possible niches)
    │
    └──► Descriptions Engine ──► Planet Summary, Fun Facts
            (natural language)
```

---

## 1. Environment Engine (`environment-engine.ts`)

### Purpose
Deterministic physics constraints from planet data. **No API calls, no AI, no hallucination risk.** Pure TypeScript math.

### Data Sources

#### A. Curated Worlds (PLANET_PHYSICS)
Hand-researched physics for 9 featured worlds:

| World | Gravity | Temp Range (K) | Pressure (atm) | Light | Medium | Radiation | Water Status |
|-------|---------|----------------|-----------------|-------|--------|-----------|-------------|
| Europa | 0.134g | 90-110 | 1.5 | None | Liquid water | Extreme* | Confirmed |
| Enceladus | 0.011g | 75-200 | 0.5 | None | Liquid water | Moderate | Confirmed |
| Titan | 0.138g | 90-94 | 1.45 | Dim | Dense atmo | Shielded | Possible** |
| Mars | 0.38g | 130-308 | 0.006 | Moderate | Thin atmo | High | Possible |
| TRAPPIST-1 e | 0.93g | 230-290 | 1.0 | Moderate | Liquid water | High | Likely |
| Proxima b | 1.1g | 190-270 | 0.8 | Dim | Thin atmo | Extreme | Possible |
| Kepler-442b | 1.3g | 230-290 | 1.5 | Moderate | Liquid water | Moderate | Likely |
| K2-18b | 2.6g | 250-300 | 100 | Dim | Liquid water | Moderate | Confirmed |
| Ganymede | 0.146g | 70-152 | 0.8 | None | Liquid water | Moderate | Confirmed |

\* Europa: Jupiter's radiation belt bombards surface, but subsurface ocean is shielded by ice
\** Titan: Subsurface water-ammonia ocean possible, surface has liquid methane

**Known accuracy issues to review:**
- Europa pressure 1.5 atm: This is the **subsurface ocean** estimate, not surface (surface is near-vacuum). Correct for ocean life context.
- Enceladus pressure 0.5 atm: Rough estimate. Cassini data suggests the ocean may be at higher pressure.
- Proxima b radiation "extreme": Based on known superflare frequency, but if atmosphere exists, surface radiation would be lower.

#### B. Dynamic Worlds (API-derived)
For any exoplanet not in the curated list, physics are estimated from NASA catalog data:

| Parameter | Derivation Method | Accuracy |
|-----------|-------------------|----------|
| Gravity | `mass / radius²` (or radius alone as fallback) | ±20-50% |
| Temp Range | `eqTemp ± spread` (spread scales with temp) | ±30-50% (eq. temp ≠ surface temp) |
| Medium | From temp + radius (>4R⊕ → dense atmo, 200-340K + <2.5R⊕ → liquid water) | Rough |
| Pressure | From gravity × 0.8, clamped to 0.05-5 atm | Very rough |
| Light Level | From star temp (M<3600K→dim, G→moderate, >7200K→extreme-UV) | Fair |
| Radiation | From star type + planet temp | Rough |

**Known limitations:**
- **Equilibrium temp ≠ surface temp**: Eq. temp assumes no atmosphere. Venus eq. temp is 227K but surface is 737K.
- **No atmospheric composition data for most planets**: We guess medium from size/temp.
- **Tidally locked planets**: Many M-dwarf planets are tidally locked, meaning day/night sides have vastly different conditions. Our engine doesn't model this (temp range is planet-average).

### Derived Properties

From the raw physics, the engine computes:

| Property | Logic | Science Basis |
|----------|-------|---------------|
| Max Creature Size | gravity → size (low g = larger possible) | Square-cube law: structural limits scale with gravity |
| Structural Physics | gravity + medium → body plan description | Buoyancy + gravity determine skeleton needs |
| Metabolism Rate | avg temp → rate (cold = slow) | Arrhenius equation: reaction rates double per ~10K |
| Body Fluid Type | temp + medium → solvent | Water (>250K), ammonia-water (<250K), methane (<180K) |
| Breathing Method | atmosphere composition → gas exchange | Based on available oxidants/reductants |
| Movement Physics | gravity + medium + metabolism → locomotion | Buoyancy, viscosity, energy availability |

---

## 2. Habitat Niche System (`habitat-niche.ts`)

### Purpose
Bridges the gap between **planet-level data** (NASA) and **organism-level conditions**.

**Key insight:** Planet equilibrium temperature ≠ where life actually lives. On Earth, surface average is 15°C but life thrives from -20°C (Antarctic lakes) to 122°C (deep-sea vents).

### Niche Types

| Niche ID | Worlds | Temp Range | Key Feature |
|----------|--------|------------|-------------|
| hydrothermal-vent | Europa, Enceladus | 20-100°C | Tidal/volcanic heating, mineral chemistry |
| ice-water-interface | Europa, Enceladus, Ganymede | -2 to 4°C | Oxidant percolation from irradiated ice |
| methane-lake | Titan | -179°C | Liquid methane as solvent, azotosome membranes |
| subsurface-water | Titan | -97°C | Water-ammonia ocean 50-100km deep |
| subsurface-aquifer | Mars | -20 to 0°C | Briny water, perchlorate metabolism |
| cave-system | Mars | -20°C (stable) | Lava tubes, UV shielding, water ice |
| thermal-cracks | TRAPPIST-1 b, 55 Cnc e | 80-150°C | Rock insulation, 50-200m depth |
| upper-atmosphere | TRAPPIST-1 b (floating) | 0-100°C | If atmosphere exists, buoyant life |
| terminator-ocean | TRAPPIST-1 e | -10 to 25°C | Tidally locked day-night boundary |
| subsurface-ocean | Proxima b | Variable | Flare-shielded subsurface water |
| surface-ocean | Kepler-442b | ~15°C | Most Earth-like conditions known |
| hycean-ocean | K2-18b | 250-300K | H₂ atmosphere, DMS detection |
| hycean-subsurface | LHS 1140 b | Variable | Possible N₂ atmosphere, deep ocean |
| sandwiched-ocean | Ganymede | 250-280K | Ice-sandwiched ocean, own magnetosphere |
| temperate-cloud | WASP-39 b | 0-100°C (at altitude) | Airborne life in gas giant clouds |
| ultra-hot-cloud | WASP-121 b | 1500-2500K | Nightside, extreme exotic chemistry |
| glass-rain-layer | HD 189733 b | 200-400K (narrow band) | Extreme winds, silicate rain |
| magma-interface | 55 Cnc e | 500-800K | Magma-rock boundary, nightside |

### Scientific References for Key Claims

| Claim | Source |
|-------|--------|
| Europa subsurface ocean confirmed | Galileo mission magnetometer data (Kivelson et al. 2000) |
| Enceladus hydrothermal activity | Cassini INMS: H₂ + silica nanoparticles (Waite et al. 2017, Science) |
| Titan methane lakes confirmed | Cassini radar: Kraken Mare, Ligeia Mare, Ontario Lacus |
| Azotosome membranes hypothesis | Stevenson et al. 2015, Science Advances (Cornell) |
| Mars subsurface water | MARSIS radar (Orosei et al. 2018, Science) — debated |
| Mars lava tubes | HiRISE: Arsia Mons skylights confirmed |
| TRAPPIST-1 b no atmosphere | JWST MIRI: Greene et al. 2023, Nature |
| K2-18b DMS detection | JWST NIRSpec: Madhusudhan et al. 2023, ApJ Letters — debated |
| WASP-39 b atmosphere | JWST ERS: Rustamkulov et al. 2023, Nature |
| WASP-121 b metals in atmosphere | JWST: Mikal-Evans et al. 2023 |
| HD 189733 b silicate rain | Pont et al. 2013; models suggest MgSiO₃ condensation |
| Desulforudis audaxviator | Chivian et al. 2008, Science — lives 2.8km deep using radiolysis |
| Thermophile temp record | Takai et al. 2008: Methanopyrus kandleri at 122°C |

### Accuracy Assessment

| Category | Quality | Notes |
|----------|---------|-------|
| Solar System worlds (Europa, Enceladus, Titan, Mars, Ganymede) | ★★★★☆ | Based on mission data. Some details (pressure, exact temps) are estimates |
| Habitable zone exoplanets (TRAPPIST-1e, Kepler-442b, K2-18b) | ★★★☆☆ | JWST data for some. Atmosphere unknown for others. Niche conditions are informed speculation |
| Hot/uninhabitable exoplanets (WASP worlds, 55 Cnc e) | ★★☆☆☆ | Niches are highly speculative by definition. Accurately labeled as such |
| Dynamic worlds (auto-derived) | ★★☆☆☆ | Rough estimates from catalog data. No niche data available |

---

## 3. Plausibility Engine (`alien-plausibility.ts`)

### Scoring System

```
Score = Base Score (40% weight) + Trait Modifier (45% weight)
Max possible: 85% (hard cap — ET life remains unconfirmed)
Min: 5%
```

| Score Range | Label | Meaning |
|-------------|-------|---------|
| 65-85% | Highly Plausible | Traits well-matched to world; Earth analogues exist |
| 45-64% | Plausible | Reasonable combination; some traits suboptimal |
| 30-44% | Speculative | Several traits conflict with environment |
| 15-29% | Very Speculative | Major conflicts; would need unknown physics |
| 5-14% | Extremely Speculative | Almost all traits conflict; approaching fiction |

### Base Scores (per world)

Derived from scientific consensus on habitability. Worlds with confirmed water or energy sources score higher.

| World | Base Score (raw) | Weighted (40%) | Rationale |
|-------|-----------------|----------------|-----------|
| Europa | 70 | 28 | Confirmed ocean + confirmed energy (tidal) |
| K2-18b | 68 | 27 | Confirmed atmosphere + possible DMS |
| Kepler-442b | 65 | 26 | Best ESI, K-star stability |
| TRAPPIST-1 e | 63 | 25 | HZ, but flare exposure |
| Enceladus | 60 | 24 | Confirmed ocean + confirmed vents |
| Mars | 55 | 22 | Possible subsurface water, but thin atmo |
| LHS 1140 b | 55 | 22 | JWST promising, possible atmosphere |
| Proxima b | 45 | 18 | Nearest HZ planet, but superflares |
| Titan | 40 | 16 | Confirmed liquids, but completely alien chemistry |
| Ganymede | 38 | 15 | Ocean confirmed but ice-sandwiched |
| TRAPPIST-1 b | 15 | 6 | Too hot, no atmosphere confirmed |
| 55 Cnc e | 10 | 4 | Likely magma ocean |
| WASP worlds | 8-12 | 3-5 | Gas giants, no surface |

### Trait Modifiers

Each of the 5 trait categories (biochemistry, energy, complexity, locomotion, senses) has options with plausibility modifiers that are added to the base score.

**Example for Europa:**
- Carbon + Chemosynthesis + Single-cell + Swimming + Chemoreception → max modifier → ~80%
- Silicon + Photosynthesis + Complex + Floating + Electroreception → low modifier → ~25%

---

## 4. Batch-Generated Alien Environment Data

### The Two Formats Problem

**Engine format** (from `environment-engine.ts`):
```json
{ "gravity": 0.93, "surfaceTempK": [230, 290], "pressureAtm": 1.0 }
```

**Batch script format** (from `seed-aliens.json` → `batch-generate-aliens.ts`):
```json
{ "gravity": "~0.9g", "tempRange": "-20°C to 10°C", "pressure": "moderate-high" }
```

**Resolution:** `normalizeEnv()` in `AlienDossierPanels.tsx` converts batch format → engine format:
- Parses `"~0.9g"` → `0.9`
- Parses `"-20°C to 10°C"` → `[253, 283]` (Kelvin)
- Single value `"~230°C"` → `[483, 523]` (±20K range)
- Maps `"moderate-high"` → `1.5` atm

### Known Data Inconsistencies

| Issue | Status | Impact |
|-------|--------|--------|
| Batch env data doesn't match engine PLANET_PHYSICS | By design | Batch env = simplified seed data; engine = full physics. Niche system explains the gap |
| 3 missing aliens (k2-18-b key mismatch) | Open | seed-aliens.json has `k2-18-b` (hyphenated) but DB expects `k2-18b` |
| Some batch aliens have no traitCompatibility data | By design | Only wizard-generated aliens get full trait compat; batch aliens get plausibility score only |

---

## 5. File Inventory

| File | Lines | Purpose |
|------|-------|---------|
| `src/lib/life/environment-engine.ts` | ~310 | Physics derivation (curated + dynamic worlds) |
| `src/lib/life/habitat-niche.ts` | ~350 | Habitat niche system (organism↔planet bridge) |
| `src/lib/life/alien-plausibility.ts` | ~85 | Plausibility scoring with reasoning |
| `src/lib/descriptions.ts` | ~306 | Planet summaries, fun facts, field glossary |
| `src/components/life/AlienDossierPanels.tsx` | ~295 | Environment display + normalizeEnv() |
| `src/components/life/PossibleEnvironments.tsx` | ~85 | Planet page: possible niches display |
| `src/data/life/alien-config.ts` | varies | Trait options with plausibility modifiers |
| `src/data/life/seed-aliens.json` | varies | 45 curated alien definitions (15 worlds × 3) |
| `public/data/jwst-atmospheres.json` | ~200 | JWST atmospheric data for 11 planets |

---

## 6. Improvement Recommendations

### High Priority
1. **Cross-validate PLANET_PHYSICS temps with NASA eq. temps**: Some curated temp ranges may drift from latest catalog values
2. **Add WASP-16 b to PLANET_PHYSICS**: Currently only in habitat-niche but not in environment-engine curated list
3. **Review Proxima b atmosphere status**: Recent papers (2024-2025) suggest atmosphere less likely than previously thought
4. **Fix k2-18-b/k2-18b key mismatch** in seed-aliens.json

### Medium Priority
5. **Add tidal locking model**: Many M-dwarf planets are tidally locked → day/night temp difference should be modeled
6. **Atmosphere-aware temp correction**: Currently eq. temp is used directly. Greenhouse effect can add 50-500K (Venus-like)
7. **Add more solar system worlds**: Venus cloud layer, Callisto, Triton

### Low Priority
8. **Connect to live NASA TAP API**: Auto-update PLANET_PHYSICS when new data published
9. **Magnetosphere modeling**: Affects radiation shielding significantly
10. **Seasonal variation modeling**: For non-tidally-locked planets
