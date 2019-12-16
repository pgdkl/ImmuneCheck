# Roadmap

ImmuneCheck began at the Hacking Health hackathon and now exists as a working web prototype. This roadmap lists the work between “a convincing prototype” and “something a family could responsibly rely on”, in rough order of importance. It is deliberately realistic: none of these items is started unless stated, and the first two are prerequisites for most of the rest.

## Where the prototype stands

Done and working: family vaccination records with urgency-sorted status colours, add/edit/delete forms with expiry preview, 24-destination travel plans that filter out covered vaccines, an offline SVG outbreak map and alerts, profile settings, JSON export/import, routine schedule reference, demo account, service-worker offline support and automated tests for the core logic.

Still demo-grade: accounts (browser-only, no recovery), data storage (one browser, unencrypted), vaccine validity and destination rules (simplified, unreviewed) and outbreak data (fictional).

## Near-term next steps

Small, concrete tasks that fit the current zero-dependency architecture:

- Add a print-friendly or PDF-style view of a member's vaccination record for sharing at a clinic appointment.
- Store dates of birth on members and highlight relevant routine-schedule rows.
- Add sort and filter controls to the vaccination list (for example by category or status) and a “no expiry tracked” grouping.
- Add a destination watch list so alerts are not limited to the home country.
- Improve the map with pan/zoom and clearer region outlines while keeping the card list as the accessible alternative.
- Finish a lightweight accessibility pass: keyboard walkthrough, screen-reader testing on the main flows and contrast fixes, using [TESTING.md](TESTING.md) as the starting checklist.

## Accounts and security

The prototype's sign-in is local-only and its salted SHA-256 hashing is demo-grade. Real use needs:

- a server-backed account system with a proper password KDF, optional multi-factor sign-in and session management;
- email verification, password reset and change-password flows (the Forgot Password link currently only shows an explanatory note);
- encrypted transport and encryption at rest, with a privacy review appropriate to the jurisdictions where it would be offered;
- clear data export and account deletion, so people can leave with their records.

This is the largest single piece of work and the one that unlocks sync and notifications.

## Records and vaccine schedules

- Model doses and boosters instead of a single expiry per record; support age-specific and condition-specific rules, and record who administered each dose.
- Have every validity period, routine schedule row and destination requirement reviewed and maintained by qualified public-health or travel-medicine contributors, with a cited source and an effective date for each rule.
- Grow destination coverage beyond the current 24 countries and add seasonal, duration-of-stay and route-specific requirements.
- Store supporting documents or photos of vaccination booklets (with secure storage) so a record can be verified.

## Live outbreak data

Replace the fictional feed with a scheduled ingestion pipeline from official public-health sources:

- an adapter that maps source data into the existing `OUTBREAKS` shape, with validation and explicit risk thresholds;
- a static snapshot published on a schedule, plus a “data as of” timestamp in the UI;
- clear separation between demo data and live data, with the source named on every record.

More detail is in [TRAVEL_AND_OUTBREAKS.md](TRAVEL_AND_OUTBREAKS.md).

## Notifications

Alerts currently appear only when the app is open. Later work could add:

- push notifications through the service worker and a push service for expiry reminders and outbreaks in watched countries;
- user-chosen reminder timing (for example 30, 60 or 90 days before expiry) and quiet hours;
- an in-app notification centre with read and dismissed state, so alerts do not repeat on every visit.

Push notifications depend on the server side of accounts and on careful privacy choices about what is sent to the push service.

## Offline, installation and a native wrapper

- Keep the PWA as the primary target; tighten the service-worker update flow so new versions replace old caches without stale files.
- Offer a native wrapper for app-store distribution using the same views and core modules, adding platform secure storage, native push and home-screen widgets.
- Keep record data exportable across all targets in the same JSON format.

## Accessibility

An external accessibility audit has not been done. Before a public release:

- test the main flows with screen readers on iOS, Android and desktop, and with keyboard only;
- verify contrast, touch target sizes, focus order, form error announcements and reduced-motion behaviour;
- review the map and chart-like elements for non-visual equivalents;
- include people with disabilities in usability testing, not only automated checks.

## Localisation and multi-language

- Externalise interface strings, dates and pluralisation so the app can be translated without touching view code.
- Right-to-left layout support.
- Translate the disclaimer and schedule content with human translators; do not ship machine-translated medical wording.
- Let each user pick their language and date format independently of their home country.

## Product polish

- Onboarding for first-time users, including a tour of what the colours mean and a reminder that the data is demo data until a real backend exists.
- Optional member photos, replacing initials avatars.
- Household sharing so two adults can maintain the same family record from separate accounts.
- Better empty, error and “add your first vaccination” guidance based on usability sessions.

## Non-goals

- Diagnosing conditions, recommending treatment or replacing official vaccination certificates.
- Claiming to offer “real-time” outbreak coverage unless a validated live feed is actually running.
- Storing data in third-party trackers or advertising profiles.
