# Architecture

ImmuneCheck's web prototype is a static, zero-dependency single-page app and PWA. There is no build step, no bundler, no framework and no npm runtime dependency: the browser loads `index.html`, which pulls in the stylesheets and boots `js/app.js` as a native ES module. Node is used only for development tooling (syntax checks and the built-in test runner).

Everything the app needs at runtime ships in the repository: logic, demo data, icons and SVG artwork. Nothing is fetched from a third-party service.

## Layers

```
index.html
   │ loads CSS + <script type="module" src="js/app.js">
   ▼
js/app.js ──────────────▶ js/core/*  ◀──── reads ──── js/data/*
   │  ▲                       │
   │  │ ctx.actions.*         │ creates
   ▼  │                       ▼
js/views/* ── uses ──▶ js/ui/*      localStorage['immunecheck.state.v1']
   │
   └── returns one HTMLElement per screen ──▶ js/app.js mounts it in <main id="view">
```

| Layer | Directory | Rule |
| --- | --- | --- |
| Data | `js/data/` | Static demo data and nothing else. No imports from `js/core/` or `js/views/`. |
| Core | `js/core/` | Pure logic and persistence. No DOM access, so every module runs unchanged in Node for tests. `auth.js` uses Web Crypto when present and falls back to a small inline SHA-256 otherwise. |
| UI kit | `js/ui/` | DOM helpers, inline SVG icons and shared presentational components. Never reads state or storage. |
| Views | `js/views/` | One module per screen. Each exports a single `renderX(ctx)` that returns the screen's `HTMLElement` (including its own top bar). Views never touch `localStorage` directly; they change data only through `ctx.actions`. |
| Shell | `js/app.js` | Composition root: hash router, auth guards, action handlers, persistence, view mounting, bottom navigation, toasts, offline banner and service-worker registration. |

## Module map

### `index.html` and `js/app.js`

`index.html` is a small document: `lang="en"`, viewport meta with `viewport-fit=cover`, theme colour `#5eb5df`, a description, the title “ImmuneCheck — Vaccination Records & Travel Health”, `Logos/IC.svg` as the favicon, the web manifest, the seven stylesheets, an empty `<div id="app"></div>` mount point, a `<noscript>` note, and `<script type="module" src="js/app.js"></script>`.

`js/app.js` is the only stateful glue in the app. On start it loads state through the store (`createStore(window.localStorage)`), builds the shell inside `#app` — an offline banner, `<main id="view" tabindex="-1">`, `<nav id="bottom-nav" aria-label="Primary navigation">` and a polite live region for toasts — wires the `actions`, registers the service worker, listens for `hashchange` and renders. It also updates `document.title` to “<Screen> · ImmuneCheck” on every render.

### `js/ui/`

| Module | Exports | Notes |
| --- | --- | --- |
| `dom.js` | `el(tag, attrs = {}, children = [])`, `clear(node)`, `qs(selector, root = document)`, `qsa(selector, root = document)`, `escapeHTML(value)` | `el` supports `class`, `id`, `text`, `href`, `type`, `value`, `placeholder`, `required`, `disabled`, `for`, `min`, `max`, `maxlength`, `name`, `autocomplete`, `title`, `role`, `aria-*`, `data-*`/`dataset`, and event handlers `onClick`, `onInput`, `onChange`, `onSubmit`. Children may be a string, a `Node` or nested arrays. |
| `icons.js` | `icon(name, className = '')` | Returns an `SVGElement` for: `menu`, `home`, `plane`, `map`, `user`, `bell`, `plus`, `chevronRight`, `chevronLeft`, `chevronDown`, `search`, `calendar`, `shield`, `alert`, `check`, `trash`, `edit`, `close`, `logout`, `globe`, `download`, `upload`, `refresh`, `info`, `lock`, `mail`, `clock`. Unknown names return a dot SVG instead of throwing. |
| `components.js` | `initialsOf`, `avatar`, `iconButton`, `topBar`, `statusPill`, `sectionHeader`, `notice`, `statChip`, `emptyState`, `field`, `setFieldError`, `clearFormErrors`, `setFormErrors`, `confirmDialog` | Shared building blocks: initials avatar with readable text colour, round icon button with `aria-label`, light-blue header with left/centre/right slots, status pills, section headings, inline notices, stat chips, empty states, labelled form fields with hints and error slots, form-level error mapping, and a promise-based modal confirmation dialog with focus trap, Esc/backdrop cancel and focus restore. |

### `js/views/`

Every view module exports exactly one render function. The function receives the view context (below) and returns the whole screen as a detached element; `app.js` places it inside the shell and appends the bottom navigation for signed-in routes.

| Route | File / export | Access | Purpose |
| --- | --- | --- | --- |
| `#/login` | `views/login.js` — `renderLogin` | Guest | Logo hero, Sign in card (email, password, Sign In, Sign Up, Forgot Password? toggle with inline note), Demo account panel with “Use demo account”, collapsible “Learn More” panel, disclaimer line. |
| `#/signup` | `views/signup.js` — `renderSignup` | Guest | Full name, email, password, confirm password, home country select (`HOME_COUNTRIES`); inline validation errors; link back to sign in. |
| `#/family` | `views/family.js` — `renderFamily` | Member | “My Records”: greeting, family member cards (red card + alert icon when a member has an expired record, otherwise white card + chevron), “Add New Family Member” button, hint about red cards. |
| `#/member/:id` | `views/records.js` — `renderRecords` | Member | “<Name>'s Vaccinations”: summary stat chips, rows sorted by urgency with coloured left bars and status lines, add button, empty state. |
| `#/member/:id/add` | `views/addVaccination.js` — `renderAddVaccination` | Member | Add form: member intro card, vaccine select grouped by category, date administered (max today), live expiry preview, optional notes, Save/Cancel. |
| `#/member/:id/edit/:recordId` | `views/addVaccination.js` — `renderAddVaccination` | Member | Same form prefilled; Save Changes, Cancel, and a “Delete this record” danger zone whose button opens the confirmation dialog. |
| `#/add-member` | `views/addMember.js` — `renderAddMember` | Member | Full name and relationship form with live avatar preview. |
| `#/travel` | `views/travel.js` — `renderTravel` | Member | “Planning for” active-member card, live destination search, destination cards with “All covered”/“N needed” badges. |
| `#/travel/:destinationId` | `views/destination.js` — `renderDestination` | Member | Destination hero with counts, “Vaccines you need”, “Already covered”, “Household check”, notes, outbreak callout or not-found state. |
| `#/map` | `views/map.js` — `renderMap` | Member | Demo banner, SVG world map with risk-coloured outbreak markers, legend, risk filter chips and risk-sorted outbreak cards. |
| `#/alerts` | `views/alerts.js` — `renderAlerts` | Member | Summary card, “Outbreaks near you” with household member warnings, “Vaccination reminders”, muted or empty notes per section. |
| `#/profile` | `views/profile.js` — `renderProfile` | Member | Identity card, account settings (display name, home country, Save changes), notification switches saved immediately, household summary, schedule link, export/import, reset demo data, log out, about and disclaimer. |
| `#/schedule` | `views/schedule.js` — `renderSchedule` | Member | Routine schedule milestones from `ROUTINE_SCHEDULE` with vaccine names and notes, a call-to-action card and a disclaimer. |

The screens themselves are described in [USER_GUIDE.md](USER_GUIDE.md) and [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).

### `js/core/`

| Module | Responsibility | Key exports |
| --- | --- | --- |
| `dates.js` | UTC date-only helpers and month arithmetic | `todayISO`, `isValidISODate`, `parseISODate`, `formatISODate`, `addMonths`, `daysBetween`, `formatDisplayDate` |
| `status.js` | Expiry calculation, status codes, urgency sorting | `NEAR_EXPIRY_DAYS`, `expiryDateFor`, `getRecordStatus`, `statusPriority`, `sortRecordsByUrgency`, `summarizeRecords` |
| `records.js` | Family members and vaccination records (immutable updates) | `MEMBER_COLORS`, `RELATIONSHIPS`, `createMember`, `addRecord`, `updateRecord`, `removeRecord`, `memberInitials`, `getMemberSummary`, `latestRecordFor` |
| `travel.js` | Destination search and personalised travel plan | `normalizeSearch`, `searchDestinations`, `getTravelPlan`, `getTripSummary` |
| `outbreaks.js` | Risk ordering, outbreak sorting, outbreak/expiry alerts | `RISK_ORDER`, `riskRank`, `getActiveOutbreaks`, `sortOutbreaksByRisk`, `getOutbreakAlerts`, `getExpiryAlerts`, `getAllAlerts`, `countAlertsBySeverity` |
| `validation.js` | Form and import validation returning `{ valid, errors }` | `validateEmail`, `validatePassword`, `validateSignup`, `validateLogin`, `validateMemberInput`, `validateVaccinationInput`, `validateImportData` |
| `auth.js` | Accounts, demo credentials, password hashing | `DEMO_EMAIL`, `DEMO_PASSWORD`, `normalizeEmail`, `hashPassword`, `verifyPassword`, `createUser`, `authenticateUser`, `publicUser` |
| `store.js` | State persistence, seed data, export/import | `STORAGE_KEY`, `createSeedState`, `createStore` |

Exact signatures and rules are in [DATA_MODEL.md](DATA_MODEL.md).

### `js/data/`

| Module | Exports | Contents |
| --- | --- | --- |
| `vaccines.js` | `VACCINES`, `getVaccine(id)` | 19 vaccines: 13 routine, 6 travel. `getVaccine` returns `undefined` for unknown ids. |
| `destinations.js` | `DESTINATIONS`, `getDestination(id)`, `HOME_COUNTRIES` | 24 destinations with required and recommended vaccine ids; `HOME_COUNTRIES` is the sorted unique list of country names including Canada. |
| `outbreaks.js` | `OUTBREAKS` | 15 fictional demo outbreak reports dated 2018–2019 (6 active, 6 monitoring, 3 resolved). |
| `schedules.js` | `ROUTINE_SCHEDULE` | 11 age-based routine immunization reference rows. |

### Static files

`index.html` (shell), `css/` (see [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md)), `manifest.webmanifest`, `sw.js`, `assets/icons/icon-192.png`, `assets/icons/icon-512.png`, and the untouched original assets in `Logos/`, `screenshots/` and `final product/`.

## State and persistence

State is one JSON document under the localStorage key `immunecheck.state.v1`:

```js
{
    version: 1,
    users: [ /* accounts, each with settings and a members[] list */ ],
    session: { userId } | null,
    activeMemberId: string | null
}
```

`createStore(storage, options)` returns `{ load, save, reset, exportData, importData, getCurrentUser, getMemberById }`. `load()` returns the saved state, or a fresh seed state when storage is empty, unreadable, corrupt, failing `validateImportData`, or carrying a different `version`. `save(state)` serialises the whole document and returns `true`/`false`. Every action that changes data finishes with `store.save(state)`. See [DATA_MODEL.md](DATA_MODEL.md) for the full schema.

`activeMemberId` is repaired at two points: opening a member's route makes that member active, and any other signed-in route calls `ensureActiveMember()`, which falls back to the user's first member (or `null` for a household with no members) and persists the repair. Sign-in and sign-up also set it to the first member.

## Routing

Routing is hash-based (`#/family`, `#/member/m1/edit/r2`, …), which keeps the prototype working on any static host, including project sub-paths, without server rewrite rules.

`app.js` parses `location.hash` into decoded path segments plus a `URLSearchParams`, matches the segments against the route table and exposes route params and the query string in `ctx`. It listens to `hashchange` and renders once on boot.

| Pattern | Params | View | Bottom-nav section |
| --- | --- | --- | --- |
| `#/login` | — | `renderLogin` | hidden |
| `#/signup` | — | `renderSignup` | hidden |
| `#/family` | — | `renderFamily` | My Records |
| `#/member/:id` | `id` | `renderRecords` | My Records |
| `#/member/:id/add` | `id` | `renderAddVaccination` (add mode) | My Records |
| `#/member/:id/edit/:recordId` | `id`, `recordId` | `renderAddVaccination` (edit mode) | My Records |
| `#/add-member` | — | `renderAddMember` | My Records |
| `#/travel` | — | `renderTravel` | Travel |
| `#/travel/:destinationId` | `destinationId` (also available as `id`) | `renderDestination` | Travel |
| `#/map` | — | `renderMap` | Map |
| `#/alerts` | — | `renderAlerts` | Alerts |
| `#/profile` | — | `renderProfile` | Profile |
| `#/schedule` | — | `renderSchedule` | Profile |

**Guards.** Guards use `history.replaceState` so redirected URLs do not pile up in history:

- An unknown or empty hash, and any other unmatched path, is replaced with `#/family` when signed in or `#/login` otherwise.
- Guest routes (`#/login`, `#/signup`) redirect a signed-in user to `#/family`.
- Member routes require `store.getCurrentUser(state)`; without a valid session the router redirects to `#/login`.
- Member routes (`records`, `addVaccination`, `editVaccination`) look up `params.id` among the user's members. An unknown member id redirects to `#/family`. Visiting one of these routes makes that member the active member and saves. The edit route also checks that `params.recordId` exists on the member and otherwise redirects to `#/member/:id`.
- Every other signed-in route resolves `activeMember` through `ensureActiveMember()`.
- The destination view handles an unknown `destinationId` itself with a “Destination not found” state and a link back to Travel.

**After a render.** `app.js` replaces the content of `<main id="view">`, adds the `view--with-nav` class to signed-in screens, rebuilds the bottom navigation with the current section marked `aria-current="page"`, scrolls the window to the top and moves focus to `<main>` (`tabindex="-1"`, `preventScroll`) so keyboard and screen-reader users start at the new screen. If a view throws, the error is logged and a “Something went wrong” screen with recovery links is shown instead of a blank page.

**Hash normalisation.** `navigate(path)` accepts `'#/family'` or `'/family'`, normalises it, and sets `location.hash` (or re-renders directly when the target is already current), which triggers the `hashchange` handler.

## View context

Every render function receives the same object:

```js
ctx = {
    state,          // full persisted state
    user,           // current user from getCurrentUser(state), or null on guest routes
    activeMember,   // member referenced by state.activeMemberId (or the route's :id), or null
    params,         // route params, e.g. { id, recordId } or { destinationId, id }
    query,          // URLSearchParams from the hash query string
    actions,        // see below
    navigate(path)  // '#/family' or '/family'
}
```

### Actions

Actions are the only way a view changes data. Each returns a plain object (or a Promise of one), calls `store.save(state)` on success and re-renders the current route.

| Action | Input | Returns | Effect |
| --- | --- | --- | --- |
| `login` | `email, password` | `{ ok, error? }` | Validates, verifies with `authenticateUser`, sets `session: { userId }` and makes the first member active, shows a “Welcome back, <name>!” toast and navigates to `#/family`. Wrong credentials return “Incorrect email or password…”. |
| `logout` | — | `{ ok: true }` | Clears `session` and `activeMemberId`, saves, shows “You have been signed out.” and navigates to `#/login`. |
| `signup` | `{ name, email, password, confirmPassword, homeCountry }` | `{ ok, errors? }` | Validates with `validateSignup`, rejects an email already used by a local account (`errors.email`), creates the user and default Self member with `createUser`, appends the user, starts the session with the first member active, toasts a welcome and navigates to `#/family`. |
| `selectMember` | `memberId` | `{ ok, member }` or `{ ok: false, error }` | Sets `activeMemberId` and navigates to `#/member/:id`. |
| `addMember` | `{ name, relationship }` | `{ ok, member }` or `{ ok: false, errors }` | Validates with `validateMemberInput`, creates the member with the first unused palette colour, appends it to `user.members` and saves. |
| `removeMember` | `memberId` | `{ ok }` or `{ ok: false, error }` | Removes the member and points `activeMemberId` at the first remaining member (or `null`). No screen currently exposes a remove-member button; the action is available for future use and tests. |
| `addVaccination` | `memberId, { vaccineId, administeredOn, notes }` | `{ ok, record }` or `{ ok: false, errors }` | Validates with `validateVaccinationInput` against today, trims notes and caps them at 300 characters, appends the record through `addRecord`, saves and renders. |
| `updateVaccination` | `memberId, recordId, { vaccineId, administeredOn, notes }` | `{ ok }` or `{ ok: false, errors }` | Requires an existing record, validates the same way, patches through `updateRecord`, saves and renders. |
| `removeVaccination` | `memberId, recordId` | `{ ok }` or `{ ok: false, error }` | Requires an existing record, removes it through `removeRecord`, saves and renders. |
| `updateProfile` | `{ name, homeCountry, settings }` | `{ ok, errors? }` | Validates the name (required, ≤ 60) and home country (required, ≤ 80), keeps existing boolean settings when omitted, saves and renders. |
| `importData` | `jsonText` | `{ ok, error? }` | Validates through `store.importData`; on success replaces state with the imported copy, saves, repairs `activeMemberId` and renders. |
| `resetDemo` | — | `{ ok: true }` | Replaces state with `store.reset(todayISO())` (which saves it) and navigates to `#/login`. |
| `toast` | `message, tone = 'info'` | element or `null` | Shows a transient message; tones are `'info'`, `'success'`, `'error'`. Up to three are shown at once, each can be dismissed by clicking, and they auto-dismiss after 3.4s (info/success) or 5.2s (error). Error toasts use `role="alert"`. |

## Data flow: actions → store → re-render

1. A view handles a DOM event (form submit, button click) and validates what it can locally with `js/core/validation.js` for immediate inline feedback, then calls `ctx.actions.addVaccination(...)` or a sibling action.
2. `app.js` repeats the validation server-side-style (it never trusts the view), normalises input (trim, lowercase email, 300-character notes cap) and passes clean values to the core modules.
3. Core functions return new objects (for example `addRecord` returns a new member with the new record and a fresh `updatedAt`); `app.js` replaces that member in `user.members` and never asks views to mutate `ctx.state`.
4. On success `app.js` writes the whole document with `store.save(state)` and calls `render()` for the current route. Actions that change the screen then rely on the view calling `ctx.navigate(...)` — for example saving a vaccination returns to `#/member/:id`, sign-in goes to `#/family`, and `resetDemo` goes to `#/login`, each of which triggers another render through `hashchange`.
5. `render()` matches the hash, applies guards, builds a fresh `ctx`, calls the matched view and mounts the returned element. The view is a pure function of `ctx`: it computes everything it shows from `js/core/` helpers (`getMemberSummary`, `getTravelPlan`, `getAllAlerts`, `searchDestinations`, `getActiveOutbreaks`, …) and returns a new element tree.
6. On failure nothing is saved and nothing re-renders: the action returns `{ ok: false, error }` or `{ ok: false, errors }`, and the calling view shows the message as a form alert, under the relevant fields, or as an error toast.

Because a render builds a fresh screen, views keep transient UI state in the DOM. Search filtering in Travel, the expiry preview in the vaccination form, the add-member avatar preview, the Forgot Password note and the Learn More panel are local DOM updates: they do not call actions and do not trigger a store write or a router render. Successful saves, deletes, member additions and profile updates are toasted by the view (or by the action for login, logout, sign-up and profile), so the user gets immediate confirmation alongside the re-render.

## Auth and session (prototype hashing note)

`js/core/auth.js` is deliberately small and self-contained:

- `DEMO_EMAIL = 'demo@immunecheck.app'` and `DEMO_PASSWORD = 'demo1234'` identify the seeded demo account.
- `hashPassword(password, salt)` returns the hex SHA-256 digest of `` `${salt}:${password}` ``. It uses `crypto.subtle.digest` when Web Crypto is available and otherwise falls back to a compact pure-JavaScript SHA-256, so sign-in also works on plain HTTP pages where `crypto.subtle` is not exposed.
- `verifyPassword(password, salt, expectedHash)` recomputes the digest, lowercases the stored value and compares them with a constant-time-style XOR loop.
- `createUser` normalises the email, generates ids (`u_…`, `m_…`) and the salt with `crypto.randomUUID()` (with a fallback), stores only the hash and salt, and adds the default first family member (the user's own name, relationship `Self`, palette colour 0).
- The demo user in `createSeedState` carries a precomputed salt and hash for `DEMO_PASSWORD`, so the demo account can sign in before any user has been created.
- `publicUser(user)` returns a copy without `passwordHash` and `passwordSalt`. Views receive `ctx.user` straight from `getCurrentUser(state)` and never render or log the secret fields; the only place the hash and salt leave the browser is the Profile export, which deliberately snapshots the complete state document as a backup.

**This is demo-grade hashing, not real authentication.** There is no server, no rate limiting, no email verification and no password recovery; hashes and records live in `localStorage` where anyone using the same browser profile can read them. Passwords are salted and never stored in plain text so that exported backups and casual inspection do not reveal them, and nothing more should be read into it. `login` and `signup` are asynchronous because hashing is asynchronous; everything else about the session is local. Moving accounts to a server is the first item in [ROADMAP.md](ROADMAP.md).

After a page reload the session is restored from `state.session.userId` through `getCurrentUser(state)`.

## Offline and PWA hooks

`app.js` registers the service worker once at start-up:

```js
function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    try {
        const registration = navigator.serviceWorker.register('sw.js');
        if (registration && typeof registration.catch === 'function') registration.catch(() => {});
    } catch (error) {
        /* Service workers are an optional enhancement; ignore registration failures. */
    }
}
```

It also listens for `window` `online`/`offline` events and toggles a polite offline banner reading “You're offline. Records are saved on this device.” The prototype makes no network requests at runtime, so once the shell is cached the screens, data modules and icons all work without a connection. Details are in [OFFLINE_AND_PWA.md](OFFLINE_AND_PWA.md).

## Error handling and UX states

- **Validation errors** appear inline under the relevant field using the `errors` map from the validators, with a form-level alert for errors that have no field; focus moves to the first invalid field.
- **Toasts** confirm successful saves and surface failures from actions that return `{ ok: false, error }`. Login, logout, sign-up and profile changes toast inside the action; vaccination, member and delete flows toast from the view before navigating.
- **Confirmations:** deleting a vaccination uses the accessible `confirmDialog()` modal. Importing a backup and resetting demo data ask for confirmation with the browser's native `window.confirm()` before replacing any data.
- **Empty states** cover a household with no members, a member with no records, an unknown member or record, a travel search with no matches, an unknown destination, a filter with no matching outbreaks, alerts that are empty or switched off, and a missing routine schedule.
- **Error screen:** if a view throws while rendering, `app.js` logs the error and shows a “Something went wrong” screen with a link home or to sign in.
- **Loading states** are not needed for data: everything is local and every render is synchronous. Sign-in, sign-up, save and delete buttons briefly disable themselves and change their label (“Signing in…”, “Saving…”) while their async work completes.

## Constraints and non-goals

- No runtime third-party libraries, fonts, CDNs, trackers or external APIs; fonts are the system UI stack.
- No build, transpile or minify step; what is in the repository is what the browser runs.
- No server code in this repository; the prototype is hosted as static files.
- Core modules stay DOM-free so the Node test runner can exercise them directly. `scripts/check.sh` syntax-checks `js/` and `tests/`; `sw.js` sits outside that scan and should be checked with `node --check sw.js`.

## Adding a screen

1. Create `js/views/<name>.js` exporting `render<Name>(ctx)` that returns the complete screen element, top bar included, built with `el()` and the helpers from `js/ui/`.
2. Add an entry to `ROUTES` in `js/app.js` with its pattern, view, `access` (`'guest'` or `'user'`), bottom-nav section (`nav`), optional member guard and document title.
3. Style it in the matching stylesheet from `css/` using the tokens in `css/base.css`; put new cross-screen pieces in `components.css`, and add the file to `index.html` and the service-worker precache list if it is a new stylesheet.
4. Add a bottom-navigation entry only for primary sections.
5. If the screen needs new logic, put it in `js/core/` with tests and document it in [DATA_MODEL.md](DATA_MODEL.md) and [USER_GUIDE.md](USER_GUIDE.md).
