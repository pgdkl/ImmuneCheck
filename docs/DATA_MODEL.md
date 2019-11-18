# Data Model

This document describes everything ImmuneCheck's prototype stores and computes: the persisted state, the shapes of the four data files, the expiry and alert rules, the demo seed data, and the public API of each core module. File names and exports here match the code in `js/data/` and `js/core/`.

## Persisted state

The whole application state is a single JSON document stored in `localStorage` under the key `immunecheck.state.v1` (`STORAGE_KEY` in `js/core/store.js`).

```js
{
    version: 1,
    users: [{
        id: 'u1',                  // 'u1' for the demo user; new users get 'u_<uuid>'
        name: 'Xiaodong Yan',
        email: 'demo@immunecheck.app',   // normalised: trimmed, lowercase
        passwordHash: '…',         // hex SHA-256 of `${passwordSalt}:${password}`
        passwordSalt: '…',         // random salt
        homeCountry: 'Canada',     // one of HOME_COUNTRIES
        createdAt: '2019-04-11T12:00:00.000Z',   // ISO datetime
        settings: {
            expiryAlerts: true,
            outbreakAlerts: true
        },
        members: [{
            id: 'm1',              // 'm1'…'m3' in the demo; new members get 'm_<uuid>'
            name: 'Xiaodong Yan',
            relationship: 'Self',  // Self | Partner | Child | Parent | Family | Friend
            color: '#ff5a57',      // one of MEMBER_COLORS
            createdAt: '…',        // ISO datetime
            updatedAt: '…',        // ISO datetime, touched on member/record edits
            records: [{
                id: 'r1',          // 'r1'…'r12' in the demo; new records get 'r_<uuid>'
                vaccineId: 'tetanus',        // id from VACCINES
                administeredOn: '2008-04-11', // date only, YYYY-MM-DD
                notes: 'Booster before university.',
                createdAt: '…',    // ISO datetime
                updatedAt: '…'     // ISO datetime
            }]
        }]
    }],
    session: { userId: 'u1' } | null,
    activeMemberId: 'm1' | null
}
```

Field notes:

| Field | Type | Notes |
| --- | --- | --- |
| `version` | `1` | State schema version. `load()` reseeds when it is missing or not `1`; `importData()` only accepts version 1. |
| `users` | array | One entry per account. The prototype ships with one demo account; more are added through Sign Up. |
| `users[].email` | string | Always stored with `normalizeEmail` (trimmed, lowercase); `authenticateUser` compares normalised emails. |
| `users[].passwordHash`, `passwordSalt` | string | Never rendered; stripped by `publicUser(user)`. |
| `homeCountry` | string | Compared with outbreak `country` / `countryCode` (case-insensitive) when building outbreak alerts. |
| `settings.expiryAlerts` | boolean | Whether the Alerts screen includes vaccination reminders. |
| `settings.outbreakAlerts` | boolean | Whether the Alerts screen includes outbreaks near the user's home country. |
| `members[].color` | hex string | Chosen from `MEMBER_COLORS`; used as the initials avatar background. |
| `members[].updatedAt` | ISO datetime | Updated by `addRecord`, `updateRecord`, `removeRecord`; also feeds the “Last updated” line. |
| `records[].administeredOn` | `YYYY-MM-DD` | Date only, UTC semantics. Validated as a real date and not in the future when saved. |
| `records[].notes` | string | Optional free text, `''` when empty. |
| `session` | object or `null` | `{ userId }` while signed in; `null` after logout. |
| `activeMemberId` | string or `null` | The family member currently in focus. Travel, Alerts and header avatars read it. |

`version`, `session` and `activeMemberId` are always present at the top level, and `users` is always an array.

### Store API (`js/core/store.js`)

```js
export const STORAGE_KEY = 'immunecheck.state.v1';

createSeedState(nowISO = todayISO())  // -> demo state, record dates computed relative to nowISO
createStore(storage = globalThis.localStorage, options = {})
// -> { load, save, reset, exportData, importData, getCurrentUser, getMemberById }
```

| Method | Behaviour |
| --- | --- |
| `load()` | Reads and parses `storage.getItem(STORAGE_KEY)` and checks the result with `validateImportData`. If the key is missing, the JSON is corrupt, the structure is invalid or `version` is not 1, it returns `createSeedState(options.nowISO || todayISO())` instead. It does not write the seed back; the app saves on its next mutation or reset. |
| `save(state)` | Serialises the state and calls `storage.setItem(STORAGE_KEY, …)`. Returns `true` on success and `false` when storage is unavailable or throws (for example when it is full). |
| `reset(nowISO)` | Creates a fresh seed state (explicit `nowISO`, else `options.nowISO`, else today), saves it and returns it. |
| `exportData(state)` | Returns `JSON.stringify(state, null, 2)`, a pretty-printed backup string. |
| `importData(jsonText)` | Parses the text, checks it with `validateImportData`, and returns `{ ok: true, state }` or `{ ok: false, error }` (for example “Import data is not valid JSON.” or the first validation message). It does not save by itself. |
| `getCurrentUser(state)` | Resolves `state.session.userId` to a user, or `null`. |
| `getMemberById(user, memberId)` | Returns the member with that id from `user.members`, or `null`. |

`options.nowISO` pins the reference date used whenever the store has to seed or reset without an explicit date, which keeps tests deterministic. In the browser the default `storage` is `localStorage`; tests inject a small in-memory object with `getItem`/`setItem`. If the supplied storage object is missing those methods, `load()` returns the seed state and `save()` returns `false`.

## Data file shapes

### Vaccines (`js/data/vaccines.js`)

```js
{
    id: 'tetanus',
    name: 'Tetanus',
    aliases: ['Tdap', 'Td', 'Lockjaw'],
    category: 'routine',      // 'routine' | 'travel' | 'seasonal'
    validityMonths: 120,      // positive integer, or null when no expiry is tracked
    description: '…',
    notes: '…'
}
```

`VACCINES` holds 19 items; `getVaccine(id)` returns the matching item or `undefined`.

| id | Name | Category | `validityMonths` | Meaning |
| --- | --- | --- | --- | --- |
| `tetanus` | Tetanus | routine | 120 | 10 years |
| `polio` | Polio | routine | `null` | No expiry tracked |
| `mmr` | Measles, Mumps, Rubella | routine | `null` | No expiry tracked |
| `varicella` | Varicella | routine | `null` | No expiry tracked |
| `hepatitisA` | Hepatitis A | routine | 240 | 20 years |
| `hepatitisB` | Hepatitis B | routine | `null` | No expiry tracked |
| `hpv` | HPV | routine | `null` | No expiry tracked |
| `meningococcal` | Meningococcal | routine | 60 | 5 years |
| `pneumococcal` | Pneumococcal | routine | `null` | No expiry tracked |
| `influenza` | Influenza | routine | 12 | 1 year |
| `rotavirus` | Rotavirus | routine | `null` | No expiry tracked |
| `hib` | Haemophilus influenzae type b | routine | `null` | No expiry tracked |
| `shingles` | Shingles | routine | 60 | 5 years |
| `typhoid` | Typhoid | travel | 36 | 3 years |
| `yellowFever` | Yellow Fever | travel | `null` | No expiry tracked |
| `rabies` | Rabies | travel | 36 | 3 years |
| `japaneseEncephalitis` | Japanese Encephalitis | travel | 24 | 2 years |
| `cholera` | Cholera | travel | 24 | 2 years |
| `tickEncephalitis` | Tick-borne Encephalitis | travel | 36 | 3 years |

`js/data/vaccines.js` is the source of truth for aliases, descriptions and notes (for example tetanus also lists `Lockjaw`, MMR lists `MMR` and `Measles`, Hib lists `Hib`). The `seasonal` category is part of the schema so the add form can group by category, but no current catalog item uses it: 13 items are `routine` and 6 are `travel`. Validity periods are simplified for the demo and are not clinical guidance.

### Destinations (`js/data/destinations.js`)

```js
{
    id: 'brazil',
    name: 'Brazil',
    region: 'South America',
    required: ['yellowFever'],
    recommended: ['hepatitisA', 'typhoid'],
    notes: '…'
}
```

- `DESTINATIONS` holds 24 destinations: Brazil, Peru, Colombia, Mexico (the Americas); Kenya, Nigeria, South Africa, Egypt (Africa); India, Thailand, Vietnam, Indonesia, Philippines, China, Japan, Pakistan (Asia); Saudi Arabia (Middle East); United Kingdom, France, Germany, Italy, Spain (Europe); Australia (Oceania); and the United States (North America). Ids are camelCase slugs such as `brazil`, `southAfrica`, `saudiArabia`, `unitedKingdom` and `unitedStates`.
- `required` and `recommended` are arrays of vaccine ids, and every id exists in `VACCINES`. Either array may be empty: for example Brazil requires `yellowFever` and recommends `hepatitisA` and `typhoid`; Saudi Arabia requires `meningococcal`; the United Kingdom, Spain, the United States and Australia require and recommend nothing beyond routine immunisations; France, Germany and Italy recommend `tickEncephalitis`.
- `getDestination(id)` returns the matching destination or `undefined`.
- `HOME_COUNTRIES` is the sorted, de-duplicated list made from `'Canada'` plus every destination's `name`, and is what populates the home-country select on Sign Up and Profile.

### Outbreaks (`js/data/outbreaks.js`)

```js
{
    id: 'brazil-yellow-fever',
    disease: 'Yellow Fever',
    vaccineId: 'yellowFever',         // id from VACCINES
    country: 'Brazil',
    countryCode: 'BR',                // two-letter country code
    region: 'South America',
    lat: -14.2,
    lon: -51.9,
    cases: 1240,
    riskLevel: 'high',                // 'high' | 'medium' | 'low'
    status: 'active',                 // 'active' | 'monitoring' | 'resolved'
    reportedAt: '2018-07-18',
    updatedAt: '2018-08-02',
    summary: '…',
    source: 'Demo surveillance feed'
}
```

`OUTBREAKS` is a fictional demo feed of **15 reports dated 2018–2019**:

| Status | Count | Reports (id — country, disease, risk) |
| --- | --- | --- |
| `active` | 6 | `brazil-yellow-fever` (Brazil, Yellow Fever, high), `kenya-cholera` (Kenya, Cholera, high), `nigeria-measles` (Nigeria, Measles, high), `pakistan-polio` (Pakistan, Polio, high), `india-japanese-encephalitis` (India, Japanese Encephalitis, medium), `mexico-hepatitis-a` (Mexico, Hepatitis A, medium) |
| `monitoring` | 6 | `peru-yellow-fever` (Peru, Yellow Fever, medium), `philippines-polio` (Philippines, Polio, medium), `saudi-arabia-meningococcal` (Saudi Arabia, Meningococcal Disease, medium), `indonesia-rabies` (Indonesia, Rabies, medium), `thailand-typhoid` (Thailand, Typhoid, low), `canada-measles` (Canada, Measles, medium) |
| `resolved` | 3 | `united-states-measles` (United States, Measles, high), `united-kingdom-influenza` (United Kingdom, Influenza, medium), `germany-measles` (Germany, Measles, low) |

Twelve reports are active or under monitoring (so twelve markers on the map and twelve cards), and three are resolved. Every `vaccineId` exists in `VACCINES`; coordinates are decimal degrees within `lat ∈ [-90, 90]`, `lon ∈ [-180, 180]`; `updatedAt` is never earlier than `reportedAt`. Every record carries `source: 'Demo surveillance feed'`. Note that Canada is in the feed, so the demo user (home country Canada) sees one outbreak alert out of the box.

### Routine schedule (`js/data/schedules.js`)

```js
{
    id: '2-months',
    age: '2 months',
    vaccines: ['tetanus', 'polio', 'hib', 'pneumococcal', 'rotavirus'],
    notes: '…'
}
```

`ROUTINE_SCHEDULE` is an ordered array of 11 age rows, from `birth` to `65-plus`: `birth`, `2-months`, `4-months`, `6-months`, `12-months`, `18-months`, `4-6-years`, `9-13-years`, `14-16-years`, `annual` (“Every year”) and `65-plus` (“65 years and older”). It is a simplified Canadian-style schedule written for demonstration. Every entry in `vaccines` exists in `VACCINES`, and the schedule view resolves them to display names with `getVaccine`. The table is a general reference only: the prototype does not store dates of birth, so it never computes which rows a member is due for.

## Dates and expiry rules

All date-only values are `YYYY-MM-DD` strings interpreted in **UTC**. ISO datetimes (`createdAt`, `updatedAt`) are stored as returned by `new Date().toISOString()`.

### `js/core/dates.js`

| Function | Behaviour |
| --- | --- |
| `todayISO(now = new Date())` | Returns today's UTC date as `YYYY-MM-DD`. `now` may be a `Date` or anything the `Date` constructor accepts. |
| `isValidISODate(value)` | `true` only for a string in strict `YYYY-MM-DD` form naming a real calendar date. Rejects `2019-02-30`, `2019-02-29`, `2019-2-3`, datetimes and non-strings. |
| `parseISODate(value)` | Returns a `Date` at 00:00:00 UTC for a valid date string, otherwise `null`. |
| `formatISODate(date)` | Formats a `Date` as `YYYY-MM-DD` in UTC; returns `''` for an invalid date. |
| `addMonths(isoDate, months)` | Adds calendar months (fractional values are truncated toward zero) and returns `YYYY-MM-DD`, or `null` if the date or month count is invalid. Days are clamped to the end of the target month. |
| `daysBetween(fromISO, toISO)` | Whole days from `fromISO` to `toISO` (`to − from`, negative when `to` is earlier). Returns `0` if either date is invalid. |
| `formatDisplayDate(isoDate)` | Human-readable UTC date such as `Apr 11, 2019`, or `''` for an invalid date. |

**End-of-month clamping.** `addMonths` keeps the day of month when it exists in the target month and otherwise uses that month's last day:

| Input | Result |
| --- | --- |
| `addMonths('2019-01-31', 1)` | `2019-02-28` |
| `addMonths('2020-01-31', 1)` | `2020-02-29` (leap year) |
| `addMonths('2019-01-31', 3)` | `2019-04-30` |
| `addMonths('2018-08-31', 6)` | `2019-02-28` |
| `addMonths('2019-04-11', 12)` | `2020-04-11` |
| `addMonths('2019-04-11', -132)` | `2008-04-11` |

### `js/core/status.js`

```js
export const NEAR_EXPIRY_DAYS = 90;

expiryDateFor(record)               // -> 'YYYY-MM-DD' | null
getRecordStatus(record, nowISO = todayISO(), nearDays = NEAR_EXPIRY_DAYS)
// -> { code, label, daysLeft, expiresOn, tone }
statusPriority(code)                // expired 0, soon 1, ok 2, unknown 3
sortRecordsByUrgency(records, nowISO = todayISO(), nearDays = NEAR_EXPIRY_DAYS)  // -> new sorted array
summarizeRecords(records, nowISO = todayISO(), nearDays = NEAR_EXPIRY_DAYS)
// -> { total, expired, soon, ok, unknown, worst }
```

**Expiry date.** `expiryDateFor(record)` looks up `getVaccine(record.vaccineId)`. It returns `null` when the record is not an object, the vaccine is unknown, `validityMonths` is `null`, or `administeredOn` is not a valid date. Otherwise it returns `addMonths(record.administeredOn, vaccine.validityMonths)`.

**Record status.** `getRecordStatus(record, nowISO, nearDays = 90)` evaluates the record against `nowISO`, in this order:

| Condition | `code` | `label` | `tone` | `daysLeft` | `expiresOn` |
| --- | --- | --- | --- | --- | --- |
| Record is not an object, or `administeredOn` / `nowISO` is not a valid ISO date, or the vaccine is unknown | `unknown` | `Unknown` | `gray` | `null` | `null` |
| Vaccine has `validityMonths: null` (no expiry tracked) | `ok` | `Up to date` | `green` | `null` | `null` |
| `daysLeft < 0` | `expired` | `Expired` | `red` | negative integer | expiry date |
| `0 <= daysLeft <= nearDays` | `soon` | `Expires soon` | `amber` | `0…90` | expiry date |
| `daysLeft > nearDays` | `ok` | `Up to date` | `green` | positive integer | expiry date |

`tone` maps to the CSS tokens in the design system: `red` → `--red`, `amber` → `--amber`, `green` → `--green`, `gray` → the neutral gray scale. A `nearDays` value that is not a finite, non-negative number falls back to `NEAR_EXPIRY_DAYS`.

Boundary behaviour with `nearDays = 90`: `daysLeft = 0` (expires today) is `soon`, `daysLeft = 90` is `soon`, `daysLeft = 91` is `ok`, and `daysLeft = -1` is `expired`.

Worked examples, evaluated on `nowISO = '2019-04-11'`:

| Record | `expiresOn` | `daysLeft` | Status |
| --- | --- | --- | --- |
| Tetanus, `administeredOn: '2008-04-11'` (120 months) | `2018-04-11` | −365 | `expired` / red |
| Typhoid, `administeredOn: '2016-06-01'` (36 months) | `2019-06-01` | 51 | `soon` / amber |
| Influenza, `administeredOn: '2018-10-01'` (12 months) | `2019-10-01` | 173 | `ok` / green |
| Polio, `administeredOn: '2004-04-11'` (no expiry) | `null` | `null` | `ok` / green, label `Up to date` |
| Record with `vaccineId: 'not-a-vaccine'` | `null` | `null` | `unknown` / gray |

**Sorting.** `sortRecordsByUrgency(records, nowISO, nearDays)` returns a new array (the input is not modified) ordered by:

1. `statusPriority(code)` — expired, then soon, then ok, then unknown;
2. within expired and soon: `daysLeft` ascending (most overdue first, then the soonest to expire);
3. within ok: `expiresOn` soonest first, records with no expiry date last;
4. unknown records after everything else;
5. vaccine name (case-insensitive); records that still tie keep their original order.

**Summary.** `summarizeRecords(records, nowISO, nearDays)` counts each status code into `{ total, expired, soon, ok, unknown }` and sets `worst` to the most urgent code present, or `'empty'` when there are no records. Urgency order for `worst`: `expired`, `soon`, `ok`, `unknown`.

## Members and records (`js/core/records.js`)

```js
export const MEMBER_COLORS = ['#ff5a57', '#5eb5df', '#58e06b', '#ffd23f', '#9b7ede', '#ff9f6b'];
export const RELATIONSHIPS = ['Self', 'Partner', 'Child', 'Parent', 'Family', 'Friend'];

createMember({ name, relationship, color })                   // -> new member (records: [])
addRecord(member, { vaccineId, administeredOn, notes = '' })  // -> new member with the record appended
updateRecord(member, recordId, patch)                         // -> new member (copy unchanged if recordId is unknown)
removeRecord(member, recordId)                                // -> new member without that record
memberInitials(name)                                          // -> 1–2 uppercase initials
getMemberSummary(member, nowISO = todayISO(), nearDays = NEAR_EXPIRY_DAYS)
latestRecordFor(memberOrRecords, vaccineId)                   // -> most recent matching record, or null
```

- **Immutability.** Every helper returns a new member object; the original is never modified. `addRecord`, `updateRecord` and `removeRecord` stamp `member.updatedAt` with the current ISO datetime when something changed. Records carry an `id`, `createdAt` and `updatedAt`; `addRecord` and `updateRecord` never touch a record's `createdAt`.
- **Ids.** Member, record and user ids come from `crypto.randomUUID()` with a time-and-random fallback. Generated member ids start with `m_`, records with `r_`, users with `u_`.
- **`createMember`.** Trims the name; a blank or missing relationship becomes `'Family'`; when no `color` is passed it picks one from `MEMBER_COLORS` using a simple hash of the name, so the same name always gets the same colour. Passing `null`/`undefined` as the member to `addRecord`, `updateRecord` or `removeRecord` returns `null`.
- **`updateRecord` / `removeRecord` with an unknown record id.** Return an equivalent copy of the member without changing `updatedAt`.
- **`memberInitials`.** `"Xiaodong Yan"` → `"XY"` (first letter of the first and last word); a single-word name gives its first letter; an empty name gives `''`.
- **`latestRecordFor(memberOrRecords, vaccineId)`.** Accepts either a member object or a plain array of records and returns the most recent record with that `vaccineId`, or `null`. Records are compared by `administeredOn`, with the later `updatedAt`/`createdAt` breaking ties, so a booster supersedes an older dose. Travel planning and outbreak warnings use it.
- **`getMemberSummary(member, nowISO, nearDays)`** returns:

```js
{
    total, expired, soon, ok, unknown,          // counts from summarizeRecords
    worst,                                      // 'expired' | 'soon' | 'ok' | 'unknown' | 'empty'
    lastUpdated: 'YYYY-MM-DD' | null,           // see below
    records: [ { record, vaccine, status } ]    // records sorted by urgency, vaccine and status attached
}
```

`lastUpdated` is the latest UTC date part among the records' `updatedAt`/`createdAt` values and `member.updatedAt`; it is `null` when the member has no records. Each entry in `records` carries `vaccine` (the catalog item, or `null` if unknown) and the `status` object from `getRecordStatus`, so views never compute colours themselves.

## Travel planning (`js/core/travel.js`)

```js
normalizeSearch(value)                              // -> trimmed lowercase string
searchDestinations(destinations = DESTINATIONS, query = '')   // -> new array, best matches first
getTravelPlan(member, destination, nowISO = todayISO(), nearDays = NEAR_EXPIRY_DAYS)
// -> { destination, required: Need[], recommended: Need[], covered: [{ vaccine, status }], neededCount }
getTripSummary(member, destination, nowISO = todayISO(), nearDays = NEAR_EXPIRY_DAYS)
// -> { requiredNeeded, recommendedNeeded, covered, totalNeeded, isComplete }
```

**Search.** `searchDestinations` ranks destinations by match quality: name starts with the query first, then name contains the query, then region contains the query; ties are alphabetical by name. An empty query returns every destination sorted by name. `normalizeSearch` trims and lowercases the raw input.

**Plan.** `getTravelPlan` walks `destination.required` (producing `plan.required`) and then `destination.recommended` (producing `plan.recommended`), keeping a shared `seen` set so a vaccine id is evaluated only once and the required list wins if a destination ever names the same vaccine twice. A missing destination yields an empty plan (`destination: null`, empty arrays, `neededCount: 0`). Each vaccine id goes through the same steps:

1. Skip ids that do not exist in `VACCINES`.
2. Find the member's latest record for that vaccine with `latestRecordFor(member, vaccineId)`. If there is no record, the entry is `{ vaccine, status: null, state: 'missing' }`.
3. Otherwise evaluate the record with `getRecordStatus(record, nowISO, nearDays)`:
   - `code === 'ok'` → the vaccine is left out of the needed lists and added to `covered` as `{ vaccine, status }` (the README's “filter out vaccinations the user already has and is not nearing expiry”);
   - `code === 'expired'` → `{ vaccine, status, state: 'expired' }`;
   - `code === 'soon'` → `{ vaccine, status, state: 'soon' }`;
   - `code === 'unknown'` (for example an unreadable date in imported data) → the entry is still surfaced, with `state: 'missing'` and the computed `unknown` status attached.
4. `neededCount` is `required.length + recommended.length` after filtering, i.e. the number of entries in both needed lists combined. `covered` holds every required or recommended vaccine the member is up to date on, with the required list first.

**Trip summary.** `getTripSummary(member, destination, nowISO, nearDays)` is a small roll-up built on the same plan: how many required and recommended vaccines are still needed, how many are covered, the total still needed, and `isComplete` (`true` when nothing is left to do).

Worked example — Xiaodong Yan from the seed data, `destination = Brazil` (`required: ['yellowFever']`, `recommended: ['hepatitisA', 'typhoid']`):

| List | Vaccine | Member's latest record | Result |
| --- | --- | --- | --- |
| required | Yellow fever | none | `required`: `{ state: 'missing', status: null }` |
| recommended | Hepatitis A | 3 years ago, 20-year validity | filtered out → `covered` |
| recommended | Typhoid | 34 months ago, 36-month validity → `soon` | `recommended`: `{ state: 'soon', status }` |

The destination screen therefore shows yellow fever and typhoid under “Vaccines you need” (badges Missing and Expires soon) and hepatitis A under “Already covered”. `neededCount` is 2.

## Outbreaks and alerts (`js/core/outbreaks.js`)

```js
export const RISK_ORDER = { high: 0, medium: 1, low: 2 };

riskRank(level)                              // 0 high, 1 medium, 2 low, 3 unknown
getActiveOutbreaks(outbreaks = OUTBREAKS)    // status 'active' or 'monitoring'
sortOutbreaksByRisk(outbreaks = OUTBREAKS)   // new array: risk, cases desc, country name, id
getOutbreakAlerts({ outbreaks = OUTBREAKS, homeCountry, members = [], nowISO = todayISO(), nearDays = NEAR_EXPIRY_DAYS })
getExpiryAlerts(members, nowISO = todayISO(), nearDays = NEAR_EXPIRY_DAYS)
getAllAlerts({ outbreaks = OUTBREAKS, homeCountry, members = [], nowISO = todayISO(), nearDays = NEAR_EXPIRY_DAYS })
countAlertsBySeverity(alerts)                // -> { high, medium, low }
```

**Active outbreaks.** `getActiveOutbreaks` keeps items whose `status` is `active` or `monitoring`. `resolved` outbreaks never appear on the map and never raise alerts, although they stay in the data file for history. `sortOutbreaksByRisk` orders by `riskRank` (unknown levels last), then `cases` descending, then country name, then id.

**Home-country matching.** An outbreak is “near” the user when `homeCountry` equals `outbreak.country` or `outbreak.countryCode`, compared case-insensitively after trimming. With `homeCountry: 'Canada'`, the demo `canada-measles` report matches and the other reports do not; with `homeCountry: 'Brazil'`, the Brazil reports match.

**Outbreak alerts.** `getOutbreakAlerts({ outbreaks, homeCountry, members, nowISO, nearDays })` returns one alert per active outbreak that matches `homeCountry`, sorted with `sortOutbreaksByRisk`:

```js
{
    id: 'outbreak-' + outbreak.id,
    type: 'outbreak',
    severity: outbreak.riskLevel === 'high' ? 'high' : 'medium',
    title: 'Yellow Fever outbreak in Brazil',           // `${disease} outbreak in ${country}`
    message: 'Yellow Fever: 1240 cases reported in Brazil. Status: active. Review vaccination records before travel.',
    country, countryCode, disease, vaccineId, status,
    memberWarnings: [ { memberId, memberName, statusCode } ]
}
```

`memberWarnings` is added when the outbreak has a `vaccineId` (otherwise the property is absent). It lists members in `members` who are **not** confirmed up to date for that vaccine: no record gives `statusCode: 'missing'`, an expired latest record gives `'expired'`, one inside the 90-day window gives `'soon'`, and an unreadable record gives `'unknown'`. Members whose latest record is `ok` are omitted, so an empty array means everyone in the household is covered. For the demo `canada-measles` report (vaccine `mmr`, no expiry tracked) the warning list is effectively the members with no MMR record: Xiaodong and Jeremy.

**Expiry alerts.** `getExpiryAlerts(members, nowISO, nearDays = 90)` walks every member and every record and emits one alert for each `expired` or `soon` record:

```js
{
    id: 'expiry-' + memberId + '-' + recordId,
    type: 'expiry',
    severity: status.code === 'expired' ? 'high' : 'medium',
    title,      // 'Tetanus vaccination expired' / 'Typhoid vaccination expires soon'
    message,    // names the member, vaccine, expiry date and days left, e.g.
                // "Xiaodong Yan's Tetanus vaccination expired on Apr 11, 2018 (365 days ago)."
    memberId, memberName, vaccineId, status
}
```

The list is sorted by severity (`high` before `medium`), then by `daysLeft` ascending so the most overdue and the soonest-to-expire records come first, then by title and id.

**Combining.** `getAllAlerts({ outbreaks, homeCountry, members, nowISO, nearDays })` returns `{ outbreakAlerts, expiryAlerts, total }`, with `outbreakAlerts` sorted high severity first and `total` equal to the two array lengths added together. `getAllAlerts` is pure and does not read user settings. The Alerts view applies them: it includes the outbreak group only when `user.settings.outbreakAlerts` is on and the expiry group only when `user.settings.expiryAlerts` is on. `countAlertsBySeverity(alerts)` tallies `{ high, medium, low }` across any flat array of alerts (severities outside those three are ignored).

## Validation (`js/core/validation.js`)

Every validator returns `{ valid: boolean, errors: { field: message } }`; `errors` is empty when `valid` is `true`. Error keys match form field names.

| Validator | Rules (and error keys) |
| --- | --- |
| `validateEmail(email)` | Required; at most 254 characters; basic `local@domain.tld` shape. Keys: `email`. |
| `validatePassword(password)` | Required; at least 8 characters with at least one letter and one number. Keys: `password`. |
| `validateSignup({ name, email, password, confirmPassword })` | Name required and at most 60 characters; email and password rules above; `confirmPassword` required and equal to `password`. Keys: `name`, `email`, `password`, `confirmPassword`. |
| `validateLogin({ email, password })` | Email present and well formed; password non-empty (strength is not re-checked at sign-in). Keys: `email`, `password`. |
| `validateMemberInput({ name, relationship })` | Name required and at most 60 characters; `relationship` must be a non-empty string. The form offers the six `RELATIONSHIPS` values; the validator accepts any non-empty string so imported or custom values pass through. Keys: `name`, `relationship`. |
| `validateVaccinationInput({ vaccineId, administeredOn }, nowISO = todayISO())` | `vaccineId` must exist in `VACCINES`; `administeredOn` must be a valid ISO date and not later than `nowISO` (an invalid `nowISO` falls back to today). Keys: `vaccineId`, `administeredOn`. Notes are optional. |
| `validateImportData(data)` | `data` must be a plain object; `version` must be exactly `1`; `users` must be an array of plain objects that each have a non-empty string `id` and, when present, a `members` array; the `session` property must exist and be either `null` or an object with a string `userId`. Keys: `data`, `version`, `users`, `session`. |

The views never call validators as an afterthought: `app.js` runs them before touching state and hands the `errors` map back to the form, which shows each message under its field.

## Auth (`js/core/auth.js`)

```js
export const DEMO_EMAIL = 'demo@immunecheck.app';
export const DEMO_PASSWORD = 'demo1234';

normalizeEmail(email)                              // trimmed lowercase
hashPassword(password, salt)                       // async -> hex SHA-256 of `${salt}:${password}`
verifyPassword(password, salt, expectedHash)       // async -> boolean
createUser({ name, email, password, homeCountry = 'Canada' })  // async -> user
authenticateUser(users, email, password)           // async -> user | null
publicUser(user)                                   // copy without passwordHash / passwordSalt
```

- `hashPassword` computes SHA-256 over the UTF-8 bytes of `` `${salt}:${password}` `` and returns 64 lowercase hex characters. It uses `crypto.subtle.digest` when Web Crypto is available (browsers on `https://` or `http://localhost`, and Node 24) and falls back to a small pure-JavaScript SHA-256 otherwise, so signing in still works when the app is served over plain HTTP on a LAN address.
- `verifyPassword` recomputes the hash, lowercases the expected value and compares the two with a constant-time-style XOR loop. It returns `false` for non-string arguments.
- `createUser` trims the name, normalises the email, uses `'Canada'` when `homeCountry` is blank, generates the user id (`u_…`) and salt with `crypto.randomUUID()` (with a fallback), stores only the hash, sets `settings` to `{ expiryAlerts: true, outbreakAlerts: true }`, and creates the first family member with the user's name, relationship `'Self'`, colour `MEMBER_COLORS[0]` and matching `createdAt`/`updatedAt`. It does not check whether the email is already registered; the sign-up action checks `users` and returns a field error instead.
- `authenticateUser` finds the first user whose normalised email matches and whose password verifies against the stored salt and hash, returning that user or `null`.
- `publicUser` returns a shallow copy without `passwordHash`/`passwordSalt` (or `null` for non-objects). It is the only shape that should be rendered or logged.

See [DISCLAIMER.md](DISCLAIMER.md) for why this hashing is demo-grade only.

## Demo seed data (`createSeedState`)

`createSeedState(nowISO = todayISO())` builds the demo account. If `nowISO` is not a valid ISO date it falls back to today. Member and record dates are computed with `addMonths(nowISO, offset)` so the demo always contains an expired record and an “expires soon” record, whichever day it is opened. All timestamps in the seed are `nowISO + 'T12:00:00.000Z'`. The demo user's salt and hash are precomputed constants for `DEMO_PASSWORD`, which keeps the seed deterministic and lets the demo account sign in immediately.

**User:** id `u1` · Xiaodong Yan · `demo@immunecheck.app` · home country `Canada` · `expiryAlerts: true` · `outbreakAlerts: true` · `session: { userId: 'u1' }` · `activeMemberId: 'm1'`.

| Member (id) | Relationship | Avatar | Records (id — vaccine — offset from today) | Expected status |
| --- | --- | --- | --- | --- |
| Xiaodong Yan (`m1`) | Self | `#ff5a57` (red) | `r1` tetanus, −132 months (11 years) | **Expired** — 10-year validity, about a year overdue |
| | | | `r2` typhoid, −34 months | **Expires soon** — 36-month validity, about two months left (inside the 90-day window) |
| | | | `r3` hepatitis A, −36 months | Up to date — 20-year validity |
| | | | `r4` hepatitis B, −60 months | Up to date — no expiry |
| | | | `r5` polio, −180 months | Up to date — no expiry |
| | | | `r6` varicella, −300 months | Up to date — no expiry |
| Prasanga Dhakal (`m2`) | Friend | `#5eb5df` (light blue) | `r7` tetanus, −108 months (9 years) | Up to date — about a year of validity left |
| | | | `r8` MMR, −180 months | Up to date — no expiry |
| | | | `r9` hepatitis B, −48 months | Up to date — no expiry |
| Jeremy Hetzel (`m3`) | Friend | `#9b7ede` (purple) | `r10` tetanus, −144 months (12 years) | **Expired** — about two years overdue |
| | | | `r11` influenza, −8 months | Up to date — 12-month validity, about four months left (outside the 90-day window) |
| | | | `r12` hepatitis A, −24 months | Up to date — 20-year validity |

Xiaodong's records carry short demo notes (booster before university, travel clinic, two-dose series completed, chickenpox as a child) and Jeremy's influenza record notes “Annual flu shot.”, which keeps the textarea populated when the demo records are opened for editing.

With this seed, both Xiaodong and Jeremy get a red card on “My Records”, Xiaodong's page shows red, amber and green rows together, and the travel planner has something interesting to say for nearly every destination.

## Invariants

These hold for any state written by the app and are what the data-integrity and store tests check:

- `STORAGE_KEY` is `immunecheck.state.v1` and `state.version` is `1`.
- Ids are unique within `users`, within each user's `members`, and within each member's `records`.
- Every member `relationship` created through the UI is one of `RELATIONSHIPS`; every `color` created through the UI is a member palette colour.
- `administeredOn` is a valid `YYYY-MM-DD` date and never in the future when a record is saved. Imported or hand-edited data with an unknown `vaccineId` is tolerated and surfaced as `unknown` rather than crashing.
- `session` is `null` or references an existing user; `activeMemberId` is `null` or references one of the signed-in user's members.
- Every `vaccineId` in `DESTINATIONS`, `OUTBREAKS` and `ROUTINE_SCHEDULE` exists in `VACCINES`, and all four data files are plain serialisable data (no functions or class instances).
