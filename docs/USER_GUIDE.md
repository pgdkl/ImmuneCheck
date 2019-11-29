# User Guide

This walkthrough covers every screen in the ImmuneCheck web prototype, from signing in with the demo account to exporting a backup. It is written for first-time users and for anyone demoing the prototype.

Two things to keep in mind while reading:

- The prototype runs entirely in your browser. Records, accounts and settings are saved in this browser's local storage on this device; nothing is sent to a server.
- The outbreak figures are demo data and the vaccine validity periods are simplified. Nothing here is medical advice; see [DISCLAIMER.md](DISCLAIMER.md).

## 1. Open the app

Run a local static server from the repository root (for example `python3 -m http.server 8000`) and open <http://localhost:8000> in a modern browser. The layout is designed for a phone: on a desktop screen the app appears as a centred, phone-width column.

The first time you open it, the app loads its screens, styles and demo data. After that a service worker serves them from the device cache, so you can keep using it without a connection.

## 2. Sign in with the demo account

The login screen (`#/login`) shows the ImmuneCheck mark and wordmark, a **Sign in** card with an Email field, a Password field, **Sign In**, **Sign Up** and a **Forgot Password?** link. Below the card are a **Demo account** panel (with the credentials and a **Use demo account** button) and a collapsible **Learn More** panel.

| Field | Value |
| --- | --- |
| Email | `demo@immunecheck.app` |
| Password | `demo1234` |

1. Choose **Use demo account** to fill in both fields and sign in with one tap, or type the credentials and choose **Sign In**.
2. You land on **My Records** (`#/family`).

The demo account belongs to **Xiaodong Yan** (home country Canada) and already contains three family members — Xiaodong Yan, Prasanga Dhakal and Jeremy Hetzel — with twelve vaccination records between them. Xiaodong and Jeremy each have an expired tetanus record, so their family cards are red, while Prasanga's card is white. Xiaodong's own list also has a typhoid record that expires within 90 days, which gives you one row of each colour when you open his records.

## 3. Create your own account

1. From the login screen choose **Sign Up** (`#/signup`).
2. Fill in **Full name**, **Email**, **Password**, **Confirm password** and **Home country** (chosen from Canada plus the destination countries).
3. Passwords need at least eight characters with at least one letter and one number. Mistakes appear as messages under the matching field.
4. On success you are signed in and land on **My Records** with a single family member: you, relationship **Self**, and an empty vaccination list.

Your home country is used by Alerts to decide which outbreaks count as “near you”, so pick the country where you spend most of the year.

## 4. If you forgot your password

Choosing **Forgot Password?** on the login screen expands an inline note: password reset is not available in the prototype. The app has no email service and no way to send a reset link, so the note points you to the two options that do work:

- sign in with the demo account, or
- create a new account with **Sign Up**.

Resetting demo data (Profile → Reset demo data) wipes local accounts and restores the demo user, so it is not a way to recover an account you created. Password recovery and a change-password screen need a real account backend and are listed in [ROADMAP.md](ROADMAP.md).

## 5. My Records — the family list (`#/family`)

After signing in, **My Records** is home. The top bar has a shield mark on the left and your avatar on the right (it opens Profile). Below a short “Hello, <first name>” lead, each family member is a card with an initials avatar in their colour, their name, and a line that reads “Last updated <date>” or “No vaccinations recorded yet”.

| Card | Meaning | What tapping does |
| --- | --- | --- |
| White card with a chevron | Every record is up to date (or the list is empty). | Opens that member's vaccinations. |
| Red card with an alert icon | At least one record is expired. | Opens that member's vaccinations. |

The active member — the person Travel, Alerts and the household views focus on — is whoever you opened most recently, and starts as the first member on the demo account. The footer hint on this screen reminds you that red cards mark members with an expired vaccination.

At the bottom, **Add New Family Member** opens the add-member form.

## 6. Viewing a member's vaccinations (`#/member/:id`)

The top bar shows the member's avatar and the title “<Name>'s Vaccinations”, a back chevron to return to My Records, and a plus button to add a vaccination. Under it is a row of summary chips — Total, Expired, Expiring soon and Up to date (plus Unknown if any record cannot be evaluated) — and a heading noting that records are ordered by urgency: expired first, then anything expiring within 90 days.

Rows are sorted most urgent first. Each row has a coloured bar on its left edge, the vaccine name, a short status line, and a trailing icon:

| Bar colour | Label in the app | Status line examples | Trailing icon |
| --- | --- | --- | --- |
| Red | Expired | “Expired on Apr 11, 2018” | Alert icon |
| Amber | Expires soon | “Expires Jul 1, 2019 · 81 days left”, “Expires today · …” | Chevron |
| Green | Up to date | “Up to date until Apr 11, 2038”, “Up to date · given Sep 10, 2004” (no expiry tracked) | Chevron |
| Grey | Unknown | “Check vaccine and date” | Chevron |

A row's colour always comes with an icon and a text status line, so the information is not carried by colour alone. Tap any row to open it for editing. A member with no records sees an empty state, “No vaccinations recorded yet”, with an **Add vaccination** button; below the list a secondary **Add vaccination for <first name>** button does the same thing.

## 7. Adding a vaccination (`#/member/:id/add`)

Tap the plus button in the top bar of a member's vaccinations screen (or the add button below the list or in the empty state). The form opens under the title **Add Vaccination** with a short intro card naming the member.

1. **Vaccine:** pick from the select, which is grouped as Routine vaccinations, Travel vaccinations and Seasonal vaccinations (the seasonal group appears only when the catalog has entries for it). The catalog has 19 vaccines.
2. **Date administered:** choose or type the date the dose was given. It must be a real date and cannot be in the future; the date picker stops at today.
3. **Expiry preview:** updates as you choose a vaccine or change the date. It shows the status the record will get — Expired with the date and how long ago, Expires soon with the date and days left, or Up to date with the date it is valid until — or “<Vaccine> · no expiry tracked” for vaccines without a validity period in the catalog.
4. **Notes (optional):** clinic, batch number, anything worth remembering, up to 300 characters.
5. Choose **Save Vaccination**. The record is stored, you return to the member's list with a “Vaccination added.” toast, and the new row appears in the right position. **Cancel** returns without saving.

If something is missing or wrong — no vaccine chosen, an impossible date, a future date — the form stays open and the error appears under the field.

## 8. Editing or deleting a vaccination (`#/member/:id/edit/:recordId`)

Tap a row on the vaccinations screen to open **Edit Vaccination**, the same form prefilled.

- Change the vaccine, date or notes and choose **Save Changes**. The record is updated, a “Vaccination updated.” toast appears, you return to the member's list, and the status and row order are recalculated.
- To remove the record, scroll to the **Delete this record** card and choose **Delete Vaccination**. A confirmation dialog explains that the record will be permanently removed and cannot be undone; choose **Keep it** to cancel or **Delete** to confirm. On confirm, a “Vaccination removed.” toast appears and you return to the member's list.
- **Cancel** returns to the member's list without changing anything.

Editing a date is the way to correct a typo or log a booster: changing an expired tetanus record to a recent date flips its bar from red to green, and the family card stops being red once no expired records remain for that member.

## 9. Adding a family member (`#/add-member`)

From My Records choose **Add New Family Member**. The screen is titled **Add Family Member** and opens with “Who are you adding?”.

- **Full name:** required, up to 60 characters. A preview card shows the initials avatar that will appear on My Records and updates as you type.
- **Relationship:** Self, Partner, Child, Parent, Family or Friend.

Choose **Save Family Member**. The new member gets the first avatar colour from the member palette not already used in the household, a toast says “<Name> was added to your family.”, and the app opens their (empty) vaccinations screen so you can add records straight away. The back chevron or **Cancel** returns to My Records without saving.

## 10. Travel planner (`#/travel` and `#/travel/:destinationId`)

The Travel tab answers one question for the active member: *what do I still need for this destination?*

1. Open **Travel** from the bottom navigation. The top bar reads “Travel — Destination vaccine planner”.
2. A **Planning for** card names the active member. To check someone else, open their page from My Records (the card links to your records when none is active) and come back to Travel. A line under the card states that the results are personalised for that member and that vaccines already up to date are filtered out.
3. Type in the search field (“Search countries or regions”) to filter the 24 destinations live. Matches are ranked with country names that start with your text first, then names containing it, then destinations whose region matches; a match count is announced as you type. With an empty search box, all destinations are listed alphabetically.
4. Each destination card shows the name, region and a badge: **All covered** (green) or **N needed** (red or amber). Tap a destination to open its plan.

The destination screen has:

- **Hero card:** destination name, region and the active member, with tiles for how many required and recommended vaccines are still needed and how many are already covered.
- **Vaccines you need:** the destination's required and recommended vaccines that the member is not up to date on, in two groups. Each need card carries a badge:
  - **Missing** — no record of this vaccine on file.
  - **Expired** — the latest record's expiry date has passed.
  - **Expires soon** — the latest record expires today or within 90 days.
- **Already covered:** vaccines the member has a current record for, each with an “Up to date” pill. These are filtered out of the “need” list, which is the time-saver described in the project README.
- **Household check:** a strip comparing every family member for the same destination, each with a **Covered** or **N needed** badge; the active member is marked.
- **Notes:** destination-specific remarks from the demo data.
- **Outbreak notice:** when the destination's country has active or monitoring demo outbreaks, a card lists them (disease, risk and status) and offers **View on outbreak map**.

If nothing is left to do, the screen says the member is all set for that destination instead of showing empty “need” groups. An address with an unknown destination id shows a “Destination not found” state with a **Browse destinations** button.

**Worked example.** Sign in as the demo user and open Travel → Brazil while Xiaodong is active. Yellow fever is required and he has no record, so it appears under “Vaccines you need” as **Missing**. Hepatitis A is recommended and his record is three years into a twenty-year validity, so it moves to **Already covered**. Typhoid is recommended and his record is 34 months into a 36-month validity, so it stays under “Vaccines you need” as **Expires soon**. Add a fresh typhoid record dated today and the plan for Brazil updates accordingly.

A travel plan is a planning aid built on simplified validity periods and demo requirements; confirm the real requirements for your trip with a travel clinic or public health office.

## 11. Outbreak map (`#/map`)

The Map tab, titled “Outbreak Map — Demo surveillance feed”, shows the demo outbreak feed on a simple SVG world map with no external tiles or network requests.

- **Demo banner:** a note at the top states that locations, case counts and dates are illustrative sample data, not live surveillance.
- **Markers:** one per active or monitoring outbreak (twelve in the demo data), coloured by risk — red for high, amber for medium, green for low. Resolved reports stay in the data but are not plotted. Tapping a marker shows that outbreak's details.
- **Legend:** the three risk colours with counts.
- **Filter chips:** All, High, Medium and Low, each with a count; choosing one narrows both the markers and the list.
- **Outbreak cards:** listed under the map, most severe first (risk, then case count). Each card shows the disease, country and region, case count, risk, status (Active, Monitoring or Resolved), summary, a source line such as “Source: Demo surveillance feed · Last updated Aug 2, 2018”, and a shortcut to check travel guidance for that country.

Every marker also appears as a card, so the information is readable without interpreting the map. Below the list a disclaimer repeats that the feed is illustrative and not medical advice. The feed is fictional demo data; see [TRAVEL_AND_OUTBREAKS.md](TRAVEL_AND_OUTBREAKS.md).

## 12. Alerts (`#/alerts`)

Alerts turns the data into two lists, under the title “Alerts — Outbreaks & vaccine reminders”. The bell in the top bar shows a dot when something needs urgent attention, and the person icon opens Profile.

At the top of the screen a summary card shows either **“N alerts for your household”** with tallies for high priority and to watch, or **“You're all caught up”** with shortcuts to the outbreak map and family records. If both notification switches are off, the screen simply says alerts are turned off and links to **Manage notifications**.

- **Outbreaks near you:** active demo outbreaks whose country matches your home country (set on Sign Up or in Profile). Each card shows the title (for example “Measles outbreak in Canada”), the country and status, a **High priority** or **Watch** badge, a message naming the disease, case count and status, and “Preventable by vaccination: <vaccine>”. Family members who have no record, an expired record, a record expiring soon or an unrecognised record for that vaccine are listed under “Family members who may need protection” with a badge such as **No dose recorded** or **Expires soon**; tapping a name opens their records. Buttons link to the map and to Travel guidance.
- **Vaccination reminders:** every expired or expiring record across all family members, with red **Expired** cards first and then **Expires soon**, soonest first. Each card names the member and vaccine, repeats the reminder message, shows a line such as “Expired on Apr 11, 2018 (365 days ago)” and offers **View records** and **Record a dose**.

Both lists respect your settings. Turning **Vaccination expiry alerts** off in Profile replaces the reminders with a note that they are turned off and a button back to Profile; turning **Outbreak alerts near me** off does the same for the outbreak section. With the demo account and home country Canada, “Outbreaks near you” contains the Canada measles report and “Vaccination reminders” contains Xiaodong's expired tetanus, his typhoid record expiring soon, and Jeremy's expired tetanus.

## 13. Profile, data and settings (`#/profile`)

The Profile tab (“Profile — Account, household & data”) is where account details, notification choices and backups live.

- **Account overview:** your initials avatar, name, email address, home country and “Member since <date>”. The email address is shown but cannot be edited in the prototype.
- **Account settings:** change **Display name** or **Home country** and choose **Save changes**; a “Profile updated” toast confirms it. The home country hint explains that it is used to match outbreak alerts near you.
- **Notifications:** two switches — **Vaccination expiry alerts** and **Outbreak alerts near me**. Unlike the name and country fields, toggles save immediately: flipping one shows a “Notifications turned on/off” toast, and the Alerts screen reflects it straight away.
- **Household:** tiles for Members, Records, Needs attention and Up to date, followed by each member with their record count and a status badge (**Expired dose**, **Expiring soon**, **Up to date**, **Needs review** or **No records yet**). Tapping a member opens their records; **Manage** goes to My Records.
- **Routine immunization schedule:** a link card to the age-based schedule reference (`#/schedule`); the calendar button in the Profile top bar does the same.
- **Backup & restore — Export data:** a read-only box containing a pretty-printed JSON snapshot of everything stored in this browser (accounts, family members, records, settings and the current session), plus a **Copy JSON** button. If the clipboard is unavailable the text is selected so you can copy it manually.
- **Backup & restore — Import data:** paste a previously exported backup and choose **Import backup**. The browser asks you to confirm because importing replaces all data currently stored in this browser. The text is then validated: it must be a version 1 ImmuneCheck export with a users list and a session field. A valid backup replaces the current data; anything else shows an error message and leaves your data untouched.
- **Demo controls & session — Reset demo data:** asks for confirmation, then restores the original demo account and records, signs you out and returns to the login screen. Accounts, members and records created in this browser are removed.
- **Demo controls & session — Log out:** ends your session and returns to the login screen. Your records stay in the browser until you reset demo data or clear the site's data.
- **About and disclaimer:** a short description of the project, a line noting that it is demo data only, and a medical disclaimer pointing to a doctor, pharmacist or travel clinic.

Backup text contains your family's records and the salted password hashes of local accounts, so store and share it as carefully as the records themselves.

## 14. Routine schedule (`#/schedule`)

Open the routine schedule from Profile (the link card or the calendar button in the Profile top bar). The screen is titled **Routine Schedule — Immunization milestones by age** and lists the demo routine immunization schedule milestone by milestone, from birth to 65 years and older: the age label, how many vaccines are listed and their names, and a short note. A card at the end (“Received a vaccine recently?”) links to adding a dose to the active member's record, and a disclaimer sits below the list.

The schedule is a general reference of 11 milestones. The prototype does not store dates of birth, so it never calculates which rows apply to a particular member; use it as background reading alongside the records list. The content is a simplified Canadian-style schedule and is not a substitute for the schedule your public health office uses.

## 15. Offline use and installing

- **Offline:** after the first successful load, turn off your connection and reload. The app shell, data and your saved state are all local, so everything keeps working. An offline banner lets you know when the browser reports no connection.
- **Install:** in a supported browser, use “Install app” or “Add to Home Screen” to launch ImmuneCheck in its own window with its own icon. See [OFFLINE_AND_PWA.md](OFFLINE_AND_PWA.md) for details and testing tips.

## 16. Your data in one minute

- Everything lives in `localStorage` under `immunecheck.state.v1` in the browser you are using. There is no sync between browsers or devices.
- On a shared or public computer, avoid entering real health information. Use the demo account instead, and reset demo data or clear site data when you finish.
- Passwords are salted and hashed but stored locally; this is demo-grade protection. Do not reuse an important password.
- Export a backup before clearing browser data if you want to keep your records.

## Screen reference

| Screen | How to reach it | Route |
| --- | --- | --- |
| Login | Open the app signed out | `#/login` |
| Sign Up | “Sign Up” on the login screen | `#/signup` |
| My Records | After sign in; Home tab | `#/family` |
| Member vaccinations | Tap a family card | `#/member/:id` |
| Add vaccination | Plus button on a member's screen | `#/member/:id/add` |
| Edit vaccination | Tap a vaccination row | `#/member/:id/edit/:recordId` |
| Add family member | “Add New Family Member” on My Records | `#/add-member` |
| Travel search | Travel tab | `#/travel` |
| Destination plan | Tap a destination | `#/travel/:destinationId` |
| Outbreak map | Map tab | `#/map` |
| Alerts | Alerts tab | `#/alerts` |
| Profile | Profile tab | `#/profile` |
| Routine schedule | Link in Profile | `#/schedule` |

## Troubleshooting

| Symptom | Likely cause and fix |
| --- | --- |
| A blank page or console errors about modules | The files were opened directly from disk. Serve the folder over HTTP (`python3 -m http.server 8000`) and open `http://localhost:8000`. |
| Offline mode does not work | Service workers only run on `https://` or `http://localhost`. Check that you loaded the app from the local server and reload once after the first visit. |
| Sign In says the email or password is wrong | Check the demo credentials above. Accounts created in an earlier session may have been wiped by Reset demo data. |
| My changes disappeared | Data belongs to one browser profile and origin. Private windows, a different browser or clearing site data starts fresh. |
| Import is rejected | Paste the complete JSON from Export data, without edits. Only version 1 exports with a `users` array and a `session` field are accepted. |
| A row says “Check vaccine and date” | A record was imported with a vaccine id or date that is not recognised. Open the record, pick a vaccine from the list, check the date and save it again. |
