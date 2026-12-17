# Contributing to ExoExplorer

Thanks for your interest in contributing! Whether it's a bug fix, new feature, or improvement — we appreciate it.

## Getting Started

1. **Fork** the repository
2. **Clone** your fork:
   ```bash
   git clone https://github.com/YOUR_USERNAME/exo-explorer.git
   cd exo-explorer
   ```
3. **Install dependencies:**
   ```bash
   npm install
   ```
4. **Set up environment:** Copy `.env.example` to `.env.local` and add your API keys
5. **Run dev server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3004](http://localhost:3004)

## What Can You Work On?

- **Bug fixes** — Check [Issues](https://github.com/Nearik42/exo-explorer/issues)
- **New planet data** — Add JWST atmosphere data, light curves, or habitability models
- **UI/UX improvements** — Better mobile experience, accessibility, new visualizations
- **ExoLife** — New world types, better plausibility models, alien trait trees
- **ML Hunter** — Feature engineering, model improvements, new detection methods
- **Documentation** — Tutorials, API docs, science explanations

## Pull Request Process

1. Create a feature branch: `git checkout -b feature/your-feature`
2. Make your changes
3. Test locally (make sure `npm run build` passes)
4. Commit with clear messages: `feat: add atmosphere chart for HD 209458 b`
5. Push and open a PR against `main`
6. Describe what you changed and why

## Code Style

- TypeScript everywhere
- Tailwind CSS for styling (no CSS modules)
- Components in `src/components/`, pages in `src/app/`
- Use existing patterns — check similar files before creating new ones

## Reporting Bugs

Open an [Issue](https://github.com/Nearik42/exo-explorer/issues) with:
- What you expected
- What actually happened
- Browser + device info
- Screenshots if applicable

## Licence of contributions

Code you contribute is licensed under the project's licence, GPL-3.0-only (see
[LICENSE](LICENSE)). Generated creative assets (organism images, texts, cards) fall under
[CONTENT-LICENSE.md](CONTENT-LICENSE.md) (CC BY-NC 4.0). There is no separate contributor
agreement and no relicensing grant.

## Questions?

Open an issue.
