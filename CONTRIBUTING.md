# Contributing to ImmuneCheck

Thanks for taking a look. ImmuneCheck is a 2018–2019 student and hackathon project that is growing into a web prototype. Contributions of all sizes are welcome — docs fixes, extra tests, accessibility improvements, demo data corrections or small features — as long as they respect the constraints below. Beginners are welcome; ask questions in an issue or draft pull request if anything here is unclear.

## Ground rules

1. **Zero runtime dependencies, no build step.** Plain HTML, CSS and ES modules that the browser runs as-is. Do not add frameworks, bundlers, preprocessors, CDNs, webfonts, trackers or third-party scripts.
2. **Node is for development only.** The built-in test runner (`node --test`) and `node --check` are the whole toolchain. Do not import Node built-ins from files under `js/`.
3. **Keep the prototype honest.** The outbreak feed is demo data and stays labelled as such. No medical claims, no implied endorsements by health agencies, no invented “live” or “real-time” data sources. Read [docs/DISCLAIMER.md](docs/DISCLAIMER.md) before changing copy that touches health advice.
4. **Offline first.** The app makes no network requests at runtime. Any proposal that adds one needs discussion first.
5. **Be decent.** Assume good faith, critique ideas rather than people, and keep review comments specific and kind.

## Getting started

```bash
# serve the app locally (a static server is required for ES modules and the service worker)
python3 -m http.server 8000        # or: bash scripts/serve.sh (optionally pass a port)
# open http://localhost:8000 and sign in with demo@immunecheck.app / demo1234

# run the tests (no install step — there are no dependencies)
npm test                           # runs "node --test", discovering tests/*.test.js
node --test                        # same, without npm
node --test tests/                 # classic form; on Node 24 use `node --test` or `node --test 'tests/*.test.js'`
node --test tests/status.test.js   # a single suite while working on one module

# run the full check
npm run check                      # or: bash scripts/check.sh (node --check on js/ and tests/, then node --test)
```

Start with [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the module layout and [docs/DATA_MODEL.md](docs/DATA_MODEL.md) for the rules the core modules implement.

## Code conventions

- **Modules.** Use `import`/`export` with explicit `.js` extensions. Prefer named exports (views export a single `renderX` function; core modules export named helpers and constants). No default exports, no CommonJS.
- **Formatting.** 4-space indentation for JavaScript, 2 spaces for Markdown, JSON and `manifest.webmanifest` (as set in `.editorconfig`), LF line endings, UTF-8 without BOM, semicolons, single-quoted strings in JS. The existing CSS and HTML were written with 2-space indentation; match the file you are editing.
- **Naming.**
  - Files: camelCase for view and data modules (`addVaccination.js`, `destinations.js`); lowercase for CSS and root files.
  - Values: `UPPER_SNAKE_CASE` for exported constants (`VACCINES`, `NEAR_EXPIRY_DAYS`, `STORAGE_KEY`); `camelCase` for functions and variables; `renderX(ctx)` for view entry points.
  - CSS: kebab-case classes and custom properties (`--primary-dark`, `.status-pill`). No IDs for styling.
- **Core stays pure.** Everything in `js/core/` except `store.js` (storage) and `auth.js` (Web Crypto) must be free of DOM and browser globals beyond standard JavaScript and Web Crypto. Return new objects and arrays rather than mutating inputs. Take `nowISO` as a parameter instead of reading the clock inside status, travel and alert logic.
- **Views stay thin.** A view module exports one `renderX(ctx)` returning a detached `HTMLElement` that includes its own top bar. Views read state from `ctx`, change data only through `ctx.actions`, and do not compute expiry statuses or risk ordering themselves — call `js/core/`.
- **DOM safety.** Build elements with `el()` from `js/ui/dom.js` or `document.createElement`, and set text with `textContent`. Do not interpolate user or imported data into `innerHTML`; use `escapeHTML` if markup strings are unavoidable.
- **CSS.** Consume the tokens in `css/base.css` (`var(--primary)`, `var(--radius)`, …) instead of hard-coding colours, radii or shadows. Put new rules in the stylesheet that owns the area (see the table in [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md)). Avoid `!important` and element-ID selectors.
- **Accessibility is part of done.** Follow the accessibility rules in [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md): labels tied to inputs, names on icon-only buttons, visible focus, 44px touch targets, status conveyed by icon and text as well as colour, toasts and live previews announced politely. Test new interactive pieces with the keyboard before opening a pull request.
- **Dates.** Use the helpers in `js/core/dates.js`; never hand-roll `new Date('YYYY-MM-DD')` parsing or local-timezone date arithmetic.

## Checks before you commit

- `npm run check` (or `bash scripts/check.sh`) passes: `node --check` on every `.js` file under `js/` and `tests/`, then `node --test`.
- `node --check sw.js` if you edited the service worker, since `check.sh` does not scan it; `node --check path/to/file.js` works for any other file you touched.
- New core behaviour has tests; bug fixes get a regression test where practical. Tests are deterministic — pass explicit dates and in-memory storage.
- Run the relevant sections of the manual checklist in [docs/TESTING.md](docs/TESTING.md) for anything the tests cannot see (views, routing, CSS, offline).
- If you added or renamed a file that the service worker precaches, update the list in `sw.js` and bump the cache version, then repeat the offline check in [docs/OFFLINE_AND_PWA.md](docs/OFFLINE_AND_PWA.md).
- Update the docs in the same change: [docs/DATA_MODEL.md](docs/DATA_MODEL.md) for shapes or rules, [docs/USER_GUIDE.md](docs/USER_GUIDE.md) for changed flows, [docs/CHANGELOG.md](docs/CHANGELOG.md) under `[Unreleased]`. No changelog entry is needed for typo fixes or formatting.

## Changing demo data

The four files in `js/data/` are shared by several modules, so keep these rules in mind:

- **Vaccines** — `id` is a stable camelCase identifier once other data references it. Provide `name`, `aliases` (array, may be empty), `category` (`routine`, `travel` or `seasonal`), `validityMonths` (a positive whole number of months, or `null` for “no expiry tracked”), `description` and `notes`. Validity periods are simplified demo values; do not present them as clinical guidance or copy a real schedule without noting its source in the pull request. Adding a vaccine changes the catalog size — update the integrity tests and any counts in the docs.
- **Destinations** — unique id, `name`, `region`, `required` and `recommended` arrays containing only ids that exist in `VACCINES`, and `notes`. `HOME_COUNTRIES` is derived automatically; check that new country names read well in the sign-up and profile selects.
- **Outbreaks** — fictional reports only. Keep dates within 2018–2019, use the `riskLevel` and `status` values the code understands, keep coordinates inside valid latitude and longitude ranges, make sure `updatedAt` is on or after `reportedAt`, link a valid `vaccineId`, and always keep `source: 'Demo surveillance feed'`. Do not add real current case counts or wording that suggests a live feed.
- **Routine schedule** — unique `id`, readable `age`, `vaccines` array of valid ids, and `notes`. Keep the reference sheet in mind: the prototype is not a clinical source.
- **Seed data** (`createSeedState` in `js/core/store.js`) — it must keep working on any date, so every record date is computed relative to `nowISO`. Keep at least one expired record, one expiring-soon record and several up-to-date records among the demo members.

If a change needs a new shape or field, document it in [docs/DATA_MODEL.md](docs/DATA_MODEL.md) first and update the validators and data-integrity tests with it.

## Commit style

Use [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(optional scope): <short summary in imperative mood>
```

- Keep the summary under about 72 characters, lowercase, no trailing full stop: `fix(records): recompute member updatedAt on delete`.
- Common types: `feat`, `fix`, `docs`, `test`, `refactor`, `style`, `perf`, `chore`, `ci`.
- Useful scopes: `core`, `views`, `ui`, `data`, `css`, `pwa`, `docs`, `tests`, `scripts`.
- Explain the “why” in the body when it is not obvious, and wrap at 72 characters. Put issue references in the footer (`Refs: #12`) and note breaking changes with `BREAKING CHANGE:`.
- One logical change per commit. Do not commit editor settings, OS junk files, local servers or backups.
- Examples:
  - `feat(travel): move up-to-date vaccines into the covered list`
  - `fix(store): reseed when the stored version is not 1`
  - `docs(user-guide): explain what happens when alerts are muted`
  - `test(outbreaks): match home country by code regardless of case`
  - `chore(pwa): bump app-shell cache version`

## Security, privacy and credentials

- **Never commit credentials, tokens, API keys or real personal health information.** That includes test fixtures, issue text, screenshots and sample exports. The demo account (`demo@immunecheck.app` / `demo1234`) is public by design; do not reuse that password anywhere else.
- Do not paste a real backup export into an issue; it contains local password hashes and every record.
- Keep the security story accurate: password hashing in `js/core/auth.js` is demo-grade and browser-only. Do not describe it as secure authentication in code comments, UI copy or docs.
- Do not weaken or bypass the validation rules in `js/core/validation.js` to make a form easier to build.
- If you find a privacy or security problem, contact the maintainers privately rather than opening a public issue with reproduction details.

## Pull requests

- Keep each pull request focused on one thing and describe what changed and why.
- For visual changes, include a screenshot at a phone width (around 390px) and one at desktop width, ideally in both a normal state and any important empty or error state.
- List the commands you ran, note which manual checklist sections you covered, and mention anything you could not test (for example Safari on iOS).
- Expect review comments about accessibility, design tokens, demo-data labelling, tests and docs; these are the usual gaps. Reviewers should check the same list and nothing more.
- Draft pull requests are fine for early feedback. Rebase or squash only when asked by the maintainer; a tidy Conventional Commits history is appreciated either way.

## Adding a new screen

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#adding-a-screen) for the short checklist: a new view module exporting `renderX(ctx)`, a route entry and guard in `js/app.js`, styles in the owning stylesheet using existing tokens, core logic in `js/core/` with tests, and documentation updates.
