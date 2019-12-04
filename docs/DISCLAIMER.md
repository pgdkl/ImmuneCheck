# Disclaimer

ImmuneCheck is a student and hackathon prototype. It is provided for demonstration, learning and feedback. Read this page in full before relying on anything the app shows.

## Not medical advice

Nothing in ImmuneCheck — the vaccination records, expiry dates, status colours, travel plans, routine schedule, outbreak map or alerts — is medical advice, diagnosis or treatment. Using the app does not create a clinical relationship with anyone. Always confirm vaccination decisions, booster timing and travel health precautions with a physician, travel clinic, pharmacist or public health professional who can review your full history.

In an emergency, contact your local emergency services. Do not use this app to decide whether to seek care.

## Prototype status

The app runs entirely in the browser on bundled data. Features, screens and wording may change or be removed at any time. The software is provided “as is”, without warranties of any kind, express or implied, including fitness for a particular purpose. The authors accept no liability for loss or damage arising from use of the prototype.

## Simplified vaccine validity periods

Real immunisation guidance depends on the vaccine product, the number of doses, the person's age, immune status, pregnancy, occupation and the country's schedule. The prototype replaces all of that with one `validityMonths` number per vaccine, or no expiry at all when the number is `null` (see `js/data/vaccines.js`). A green “Up to date” row only means “more than 90 days past the simplified validity period in this demo catalog”; a red “Expired” row only means the opposite.

Destination requirements in `js/data/destinations.js` are demo content. They are not official entry requirements, they do not come from any government or health authority, and they ignore nationality, route, season, trip length and individual health. The routine schedule in `js/data/schedules.js` is a general reference, simplified for the prototype, and is not personalised.

## Demo outbreak data

Every entry in `js/data/outbreaks.js` is fictional data written for the prototype. The reports carry realistic-looking countries, diseases, dates, case counts and risk levels, and are labelled “Demo surveillance feed”, because that is what makes the map and alerts possible to demonstrate. They are not real surveillance reports, they are not current, and they may or may not resemble any actual event. The prototype connects to no outbreak or disease-reporting service.

Do not make travel, health or safety decisions based on the map or alerts.

## Privacy and where your data lives

- **Local to one browser.** Accounts, password hashes, family members, vaccination records and settings are stored in this browser's `localStorage` under the key `immunecheck.state.v1`. Nothing is uploaded to a server operated by this project, and the app makes no network requests at runtime.
- **Not encrypted.** Anyone who can use this browser profile or read its storage can read the data. Treat the device as you would a paper vaccination record left on the desk.
- **Demo-grade passwords.** Passwords are salted and SHA-256 hashed in the browser with Web Crypto so that plain passwords are not stored in storage or backups. There is no server, no rate limiting, no email verification and no password recovery; client-side hashing is not a substitute for real authentication. Do not reuse an important password.
- **Shared devices.** On a shared or public computer, use the demo account rather than entering real health information, and reset demo data or clear site data when you finish.
- **Logging out does not erase.** Log Out only ends the session; the records remain in the browser so you can sign back in. **Reset demo data** replaces everything stored under `immunecheck.state.v1` with the original demo account, and clearing the site's data in the browser removes it completely.
- **Backups are plain text.** Export data produces readable JSON containing all stored records and local password hashes. Store and share backups as carefully as the records themselves.
- **Offline cache.** The service worker caches the app's code, styles, icons and data files so the app opens without a connection. That cache holds demo data, not your records; your records live only in `localStorage`.
- **No tracking.** There are no analytics, advertising or third-party scripts.

## Accuracy and changes

Data files, validity periods and schedule rows are simplified for demonstration. If you notice a problem, please open an issue describing it; corrections are welcome. See [ROADMAP.md](ROADMAP.md) for the work that would be needed before the app could be considered trustworthy for real health data.
