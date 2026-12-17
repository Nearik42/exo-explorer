# Tech Spec — ExoLife Explorer v1

> Last updated: 2026-03-12

## 1. Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    ExoLife Module (/life)                     │
│                                                              │
│  ┌──────────┐  ┌───────────┐  ┌──────────┐  ┌───────────┐  │
│  │ /life    │  │ /life/    │  │ /life/   │  │ /life/    │  │
│  │ Landing  │  │ design-   │  │ gallery  │  │ alien/    │  │
│  │          │  │ your-alien│  │          │  │ [id]      │  │
│  └────┬─────┘  └────┬──────┘  └────┬─────┘  └────┬──────┘  │
│       └──────────────┼──────────────┼──────────────┘         │
│                      │              │                         │
│  ┌───────────────────┴──────────────┴────────────────────┐   │
│  │              ExoLife Engine Layer                       │   │
│  │  environment-engine │ adaptation-engine │ plausibility  │  │
│  │  atmosphere-constraints │ planet-to-world │ lore-gen    │  │
│  └───────────────────┬───────────────────────────────────┘   │
│                      │                                        │
│  ┌───────────────────┴───────────────────────────────────┐   │
│  │              Data Layer                                │   │
│  │  SQLite (aliens.db) │ JSON (planet stats) │ Seed data  │  │
│  └───────────────────┬───────────────────────────────────┘   │
└──────────────────────┼────────────────────────────────────────┘
                       │
           ┌───────────┴───────────┐
           │    External APIs       │
           │  Flux Dev (fal.ai)     │  ← Image Generation
           │  Gemini (Google)       │  ← Lore Generation
           │  OpenAI (fallback)     │  ← Lore (wenn Gemini down)
           └───────────────────────┘
```

## 2. Engine Pipeline

### Step 1: Environment Engine (`environment-engine.ts`)
**Input:** World ID (z.B. "europa", "k2-18b")
**Output:** `EnvironmentConstraints`
```typescript
{
  gravity: number,          // in g
  surfaceTempK: [min, max], // Kelvin range
  pressureAtm: number,
  lightLevel: "none" | "dim" | "moderate" | "bright" | "extreme",
  medium: "vacuum" | "ice" | "ocean" | "atmosphere" | "lava",
  radiationLevel: "low" | "moderate" | "high" | "extreme",
  bodyFluidType: string,
  metabolismRate: string,
  maxCreatureSize: string,
  environmentDescription: string
}
```

### Step 2: Adaptation Engine (`adaptation-engine.ts`)
**Input:** `AlienParams` + `EnvironmentConstraints`
**Output:** `CreatureSpec`
```typescript
{
  sizeRange: string,
  morphology: string,
  skinType: string,
  colorScheme: string[],
  specialFeatures: string[],
  designVariants: string[],   // 2 prompt-ready descriptions
  visualTraits: string[],
  traitCompatibility: Record<string, "compatible" | "incompatible" | "neutral">
}
```

### Step 3: Plausibility Score (`alien-plausibility.ts`)
**Input:** `AlienParams`
**Output:** `{ score: number, label: string, reasoning: string[] }`

### Step 4: Atmosphere Constraints (`atmosphere-constraints.ts`)
**Input:** Planet name (nur für JWST-Planeten)
**Output:** Filtered trait options based on real JWST detections

### Step 5: Lore Generation (`lore-generator.ts`)
**Input:** `AlienParams` + `EnvironmentConstraints` + `CreatureSpec`
**Provider:** Gemini 2.0 Flash (primary), OpenAI o4-mini (fallback), Deterministic (offline)
**Output:** `AlienLore` (name, nickname, summary, habitat, biology, behavior, funFact)

### Step 6: Image Generation (`image-gen.ts`)
**Input:** `AlienParams` + `EnvironmentConstraints` + `CreatureSpec`
**Provider:** Flux Dev via fal.ai
**Output:** 2 image variants (Buffer[])
**Details:** See `docs/exolife/IMAGE-MODELS.md`

## 3. Dynamic World Generation (`planet-to-world.ts`)

Converts ANY exoplanet from NASA catalog to ExoLife world parameters:

```
Planet Data (temp, radius, mass, orbit)
    ↓
classifyPlanetType() → "hot-jupiter" | "super-earth" | "ice-giant" | ...
    ↓
generateWorldFromPlanet() → ExoLife World Config
    ↓
{
  id: "dynamic:{planet-name}",
  name: planet.name,
  gravity, tempRange, medium, pressure, light, radiation,
  allowedTraits: { biochemistry[], energy[], locomotion[], senses[] }
}
```

**Coverage:** All 6,100+ planets in NASA catalog.

## 4. API Routes

| Route | Method | Purpose |
|-------|--------|---------|
| `/api/life/generate-alien` | POST | Full alien generation (engine + lore + image) |
| `/api/life/aliens` | GET | List aliens (filter by world, biochemistry, etc.) |
| `/api/life/aliens/[id]` | GET | Single alien detail |
| `/api/life/aliens/[id]/image` | GET | Serve alien image (PNG) |
| `/api/life/planets` | GET | Available worlds for designer |

## 5. File Structure

```
src/
├── app/life/
│   ├── page.tsx                     # Landing (9 worlds)
│   ├── layout.tsx                   # ExoLife layout
│   ├── design-your-alien/
│   │   ├── page.tsx                 # 6-step wizard
│   │   └── result/page.tsx          # Generation result
│   ├── gallery/page.tsx             # All aliens collection
│   ├── alien/[id]/page.tsx          # Alien detail page
│   ├── learn/page.tsx               # MDX articles
│   └── [planet]/page.tsx            # Planet profile
├── components/life/
│   ├── AlienCard.tsx                # Collectible card (325 lines, canvas export)
│   ├── AlienCanvas.tsx              # Canvas rendering
│   ├── PlanetAlienGallery.tsx       # Carousel on planet pages
│   ├── HabitabilityScore.tsx        # Score visualization
│   ├── PlanetProfile.tsx            # Planet info display
│   ├── ConditionsGrid.tsx           # Environmental conditions
│   ├── BiosignatureCard.tsx         # Biosignature display
│   ├── AccordionExpert.tsx          # Expandable expert info
│   ├── ThemeProvider.tsx            # World-based theming
│   └── SourceRef.tsx                # Scientific source references
├── lib/life/
│   ├── environment-engine.ts        # World → Physical constraints
│   ├── adaptation-engine.ts         # Traits → Creature spec
│   ├── alien-plausibility.ts        # Plausibility scoring
│   ├── atmosphere-constraints.ts    # JWST → Trait filtering
│   ├── planet-to-world.ts           # Any planet → ExoLife world
│   ├── planet-mapping.ts            # Planet name → World ID
│   ├── lore-generator.ts            # AI lore generation
│   ├── image-gen.ts                 # Flux Dev image generation
│   ├── image-cache.ts               # Image caching logic
│   ├── db.ts                        # SQLite operations
│   └── types.ts                     # Shared types
├── data/life/
│   ├── alien-config.ts              # 9 worlds + 6-step wizard config
│   ├── alien-visuals.ts             # Visual mappings
│   ├── prompt-visuals.ts            # Image prompt building blocks
│   ├── planet-stats.ts              # Habitability stats per world
│   ├── themes.ts                    # World-based color themes
│   ├── seed-aliens.json             # 45 pre-generated trait combos
│   └── planets/                     # Individual planet JSON files
│       ├── europa.json
│       ├── enceladus.json
│       ├── titan.json
│       ├── mars.json
│       └── trappist-1e.json
└── scripts/
    ├── generate-seed-aliens.ts      # Generate trait combos
    ├── batch-generate-aliens.ts     # Batch: lore + images for all seeds
    └── eval/                        # Image model evaluation suite
        ├── prompt-adapter.ts        # Model-specific prompt formatting
        ├── run-all-providers.ts     # Multi-model comparison
        ├── run-ab-test.ts           # A/B prompt testing
        ├── criteria.md              # Scoring criteria
        └── test-set.json            # Fixed test combinations
```

## 6. Database

### SQLite (`data/aliens.db`)
- **ORM:** better-sqlite3 (synchronous, fast)
- **WAL Mode:** Enabled for concurrent reads
- **Indexes:** world, params_hash, plausibility, created_at
- **Dedup:** params_hash (SHA-256 of trait combination) prevents duplicates

### Image Storage
- **Location:** `data/aliens/{uuid}.png`
- **Served via:** `/api/life/aliens/[id]/image` (looks up filename from DB)
- **Cache:** Immutable (`Cache-Control: max-age=31536000`)

## 7. Integration Points (ExoLife ↔ ExoExplorer)

| Integration | File | Description |
|-------------|------|-------------|
| **A: CTA Button** | `planet-mapping.ts` | Maps 9 featured planets → ExoLife worlds |
| **B: Dynamic Worlds** | `planet-to-world.ts` | ANY planet → ExoLife world parameters |
| **C: JWST Filter** | `atmosphere-constraints.ts` | Real JWST data → allowed traits |
| **D: Galaxy Carousel** | `PlanetAlienGallery.tsx` | Shows aliens on planet detail pages |
| **E: Alien Detail** | `/life/alien/[id]` | Full alien page with lore |

## 8. Environment Variables

| Variable | Required | Purpose |
|----------|----------|---------|
| `FAL_KEY` | Yes (for images) | fal.ai API key for Flux Dev |
| `GEMINI_API_KEY` | Yes (for lore) | Google Gemini for lore generation |
| `OPENAI_API_KEY` | Optional | Fallback lore generation |
