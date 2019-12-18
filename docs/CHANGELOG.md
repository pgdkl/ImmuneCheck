# Changelog

All notable changes to ImmuneCheck are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/) and the project uses [Semantic Versioning](https://semver.org/). Version numbers are small on purpose: 0.x releases are prototypes.

## [Unreleased]

Planned for the next milestone; see [ROADMAP.md](ROADMAP.md). Nothing in this section has shipped.

### Added

- Server-backed accounts with email verification, password reset and encrypted sync.
- A scheduled live outbreak feed adapter with “data as of” timestamps, replacing the fictional demo feed.
- Push notifications for expiry reminders and outbreaks in watched countries.
- Localisation scaffolding and human-translated interface strings.
- Additional destinations beyond the current 24, with reviewed requirement sources.

### Changed

- Move vaccine validity periods and destination requirements to a reviewed, versioned data set with citations.
- Expand the accessibility checklist into an external audit.

## [0.2.0] - 2019

The web prototype: the hackathon product story turned into a working static PWA with no dependencies and no build step.

### Added

- **Static app shell** — `index.html`, `manifest.webmanifest`, `sw.js` and `package.json` with `test` and `check` scripts; ES modules loaded directly by the browser.
- **Core logic** in `js/core/`: UTC date helpers (`dates.js`), 90-day expiry status rules (`status.js`), family members and vaccination records (`records.js`), destination search and travel plans (`travel.js`), risk ordering and alerts (`outbreaks.js`), form and import validation (`validation.js`), salted SHA-256 demo accounts (`auth.js`) and `localStorage` persistence with seed/export/import (`store.js`).
- **Demo data** in `js/data/`: 19 vaccines, 24 destinations with `HOME_COUNTRIES`, a fictional 2018–2019 outbreak feed labelled “Demo surveillance feed”, and a routine schedule reference.
- **Screens** in `js/views/`: login, signup, family (“My Records”), member vaccinations, add/edit vaccination, add family member, travel search, destination plan, outbreak map, alerts, profile and routine schedule, with shared DOM helpers, inline SVG icons and components in `js/ui/`.
- **Design system** in `css/`: tokens in `base.css`, shared components, the 480px shell with top bar and bottom navigation, and per-area stylesheets, following the original iPhone mockups.
- **Demo account** — `demo@immunecheck.app` / `demo1234`, with three family members and records that show expired, expiring-soon and up-to-date statuses; “Use demo account” button on the login screen.
- **Expiry tracking** — red/amber/green/gray status colours, urgency sorting, summary counts, alert icons and red family cards for members with expired records.
- **Travel planner** — live destination search and personalised plans that move up-to-date vaccines to “Already covered” and flag the rest as Missing, Expired or Expires soon.
- **Outbreak map and alerts** — schematic SVG world map with risk-coloured markers, legend, risk-sorted cards, home-country outbreak alerts with household member warnings, vaccination reminders and notification toggles in Profile.
- **Profile tools** — name, home country, alert settings, household summary, JSON export/import, reset demo data and log out.
- **Offline support** — service-worker app-shell cache, offline banner and PWA icons generated from the `Logos/` mark.
- **Tests and checks** — Node test-runner suites in `tests/` covering the core modules and data integrity, plus `scripts/check.sh` (`node --check` on every script, then `node --test tests/`) and `scripts/serve.sh`.
- **Documentation** — `README.md` web prototype section, `docs/ARCHITECTURE.md`, `docs/DATA_MODEL.md`, `docs/DESIGN_SYSTEM.md`, `docs/USER_GUIDE.md`, `docs/TRAVEL_AND_OUTBREAKS.md`, `docs/TESTING.md`, `docs/OFFLINE_AND_PWA.md`, `docs/DISCLAIMER.md`, `docs/ROADMAP.md`, `docs/CHANGELOG.md`, `CONTRIBUTING.md` and `NOTICE`.

### Changed

- `README.md` now opens with the original hackathon story and team, then documents the web prototype, demo account, structure and docs.
- The project is no longer only design assets: `Logos/`, `screenshots/` and `final product/` are kept untouched as the original 2018 material, alongside the new application files.

### Notes

- Accounts and records live in the browser's `localStorage` (`immunecheck.state.v1`); password hashing is demo-grade and there is no server.
- Outbreak data is fictional and vaccine validity periods are simplified. The app is not medical advice; see `docs/DISCLAIMER.md`.

## [0.1.0] - 2018

The original Hacking Health hackathon prototype.

### Added

- `README.md` describing the problem, the product vision (vaccination records for family members, expiry alerts, travel vaccine planning and outbreak alerts) and the team.
- iPhone design mockups in `screenshots/`: `iphonelogin.png`, `iphonerecord.png`, `iphonevaccinations.png`.
- Brand assets in `Logos/`: `IC.svg`, `logo.png`, `logos.png`.
- Design and research files in `final product/`: the `immune.xd` mockup source, `dcf MODEL.xlsx` decision matrix and `live-outbreak-worldmap.txt` notes.

### Notes

- Second place at the Hacking Health hackathon, as described in the README.
