# Design System

The web prototype's visual design is a direct port of the original iPhone mockups in `screenshots/` (`iphonelogin.png`, `iphonerecord.png`, `iphonevaccinations.png`): a light blue top bar, a grey-blue page background, rounded white cards with soft shadows, coloured status bars on vaccination rows, and red highlight cards for family members with an expired vaccination. This document records the tokens and component rules that keep the screens consistent.

## Principles

- **Mobile-first.** Design and test at 360–430px wide. Wider viewports show the same single column inside a centred, phone-sized shell rather than a redesigned desktop layout.
- **Token-driven.** Colours, radii, shadows, spacing, the maximum width and the font stack are CSS custom properties declared in `css/base.css`. View stylesheets consume `var(--…)` and do not hard-code palette values.
- **Quiet surfaces, loud status.** White cards on the grey-blue background carry the content; saturated red, amber and green are reserved for status (bars, cards, pills, markers) so urgency is readable at a glance.
- **Never colour alone.** Every colour-coded element is paired with an icon, a text label or both.
- **No external assets.** System fonts only, inline SVG icons only (`js/ui/icons.js`), no icon fonts and no CDN.

## Stylesheets

| File | Owns |
| --- | --- |
| `css/base.css` | Design tokens (`:root` custom properties), reset, typography defaults, focus and screen-reader helpers, reduced-motion rule, body background. |
| `css/components.css` | Buttons, inputs, selects, cards, pills and badges, avatars, notices, stat chips, empty states, section headers, confirmation dialog, toasts. |
| `css/shell.css` | App shell (max-width 480px, centred frame on desktop), top bar, bottom navigation, page transitions, offline banner. |
| `css/views.css` | Auth screens, family cards, records list, forms (vaccination and member forms, danger zone). |
| `css/travel.css` | Travel search, destination cards, destination detail, household strip. |
| `css/map.css` | SVG world map, markers, legend, filter chips, demo banner, outbreak cards. |
| `css/profile.css` | Profile, alerts, routine schedule, switches, import/export, badges. |

Put a style in the earliest file that fits: shared primitives in `components.css`, screen-specific rules in the matching view stylesheet.

## Colour tokens

Declared on `:root` in `css/base.css`. The first block is the shared contract used by every screen; the second block holds tints and derived values so that text on soft backgrounds stays readable.

| Token | Value | Use |
| --- | --- | --- |
| `--primary` | `#5eb5df` | Top bar background, primary buttons, selected chips, highlights. |
| `--primary-dark` | `#2f8fbf` | Pressed states, active navigation, accents. |
| `--bg` | `#e9eff3` | Page and app-shell background behind cards. |
| `--surface` | `#ffffff` | Cards, list rows, forms, bottom nav, dialogs. |
| `--ink` | `#333b42` | Primary text everywhere, including on status colours. |
| `--muted` | `#6b7780` | Secondary text, captions, “Last updated”, placeholders. |
| `--red` | `#ff5a57` | Expired status, high severity, red family card, destructive accents. |
| `--amber` | `#ffd23f` | Expires soon (90 days or fewer), medium severity. |
| `--green` | `#58e06b` | Up to date, low risk, covered/success accents. |
| `--border` | `#d7e0e6` | Dividers, input borders, hairlines. |
| `--radius` | `16px` | Cards, list rows, dialogs, map card. |
| `--radius-sm` | `10px` | Inputs, selects, textareas, small inner panels. |
| `--shadow` | `0 6px 18px rgba(20, 40, 60, 0.10)` | Raised white cards, bottom nav, desktop shell. |
| `--maxw` | `480px` | Maximum width of the app shell. |
| `--font` | `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif` | Every piece of text. |

**Derived tokens** (also in `css/base.css`) exist so that status colours can be used for small text, borders and soft backgrounds without failing contrast:

| Group | Tokens | Use |
| --- | --- | --- |
| Blues | `--primary-strong` `#1d6f99`, `--primary-soft`, `--primary-tint`, `--primary-ink`, `--topbar-ink` | Links and accent text on white, soft blue panels, text on primary fills and top bars. |
| Status tints | `--red-strong`, `--red-ink`, `--red-soft`, `--red-border`; `--amber-ink`, `--amber-soft`, `--amber-border`; `--green-ink`, `--green-soft`, `--green-border`; `--gray-ink`, `--gray-soft`, `--gray-border` | Soft pill and badge backgrounds, matching borders, darker text for status labels and icons. |
| Neutrals | `--border-strong` | Hover or emphasis borders on inputs and chips. |
| Shape and depth | `--radius-pill` `999px`, `--shadow-sm`, `--shadow-md`, `--shadow-lg`, `--focus-ring`, `--transition` `160ms ease` | Pills, smaller and larger elevations (toast, dialog, desktop frame), focus glow, micro-interactions. |
| Layout rhythm | `--page-pad` `16px`, `--topbar-h` `60px`, `--nav-h` `64px`, `--safe-bottom`, `--safe-top` | Screen padding, top bar and bottom nav heights, notched-device safe areas. |

### Status mapping

`getRecordStatus()` returns a `tone`; the UI maps tones and severities to tokens as follows. There is no dedicated gray palette token: neutral “unknown” surfaces use the `--gray-*` tints, `--border` and `--muted`.

| Meaning | Tone / severity | Colour token | Companion icon / label |
| --- | --- | --- | --- |
| Expired | `red` / `high` | `--red` | Alert icon + pill or badge text “Expired” |
| Expires soon (≤ 90 days) | `amber` / `medium` | `--amber` | Clock icon + pill text “Expires soon” |
| Up to date / covered / low risk | `green` / `low` | `--green` | Check icon + pill text “Up to date” or “Covered” |
| Unknown | `gray` | `--gray-*` / `--muted` | Info icon + pill text “Unknown” |
| Travel need: missing | `red` | `--red` | Badge “Missing” |
| Travel need: expired | `red` | `--red` | Badge “Expired” |
| Travel need: soon | `amber` | `--amber` | Badge “Expires soon” |

**Text on colour.** `--ink` is the text colour on `--primary`, `--red`, `--amber` and `--green` fills, matching the mockups (dark text on the red family card). Do not set white text on `--amber`, `--green` or `--primary`; for small status text on white use the matching `-ink` or `-strong` token. When white text is needed (for example on the dark toast or dark buttons), use a dark ink or blue background.

## Typography

The prototype uses the system UI font stack, so there is no webfont to download and text renders offline with the platform's own typeface. Body text is 16px with a 1.45 line-height. The scale below is the working guideline; exact sizes are declared in `css/base.css` and the view stylesheets.

| Role | Size | Weight | Notes |
| --- | --- | --- | --- |
| Wordmark (login / sign up) | 1.5–1.75rem | 600–700 | Sits under or beside the brand mark. |
| Page title (top bar) | 1.25–1.5rem | 600 | One `<h1>` per screen, with a short muted subtitle where the top bar uses the two-line style. |
| Section heading | 1.0625–1.125rem | 600 | “Vaccines you need”, “Outbreaks near you”. |
| Card / list title | 1rem | 500–600 | Vaccine name, member name. |
| Body | 1rem | 400 | 1.45 line-height; keep lines under about 65 characters. |
| Secondary / meta | 0.875rem | 400 | `--muted`: “Last updated Apr 11, 2019”, regions, notes, status lines under a vaccine name. |
| Pill / badge | 0.6875–0.75rem | 600 | Short labels only. |

- Sentence case for headings, buttons and labels; title case is kept only where the mockups or a proper name call for it (“My Records”, “Add New Family Member”, “ImmuneCheck”).
- Dates shown to people use `formatDisplayDate` (`Apr 11, 2019`). Raw `YYYY-MM-DD` appears only inside date inputs and the import/export text.
- Form inputs use at least 16px text so mobile browsers do not zoom the page on focus.
- A `.sr-only` helper in `base.css` hides text visually while keeping it available to assistive technology (for example the label for the Travel search field).

## Spacing, radius and shadow

- **Spacing scale:** 4, 8, 12, 16, 20, 24, 32px. Screen side padding is `--page-pad` (16px); card padding 16px; gap between cards 12px; gap between sections 20–24px; form fields stacked with 14–16px between them.
- **Radius:** `--radius` (16px) for cards, list rows, dialogs and the map card; `--radius-sm` (10px) for inputs, selects, textareas and inset panels; avatars and pills are fully round (`--radius-pill`); primary buttons are pill-shaped, as in the mockups.
- **Shadow:** `--shadow` lifts white cards off `--bg`. Rows inside a card and form inputs stay flat; toasts and dialogs use the larger `--shadow-md`/`--shadow-lg` tokens. No heavy borders.
- **Shell sketch** (illustrative; the real rules live in `css/shell.css`): the shell is a full-height flex column (`min-height: 100vh`/`100dvh`) capped at `--maxw` (480px) with the background colour and a soft outer shadow. From `540px` wide up, `#app` adds breathing room (28px vertical, 16px horizontal), the shell shortens to `calc(100dvh - 56px)` and gains a 30px corner radius, so it reads as a phone frame on a desktop screen.

```css
.shell {
    display: flex;
    flex-direction: column;
    width: 100%;
    max-width: var(--maxw);
    min-height: 100vh;
    background: var(--bg);
    color: var(--ink);
    font-family: var(--font);
}
@media (min-width: 540px) {
    #app { padding: 28px 16px; }
    .shell { min-height: calc(100vh - 56px); border-radius: 30px; }
}
```

## Layout and navigation

- **App shell.** One column, `--maxw` wide, rendered inside `#app`. On phones it fills the viewport; from 540px up it sits centred with a 28px/16px outer margin, a 30px corner radius and a soft shadow, like a phone frame.
- **Top bar.** `--primary` background, `--ink`/`--topbar-ink` text, 60px tall (`--topbar-h`), sticking to the top of the shell. Three slots: start (a shield mark on My Records, a back chevron on sub-screens, or a lead icon on section screens), centre (screen title, optional subtitle and, on the vaccinations screen, the member's avatar next to the title), end (contextual icon button: your avatar to open Profile on My Records, plus to add a vaccination, a bell to open Alerts, a calendar to open the routine schedule). It is the screen's `<header>` and carries the `<h1>`. Screen titles in the prototype: “My Records”, “<Name>'s Vaccinations”, “Add Vaccination”/“Edit Vaccination”, “Add Family Member”, “Travel”, “Travel plan”, “Outbreak Map”, “Alerts”, “Profile”, “Routine Schedule”.
- **Bottom navigation.** Shown by `js/app.js` on signed-in routes: a sticky five-column bar linking to My Records (`#/family`), Travel (`#/travel`), Map (`#/map`), Alerts (`#/alerts`) and Profile (`#/profile`). Near-opaque white surface, hairline top edge, upward shadow, 64px content height (`--nav-h`) plus `env(safe-area-inset-bottom)`. Each item shows an icon and a short label; the current section uses `--primary-dark` and `aria-current="page"`, the rest use `--muted`. The Alerts item carries a numeric badge with the number of alerts currently shown (outbreak plus expiry, respecting the notification switches, capped at “99+”) and an accessible label such as “Alerts, 4 active alerts”. Content adds bottom padding so the bar never covers the last card.
- **Auth screens** are centred around a hero (logo mark in `Logos/IC.svg`, eyebrow, wordmark, tagline), a white card with the form, and secondary panels below it.

## Components

### Cards

- Base: `--surface`, `--radius`, `--shadow`, 16px padding, 12px vertical gap.
- **Family member card** (“My Records”): large initials avatar on the left, member name as the title, “Last updated <date>” (or “No vaccinations recorded yet”) as muted meta, trailing chevron. The whole card is an `<a>` to `#/member/:id` whose accessible label names the member, relationship, update line and whether expired vaccinations are present. The expired variant fills the card with `--red`, keeps dark text and swaps the chevron for the alert icon. Never colour the card red without the alert icon, and keep the meta text readable on red.
- **Summary tiles / stat chips** (record counts, household summary): small white tiles with a number and a one-word label, optionally tinted with the status colour at low opacity; numbers are plain text, not colour-only indicators.

### Vaccination list rows

- One white rounded row per record, rendered as a link, full width, `--radius`, `--shadow`, minimum height around 64px.
- A coloured status bar occupies the left edge (roughly 10–12px wide) in the status token for `getRecordStatus`: red for expired, amber for soon, green for ok, neutral gray for unknown, with the outer corners following the row's radius.
- Content: vaccine name, a muted status line (“Expired on Apr 11, 2018”, “Expires Jul 1, 2019 · 81 days left”, “Up to date until Apr 11, 2038”, “Up to date · given Sep 10, 2004”, “Check vaccine and date”), and a trailing affordance. Expired rows show the circular red alert icon from the mockup; every other row shows a chevron.
- The accessible name combines the vaccine name, status label, status line and “Edit vaccination record.”

### Status pills and badges

- **Pills** (`statusPill()` in `js/ui/components.js`): fully rounded, soft tone background, a small tone-coloured dot and the label. Users: Expired, Expires soon, Up to date, Unknown, Missing, Covered. `statusPill` accepts either a status object from `getRecordStatus` or a status code string.
- **Badges** (travel need cards, household strip, profile household, alert cards): compact rounded label with a leading icon and tinted background; examples are Missing / Expired / Expires soon on the destination page, “All covered” / “N needed” on destination cards, “Covered” / “N needed” in the household strip, “Expired dose” / “Expiring soon” / “Up to date” / “Needs review” / “No records yet” in Profile, “High priority” / “Watch” on alert cards, and “No dose recorded” / “Expired” / “Expires soon” / “Check records” on member warning rows.

### Avatars

- Circle filled with the member's `color`, showing initials (`memberInitials(name)`), semibold. The text colour is chosen from the background's luminance — dark on light palette colours such as amber or green, white on darker ones — so every member colour stays readable.
- Sizes in the prototype run from small (top bar, chips) through medium to large (family cards, form intro, preview).
- Decorative by default: mark `aria-hidden="true"` because the member's name is always rendered next to the avatar (or pass a label to render `role="img"`).

### Buttons

| Variant | Look | Use |
| --- | --- | --- |
| Primary | Pill, `--primary` fill, dark ink text, semibold; pressed/hover darkens toward `--primary-dark` | Sign In, Save Vaccination, Save Changes, Save Family Member, Save changes, Add New Family Member, Use demo account |
| Secondary | Pill, white or translucent grey fill, dark text, subtle border | Sign Up on login, Cancel, Keep it, Add vaccination for <name> |
| Ghost / text | No fill, blue accent text, underline on hover/focus | “Forgot Password?”, “Learn More”, inline links, “Copy JSON”, “Log out”, alert card actions |
| Dark | Pill with dark ink/blue fill and light text | Compact high-emphasis actions such as “Import backup” or “View on outbreak map” |
| Danger | Red pill or red-outlined button | Delete Vaccination, Reset demo data, the confirm side of the delete dialog |
| Icon button | Round 44×44px target with an inline SVG icon and no visible label | Top bar menu/back/plus/bell/calendar, dialog close; always carries an `aria-label` and `title` |

All buttons have hover, active, `:focus-visible` (3px outline in a darkened primary tone, 2px offset) and disabled states. Disabled buttons drop in opacity and ignore clicks. Primary actions in forms span the full width.

### Forms

- Labels sit above their controls and are tied with `for`/`id`. Required fields are marked in text and with `aria-required`, not by colour alone.
- Inputs and selects: full width, at least 44px tall, `--radius-sm`, `--surface`, 1px `--border`; focus shifts the border toward the accent colour and adds the focus ring. Selects use the `chevronDown` icon; fields may carry a leading icon (mail, lock, user, calendar). Textareas are vertically resizable with a sensible minimum height. Date inputs are limited with `max` set to today.
- **Errors:** red border, error text directly below the field, linked with `aria-describedby`, and `aria-invalid="true"` on the control. Forms also show a summary alert at the top for errors that do not map to a field, and focus the first invalid field. Error copy says what to do (“Date administered cannot be in the future.”).
- **Validation timing:** errors appear after a submit attempt, not while the user is still typing their first character; live hints (the expiry preview, the add-member avatar preview) update as the user types or picks a value.
- **Toggles (Profile):** a native checkbox styled as a switch, `role="switch"`, with a visible label and description tied through `aria-labelledby`/`aria-describedby`. Unlike the name and country fields (saved with **Save changes**), toggles persist immediately: flipping one calls `updateProfile`, shows a “Notifications turned on/off” toast, and reverts if the save fails.
- **Import/export:** read-only export box with **Copy JSON** (clipboard API, with a select-and-copy fallback), and a paste box with **Import backup**. Import and Reset use the browser's native confirmation prompt before replacing data.
- **Live expiry preview** (vaccination form): a polite live region under the date field. With no vaccine chosen it invites the user to pick one; with a vaccine but no date it states how long the vaccine protects; with both it shows the computed expiry date and status colour, or “no expiry tracked” for vaccines with `validityMonths: null`.
- **Danger zone:** on the edit-vaccination screen a separate card below the form explains that deletion is permanent and holds the destructive button.

### Empty states, dialogs and toasts

- **Empty state:** icon in a soft circle, one-line title, one or two muted lines of explanation, and a primary action when there is an obvious next step (e.g. no records → “Add vaccination”; family member not found → “Back to My Records”).
- **Confirmation dialog** (`confirmDialog()`): centred sheet over a translucent scrim, `role="alertdialog"`, icon, title, one-sentence consequence, Cancel (secondary: “Keep it”) and Confirm (danger: “Delete”). Esc, the backdrop and Cancel dismiss it; focus is trapped inside while open and returns to the trigger on close. Used for deleting a vaccination.
- **Toast:** short message shown above the bottom navigation in a dark surface with light text and a tone icon; `role="status"`/polite for info and success, alert for errors. Toasts auto-dismiss after a few seconds and never steal focus.

### Travel screens (`css/travel.css`)

- Top bar “Travel — Destination vaccine planner”.
- **Planning for card:** initials avatar, member name and relationship, with a small link to that member's records (or a prompt to choose a member when none is active), followed by a hint line explaining the results are personalised for that member.
- **Search field:** rounded field with a leading `search` icon and placeholder “Search countries or regions”; a visually hidden label names it, and a polite live region announces the match count.
- **Destination cards:** white rounded rows with destination name, region, a short summary and a right-side badge — green “All covered” or red/amber “N needed” — plus a chevron. An empty result shows an empty state with a clear-search action.
- **Destination detail:** hero card with destination name, region and active member, then stat tiles (required needed, recommended needed, already covered), followed by “Vaccines you need” (required and recommended groups; each need card shows name, state badge, description, status line, notes and an action), “Already covered” (check icon, name, meta and an “Up to date” pill), “Household check” (one row per member with avatar, name, relationship, “Covered” or “N needed” badge; the active member is marked), destination notes, and an outbreak callout (“N active health alerts in <country>” with a “View on outbreak map” button) when relevant.

### Map and outbreak cards (`css/map.css`)

- Top bar “Outbreak Map — Demo surveillance feed” with a bell button that opens Alerts.
- **Demo banner:** a notice stating that locations, case counts and dates are illustrative sample data, not live surveillance. A disclaimer strip sits at the bottom of the screen.
- The map card is white (`--surface`) with `--radius`. Land shapes are simplified and schematic in a soft tint, with a light `--border` graticule.
- Projection is equirectangular: `x = (lon + 180) / 360 * width`, `y = (90 - lat) / 180 * height`.
- **Markers:** circles with a white stroke, coloured by risk: `--red` high, `--amber` medium, `--green` low. Each marker is a focusable button with an accessible name (“Yellow Fever in Brazil”) that reveals the outbreak's details.
- **Legend:** three dots with text labels and counts, plus a hint line explaining that the card list repeats the map information.
- **Filter chips:** All, High, Medium, Low with counts, exposed as a button group with `aria-pressed`; the selection narrows markers and the card list together.
- **Outbreak cards:** one per active/monitoring outbreak in the current filter, sorted by risk (`sortOutbreaksByRisk`), showing disease, country and region, case count, risk badge, status, summary, “Source: … · Last updated …” and a shortcut to that country's travel guidance.
- The cards double as the text alternative for the map; the SVG itself must not be the only way to reach the information.

### Alerts (`css/profile.css`)

- Top bar “Alerts — Outbreaks & vaccine reminders” with a bell carrying a dot when high-priority alerts exist, and a button to Profile.
- **Summary card:** either “You're all caught up” with shortcuts to the map and family records, or “N alerts for your household” with tallies for “high priority” and “to watch”. If both notification switches are off, an empty state says alerts are turned off and offers “Manage notifications”.
- Two sections: **Outbreaks near you** and **Vaccination reminders**, each with a heading, icon and count.
- Alert cards have a severity accent (red for `high`, amber for `medium`), a tone icon, title, meta line, a “High priority” or “Watch” / status badge, the message, and context rows: “Preventable by vaccination: <vaccine>” and “Family members who may need protection (n)” for outbreak cards, or an expiry detail line for reminders. Actions are ghost buttons: “View on map” and “Travel guidance” on outbreak cards, “View records” and “Record a dose” on reminders.
- When a group is switched off, its section shows a note (“Outbreak alerts are turned off” / “Vaccination reminders are turned off”) with a button to Profile. When a group is on but empty, a positive note explains what that means and links to the map or family records.

### Profile and schedule (`css/profile.css`)

- Top bar “Profile — Account, household & data” with a calendar button that opens the schedule.
- **Identity card:** initials avatar, name, email, home country and “Member since <date>”.
- **Account settings card:** Display name, Home country select with hint, **Save changes**; switches for “Vaccination expiry alerts” and “Outbreak alerts near me”.
- **Household section:** stat tiles (Members, Records, Needs attention, Up to date) and one row per member with avatar, name, relationship · record count, a status badge and a chevron; **Manage** links to My Records.
- **Schedule link card**, then **Backup & restore** (export and import blocks with a storage note), **Demo controls & session** (Reset demo data, Log out), **About ImmuneCheck**, the medical disclaimer strip and a “Demo data only” footer line.
- **Routine schedule:** top bar “Routine Schedule — Immunization milestones by age”, an intro card, one card or row per age milestone with the age label, vaccine count, vaccine names and note, a call-to-action card (“Received a vaccine recently?”) linking to adding a record, and a disclaimer. Rows stack on narrow screens so long vaccine lists never clip.

## Motion

- Transitions are short (around 160ms, ease): page enter, button press, switch knob, toast fade. Nothing bounces or loops.
- Under `@media (prefers-reduced-motion: reduce)` animations and transitions are reduced to a near-zero duration and smooth scrolling is disabled.

## Accessibility rules

These rules apply to every new screen and component. An external accessibility audit is on the [roadmap](ROADMAP.md); until then this list is the checklist (see also the manual QA section in [TESTING.md](TESTING.md)).

1. **Colour is never the only signal.** Status is always conveyed by colour, icon and text together (row bar + alert icon or chevron + status line; pills and badges carry labels and icons).
2. **Contrast.** Target WCAG 2.1 AA: 4.5:1 for normal text, 3:1 for large text and UI boundaries. Dark ink on `--primary`, `--red`, `--amber`, `--green`, `--bg` and `--surface`; `--primary-strong`/`-strong` and `-ink` tokens for coloured text on white; `--muted` only for secondary text, never for the only copy of an error or status.
3. **Touch targets.** Interactive controls are at least 44×44 CSS pixels with enough spacing between adjacent targets. A whole card or row being tappable counts as one target, not several.
4. **Keyboard.** Everything reachable by mouse is reachable by keyboard in DOM order. Use real `button`, `a`, `input`, `select` and `textarea` elements; rows and cards that navigate are links or buttons, not clickable `div`s. `:focus-visible` is always visible.
5. **Names for icon-only controls.** Menu, back, plus, bell, calendar, delete, close and similar icon buttons need an `aria-label` that states the action. Icons themselves are `aria-hidden="true"`.
6. **Structure.** `<html lang="en">`; one `<h1>` per screen (in the top bar or auth hero), sections introduced by `<h2>`; landmarks for header, main content and navigation; the bottom navigation is a `<nav>` with an accessible name and `aria-current="page"` on the active item.
7. **Forms.** Every control has a programmatic label; errors are text, tied to the field with `aria-describedby`, and flagged with `aria-invalid="true"`. Inputs carry appropriate `autocomplete` hints and `type` values (email, password, date). Error messages explain how to fix the problem, and focus moves to the first invalid field.
8. **Toggles and chip groups.** Use native inputs (a styled checkbox with `role="switch"` and `aria-checked` is fine) so state is exposed without guesswork. Filter chips expose their state with `aria-pressed`.
9. **Live feedback.** Toasts use `role="status"`/`aria-live="polite"` (errors may use `role="alert"`); the live expiry preview, the Travel match count and form alerts are polite or assertive live regions so screen-reader users hear updates without losing focus.
10. **Dialogs.** `role="alertdialog"`/`role="dialog"`, `aria-modal="true"`, labelled by the dialog title and described by its message, focus moved inside on open and trapped there, Esc and the backdrop cancel, focus restored to the trigger on close.
11. **Images and maps.** Decorative SVGs are hidden from assistive technology; the login brand image has a text alternative or the wordmark right beside it; the outbreak map's information is duplicated in the outbreak cards and each marker has an accessible name.
12. **Reflow and zoom.** No horizontal scrolling at 320px width or at 200% text zoom; text is never clipped inside fixed-height pill buttons; long names wrap.
13. **Motion.** Respect `prefers-reduced-motion`; no flashing content; nothing auto-plays.
14. **Language.** Plain, direct English in labels and messages (“Save”, “Delete”, “Expired on Mar 3, 2019”) so the copy stays easy to translate later.

## Do and don't

- **Do** reuse tokens and classes from `css/base.css` and `css/components.css` before adding view-specific CSS.
- **Do** keep one clear primary action per screen; secondary and destructive actions sit below or beside it.
- **Don't** hard-code colours, radii or font families in a view stylesheet; add a token if something is genuinely new.
- **Don't** introduce a webfont, icon font, CDN stylesheet or image that is not already in the repository.
- **Don't** use colour alone for status, rely on hover-only affordances, or remove focus outlines without replacing them.
- **Don't** invent medical wording or claims inside UI copy; use the standard disclaimer text from [DISCLAIMER.md](DISCLAIMER.md).
