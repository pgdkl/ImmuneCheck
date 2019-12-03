# Testing

The prototype has two layers of checks:

1. **Automated tests** with Node's built-in test runner for the pure core modules and the data files. These run in a couple of seconds and need no installation.
2. **A manual browser checklist** for the parts that only exist in the DOM: routing guards, rendering, forms, the map, offline behaviour and accessibility.

## Running the checks

Node 18 or newer provides `node --test`; development uses Node 24. Nothing needs to be installed because `package.json` declares no dependencies.

```bash
# run the unit, data-integrity and integration suites
node --test tests/                  # classic form; see the Node 24 note below
npm test                            # package.json "test": "node --test"

# if `node --test tests/` reports "Cannot find module .../tests" (Node 24), use one of these
node --test
node --test 'tests/*.test.js'

# one suite while working on a module
node --test tests/status.test.js

# full check: syntax-check every script, then run the tests
npm run check
# equivalently
bash scripts/check.sh
```

**Note for Node 24.** Recent Node versions interpret positional arguments to `node --test` as glob patterns or file paths rather than expanding a bare directory. `node --test tests/` is the long-standing form and still works on older releases, but on Node 24 it can stop with `Cannot find module '…/tests'` before running anything. `npm test`, `node --test` (automatic discovery of `tests/*.test.js`) and `node --test 'tests/*.test.js'` all work on Node 24, and that is what `package.json` and `scripts/check.sh` use.

`scripts/check.sh` does two things:

1. runs `node --check` on every `.js` file under `js/` and `tests/` so a syntax error is caught before the suite runs;
2. runs `node --test` and exits non-zero if either step fails.

`node --check` only parses a file; it does not execute it. Browser-only files such as `js/app.js`, the view modules and `sw.js` are not imported by the tests, so they rely on that syntax check plus the manual checklist below. Run `node --check sw.js` yourself after editing the service worker, since it sits outside the folders `check.sh` scans.

`tests/` contains thirteen suites: `data-vaccines.test.js`, `data-destinations.test.js`, `data-outbreaks.test.js`, `data-schedules.test.js`, `dates.test.js`, `status.test.js`, `records.test.js`, `travel.test.js`, `outbreaks.test.js`, `validation.test.js`, `auth.test.js`, `store.test.js` and `integration.test.js`. The integration suite walks whole flows through the core modules and seed data — demo login to family and alert data, the travel plan before and after adding doses, sign-up to persisted records, backup export and import, every destination against every seeded member, every home country against the outbreak feed, and travel plans across a full year of dates. At the time of writing the suites report 133 passing tests and no failures on Node 24.

### Test conventions

- Suites live in `tests/*.test.js` and use `node:test` and `node:assert/strict`.
- Tests import modules directly with relative `.js` paths, e.g. `import { addMonths } from '../js/core/dates.js';`.
- No test needs a browser. `js/core/dates.js`, `status.js`, `records.js`, `travel.js`, `outbreaks.js`, `validation.js` are pure; `auth.js` relies on `crypto.subtle` and `crypto.randomUUID`, which Node exposes globally; `store.js` accepts an injected storage object, so tests pass a small in-memory store instead of `localStorage`.
- **Be deterministic.** Pass an explicit `nowISO` to status, summary, travel and alert functions, and `options.nowISO` to `createSeedState`/`createStore` where a fixed date matters. Only the `todayISO` tests should construct `Date` objects, and they pass the date in explicitly.
- Tests must not touch the network, the file system or a real browser profile.

## What the suites cover

The suites in `tests/` are grouped by module. Together they pin down the contract documented in [DATA_MODEL.md](DATA_MODEL.md).

### Data integrity (`js/data/`)

- `VACCINES` has 19 entries with unique ids covering the routine and travel catalogs listed in [DATA_MODEL.md](DATA_MODEL.md); every `category` is `routine`, `travel` or `seasonal`; every `validityMonths` is `null` or a positive integer; required text fields are present; `getVaccine(id)` returns the item and `undefined` for an unknown id.
- `DESTINATIONS` has unique ids; `required` and `recommended` are arrays and every referenced vaccine id exists in `VACCINES`; `getDestination(id)` returns the item or `undefined`; `HOME_COUNTRIES` contains Canada, has no duplicates and matches the destination country names.
- `OUTBREAKS` contains 12–15 reports with unique ids; every `vaccineId` exists in `VACCINES`; `riskLevel` is `high`, `medium` or `low`; `status` is `active`, `monitoring` or `resolved`; `lat` and `lon` are within valid ranges; `reportedAt` and `updatedAt` are real ISO dates in 2018–2019 with `updatedAt` not earlier than `reportedAt`; `source` labels the data as demo data; the feed uses more than one status and risk level.
- `ROUTINE_SCHEDULE` is non-empty, ids are unique, `age` is present and every entry in `vaccines` exists in `VACCINES`.

### `js/core/dates.js`

- `todayISO` returns the UTC calendar date, including for instants that are a different day in local time.
- `isValidISODate` accepts real dates and rejects `2019-02-30`, `2019-02-29`, non-padded forms, datetimes and non-strings.
- `parseISODate` returns UTC midnight or `null`; `formatISODate` round-trips; `formatDisplayDate` produces `Apr 11, 2019`-style text and `''` for invalid input.
- `addMonths` handles ordinary month arithmetic, year rollover, end-of-month clamping (Jan 31 + 1 → Feb 28, or Feb 29 in a leap year; Jan 31 + 3 → Apr 30) and returns `null` for invalid dates.
- `daysBetween` is signed, crosses month and year boundaries correctly, returns `0` for invalid input and handles leap days.

### `js/core/status.js`

- `NEAR_EXPIRY_DAYS` is `90`.
- `expiryDateFor` returns the clamped expiry date, or `null` for a missing vaccine, a `null` validity period or an invalid administration date.
- `getRecordStatus` covers every branch: no expiry → `ok`/green with `daysLeft: null` and `expiresOn: null`; past expiry → `expired`/red; within the window → `soon`/amber; beyond it → `ok`/green; unknown vaccine or invalid date → `unknown`/gray.
- Boundary days are pinned: `daysLeft` of `-1`, `0`, `90` and `91`; a custom `nearDays` shifts the window.
- `statusPriority` returns 0–3 for `expired`, `soon`, `ok`, `unknown`.
- `sortRecordsByUrgency` returns a new array ordered by priority, then soon/expired by `daysLeft` ascending, then ok by `expiresOn` soonest first, unknown last, ties broken by vaccine name; the input array is not mutated.
- `summarizeRecords` counts each code and reports `worst`, including `'empty'` for no records.

### `js/core/records.js`

- `MEMBER_COLORS` holds 5–6 hex colours and `RELATIONSHIPS` matches the six allowed values.
- `createMember` returns a member with an id, `records: []` and ISO timestamps.
- `addRecord`, `updateRecord` and `removeRecord` return new member objects, leave the originals untouched, stamp ids and timestamps, and bump `member.updatedAt`; updating an unknown record id is a no-op.
- `memberInitials` produces one or two uppercase initials.
- `latestRecordFor` picks the newest record for a vaccine and returns `null`/`undefined` for none.
- `getMemberSummary` attaches vaccine and status to each sorted record, counts correctly, computes `lastUpdated` and falls back to `member.updatedAt` when there are no records.

### `js/core/travel.js`

- `normalizeSearch` trims and lowercases.
- `searchDestinations` orders name-prefix matches before name-substring matches before region matches, sorts alphabetically, and returns every destination sorted by name for an empty query.
- `getTravelPlan` places a vaccine with no record in `missing`, an expired latest record in `expired`, a soon-expiring one in `soon`, and moves an up-to-date vaccine into `covered` (the filtering rule); the latest record wins over older ones; `neededCount` matches the filtered lists; a null-validity vaccine that is on file counts as covered.
- `getTripSummary` reports the needed counts, covered count and `isComplete`.

### `js/core/outbreaks.js`

- `riskRank` maps `high`, `medium`, `low` to 0, 1, 2 and unknown values to 3.
- `getActiveOutbreaks` returns `active` and `monitoring` items and drops `resolved` ones.
- `sortOutbreaksByRisk` sorts by risk, then cases descending, then country name, without mutating the input.
- `getOutbreakAlerts` matches `homeCountry` against country name and country code case-insensitively, ignores non-matching countries and resolved outbreaks, maps high risk to `high` severity and everything else to `medium`, mentions disease, country and cases in the message, and fills `memberWarnings` with `missing` / `expired` / `soon` members while leaving out covered members.
- `getExpiryAlerts` emits one alert per expired or soon record, with `high` for expired and `medium` for soon, sorted by severity then `daysLeft`.
- `getAllAlerts` returns both groups and the correct `total`; `countAlertsBySeverity` tallies `{ high, medium, low }`.

### `js/core/validation.js`

- `validateEmail` and `validatePassword` accept valid values and reject empty, malformed or weak ones (short password, letters only, digits only).
- `validateSignup` checks name, email, password and matching confirmation; `validateLogin` requires a well-formed email and a password.
- `validateMemberInput` enforces the required name, the 60-character limit and a valid relationship.
- `validateVaccinationInput` rejects unknown vaccine ids, invalid dates and future dates relative to the supplied `nowISO`, and accepts today.
- `validateImportData` accepts a version 1 backup with a `users` array and a `session` field and rejects primitives, wrong versions and missing fields.

### `js/core/auth.js` and `js/core/store.js`

- `normalizeEmail` trims and lowercases; `hashPassword` is deterministic for a salt and returns 64 hex characters; `verifyPassword` accepts the right password and rejects a wrong one.
- `createUser` stores a hash and salt but no plain password, normalises the email, creates a `Self` member and enables both alert settings.
- `authenticateUser` succeeds for the right credentials and returns `null` otherwise; `publicUser` removes `passwordHash` and `passwordSalt`.
- The demo credentials (`DEMO_EMAIL` / `DEMO_PASSWORD`) authenticate against the demo user in `createSeedState(nowISO)`.
- `createSeedState(nowISO)` produces the demo user (`u1`) with three members (`m1`–`m3`, Self in red plus two Friends) and twelve records (`r1`–`r12`) at the documented offsets, including an expired record and a soon-to-expire record, with `session.userId` and `activeMemberId` set; records shift with `nowISO`.
- `load()` reseeds when storage is empty, when the JSON is corrupt, when validation fails and when `version` is not 1; `save()` then `load()` round-trips a state; `reset(nowISO)` returns and saves a fresh seed; `exportData` produces pretty JSON that `importData` accepts; `importData` rejects empty text, corrupt JSON, wrong versions and missing fields with `{ ok: false, error }`; `getCurrentUser` and `getMemberById` resolve valid ids and return `null` otherwise.

## Manual browser QA checklist

Automated tests cannot see the DOM, so run this list before sharing a build. Start from a clean state: serve the folder (`python3 -m http.server 8000` or `bash scripts/serve.sh`), open <http://localhost:8000>, and if the app already has data, use Profile → Reset demo data. Test once at a phone viewport (around 390×844) and once on a desktop width.

### A. Start-up and accounts

- [ ] A fresh browser profile opens on the login screen with the logo mark, wordmark, Sign in card, Demo account panel and Learn More panel; nothing overflows the first screen.
- [ ] **Use demo account** fills `demo@immunecheck.app` / `demo1234` and signs in, landing on My Records with three family cards.
- [ ] Typing the demo credentials by hand also works; a wrong password or unknown email shows an error and stays on the login screen.
- [ ] **Forgot Password?** expands an inline note explaining that password reset is not available in the prototype and pointing to the demo account or Sign Up; the button does not navigate away.
- [ ] **Learn More** expands and collapses the product blurb, including the note that it is a student prototype and not medical advice.
- [ ] Sign Up rejects a blank name, malformed email, short or letter-only password and mismatched confirmation, with each message under the right field; a valid sign-up lands on My Records with one **Self** member and an empty record list.
- [ ] Signing up with an email that is already registered shows an error instead of creating a duplicate account.
- [ ] Signed in, navigating to `#/login` or `#/signup` redirects to `#/family`; signed out, navigating to `#/family`, `#/travel` or `#/profile` redirects to `#/login`.
- [ ] Reloading on a deep route such as `#/member/<id>` keeps the session and re-renders that screen; an unknown hash lands on the right default screen.

### B. My Records (family list)

- [ ] Three demo cards appear: Xiaodong Yan (red, alert icon), Prasanga Dhakal (white, chevron), Jeremy Hetzel (red, alert icon), each with initials avatar, name and a “Last updated <date>” line; the top bar shows the shield mark and your avatar linking to Profile.
- [ ] Tapping a card selects that member and opens their vaccinations; the header avatar and title match the card.
- [ ] **Add New Family Member** opens “Add Family Member”; a blank name or unselected relationship shows an error; typing a name updates the avatar preview; saving opens the new member's empty vaccinations screen with a toast, gives them an unused avatar colour and lists them on My Records.
- [ ] The back chevron or Cancel on the add-member form returns to My Records without adding anyone.

### C. Vaccination list

- [ ] Xiaodong's screen shows Tetanus first (red left bar, alert icon, “Expired on …”), Typhoid next (amber bar, chevron, “Expires … · N days left”), then green rows (hepatitis A, hepatitis B, polio, varicella); the summary chips (Total 6, Expired 1, Expiring soon 1, Up to date 4) match what is displayed.
- [ ] Tapping any row opens the edit form prefilled with that record.
- [ ] The plus button and the “Add vaccination for …” button open the add form; the back chevron returns to My Records.
- [ ] A member with no records shows the “No vaccinations recorded yet” empty state with an Add vaccination button.
- [ ] Long vaccine names and member names wrap instead of clipping or pushing icons out of the row.

### D. Add, edit and delete a vaccination

- [ ] The vaccine select groups vaccines as Routine vaccinations and Travel vaccinations, and every catalog vaccine can be chosen.
- [ ] The date field cannot pick a future date with the picker; typing a future date and saving shows an inline error and saves nothing.
- [ ] Missing vaccine, missing date and impossible dates (`2019-02-30`) are rejected with readable messages.
- [ ] The live expiry preview (announced politely by screen readers) shows Expired for tetanus more than ten years ago, Expires soon for typhoid about 34 months ago, Up to date for a recent dose, and “no expiry tracked” for vaccines without a validity period.
- [ ] Saving returns to the member's list with a “Vaccination added.” toast, and the new row appears in the correct urgency position with the right colour.
- [ ] Adding an up-to-date tetanus dose for Xiaodong turns his tetanus row green; if no expired records remain the family card is no longer red after returning to My Records.
- [ ] Editing a record's date, vaccine or notes persists after a reload and recomputes its status; the toast reads “Vaccination updated.”
- [ ] On the edit form, **Delete Vaccination** opens the confirmation dialog (“Delete this vaccination?”); **Keep it** (or Esc, or the backdrop) keeps the record; **Delete** removes it, returns to the list with a “Vaccination removed.” toast, and updates the counts and family card.
- [ ] While the dialog is open, focus stays inside it, the background does not scroll, and focus returns to the delete button after cancelling.

### E. Travel

- [ ] Travel's “Planning for” card names the active member and links to their records, and the hint line says the results are personalised for that member and that up-to-date vaccines are filtered out.
- [ ] Typing filters the list on every keystroke and a match count is announced; name-prefix matches come first, region matches work (try `south`), a nonsense query shows an empty state with a clear action, and clearing the field shows all 24 destinations alphabetically.
- [ ] Destination cards show “All covered” or “N needed” badges that agree with the destination page.
- [ ] For Xiaodong, Brazil shows yellow fever as **Missing** and typhoid as **Expires soon** under “Vaccines you need”, with hepatitis A under “Already covered”, and the household check marks Xiaodong as active with the right per-member badges.
- [ ] Adding a fresh typhoid dose and a yellow-fever record and reopening Brazil leaves nothing needed and the destination says the member is covered / all set.
- [ ] For Prasanga, Brazil lists all three vaccines as Missing with no covered items.
- [ ] Brazil, Kenya, India or Mexico shows the “active health alerts” outbreak callout with **View on outbreak map**; France or Japan does not.
- [ ] Switching the active member via My Records changes the plan returned for the same destination.
- [ ] An unknown destination hash such as `#/travel/atlantis` shows “Destination not found” with a **Browse destinations** button.

### F. Outbreak map

- [ ] The SVG map renders offline with no console errors or network requests, under the top bar “Outbreak Map — Demo surveillance feed”.
- [ ] Markers correspond to the 12 active and monitoring demo outbreaks only; the three resolved reports (United States measles, United Kingdom influenza, Germany measles) are absent from both map and cards.
- [ ] Marker colours match the legend (red high, amber medium, green low) and the legend and filter counts agree with the cards.
- [ ] Tapping or activating a marker reveals that outbreak's details.
- [ ] Cards are ordered by risk and then case count, and show disease, country/region, cases, risk badge, status, summary, “Source: Demo surveillance feed · Last updated …” and the travel-guidance shortcut.
- [ ] The filter chips (All, High, Medium, Low with counts) narrow markers and cards together; the active chip shows a pressed state; choosing All restores everything.
- [ ] The demo banner and the footer disclaimer tell the user the outbreak data is illustrative demo data.
- [ ] At 360px wide the map and cards fit without horizontal scrolling.

### G. Alerts

- [ ] With the demo account (home country Canada), “Outbreaks near you” contains the Canada measles report as a **Watch** card with “Family members who may need protection (2)” listing Xiaodong Yan and Jeremy Hetzel as “No dose recorded”, and not Prasanga Dhakal.
- [ ] The summary card reads “4 alerts for your household” with “2 high priority” and “2 to watch”.
- [ ] Changing home country to Brazil in Profile replaces the Canada card with the high-priority Brazil yellow-fever alert (1,240 cases) listing all three members as warnings; changing back to Canada restores the measles alert.
- [ ] With a home country that has no demo report (for example France), the section shows “No active outbreaks reported for France” with a link to the global map.
- [ ] “Vaccination reminders” lists Jeremy's expired tetanus and Xiaodong's expired tetanus (most overdue first) as **Expired**, then Xiaodong's typhoid as **Expires soon**; Jeremy's influenza record is not listed because it is outside the 90-day window.
- [ ] Links and buttons (“View on map”, “Travel guidance”, “View records”, “Record a dose”, member warning names) open the right screens.
- [ ] Turning **Vaccination expiry alerts** off in Profile replaces the reminders with a “Vaccination reminders are turned off” note and a link back to Profile; turning **Outbreak alerts near me** off does the same for the outbreak section; with both off the screen shows “Alerts are turned off” and a **Manage notifications** button.
- [ ] Toggle choices survive a page reload, and the bell dot in the top bar reflects whether any high-priority alert is shown.

### H. Profile, backup and routine schedule

- [ ] Profile opens with the identity card (avatar initials, name, email, home country, “Member since …”), then Account settings, Notifications, Household, the routine schedule link, Backup & restore, Demo controls & session, About and the medical disclaimer.
- [ ] Changing **Display name** or **Home country** and choosing **Save changes** shows a “Profile updated” toast, persists after reload, updates the My Records greeting and changes which outbreaks appear on Alerts; an empty display name is rejected with a message.
- [ ] Flipping either notification switch shows a “Notifications turned on/off” toast straight away and changes the Alerts screen; the switch state persists after reload.
- [ ] Household tiles (Members, Records, Needs attention, Up to date) match the demo data, and member rows show the right status badges and open that member's records.
- [ ] **Export data** shows pretty-printed JSON that includes `version: 1`, `users`, `session`, all members and records; **Copy JSON** copies it (or selects it and explains) with a toast.
- [ ] **Import backup** with that same JSON after making a change asks for confirmation and then restores the backup.
- [ ] Importing empty text, broken JSON, a JSON array, or an object with version 2 or missing `users`/`session` shows an error message and leaves current data unchanged; cancelling the confirmation does nothing.
- [ ] **Reset demo data** asks for confirmation; Cancel changes nothing; OK returns to the login screen and the demo account signs in with the original three members; accounts created earlier are gone.
- [ ] **Log out** returns to login; signing back in shows the same records.
- [ ] The routine schedule (from the Profile link card or the calendar button) lists 11 milestones from Birth to 65 years and older, with vaccine names (no blank or “undefined” entries), notes, the “Received a vaccine recently?” card and the disclaimer.
- [ ] Profile shows the medical disclaimer and the About ImmuneCheck card with the “Demo data only” footer.

### I. Offline and PWA

- [ ] On the first online visit, DevTools → Application shows the service worker activated and the app-shell cache populated.
- [ ] Going offline (DevTools “Offline” or airplane mode) and reloading still loads the app; all tabs, forms and the map work; the offline banner appears and disappears when back online.
- [ ] The manifest loads without errors and both `assets/icons/icon-192.png` and `assets/icons/icon-512.png` resolve.
- [ ] In a supported browser the install option (Install app / Add to Home Screen) is offered and launches standalone.
- [ ] The Network panel shows no third-party or external-font requests.

### J. Accessibility and responsiveness

- [ ] The whole app can be operated with the keyboard alone: skip through login, the bottom nav, cards, rows, form fields, toggles and dialogs; the focus outline is always visible and never trapped outside a modal.
- [ ] Screen-reader spot check (VoiceOver, NVDA or similar): vaccination rows announce the vaccine name and status; icon-only buttons have names (menu, back, add vaccination); toggles announce on/off; toasts are announced; the current bottom-nav item is marked current.
- [ ] Colour is never the only cue: rows have icons/chevrons and labels, the red family card has the alert icon, map information is repeated in cards.
- [ ] Text on the top bar, status pills, the red card and the buttons is comfortably readable; nothing relies on hover to be discovered.
- [ ] At 320px width and at 200% zoom there is no horizontal scrolling and no clipped text.
- [ ] Tap targets on a phone viewport are at least 44×44px with visible spacing.
- [ ] With `prefers-reduced-motion: reduce` enabled, page and toggle animations do not play.
- [ ] On a desktop viewport (540px wide and up) the shell stays centred at its maximum width of 480px with rounded corners, a soft shadow and the surrounding page background visible.
- [ ] No console errors or unhandled promise rejections on any screen.

### K. Browsers

Spot-check current versions of Chrome, Firefox and Safari (including iOS Safari or an iOS simulator if available), plus Chrome on Android if a device is at hand. Service workers, `crypto.subtle` and ES modules all require `https://` or `http://localhost`.

## Reporting a problem

Include the route (for example `#/member/m1/edit/r2`), the steps you took, what you expected, what happened, the browser and version, and any console output. Use the demo account or invented data in reports — never paste real vaccination records into an issue.
