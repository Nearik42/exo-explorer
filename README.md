# ExoExplorer

A web app for exploring confirmed exoplanets with NASA data, imagining life on them, and
following an open search for new planets in TESS data.

Live: [exo-explorer.com](https://www.exo-explorer.com)

## What it does

**Explorer.** Browses the confirmed planets in the
[NASA Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu/), queried live through its
TAP API. Dashboard charts (mass-radius, temperature, discovery timeline), planet and star pages
with Gaia DR3 data, habitability scores, rankings, search, favourites and side-by-side
comparison. Selected planets have JWST transmission spectra and phase-folded TESS light curves.

**ExoLife.** A step-by-step designer for hypothetical organisms on a real planet: world,
biochemistry, energy source, complexity, locomotion, senses. An environment engine derives the
physical constraints from the planet's data and scores how plausible a design is. Images are
generated with Flux Dev on fal.ai, field-report texts with OpenAI o4-mini. The results are
speculative illustrations, not biology.

**ExoHunter.** A TOI Scout for exploring unconfirmed TESS Objects of Interest, and pages that
publish the output of an early machine-learning prototype (v1, March 2026; called Gooper-1 on
the site) for transparency. Those candidate scores are unvetted and uncalibrated. The current,
documented state of the search, including its negative results, is in
[exoplanet-search-tess](https://github.com/Nearik42/exoplanet-search-tess). No planet has been
confirmed.

## How it was built

I (Erik) direct the project; AI coding agents write the code. I set the scope, priorities and
acceptance criteria and review the changes before they ship. Development happens in a private
repository; this public repository starts with a single release commit of the state that runs
on the live site. Some planning documents in `docs/` are in German.

## Running locally

Requires Node.js 24.

```bash
git clone https://github.com/Nearik42/exo-explorer.git
cd exo-explorer
npm install
cp .env.example .env.local
npm run dev        # http://localhost:3004
```

Planet browsing works without any keys. Generating new organisms needs `FAL_KEY` (fal.ai);
`OPENAI_API_KEY` is optional, without it the app uses template texts. Both are paid APIs,
roughly a few cents per generated organism. `scripts/setup-alien-data.sh` installs the demo
gallery images.

Other scripts: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.
Deployment notes are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router), TypeScript, Tailwind CSS 4 |
| Data | NASA Exoplanet Archive TAP, Gaia DR3 TAP, bundled JWST spectra and TESS light curves |
| Storage | SQLite via better-sqlite3 (generated organisms) |
| Graphics | Three.js / React Three Fiber, Recharts, Nivo |
| Generation | fal.ai Flux Dev (images), OpenAI o4-mini (texts) |
| Tests | Vitest |

## Limitations

- Generated images and texts are AI output. The prompts are built from planet data, but the
  organisms are speculation.
- The habitability score combines the Earth Similarity Index with a custom score; the
  plausibility score is a heuristic of this project, not a published model.
- SQLite suits a single server with modest traffic.
- The ExoHunter candidate lists come from a prototype with a known signal-processing flaw and
  are shown as a record, not as findings.

## Licence

- Code: Copyright (C) 2026 Erik Waldenmaier, licensed under [GPL-3.0-only](LICENSE).
- Generated content (organism images, texts, exported cards): [CC BY-NC 4.0](CONTENT-LICENSE.md).
- Exoplanet, stellar and mission data belong to their sources (NASA, ESA, STScI) and are not
  covered by either licence.
- Contributions are accepted under the same licences; see [CONTRIBUTING.md](CONTRIBUTING.md).
