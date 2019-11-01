# ImmuneCheck

Vaccination records, expiry reminders, travel vaccine planning and outbreak awareness for you and your family. ImmuneCheck started as a Hacking Health hackathon project in 2018; this repository now also contains a zero-dependency **web prototype** that runs in any modern browser.

## Background

The two core problems we’re focused on solving at Immune Check are difficulty in tracking a person’s vaccination record, and a lack of good technology that alerts people what vaccinations have expired, or what additional vaccinations are required before travelling to any foreign country based on any real-time disease outbreak. We have witnessed many people don’t remember which vaccinations are nearing their date of expiration, and which ones are already past their date of expiration, including ourselves. This is a big problem, because disease outbreaks happen very often all around the world. It can happen at any place and time. If people living in an affected area are not properly immunized, it can lead to serious health concerns, including death. Additionally, people travelling to a foreign country might need new vaccinations before entering the destination country. As a result, considerable amount of time and resources is lost in determining what additional vaccinations are required for each traveller, based on each of their vaccination records. Anyone who takes a job in healthcare, or is a student in medical field, has to prove that they have all their immunizations up to date. If they can’t prove it, they have to get re-immunized. Again, this is a waste of time and resources. Realizing all these problems, we are building a platform where a user can easily keep track of all their vaccinations, is alerted immediately whenever a disease outbreak happens near them, and get to know what vaccinations are required before travelling to any country in the world, all in one mobile application.

Our main focus while building Immune Check is data authenticity, efficiency and ease of use. We want Immune Check to be a reliable tool for every demographic of consumers, from the tech-savvy to the non-tech savvy. No existing application allows a user to keep track of their vaccinations, alert them if an outbreak occurs near them, and provide worldwide vaccination requirement information, all in one place. Immune Check is a one-of-a-kind mobile application that allows a user to do just that. The main features of the application are an editable list of vaccinations taken by the user including each of their respective information such as date received and date of expiration, disease outbreak alert in the nearby area, and a real-time global disease outbreak alert.

To use Immune Check, the user has to first sign up to the application and then login. While signing up, the user is prompted to enter all the vaccinations that they have received so far along with the date received. The user also has the option to add their family members and enter each of their vaccination records too. After logging in, the user is shown a list of all the family members and they can tap anyone to check their record. If any of the family member has an expired vaccination in their record, their name is shown in a red background.

After tapping the desired family member, the user can navigate to any of the following screens; My Records, Travel and Map. The “My Records” screen has a list of colour coded names of all vaccinations taken by the user which are listed based on how close their date of expiration is. This means, all the expired vaccinations are at the top and are marked by red, followed by near expiring vaccinations which are marked by orange and lastly, the vaccinations that are okay or don’t need attention which are marked by green. The user can easily add any new vaccination that they receive later on. Another important feature of Immune Check is its “Travel” section. Whenever the user decides to visit a foreign country, they can go to this screen and enter the destination country name in the search bar on the top. The application then displays all the vaccinations that are needed to travel there based on any recent disease outbreak. While displaying the search result, Immune Check automatically filters out the vaccinations the user has already taken and is not nearing their date of expiration. This way, the user saves a lot of time and resources to determine exactly which vaccinations they need. Lastly, the “Maps” section shows all outbreaks happening in all countries in real time, marked in a world map. Immune Check has a live notification system that notifies the user immediately if any outbreak happens near their area.

> **About the web prototype.** The paragraphs above describe the product as we pitched it at the hackathon. The web prototype keeps the same screens and flows, but it runs entirely in the browser on demo data: the outbreak feed is a clearly labelled **demo** data set and vaccine validity periods are simplified. It does not connect to any live disease surveillance system. See [docs/DISCLAIMER.md](docs/DISCLAIMER.md).

## The team

We have a very hardworking team of people from diverse backgrounds. Our team was initially formed during the Hacking Health hackathon in which we placed second. Xiaodong is the guy behind the idea for Immune Check.

Jeremy is the epistemologist and developer at Immune Check. He picked up software development while implementing scientific computing for the research that his team published in the academic medical literature. He is constantly learning about functional reactive programming patterns to make pretty websites. Currently, he is also a lead software developer for C-Core's LookNorth team, where he helps develop web and mobile platforms that translate their engineering scientists' research in satellite remote sensing and ice engineering into apps that benefit industries, communities, and the public at large.

Prasanga is the lead full stack developer at Immune Check. He is an undergraduate student at MUN doing a major in computer science and a minor in mathematics. He has experience working with multiple programming languages such as Java, Javascript, Python, PHP, HTML, CSS and MySQL. He also has knowledge on a variety of libraries and frameworks such as ReactJS, Materialize CSS, Bootstrap etc.

> (Photo (l-r): Dr. Larry Alteen (judge), Immune-Check team members Sean O'Neill, Xiaodong Yan, Prasanga Dhakal, Jeremy Hetzel, Mollie Butler, Dean Klemola, Ken March, Chad Lawlor and Munya Mazambani, and Dr. Margaret Steele (judge))

## Design mockups

The original iPhone mockups from the 2018 design work live in `screenshots/`. The web prototype borrows their look and feel: a light blue top bar, a grey-blue background, rounded white cards and colour-coded status bars.

| Login | My Records | Vaccinations |
| --- | --- | --- |
| ![Login screen mockup](screenshots/iphonelogin.png) | ![My Records family list mockup](screenshots/iphonerecord.png) | ![Vaccination list mockup](screenshots/iphonevaccinations.png) |
| `screenshots/iphonelogin.png` | `screenshots/iphonerecord.png` | `screenshots/iphonevaccinations.png` |

The brand mark lives in `Logos/` (`IC.svg`, `logo.png`, `logos.png`), and the original design files are kept untouched in `final product/` (the `immune.xd` design file, `dcf MODEL.xlsx` decision matrix and world-map notes).

## Web prototype

`index.html` is a static, zero-dependency PWA that implements the product described above in plain HTML, CSS and ES modules. There is no build step, no package to install and no network request at runtime: everything is computed in the browser from the bundled demo data and saved to `localStorage` under the key `immunecheck.state.v1`. A service worker caches the app shell, so after the first visit the whole prototype keeps working offline.

### Features

- **Family vaccination records** — every account has one or more family members (initials avatar, relationship, colour). The “My Records” home screen lists them as cards; a member with an expired vaccination gets a red card with an alert icon, everyone else a white card with a chevron.
- **Expiry status colours** — every vaccination record is evaluated against today: expired (red), expiring within 90 days (amber), up to date (green), or unknown (grey). Records are sorted most urgent first and shown with the coloured left bar from the mockups.
- **Add, edit and delete vaccinations** — pick a vaccine (grouped by category: routine and travel), enter the date administered (future dates are rejected), add optional notes and check the live expiry preview before saving. Tapping a record opens the same form prefilled, with a Delete button behind a confirmation dialog.
- **Family members** — add a family member with a name and relationship; their record list starts with an empty state that points to the add form.
- **Travel planner** — search 24 destinations and open a destination to see the vaccines required and recommended for the currently selected family member. Vaccines the member already has and is not near expiry are filtered out into “Already covered”; the rest are listed with a Missing, Expired or Expires soon badge, alongside a household comparison strip.
- **Outbreak map** — an offline SVG world map (equirectangular projection) with markers for the 12 active and monitoring demo outbreaks coloured by risk, a legend with counts, risk filter chips and a risk-sorted list of outbreak cards.
- **Alerts** — “Outbreaks near you” (active demo outbreaks in the home country, plus which family members may lack protection) and “Vaccination reminders” (expired and expiring records across the household). Each group is controlled by the toggles in Profile.
- **Profile & settings** — name, home country, notification toggles, household summary, JSON export and import for backups, reset demo data, logout and the in-app disclaimer.
- **Routine schedule** — a reference list of 11 routine immunization milestones, from birth to 65 years and older, generated from `js/data/schedules.js`.
- **Accounts and demo mode** — sign in with the demo account (one tap on “Use demo account”) or create your own account with a name, email, password and home country.
- **Offline / PWA** — web app manifest, generated icons, service worker app-shell cache and an offline banner when the browser loses connectivity.

### Quick start

A static file server is required: ES modules and service workers do not load from `file://`. No install step is needed.

```bash
# from the repository root — any static server works
python3 -m http.server 8000
# then open http://localhost:8000
```

`bash scripts/serve.sh` does the same thing with one command (pass a port as the first argument, for example `bash scripts/serve.sh 8080`). To run the checks instead:

```bash
npm run check     # or: bash scripts/check.sh
```

`npm run check` runs `node --check` on every JavaScript file under `js/` and `tests/` and then `node --test`, which runs the suites in `tests/`; it works without `npm install` because the project has no dependencies. `scripts/serve.sh` takes an optional port number and defaults to `8000`.

### Demo account

| Field | Value |
| --- | --- |
| Email | `demo@immunecheck.app` |
| Password | `demo1234` |

The login screen also has a **Use demo account** button that fills in these credentials and signs you straight in. The demo user is Xiaodong Yan (home country Canada) with three family members — Xiaodong Yan, Prasanga Dhakal and Jeremy Hetzel — and enough records to show every status colour: Xiaodong and Jeremy each have an expired tetanus record, Xiaodong has a typhoid record that expires within 90 days, and the rest are up to date. The demo account is recreated whenever demo data is reset.

### Project structure

| Path | Purpose |
| --- | --- |
| `index.html` | Single-page shell; loads the stylesheets and `js/app.js` as an ES module. |
| `manifest.webmanifest`, `sw.js` | PWA manifest and service worker (app-shell cache for offline use). |
| `css/` | `base.css` (design tokens, reset, typography), `components.css` (buttons, inputs, cards, list rows, status pills, toasts), `shell.css` (480px app shell, top bar, bottom nav), `views.css` (auth, family, records, forms), `travel.css`, `map.css`, `profile.css` (profile, alerts, schedule). |
| `js/app.js` | Entry point: hash router, auth guards, actions, persistence, bottom nav, toasts, offline banner and service-worker registration. |
| `js/ui/` | `dom.js` (`el`, `clear`, `qs`, `qsa`, `escapeHTML`), `icons.js` (inline SVG icon set), `components.js` (shared UI pieces). |
| `js/views/` | One module per screen: `login.js`, `signup.js`, `family.js`, `records.js`, `addVaccination.js`, `addMember.js`, `travel.js`, `destination.js`, `map.js`, `alerts.js`, `profile.js`, `schedule.js`. |
| `js/core/` | Pure logic: `dates.js`, `status.js`, `records.js`, `travel.js`, `outbreaks.js`, `validation.js`, `auth.js`, `store.js`. |
| `js/data/` | Demo data: `vaccines.js` (19 vaccines), `destinations.js` (24 destinations and `HOME_COUNTRIES`), `outbreaks.js` (demo outbreak feed), `schedules.js` (routine schedule). |
| `tests/` | Node test-runner suites (`*.test.js`) for the core modules, data integrity and whole-flow integration checks through the core modules. |
| `scripts/` | `check.sh` (syntax check of `js/` and `tests/`, then the test suite; used by `npm run check`) and `serve.sh` (serves the folder on `http://localhost:8000`, or pass another port). |
| `assets/icons/` | `icon-192.png` and `icon-512.png` PWA icons generated from the mark in `Logos/`. |
| `docs/` | Architecture, data model, design system, user guide, travel and outbreaks, testing, offline/PWA, disclaimer, roadmap and changelog. |
| `Logos/`, `screenshots/`, `final product/` | Original 2018 design assets, kept as they were. |

### Testing

```bash
npm test                       # package.json "test": "node --test" — runs every suite in tests/
node --test                    # the same, without npm
node --test 'tests/*.test.js'  # explicit glob, or name a file: node --test tests/status.test.js
node --test tests/             # classic form; on Node 24 pass the files or the glob instead (see docs/TESTING.md)
npm run check                  # bash scripts/check.sh: node --check on js/ and tests/, then node --test
```

No install step is needed: the suites use only Node's built-in test runner and assertions. See [docs/TESTING.md](docs/TESTING.md) for what is covered, the Node 24 note about `node --test tests/`, and a manual browser QA checklist for the screens that tests cannot reach.

### Documentation

| Document | What it covers |
| --- | --- |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Static PWA structure, module map, routing, state and data flow, auth notes. |
| [docs/DATA_MODEL.md](docs/DATA_MODEL.md) | State schema, data file shapes, expiry rules, travel and alert logic, demo seed data. |
| [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) | Colour tokens, typography, spacing, components and accessibility rules. |
| [docs/USER_GUIDE.md](docs/USER_GUIDE.md) | Walkthrough of every screen for users and demo presenters. |
| [docs/TRAVEL_AND_OUTBREAKS.md](docs/TRAVEL_AND_OUTBREAKS.md) | How travel planning and outbreak alerts work, and what a real data feed would need. |
| [docs/TESTING.md](docs/TESTING.md) | Test commands, coverage summary and manual QA checklist. |
| [docs/OFFLINE_AND_PWA.md](docs/OFFLINE_AND_PWA.md) | Service worker, manifest, icons, offline testing and installation. |
| [docs/DISCLAIMER.md](docs/DISCLAIMER.md) | Medical and legal disclaimer, privacy notes for local demo data. |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Realistic next steps beyond the prototype. |
| [docs/CHANGELOG.md](docs/CHANGELOG.md) | Version history in Keep a Changelog style. |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Coding conventions, checks, commit style and data rules. |
| [NOTICE](NOTICE) | Credits, third-party notices and the status of demo data. |

## Disclaimer

ImmuneCheck is a student and hackathon prototype. Vaccine validity periods are simplified, the outbreak feed in `js/data/outbreaks.js` is fictional demo data, and nothing in the app is medical advice. Always confirm vaccination and travel health decisions with a physician, travel clinic or public health professional. See [docs/DISCLAIMER.md](docs/DISCLAIMER.md) for the full text, including how demo data is stored in your browser.
