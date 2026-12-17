# PRD — ExoExplorer Dashboard v1

## 1. Summary
ExoExplorer ist ein interaktives Web-Dashboard das alle bekannten Exoplaneten (~6.100+) visualisiert und mit einem eigenen Habitabilitäts-Score die vielversprechendsten Kandidaten für Bewohnbarkeit rankt. Daten kommen live von der NASA Exoplanet Archive API.

## 2. Contacts
| Rolle | Name | Verantwortung |
|-------|------|---------------|
| Product Owner | Erik (Nearik42) | Vision, Prioritäten, Domain-Interesse |
| Tech/AI | Gooper | Architektur, API-Integration, AI-Support |

## 3. Background
- NASA/ESA haben tausende Exoplaneten katalogisiert
- Interaktive Visualisierungstools sind veraltet, akademisch, oder nicht auf Habitabilität fokussiert
- Exoplaneten-Daten wachsen schnell (TESS), JWST bringt Atmosphärendaten
- Freie APIs + Python-Ökosystem machen das für Nicht-Akademiker machbar

## 4. Objective
Ein Tool das Exoplaneten-Daten zugänglich, visuell und explorierbar macht — als Lern-Plattform und Sprungbrett für tiefere Analyse.

**Key Results:**
- KR1: Dashboard zeigt alle ~6.100 Planeten mit min. 4 interaktiven Visualisierungen
- KR2: Habitabilitäts-Score für alle Planeten mit Temperatur-Daten (4.584+)
- KR3: Von Null bis funktionierendes MVP in ≤2 Wochen

## 5. Market Segments
- **Primär:** Astro-Enthusiasten die lernen wollen (wir selbst)
- **Sekundär:** Citizen Scientists, Studenten, Space-Nerds
- **Anti-Segment:** Professionelle Astronomen
- **Constraints:** Keine — Open Source, öffentliche Daten

## 6. Value Propositions
- **JTBD:** Exoplaneten-Landschaft verstehen, bewohnbare Welten finden
- **Pain:** NASA Archive tabellarisch/trocken, keine Exploration
- **Gain:** Visuelles Verständnis, Habitabilitäts-Score, Interaktivität

## 7. Solution

### 7.1 Must-Have (V1)
- Scatter Plot: Masse vs. Radius
- Scatter Plot: Temperatur vs. Radius + Habitable Zone
- Habitabilitäts-Score: Top-50 Ranking
- Filter: Entdeckungsjahr, Methode, Sterntyp
- Planet-Detail: Klick → alle Daten

### 7.2 Should-Have (V1.1)
- Größenvergleich Planet vs. Erde
- Timeline: Entdeckungen pro Jahr
- Links zu NASA-Datenblatt
- Farbcodierung nach Planetentyp

### 7.3 Could-Have (V2+)
- TESS Lichtkurven-Viewer
- JWST Spektraldaten-Overlay
- 3D-Sternkarte

### 7.4 Habitabilitäts-Score
- Equilibrium-Temperatur (40%): optimal 200-330K
- Planetenradius (25%): optimal 0.5-2.0 Erdradien
- Planetenmasse (20%): optimal 0.1-10 Erdmassen
- Orbit in Habitable Zone (15%)

### 7.5 Tech-Stack
- Streamlit (Web-Framework)
- Plotly (Charts)
- Pandas (Data)
- NASA TAP API (Source)
- Python 3.11+

### 7.6 Out of Scope (V1)
- Eigene Datenbank / Caching
- User Accounts
- Mobile-Optimierung
- TESS/JWST Rohdaten-Analyse

## 8. Release
- **V1 (Woche 1-2):** Dashboard + Hab-Score MVP
- **V1.1 (Woche 3-4):** Polish, Vergleiche, Timeline
- **V2 (Phase 2):** TESS-Integration
- **V3 (Phase 3):** JWST Atmosphären

### Risiken
| Risiko | Wahrscheinlichkeit | Mitigation |
|--------|-------------------|------------|
| API-Änderung | Niedrig | CSV-Cache Fallback |
| Hab-Score fragwürdig | Mittel | Methoden recherchieren |
| Scope Creep | Mittel | Strict MoSCoW |
