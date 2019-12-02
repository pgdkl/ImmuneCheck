# Travel Planning and Outbreaks

Two of ImmuneCheck's features turn vaccination records into decisions: the **Travel** planner says what a member still needs for a destination, and the **outbreak map and alerts** say where demo outbreaks are and who at home may be under-protected. This document explains how both work, how the demo data is structured, and what it would take to put a real data feed behind them.

> Everything in this document describes a prototype. Destination requirements are simplified demo data, the outbreak feed in `js/data/outbreaks.js` is fictional and labelled “Demo surveillance feed”, and none of it is medical advice. See [DISCLAIMER.md](DISCLAIMER.md).

## 1. Travel requirement planning

### Destination data

Each entry in `js/data/destinations.js` has the shape:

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

- `required` lists the vaccines the demo treats as required for entry or strongly advised for every traveller; `recommended` lists the ones usually suggested. Both are arrays of ids from `VACCINES` and either may be empty.
- The 24 destinations cover the Americas, Africa, Asia, Europe and Oceania (see [DATA_MODEL.md](DATA_MODEL.md#destinations-jsdatadestinationsjs) for the list). `HOME_COUNTRIES` is derived from them and adds Canada.
- Requirements are attached to the destination as a whole. They do not vary by season, trip length, itinerary, traveller age, pregnancy or medical history, and there are no separate rules for border entry. `notes` carries a short demo remark per destination.

### Search

`searchDestinations(destinations, query)` in `js/core/travel.js` receives the raw input, normalises it with `normalizeSearch` (trim, lowercase) and ranks matches:

1. destination name starts with the query;
2. destination name contains the query;
3. region contains the query;
4. everything else is excluded.

Within each tier results are alphabetical by name. An empty query returns every destination sorted by name. The Travel view calls this on every keystroke and rebuilds the list, so typing “bra” puts Brazil first and typing “south” surfaces the destinations in South America.

### Building a plan (`getTravelPlan`)

```js
getTravelPlan(member, destination, nowISO, nearDays = 90)
// -> { destination, required: Need[], recommended: Need[], covered: [{ vaccine, status }], neededCount }
```

`member` is a family member with their `records`; `destination` is an entry from `DESTINATIONS`; `nowISO` is today's date as `YYYY-MM-DD`; `nearDays` defaults to `NEAR_EXPIRY_DAYS` (90). The rule applied to every vaccine id in `required` and `recommended` is:

```js
// Illustrative restatement of js/core/travel.js; the module is the source of truth.
// A shared `seen` set makes sure each vaccine id is evaluated once, with the
// required list taking precedence over the recommended list when ids repeat.
for (const id of destination.required) { /* evaluate and push to required */ }
for (const id of destination.recommended) { /* evaluate and push to recommended */ }

// evaluate(id):
const vaccine = getVaccine(id);
if (!vaccine) return;                                   // ids not in VACCINES are skipped
const record = latestRecordFor(member, id);             // newest administeredOn wins
if (!record) return { list: 'need', entry: { vaccine, status: null, state: 'missing' } };

const status = getRecordStatus(record, nowISO, nearDays);
if (status.code === 'ok')      return { list: 'covered', entry: { vaccine, status } };
if (status.code === 'expired') return { list: 'need', entry: { vaccine, status, state: 'expired' } };
if (status.code === 'soon')    return { list: 'need', entry: { vaccine, status, state: 'soon' } };
return { list: 'need', entry: { vaccine, status, state: 'missing' } };  // unknown status
```

Points worth remembering:

- **The newest record counts.** A member may have an old expired dose and a recent booster; `latestRecordFor` picks the booster by latest `administeredOn`, so the plan reflects the current record only.
- **“Already covered” is the filter.** When the latest record is `ok` — more than 90 days from expiry, or a vaccine with `validityMonths: null` — the vaccine is moved to `covered` and no longer appears as something the member needs. This is the README's promise that ImmuneCheck “automatically filters out the vaccinations the user has already taken and is not nearing their date of expiration”.
- **“Nearing expiry” still appears.** A record that is expired or within the 90-day window stays on the needed list, with state `expired` or `soon` and its full status object for the badge. The member is prompted to plan a booster rather than being told they are covered.
- **Required and recommended stay separate.** Each need is `{ vaccine, status, state }`, so the destination screen can list required items first and label each one.
- **`neededCount`** is the number of entries in `required` plus `recommended` after the filter — the count used for summaries such as “2 vaccines to plan for”.
- **Unknown statuses are surfaced.** If a record exists but its status comes back `unknown` (for example an unrecognisable date in imported data), the vaccine is still listed as needed with state `missing` and the computed status attached, instead of silently disappearing into `covered`.
- **Bad data is skipped, not fatal.** A destination whose `required` or `recommended` list names an id that is not in `VACCINES` simply skips that id, and a missing destination returns an empty plan.

`getTripSummary(member, destination, nowISO, nearDays)` is a thin roll-up over the same plan: `{ requiredNeeded, recommendedNeeded, covered, totalNeeded, isComplete }`. `isComplete` is true when `totalNeeded` is zero.

### Worked examples

Using the demo account and `destination = Brazil` (`required: ['yellowFever']`, `recommended: ['hepatitisA', 'typhoid']`):

| Member | Yellow fever (required) | Hepatitis A (recommended) | Typhoid (recommended) | Result |
| --- | --- | --- | --- | --- |
| Xiaodong Yan | no record → `missing` | 3 years old, 20-year validity → `ok` | 34 months old, 36-month validity → `soon` (about two months left) | Needs: yellow fever (Missing), typhoid (Expires soon). Covered: hepatitis A. `neededCount: 2` |
| Prasanga Dhakal | no record → `missing` | no record → `missing` | no record → `missing` | Needs all three, all Missing. Covered: none. `neededCount: 3` |
| A member who received yellow fever and a fresh typhoid dose last month, and hepatitis A years ago | `ok` | `ok` | `ok` | Nothing needed; `isComplete: true` |

### In the interface

`js/views/travel.js` never computes statuses. It shows a “Planning for” card naming the active member, the live-filtered destination list with a badge per destination (“All covered” or “N needed”), and asks `searchDestinations` and `getTravelPlan` for the data. `js/views/destination.js` calls `getTravelPlan` with `ctx.activeMember`, renders the required and recommended groups as need cards with their badges (Missing / Expired / Expires soon), lists the covered vaccines with an “Up to date” pill, adds a household coverage strip that compares every family member for the same destination, then shows the destination notes and, when the destination's country has active or monitoring demo outbreaks, an outbreak callout with a “View on outbreak map” button. An unknown destination id shows a “Destination not found” state with a link back to Travel.

## 2. Outbreak awareness

### Outbreak data

`js/data/outbreaks.js` exports a single `OUTBREAKS` array of 15 fictional reports dated 2018–2019: 6 with status `active`, 6 with `monitoring` and 3 with `resolved`. The per-report list is in [DATA_MODEL.md](DATA_MODEL.md#outbreaks-jsdataoutbreaksjs). The first entry looks like this:

```js
{
    id: 'brazil-yellow-fever',
    disease: 'Yellow Fever',
    vaccineId: 'yellowFever',
    country: 'Brazil',
    countryCode: 'BR',
    region: 'South America',
    lat: -14.2,
    lon: -51.9,
    cases: 1240,
    riskLevel: 'high',
    status: 'active',
    reportedAt: '2018-07-18',
    updatedAt: '2018-08-02',
    summary: '…',
    source: 'Demo surveillance feed'
}
```

- `riskLevel` is `high`, `medium` or `low`; `status` is `active`, `monitoring` or `resolved`.
- `vaccineId` points at the vaccine that protects against the disease and must exist in `VACCINES`.
- `lat`/`lon` are decimal degrees used directly by the equirectangular map projection.
- `reportedAt` and `updatedAt` are ISO dates; `updatedAt` is never before `reportedAt`.
- `source` is always `'Demo surveillance feed'`, and the UI repeats that the data is demonstration data.

### Ordering and the active set

`js/core/outbreaks.js` exposes two pure helpers used by the map, the alerts and the tests:

| Helper | Result |
| --- | --- |
| `getActiveOutbreaks(outbreaks = OUTBREAKS)` | New array containing only entries with status `active` or `monitoring`. `resolved` entries stay in the data file for history but are never plotted or alerted on. |
| `sortOutbreaksByRisk(outbreaks = OUTBREAKS)` | New array ordered by risk (`high` → `medium` → `low`, unknown levels last), then by `cases` descending, then by country name and id. |
| `riskRank(level)` | `high` → 0, `medium` → 1, `low` → 2, anything else → 3. `RISK_ORDER` is the matching lookup object. |

### The map

`js/views/map.js` draws a schematic world map as inline SVG, with no tiles and no network access. The projection is equirectangular and matches the data fields directly:

```
x = (lon + 180) / 360 * width
y = (90 - lat) / 180 * height
```

For example the Brazil item above (`lat: -14.2, lon: -51.9`) lands left of centre and just south of the equator. Markers are drawn only for the 12 `getActiveOutbreaks()` items and coloured by risk: red for high, amber for medium, green for low. Each marker is a button with an accessible name (“Yellow Fever in Brazil” and so on) that reveals the outbreak's details. A legend lists the three risk colours with their counts, and a row of filter chips — All, High, Medium, Low, each with a count — narrows the markers and the list together.

Below the map, the same outbreaks appear as cards produced from `sortOutbreaksByRisk`, each showing disease, country and region, cases, risk, status, summary, the source line (“Source: Demo surveillance feed · Last updated …”) and a shortcut to that country's travel guidance. A banner at the top of the screen states that the feed is demo data. The cards are the accessible text equivalent of the map: every marker's information is available without reading the SVG.

### Alerts (`getOutbreakAlerts`, `getExpiryAlerts`, `getAllAlerts`)

Alerts are computed fresh on every render from the demo data, the user's home country, the household members and today's date. Nothing is stored or scheduled.

**“Outbreaks near you”.** `getOutbreakAlerts({ outbreaks = OUTBREAKS, homeCountry, members = [], nowISO, nearDays = 90 })` keeps the active outbreaks whose `country` or `countryCode` equals the user's `homeCountry`, case-insensitively after trimming. Each match becomes:

```js
{
    id: 'outbreak-' + outbreak.id,
    type: 'outbreak',
    severity: outbreak.riskLevel === 'high' ? 'high' : 'medium',
    title,              // e.g. 'Yellow Fever outbreak in Brazil'
    message,            // e.g. 'Yellow Fever: 1240 cases reported in Brazil. Status: active. Review vaccination records before travel.'
    country, countryCode, disease, vaccineId, status,
    memberWarnings: [ { memberId, memberName, statusCode } ]
}
```

`memberWarnings` is added when the outbreak has a `vaccineId`; it answers “who in the household is not up to date for this disease's vaccine?”. For each member, the latest record for `outbreak.vaccineId` is checked with `getRecordStatus`; anyone with no record (`'missing'`), an expired latest record (`'expired'`), a record within the 90-day window (`'soon'`) or an unreadable record (`'unknown'`) is listed, and anyone whose latest record is `ok` is left out. An empty `memberWarnings` array therefore means the whole household is covered for that vaccine. Note that `yellowFever` has no tracked validity in the demo catalog, so in a demo yellow-fever outbreak the warnings are effectively a list of members with no yellow-fever record at all; vaccines with a validity period can produce all three main codes.

Outbreaks are sorted high severity first. Only the user's home country is matched: the prototype does not use GPS, travel dates or a list of watched countries.

**“Vaccination reminders”.** `getExpiryAlerts(members, nowISO, nearDays = 90)` walks every member's records and emits one alert for every record whose status is `expired` or `soon`:

```js
{
    id: 'expiry-' + memberId + '-' + recordId,
    type: 'expiry',
    severity: status.code === 'expired' ? 'high' : 'medium',
    title, message,
    memberId, memberName, vaccineId, status
}
```

The list is sorted with expired (high) first, then by `daysLeft` ascending, so the most overdue and the soonest-to-expire records come first.

**Combining and settings.** `getAllAlerts({ outbreaks, homeCountry, members, nowISO, nearDays })` returns `{ outbreakAlerts, expiryAlerts, total }`; it is pure and has no knowledge of user settings. The Alerts view (`js/views/alerts.js`) decides what to include from `user.settings`: outbreak alerts only when `outbreakAlerts` is on and reminders only when `expiryAlerts` is on, and it shows a muted note with a link to Profile when a group is switched off. `countAlertsBySeverity(alerts)` returns `{ high, medium, low }` totals for any flat list of alerts.

**Worked examples.**

- **Home country Canada (the demo default).** The `canada-measles` report matches: a medium-severity alert titled “Measles outbreak in Canada” with 42 cases and status `monitoring`. Its vaccine is `mmr`, which is treated as lifelong in the demo catalog, so the warning chips list Xiaodong Yan and Jeremy Hetzel (`missing`) and leave out Prasanga Dhakal, who has an MMR record.
- **Home country Brazil.** The `brazil-yellow-fever` report matches: a high-severity alert with 1,240 cases and status `active`. Because nobody in the demo household has a yellow-fever record, all three members appear as warnings (`missing`). The `peru-yellow-fever` report does not match, because the home country is Brazil, not Peru.
- **Home country United States.** No alert appears: the only US report (`united-states-measles`, 880 cases, high risk) has status `resolved`, and resolved reports never raise alerts even though they remain in the data file.
- **Home country with no report at all (for example France).** The section is empty; the map still shows all twelve active and monitoring reports worldwide.

## 3. Replacing demo data with a real feed later

This section is a sketch of future work, not a description of anything the prototype currently does. It is deliberately written without naming a provider, because choosing and licensing a source is a decision for a future team.

### Outbreak feed

1. **Freeze the shape first.** Keep the fields `id`, `disease`, `vaccineId`, `country`, `countryCode`, `region`, `lat`, `lon`, `cases`, `riskLevel`, `status`, `reportedAt`, `updatedAt`, `summary`, `source` and add `fetchedAt` plus a feed-level `generatedAt`. The UI and alert helpers then stay unchanged.
2. **Write an adapter, not new views.** A small script converts a public-health bulletin or surveillance dataset into that shape: it looks up coordinates in a country gazetteer, maps each disease to a catalog `vaccineId` through a curated lookup table (unmapped diseases either get a new reviewed vaccine entry or are dropped), and derives `riskLevel` from explicit, documented thresholds rather than judgement calls.
3. **Publish a snapshot.** For a static PWA the simplest reliable pattern is a scheduled job that fetches the source, validates it and writes a static `outbreaks.json` (or regenerates `js/data/outbreaks.js`) for the host to serve. The app keeps working offline because it ships with the last good snapshot in its cache.
4. **If fetching at runtime instead,** validate every response against the schema before use, cache the last valid copy, show the snapshot's timestamp, and fall back to the bundled data when the network or the source fails. Never let a failed fetch leave the map empty.
5. **Label data honestly.** `source` should name the real publisher and dataset; every demo or synthetic record keeps a source string such as “Demo surveillance feed”, and the UI must make the difference visible. Never mix demo rows into a feed presented as live.
6. **Set realistic freshness expectations.** Surveillance reporting is periodic and often revised, not continuous. Show “data as of <date>” and avoid “real-time” language in the interface.

### Travel requirements

Destination requirements need the same treatment with more care: a versioned table of requirements per destination with the date it took effect, linked references to the public-health guidance it came from, and a review by qualified people before release. Seasonal rules, length-of-stay rules and proof-of-vaccination details would be additions to the current `required`/`recommended` shape rather than something the demo data already models.

### Other production gaps

- Outbreak alerts match the home country only; a future version might let users follow several countries, a trip itinerary or an outbreak near a map region.
- There is no push notification infrastructure and no background sync; alerts appear when the app is open.
- `cases` is shown as reported, without population normalisation or comparison between countries.
- The map uses a deliberately simple schematic projection; a real map needs better geometry and zoom/pan while keeping an accessible list alternative.

## 4. Limitations at a glance

| Area | Prototype behaviour | What is missing |
| --- | --- | --- |
| Vaccine validity | One fixed `validityMonths` per vaccine, or `null` for no expiry; many vaccines have `null`. | Doses, schedules, boosters, age or condition-specific validity, batch or lot tracking. |
| Destination rules | One required list and one recommended list per country, plus notes. | Seasonal, route, duration and traveller-specific rules; cited sources; review workflow. |
| Expiry threshold | Fixed 90-day “soon” window (`NEAR_EXPIRY_DAYS`). | Per-vaccine or user-configurable thresholds. |
| Outbreak data | 15 fictional reports dated 2018–2019 (12 active or monitoring, 3 resolved), labelled demo data. | A live or scheduled feed, timestamps of retrieval, corrections. |
| Outbreak alerts | Home country match only; computed on render; no history. | Follow lists, push notifications, read/dismiss state, geolocation. |
| Map | Schematic SVG, equirectangular projection, no tiles. | Pan/zoom, accurate borders, marker clustering. |
| Privacy | All data stays in the browser. | No server, no accounts sync, no audit trail. |

For the data shapes behind everything above, see [DATA_MODEL.md](DATA_MODEL.md); for the medical and legal boundaries, see [DISCLAIMER.md](DISCLAIMER.md).
