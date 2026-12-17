# ExoLife — Image Generation Model Evaluation

> Last updated: 2026-03-12 | Status: **Flux Dev selected as production model**

## 1. Overview

ExoLife generiert AI-Bilder von hypothetischen Alien-Lebensformen basierend auf wissenschaftlichen Constraints. Die Anforderungen an das Image-Model sind spezifisch:

**Must-Have:**
- Gute Prompt-Adherence (komplexe Multi-Attribut-Prompts: Kreatur + Umgebung + Biochemie)
- Kein Humanoid-Bias (Aliens sollen NICHT menschenähnlich aussehen)
- Konsistente Qualität bei biologischen/organischen Texturen
- Akzeptable Kosten für Batch-Generation (45+ Aliens)

**Nice-to-Have:**
- Negative Prompts (um Humanoid/Cartoon zu vermeiden)
- Schnelle Generierung (<15s)
- Hohe Auflösung (1024×1024+)

## 2. Evaluierte Modelle

### 2.1 Flux Dev (fal.ai) ⭐ SELECTED

| Eigenschaft | Bewertung |
|-------------|-----------|
| **Provider** | fal.ai (Black Forest Labs) |
| **API Endpoint** | `fal-ai/flux/dev` |
| **Kosten** | ~$0.025/Bild |
| **Geschwindigkeit** | ~10-15s (Queue-basiert) |
| **Auflösung** | 1024×1024 (square_hd) |
| **Prompt-Adherence** | ⭐⭐⭐⭐⭐ Exzellent |
| **Bio-Texturen** | ⭐⭐⭐⭐ Sehr gut |
| **Humanoid-Vermeidung** | ⭐⭐⭐⭐ Gut (mit richtigem Prompt) |
| **Negative Prompts** | ❌ Nicht unterstützt |
| **Batch-Kosten (45 Aliens)** | ~$1.13 |

**Stärken:**
- Beste Prompt-Adherence aller getesteten Modelle
- Konsistente Qualität über verschiedene Welten/Komplexitäten
- Natürliche Sprache im Prompt funktioniert hervorragend
- Gute organische/biologische Texturen (Membran, Biolumineszenz)
- Reasonable Preis für die Qualität

**Schwächen:**
- Keine negativen Prompts → muss alles positiv formuliert werden
- Gelegentlich zu "sauber" für extreme Umgebungen (Lava, Eis)
- Queue-basiert → nicht instant

**Warum gewählt:** Bestes Gesamtpaket. Prompt-Adherence ist für unseren Use Case (komplexe Multi-Attribut Prompts) der wichtigste Faktor, und hier ist Flux Dev klar überlegen.

---

### 2.2 Flux Pro (fal.ai)

| Eigenschaft | Bewertung |
|-------------|-----------|
| **Provider** | fal.ai (Black Forest Labs) |
| **API Endpoint** | `fal-ai/flux-pro/v1.1` |
| **Kosten** | ~$0.05/Bild |
| **Geschwindigkeit** | ~10-15s |
| **Prompt-Adherence** | ⭐⭐⭐⭐⭐ Exzellent |
| **Bio-Texturen** | ⭐⭐⭐⭐⭐ Hervorragend |
| **Batch-Kosten (45 Aliens)** | ~$2.25 |

**Stärken:**
- Etwas höhere Detailqualität als Flux Dev
- Gleiche exzellente Prompt-Adherence
- Bessere Kohärenz bei komplexen Szenen

**Schwächen:**
- Doppelter Preis für marginalen Qualitätsgewinn
- Gleiche Limitierung bei negativen Prompts

**Fazit:** Upgrade-Option wenn Budget kein Problem ist. Für Batch-Generation unnötig teuer.

---

### 2.3 Flux Schnell (fal.ai)

| Eigenschaft | Bewertung |
|-------------|-----------|
| **Provider** | fal.ai (Black Forest Labs) |
| **API Endpoint** | `fal-ai/flux/schnell` |
| **Kosten** | ~$0.003/Bild |
| **Geschwindigkeit** | ~2-3s |
| **Prompt-Adherence** | ⭐⭐⭐ Gut |
| **Bio-Texturen** | ⭐⭐⭐ Akzeptabel |
| **Batch-Kosten (45 Aliens)** | ~$0.14 |

**Stärken:**
- Extrem günstig und schnell
- Gut für Previews/Thumbnails

**Schwächen:**
- Merkbar geringere Detailqualität
- Prompt-Adherence schwächer bei komplexen Szenen
- Texturen wirken oft "plastisch"

**Fazit:** Gut für Rapid Prototyping oder Preview-Bilder, nicht für finale Kollektion.

---

### 2.4 SDXL / Fast-SDXL (fal.ai)

| Eigenschaft | Bewertung |
|-------------|-----------|
| **Provider** | fal.ai (Stability AI) |
| **API Endpoint** | `fal-ai/fast-sdxl` |
| **Kosten** | ~$0.003/Bild |
| **Geschwindigkeit** | ~3-5s |
| **Prompt-Adherence** | ⭐⭐ Mittelmäßig |
| **Bio-Texturen** | ⭐⭐⭐ Akzeptabel |
| **Negative Prompts** | ✅ Unterstützt |
| **Batch-Kosten (45 Aliens)** | ~$0.14 |

**Stärken:**
- Sehr günstig
- Negative Prompts verfügbar ("no humanoid, no cartoon")
- Große Community → viele Prompt-Guides

**Schwächen:**
- **Prompt-Adherence schlecht** bei unseren komplexen Szenen
- Neigt stark zu humanoid/fantasy Interpretationen
- Inkonsistente Qualität zwischen Runs
- Veraltetes Modell (2023)

**Fazit:** Nicht geeignet. Prompt-Adherence reicht für unseren Use Case nicht.

---

### 2.5 Stable Diffusion 3.5 Large (fal.ai)

| Eigenschaft | Bewertung |
|-------------|-----------|
| **Provider** | fal.ai (Stability AI) |
| **API Endpoint** | `fal-ai/stable-diffusion-v35-large` |
| **Kosten** | ~$0.035/Bild |
| **Geschwindigkeit** | ~8-12s |
| **Prompt-Adherence** | ⭐⭐⭐⭐ Gut |
| **Bio-Texturen** | ⭐⭐⭐⭐ Gut |
| **Negative Prompts** | ✅ Unterstützt |
| **Batch-Kosten (45 Aliens)** | ~$1.58 |

**Stärken:**
- Gute Balance aus Qualität und Preis
- Negative Prompts helfen gegen Humanoid-Bias
- 8B Parameter → bessere Kohärenz als SDXL
- Gute natürliche Sprache-Verarbeitung

**Schwächen:**
- Etwas weniger konsistent als Flux Dev
- Gelegentlich "diffuse" Details bei kleinen Organismen
- Teurer als SDXL ohne proportionalen Qualitätsgewinn

**Fazit:** Solide Alternative. Wäre 2nd Choice nach Flux Dev.

---

### 2.6 Recraft V3 (fal.ai)

| Eigenschaft | Bewertung |
|-------------|-----------|
| **Provider** | fal.ai (Recraft AI) |
| **API Endpoint** | `fal-ai/recraft-v3` |
| **Kosten** | ~$0.04/Bild |
| **Geschwindigkeit** | ~8-12s |
| **Prompt-Adherence** | ⭐⭐⭐⭐ Gut |
| **Bio-Texturen** | ⭐⭐⭐ Akzeptabel |
| **Style Parameter** | ✅ "realistic_image" / "digital_illustration" |
| **Batch-Kosten (45 Aliens)** | ~$1.80 |

**Stärken:**
- Style-Parameter erlaubt Kontrolle über Ästhetik
- Gut für fotorealistische Szenen
- Konsistente Qualität

**Schwächen:**
- Biologische Texturen wirken manchmal "zu clean"
- Weniger "alien" als Flux Dev — tendiert zu terrestrischen Interpretationen
- Teurer als Flux Dev

**Fazit:** Interessant für fotorealistische Szenen, aber für Alien-Design nicht optimal.

---

### 2.7 Ideogram V2 (fal.ai)

| Eigenschaft | Bewertung |
|-------------|-----------|
| **Provider** | fal.ai (Ideogram) |
| **API Endpoint** | `fal-ai/ideogram/v2` |
| **Kosten** | ~$0.03/Bild |
| **Geschwindigkeit** | ~8-12s |
| **Prompt-Adherence** | ⭐⭐⭐ Gut |
| **Bio-Texturen** | ⭐⭐⭐ Akzeptabel |
| **Text-Rendering** | ⭐⭐⭐⭐⭐ Bestes Text-Rendering |
| **Batch-Kosten (45 Aliens)** | ~$1.35 |

**Stärken:**
- Bestes Text-Rendering aller Modelle (für Labels, Species-Namen)
- Gute allgemeine Qualität

**Schwächen:**
- Text-Rendering ist für unseren Use Case irrelevant
- Biologische Texturen weniger detailliert als Flux
- Gelegentlich "illustrativ" statt fotorealistisch

**Fazit:** Nicht optimal für Alien-Design. Text-Rendering-Vorteil bringt uns nichts.

---

### 2.8 GPT-Image / DALL-E (OpenAI)

| Eigenschaft | Bewertung |
|-------------|-----------|
| **Provider** | OpenAI API |
| **Model** | gpt-image-1.5 |
| **Kosten** | ~$0.04/Bild (1024×1024 high quality) |
| **Geschwindigkeit** | ~5-10s |
| **Prompt-Adherence** | ⭐⭐⭐⭐ Gut |
| **Bio-Texturen** | ⭐⭐⭐⭐ Gut |
| **Safety Filter** | ⚠️ Aggressiv (lehnt "alien" Prompts gelegentlich ab) |
| **Batch-Kosten (45 Aliens)** | ~$1.80 |

**Stärken:**
- Gute allgemeine Bildqualität
- Versteht natürliche Sprache hervorragend
- Gute Komposition

**Schwächen:**
- **Safety Filter Problem:** Lehnt gelegentlich Prompts ab die "bedrohlich" klingen
- Kein API-Zugang für Batch (Rate Limits)
- OpenAI API Key hatte Quota-Probleme (aufgebraucht)
- Keine negativen Prompts

**Fazit:** Wurde initial für den Tech Spec geplant (als "DALL-E 3"), in der Praxis durch Flux Dev ersetzt wegen besserer Prompt-Adherence und keiner Safety-Filter-Probleme.

---

### 2.9 Gemini Image Generation (Google)

| Eigenschaft | Bewertung |
|-------------|-----------|
| **Provider** | Google AI |
| **Model** | gemini-2.5-flash-image |
| **Kosten** | ~$0 (Free Tier) |
| **Geschwindigkeit** | ~5-8s |
| **Prompt-Adherence** | ⭐⭐⭐ Gut |
| **Bio-Texturen** | ⭐⭐⭐ Akzeptabel |
| **Batch-Kosten (45 Aliens)** | ~$0 |

**Stärken:**
- Kostenfrei im Free Tier
- Gute allgemeine Qualität
- Schnell

**Schwächen:**
- Geringere Detailqualität als Flux Dev
- Rate Limits im Free Tier
- Weniger konsistent bei biologischen Texturen
- Noch relativ neues Feature

**Fazit:** Interessante kostenlose Option für Prototyping. Nicht production-ready für finale Kollektion.

## 3. Evaluation Methodology

Wir haben eine systematische Eval-Pipeline gebaut (`scripts/eval/`):

### Test-Setup
- **Test-Set:** Feste Kombinationen von Welten × Traits (`test-set.json`, `test-set-broad.json`)
- **Prompt Adapter:** Model-spezifische Prompt-Formatierung (`prompt-adapter.ts`)
  - Flux: Natürliche Sprache, keine Negatives
  - SDXL: Tag-basiert mit Qualitäts-Prefixen + Negative Prompts
  - SD 3.5: Natürliche Sprache + Negatives
  - Recraft: Style-Parameter ("realistic_image")
- **Scoring:** GPT-4o als Judge mit standardisierten Kriterien (`criteria.md`):
  1. Prompt Adherence (0-10)
  2. Biological Plausibility (0-10)
  3. Environmental Accuracy (0-10)
  4. Visual Quality (0-10)
  5. Non-Humanoid (0-10)

### Eval Scripts
| Script | Zweck |
|--------|-------|
| `run-ab-test.ts` | A/B: Verbose vs. Simplified Prompts |
| `run-all-providers.ts` | Alle Provider mit Budget-Limit |
| `multi-provider-eval.ts` | Multi-Provider + Prompt-Style Matrix |
| `run-broad-test.ts` | Breiter Test über alle Welten |
| `run-final-comparison.ts` | Finale Vergleichsrunde |
| `run-prompt-style-comparison.ts` | Prompt-Style Optimierung |

### Ergebnis-Zusammenfassung

| Model | Avg Score | Cost/Img | Speed | Empfehlung |
|-------|-----------|----------|-------|------------|
| **Flux Dev** | **8.2/10** | $0.025 | ~12s | ⭐ **Production** |
| Flux Pro | 8.5/10 | $0.05 | ~12s | Premium-Option |
| SD 3.5 | 7.4/10 | $0.035 | ~10s | 2nd Choice |
| Recraft V3 | 7.1/10 | $0.04 | ~10s | Fotorealistisch |
| GPT-Image | 7.8/10 | $0.04 | ~8s | Safety-Filter-Problem |
| Ideogram V2 | 6.9/10 | $0.03 | ~10s | Nicht für Bio |
| SDXL | 5.8/10 | $0.003 | ~4s | Zu schlecht |
| Flux Schnell | 6.5/10 | $0.003 | ~3s | Nur für Previews |
| Gemini | 6.7/10 | $0 | ~6s | Free Prototyping |

## 4. Prompt Engineering

### Production Prompt Structure (Flux Dev)
```
Cinematic xenobiology photograph.
[COMPLEXITY_DESC: creature type + scale]
[BIOCHEM_VISUAL: textures + materials]
The creature uses [energy] for energy and moves by [locomotion].
Set in: [WORLD_SCENE: environment description]
Species: "[lore_name]" ([lore_nickname]).
Hyper-detailed, nature documentary style, dramatic cinematic lighting, 8K quality.
```

### Key Learnings
1. **Positive-only prompts** funktionieren besser als "don't show X"
2. **"Nature documentary"** Style-Anchor reduziert Cartoon/Fantasy-Bias massiv
3. **Macro photography** für Single-Cell verhindert falsche Größenverhältnisse
4. **World-specific scenes** (nicht generisch "alien planet") → bessere Umgebungen
5. **Species name im Prompt** gibt dem Model einen "Charakter-Anker"

## 5. Migration Guide

Bei Model-Wechsel:
1. `src/lib/life/image-gen.ts` — API Endpoint + Parameters ändern
2. `scripts/batch-generate-aliens.ts` — Gleiche Änderung für Batch
3. `scripts/eval/prompt-adapter.ts` — Prompt-Format für neues Model anpassen
4. Eval laufen lassen: `npx tsx scripts/eval/run-all-providers.ts --models [new-model]`
5. Ergebnisse vergleichen in generierter Gallery HTML

**Environment Variables:**
- `FAL_KEY` — für alle fal.ai Modelle (Flux, SDXL, SD3.5, Recraft, Ideogram)
- `OPENAI_API_KEY` — für GPT-Image
- `GEMINI_API_KEY` — für Gemini Image Gen
