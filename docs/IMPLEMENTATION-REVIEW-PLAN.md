# ExoExplorer + ExoLife — Implementation Review & Execution Plan

> Datum: 2026-03-12
> Ziel: Review-Erkenntnisse zuerst festhalten und danach schrittweise, nachvollziehbar und testbar umsetzen.

## 1) Baseline

- Build-Status vor Änderungen: `npm run build` erfolgreich.
- Bekannte Tooling-Lücke: `npm run lint` ist aktuell falsch verdrahtet (`next lint` unter Next 16).
- Scope dieses Plans: primär Bildqualität/-Passung für ExoLife, inkl. Engine-/Constraint-/Cache-Themen und Integrationskanten zu ExoExplorer.

## 2) Kernbefunde (aus Review)

1. Dynamic Worlds fallen bei der Bildgenerierung auf Earth-Fallback zurück (falsche Physik im Prompt/Lore).
2. JWST- und Dynamic-Constraints werden noch nicht verpflichtend serverseitig bewertet/eingeordnet.
3. Prompting enthält widersprüchliche Signale (teilweise humanoid/zu "concept art").
4. Caching ist nicht generation-versioniert (alte Bilder bleiben trotz Prompt-Verbesserungen).
5. Batch-Pipeline kann ID/Image-Filename inkonsistent schreiben.
6. JWST-Molekülkontext wird im Planet-Carousel nicht vollständig durchgereicht.

## 3) Umsetzungsprinzip (wichtig für Fehlersuche)

- Änderungen nur in kleinen, isolierten Schritten.
- Nach jedem Schritt: Build-Check + gezielte Funktionsprüfung.
- Bei Fehlern: im Abschnitt "Execution Log" exakt dokumentieren:
  - Was wurde geändert?
  - Was ist gebrochen?
  - Wahrscheinliche Ursache?
  - Konkrete Korrektur?

## 4) Step-by-Step TODOs

## Schritt 1 — Dynamic-World-Physik serverseitig korrekt ableiten

- **Änderung:** Environment-Ableitung für `dynamic:*`-Welten aus echten Planetdaten statt Earth-Fallback.
- **Dateien (geplant):**
  - `src/lib/life/environment-engine.ts`
  - `src/app/api/life/generate-alien/route.ts`
- **Risiko:** Medium (kann bestehende Generierungspfade verändern).
- **Verifikation:**
  - Build erfolgreich.
  - Für `dynamic:*`-Welt unterscheiden sich `env.gravity/temp/medium` klar vom Earth-Fallback.

## Schritt 2 — Soft Constraints + harte wissenschaftliche Einordnung (Server)

- **Änderung:** Dynamic-World- und JWST-Constraints serverseitig verpflichtend prüfen und einordnen (ohne kreative Kombinationen hart zu blockieren).
- **Dateien (geplant):**
  - `src/app/api/life/generate-alien/route.ts`
  - `src/app/life/design-your-alien/page.tsx`
  - `src/app/life/design-your-alien/result/page.tsx`
  - ggf. neues serverseitiges JWST-Constraint-Helper-Modul.
- **Risiko:** Medium (mehr Bewertungslogik und UI-Zustände, aber kein Blockier-Risiko).
- **Verifikation:**
  - Nutzer kann weiterhin kreativ kombinieren.
  - Ergebnis enthält bei unplausiblen Kombinationen klare wissenschaftliche Begründung + Alternativvorschläge.

## Schritt 3 — Prompt-Pipeline schärfen

- **Änderung:** Widersprüche/Anthropomorphismus reduzieren, physics-first Prompting stärken.
- **Dateien (geplant):**
  - `src/lib/life/adaptation-engine.ts`
  - `src/lib/life/image-gen.ts`
  - optional `src/data/life/prompt-visuals.ts`
- **Risiko:** Medium (visueller Stil kann sich deutlich ändern).
- **Verifikation:**
  - Prompt enthält keine humanoid-anleitenden Formulierungen mehr.
  - Generierung läuft weiterhin stabil.

## Schritt 4 — Bild-Cache versionieren

- **Änderung:** Generation-Version in DB/Hash aufnehmen, damit Prompt-/Model-Änderungen neue Ergebnisse erzeugen.
- **Dateien (geplant):**
  - `src/lib/life/db.ts`
  - `src/app/api/life/generate-alien/route.ts`
- **Risiko:** Medium-High (Schema-Migration + Cache-Verhalten).
- **Verifikation:**
  - Migration ohne Datenverlust.
  - Neue Version triggert neue Generierung statt Altbild-Rückgabe.

## Schritt 5 — Datenkonsistenz & Integrationsfixes

- **Änderung A:** Batch-Script schreibt konsistent `id` und `image_filename`.
- **Änderung B:** JWST-Moleküle in Planet-Gallery-Kontext sichtbar machen.
- **Dateien (geplant):**
  - `scripts/batch-generate-aliens.ts`
  - `src/app/planet/[id]/page.tsx`
- **Risiko:** Low-Medium.
- **Verifikation:**
  - Keine neue ID/Filename-Divergenz.
  - Planet-Carousel zeigt JWST-Hinweise wenn Daten vorhanden.

## Schritt 6 — Result/Detail vereinheitlichen + Export in Detailseite

- **Änderung:** Detailseite (`/life/alien/[id]`) funktional auf Ergebnisseite-Niveau bringen.
- **Dateien (geplant):**
  - `src/app/life/alien/[id]/page.tsx`
  - `src/components/life/AlienCard.tsx`
  - `src/components/life/AlienCanvas.tsx`
- **Risiko:** Medium (größere UI-Erweiterung, potenzielle Rendering-Regressions).
- **Verifikation:**
  - Detailseite bietet Card-Export/Sharing.
  - Environment-/Trait-Analyse ist in beiden Views konsistent sichtbar.

## Schritt 7 — UX-Hotfixes aus Screenshot-Review

- **Änderung:** Hydration-Konsole entschärfen, Favicon-404 beheben, `dynamic:` aus sichtbaren Namen entfernen.
- **Dateien (geplant):**
  - `src/app/layout.tsx`
  - `src/app/favicon.ico`
  - `src/lib/life/world-display.ts`
  - `src/lib/life/lore-generator.ts`
  - `src/app/api/life/generate-alien/route.ts`
  - betroffene UI-Komponenten.
- **Risiko:** Low-Medium.
- **Verifikation:**
  - Kein 404 auf `/favicon.ico`.
  - Neue Lore/Labels zeigen keinen `dynamic:`-Prefix mehr.

## Schritt 8 — Shared Dossier + Datenpersistenz härten

- **Änderung A:** Gemeinsame Dossier-Panels für Result- und Detailansicht, um Inhaltssynchronität zu erzwingen.
- **Änderung B:** Alien-Speicherung ohne Überschreiben bei gleichen Traits (Versionierung statt Replace).
- **Änderung C:** Wiederherstellung verwaister Alien-Bilder als Legacy-Archiveinträge.
- **Dateien (geplant):**
  - `src/components/life/AlienDossierPanels.tsx`
  - `src/app/life/design-your-alien/result/page.tsx`
  - `src/app/life/alien/[id]/page.tsx`
  - `src/lib/life/db.ts`
  - `scripts/restore-orphan-aliens.ts`
- **Risiko:** Medium.
- **Verifikation:**
  - Beide Views zeigen dieselben Kern-Panels (Lore, Traits, Science, Environment).
  - Alte Datensätze werden bei Neugenerierung nicht mehr überschrieben.
  - Verwaiste Bilddateien sind wieder in Galerie/API sichtbar.

## 5) Execution Log

- [x] Schritt 1 umgesetzt
- [x] Schritt 2 umgesetzt
- [x] Schritt 3 umgesetzt
- [x] Schritt 4 umgesetzt
- [x] Schritt 5 umgesetzt
- [x] Schritt 6 umgesetzt
- [x] Schritt 7 umgesetzt
- [x] Schritt 8 umgesetzt

### Log-Template (pro Schritt ausfüllen)

- **Änderung:**
- **Build/Checks:**
- **Falls Bruch:**
  - Symptom:
  - Ursache:
  - Fix:

### Schritt 1 — Ergebnis

- **Änderung:**
  - `environment-engine` um `deriveEnvironmentFromPlanet(planet)` erweitert.
  - `generate-alien` API löst bei `dynamic:*` nun realen Katalog-Planeten auf und nutzt dessen Environment-Ableitung.
  - Response enthält `warnings` + `dynamicWorldResolved` für bessere Nachvollziehbarkeit.
- **Build/Checks:**
  - `npm run build` erfolgreich.
  - Stichprobe mit `LHS 1140 b`: dynamische Ableitung liefert andere Physikwerte als Dynamic-Fallback.
- **Falls Bruch:**
  - Symptom: lokaler Node-Snippet-Check mit `node --input-type=module` schlug fehl.
  - Ursache: ESM-Auflösung ohne TS-Resolver bei Imports in `nasa-api.ts`.
  - Fix: Verifikationsskript mit `npx tsx` ausgeführt.

### Schritt 2 — Ergebnis

- **Änderung:**
  - `generate-alien` API erzeugt jetzt `scienceFeedback` (Level, Konfliktpunkte, Warnungen, Empfehlungen) aus:
    - Dynamic-World-Physik/Traits
    - JWST-Atmosphärenkontext
    - Trait-Compatibility aus der Adaptation Engine
  - Wizard (`design-your-alien`) entfernt harte Dynamic-Filter/Disable-Logik:
    - Alle Optionen bleiben kreativ wählbar.
    - Scientific Guidance wird als Badges (`Physics`, `speculative`, `JWST`, `evidence conflict`) angezeigt.
  - Result-Page zeigt neues Panel `Scientific Context` mit Einordnung + konkreten Verbesserungsvorschlägen.
- **Build/Checks:**
  - `npm run build` erfolgreich.
- **Falls Bruch:**
  - Symptom: TypeScript-Fehler in API (`string` statt `DynamicWorldType`).
  - Ursache: zu allgemeiner Typ für `dynamicWorldType`.
  - Fix: korrekten Typ aus `planet-to-world` importiert und durchgezogen.

### Schritt 3 — Ergebnis

- **Änderung:**
  - `adaptation-engine` Prompt-Varianten für `complex` auf strikt non-humanoid umgebaut (keine face/upright/human cues).
  - `image-gen` Prompttexte auf wissenschaftlich-dokumentarischen Stil geschärft:
    - weniger „concept art/fantasy“
    - explizit non-humanoid
    - keine künstlichen Strukturen/Tech/Textoverlays
- **Build/Checks:**
  - `npm run build` erfolgreich.
- **Falls Bruch:**
  - Symptom: kein Bruch aufgetreten.
  - Ursache: n/a
  - Fix: n/a

### Schritt 4 — Ergebnis

- **Änderung:**
  - DB um `generation_version` erweitert (inkl. Migration für Bestands-DBs).
  - `findAlienByParams` berücksichtigt die aktuelle Generation-Version (`CURRENT_IMAGE_GENERATION_VERSION = 2`).
  - `saveAlien` speichert/aktualisiert die Generation-Version mit.
  - `generate-alien` API schreibt die Version bei Persistierung mit.
- **Build/Checks:**
  - `npm run build` erfolgreich.
  - DB-Check: Spalte vorhanden; Bestandsdaten aktuell in Bucket `generation_version=1` (werden bei Neu-Generierung auf Version 2 gehoben).
- **Falls Bruch:**
  - Symptom: kein Bruch aufgetreten.
  - Ursache: n/a
  - Fix: n/a

### Schritt 5 — Ergebnis

- **Änderung:**
  - `scripts/batch-generate-aliens.ts`: `alienId` wird pro Alien nur einmal erzeugt und sowohl für DB-`id` als auch Dateiname genutzt (kein Mismatch durch Doppel-UUID).
  - `planet/[id]`: JWST-detektierten Moleküle werden aus `jwst-data` extrahiert und an `PlanetAlienGallery` weitergereicht.
- **Build/Checks:**
  - `npm run build` erfolgreich.
- **Falls Bruch:**
  - Symptom: kein Bruch aufgetreten.
  - Ursache: n/a
  - Fix: n/a

## 6) Post-Implementation Hotfixes (2026-03-12)

- **Issue A:** Result-Seite zeigte bei Bildfehler nur generische Meldung.
  - **Fix:** API liefert normalisierte Fehlercodes + `errorMessage` + `errorDetails`; Result-UI mappt diese differenziert (u.a. `no_fal_key`, Timeout) und behält Science-/Trait-Kontext trotz Fehler bei.
- **Issue B:** Ausführliche Alien-Detailansicht wirkte \"weg\".
  - **Ursache:** Gallery verlinkte auf Designer-Result-Route statt auf `/life/alien/[id]`.
  - **Fix:** Gallery-Link auf echte Detailseite zurückgestellt.
- **Issue C:** Plausibility-Text war zu generisch.
  - **Fix:** Result-Seite zeigt jetzt konfliktierende Traits (`unusual`/`implausible`) direkt im Plausibility-Block.

## 7) Screenshot-Review Umsetzung (2026-03-12, Folgeiteration)

- **Issue D:** Detailseite wirkte "zu dünn" und hatte keine Card-/Export-Actions.
  - **Fix:** `/life/alien/[id]` erweitert um:
    - `Collectible Card Export` (mit bestehender `AlienCard` inkl. Save/Share)
    - `Download PNG` + `Copy Link`
    - `Environment Snapshot` (K, °C, Druck, Gravity, Lichtintensität)
    - `Scientific Trait Compatibility` aus persistierter `creature_spec_json`-Analyse.
- **Issue E:** Sichtbarer `dynamic:`-Prefix in Namen/Lore.
  - **Fix:** zentrales `world-display` Helper-Modul eingeführt; Lore-Prompting und UI-Anzeige bereinigt (`formatWorldLabel`, `cleanDynamicText`).
- **Issue F:** Hydration-Warnung und Favicon-404.
  - **Fix:** `suppressHydrationWarning` am Root-`<html>` gesetzt und `src/app/favicon.ico` ergänzt.
- **Issue G:** Lokaler Runtime-Fehler bei `/api/life/generate-alien` (`SQLITE_IOERR_SHORT_READ`).
  - **Ursache:** SQLite-Journalzugriff (`WAL`) scheitert auf Host/Dateisystem; Cache-Lookups warfen dadurch `internal`.
  - **Fix:** DB-Initialisierung mit Fallback auf `DELETE` + API-Route gegen DB-Ausfälle gehärtet:
    - Cache/Persist-Fehler werden als Warnungen behandelt (kein Totalabbruch der Bildgenerierung).
    - Ergebnis wird weiterhin geliefert (`warnings` im Response), auch wenn DB gerade nicht sauber lesbar ist.

- **Build/Checks:**
  - `npm run build` erfolgreich nach den Folgeänderungen.
- **Falls Bruch:**
  - Symptom: kein funktionaler Bruch in Build.
  - Ursache: n/a
  - Fix: n/a

## 8) Persistenz & Wiederherstellung (2026-03-12, aktuelle Runde)

- **Issue H:** Nutzerwunsch: Aliens dauerhaft behalten, nicht unbemerkt ersetzen.
  - **Fix:** `saveAlien` überschreibt bei identischem `params_hash` nicht mehr, sondern archiviert den alten Hash (`...-v<timestamp>`) und speichert den neuen Datensatz separat.
- **Issue I:** Zwei Legacy-Bilder lagen ohne DB-Row vor.
  - **Fix:** Script `scripts/restore-orphan-aliens.ts` erstellt rekonstruierte Archiveinträge (`world=archive`) mit Hinweistext, damit diese wieder in Galerie/Detailseite erscheinen.
- **Issue J:** Result-/Detail-Drift.
  - **Fix:** neue Shared-Komponente `AlienDossierPanels` in beiden Seiten integriert; dadurch gemeinsame Rendering-Logik für Lore, Trait-Kompatibilität, Scientific Context und Environment Snapshot.

- **Checks:**
  - API `/api/life/aliens` liefert wieder Datensätze (`total=49`).
  - Beispiel-ID `c2544bda-9ea3-434a-8b6e-4313f7147c26` ist wieder auflösbar.
  - `npm run build` erfolgreich.

## 9) Umsetzungsrunde „alle Vorschläge“ (2026-03-12, Folge 2)

- **Issue K:** Recovered-Einträge nutzten Fake-Metadaten (`archive`, feste Traits, 20% Plausibility) und erzeugten irreführende Aussagen.
  - **Fix (DB + Restore):**
    - Schema erweitert um `source_type`, `metadata_complete`, `science_feedback_json`, `deleted_at`.
    - `scripts/restore-orphan-aliens.ts` erzeugt nun recovered Datensätze mit:
      - `world=legacy-archive`
      - Traits `unknown`
      - `plausibility=0`, `plausibility_label="Metadata unavailable"`
      - `source_type=recovered`, `metadata_complete=0`
    - Script migriert ältere Archive-Platzhalter auf das neue Modell.

- **Issue L:** API maskierte DB-Ausfälle als `200` mit leerer Liste (wirkte wie Datenverlust).
  - **Fix (API):**
    - `/api/life/aliens` liefert bei DB-Ausfall jetzt `503 database_unavailable`.
    - Gallery-UI zeigt expliziten Verfügbarkeitsfehler statt „No aliens discovered yet“.

- **Issue M:** Detailseite hatte weiterhin Lücken (kein JSON-Export, keine Owner-Delete-Option, kein persistiertes Science-Feedback).
  - **Fix (Detail + API):**
    - Neuer Endpoint: `/api/life/aliens/[id]/metadata`.
    - Detailseite: `Download JSON` Button.
    - Soft-Delete API: `DELETE /api/life/aliens/[id]` via `ALIEN_DELETE_TOKEN` + Header `x-alien-delete-token`.
    - Detailseite: Delete-Button mit Token-Prompt.
    - Persistiertes `science_feedback_json` wird bei Generierung gespeichert und in Detailansicht genutzt; Fallback aus Trait-Compatibility vorhanden.
    - Recovered-Einträge zeigen expliziten Hinweis „Metadaten unvollständig“ statt falscher Plausibility/Traits.

- **Issue N:** Card/Gallery zeigten für Archiveinträge „Unknown/Archived“ und irreführende Scores.
  - **Fix (UI Labeling):**
    - `world-display` kennt `legacy-archive`/`archive` als `Recovered Archive`.
    - World-Meta für Archive (`Archive · Recovered Asset`) ergänzt.
    - Card/Canvas/Gallery behandeln `Metadata unavailable` als `N/A` statt numerischem Score.
    - Gallery markiert recovered Items mit Badge.

- **Issue O:** Bildgenerierung scheiterte häufig ohne verwertbare Diagnose; Retry war zu schwach.
  - **Fix (Image Pipeline):**
    - `image-gen` prüft HTTP-Status sauber (submit/result/image).
    - Pro Prompt-Stil zusätzlicher Retry mit kompaktem „rescue“ Prompt.
    - Fehlercodes differenzierter (`provider_auth_error`, `provider_rate_limited`, etc.).
    - Result-UI mappt neue Fehlercodes auf klare User-Meldungen.
    - Bild-Route erkennt MIME aus Dateiinhalt (JPEG/PNG), statt hart `image/png`.

- **Issue P:** Soft-Delete konnte durch direkte Dateiauflösung umgangen werden.
  - **Fix:** `/api/life/aliens/[id]/image` löst primär über DB auf und respektiert `deleted_at`; nur kompatibler Fallback ohne Row.

- **Build/Checks:**
  - `npx -y tsx scripts/restore-orphan-aliens.ts` erfolgreich.
  - Recovered-IDs geprüft:
    - `c2544bda-9ea3-434a-8b6e-4313f7147c26`
    - `669fb66b-054c-4805-a230-f851636a40ba`
    - beide jetzt `source_type=recovered`, `metadata_complete=0`, `legacy-archive`.
  - `npm run build` erfolgreich.

- **Falls Bruch (während Umsetzung):**
  - **Symptom:** TS-Build brach in `db.ts` (Property `params_hash` auf `payload` nicht bekannt).
  - **Ursache:** TypeScript-Inferenz verlor die Spread-Felder bei `Record<string, unknown>`-Payload.
  - **Fix:** `payload` explizit als `Record<string, unknown>` typisiert.
