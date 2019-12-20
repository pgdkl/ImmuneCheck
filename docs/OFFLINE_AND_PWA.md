# Offline and PWA

ImmuneCheck is built as an offline-first Progressive Web App. Once the app has loaded successfully once, it opens and works without a network connection, because every screen, icon and data file is part of the app shell and every user record lives in the browser's `localStorage`.

This page explains the four pieces involved — manifest, icons, service worker and the offline banner — and how to test and install the app. For exact values and the precache list, `manifest.webmanifest`, `sw.js` and `index.html` are the source of truth.

## Requirements

- **A static HTTP server.** ES modules do not load from `file://`, so serve the folder with `python3 -m http.server 8000` (or `bash scripts/serve.sh`).
- **A secure context for the service worker.** Service workers only register on `https://` pages or on `http://localhost`. A static host with HTTPS or a local server both qualify. The app still runs on a plain-HTTP LAN address without a service worker: password hashing falls back to an inline pure-JavaScript SHA-256 when Web Crypto is unavailable, so only offline support is lost.
- **A modern browser.** Current Chrome, Edge, Firefox and Safari support everything used here.

## What is in the repository

| File | Role |
| --- | --- |
| `manifest.webmanifest` | Web app manifest: name, icons, start URL, display mode and theme colours. |
| `sw.js` | Service worker: caches the app shell and serves it when the network is unavailable. |
| `assets/icons/icon-192.png` | 192×192 PNG app icon generated from the brand mark in `Logos/`. |
| `assets/icons/icon-512.png` | 512×512 PNG app icon, used for splash screens and install prompts. |
| `index.html` | Links the manifest, theme colour and `Logos/IC.svg` favicon, and loads `js/app.js`, which registers the worker. |
| `js/app.js` | Registers `sw.js` (feature detection, promise `.catch()` and `try`/`catch`) and shows the offline banner on `online`/`offline` events. |
| `Logos/IC.svg` | The login screen's brand mark; it must be part of the offline cache too, because the login screen shows it. |

## The manifest

`manifest.webmanifest` holds the metadata a browser needs to install the app and launch it without browser chrome:

| Field | Value | Notes |
| --- | --- | --- |
| `name` | `ImmuneCheck` | Full app name. |
| `short_name` | `ImmuneCheck` | What fits under the home-screen icon. |
| `description` | `Vaccination records, expiry reminders, travel vaccine planning, and outbreak alerts.` | One-line summary. |
| `start_url` | `./index.html` | Relative, so a copy hosted at a project sub-path still works. |
| `scope` | `./` | The whole app folder. |
| `display` | `standalone` | An installed app opens in its own window with no address bar. |
| `orientation` | `portrait` | Matches the phone-first layout. |
| `background_color` | `#e9eff3` | The `--bg` grey-blue, used behind the splash screen while the app starts. |
| `theme_color` | `#5eb5df` | The `--primary` top-bar blue, also set as `<meta name="theme-color">` in `index.html` so mobile browser toolbars match the app. |
| `icons` | `assets/icons/icon-192.png` (`192x192`), `assets/icons/icon-512.png` (`512x512`), both `image/png`, `purpose: "any maskable"` | Install icon, splash screen and task switcher. |

Browsers that support installation look for a manifest linked with `<link rel="manifest" href="manifest.webmanifest">` and for icons of at least 192px and 512px. Both are present.

## The icons

The two PNG icons are generated from the ImmuneCheck mark in `Logos/` (see `IC.svg`, `logo.png` and `logos.png`) and committed under `assets/icons/`. The PNGs are derived from the brand mark, not hand-drawn files.

- Keep the file names and pixel sizes (`icon-192.png`, `icon-512.png`) unless `manifest.webmanifest` and the service worker's precache list are updated in the same change.
- If the brand mark changes, regenerate both sizes from the new mark and replace the files.
- The same mark is used on the login screen (`Logos/IC.svg`) and as the SVG favicon, so the icon and the in-app logo stay visually consistent.

## The service worker

`sw.js` runs in its own thread and sits between the page and the network. Its job is small on purpose: keep a copy of every file the app needs and hand those copies back when asked. Read the top of `sw.js` for the authoritative cache name and precache list.

### Lifecycle

1. **Register.** On start-up `js/app.js` calls `registerServiceWorker()`:

   ```js
   if (!('serviceWorker' in navigator)) return;
   try {
       const registration = navigator.serviceWorker.register('sw.js');
       if (registration && typeof registration.catch === 'function') registration.catch(() => {});
   } catch (error) {
       /* Service workers are an optional enhancement; ignore registration failures. */
   }
   ```

   The worker's scope is the folder that contains `sw.js` (the app root). If registration fails — unsupported browser, `file://`, private-mode quirks, plain HTTP on a LAN address — the failure is swallowed: the app still works online, just without offline support.

2. **Install.** The worker opens a cache named after the current cache version and adds the app shell: `index.html`, the seven stylesheets in `css/`, every module in `js/` (shell, UI, views, core and data), `manifest.webmanifest`, `Logos/IC.svg` for the login mark, and the two icons in `assets/icons/`. Only same-origin files are listed. `cache.addAll` is all-or-nothing: one missing or misspelled path fails the install, so the precache list must match the repository exactly — adding a file to `js/`, `css/` or `assets/` without adding it to the list (or vice versa) is the most common way to break offline mode.
3. **Activate.** The new worker deletes caches whose names do not match the current version and takes control of open pages, so the next load is served by the new version.
4. **Fetch.** For same-origin `GET` requests the worker answers from the cache first, falling back to the network when something is not cached (and caching a successful response). Requests for other origins are left alone. Because routes are hash-based (`#/family`, `#/member/m1`), every screen is the same document request, so caching `index.html` covers all routes.

### Updating the worker

There is no build step to fingerprint files, so cache busting is manual: **whenever a file in the precache list changes, bump the version in the cache name in `sw.js`.** Otherwise an installed copy may keep serving last week's CSS and JavaScript.

A typical update works like this: the edited `sw.js` differs byte-for-byte from the installed one, so the browser installs the new worker, which fills a new cache and deletes the old one on activation. If a page was already open under the old worker, a single reload may still show a mix of old and new files; reloading again (or closing and reopening the installed app) picks up the new version cleanly. Testing this is part of the offline checklist in [TESTING.md](TESTING.md).

## Offline behaviour

Once the service worker is installed and the page has been loaded again under its control:

- **Every screen works offline.** Views, core modules, data files, styles, inline SVG icons and the SVG world map all come from the cache; fonts are the system font stack.
- **No network is needed for data.** Records, accounts and settings are read from and written to `localStorage`; the prototype never fetches anything at runtime.
- **Reloading offline works.** The browser has no network, the worker answers from cache, and the session is restored from stored state.
- **The offline banner.** `js/app.js` listens for the window's `online` and `offline` events (and checks `navigator.onLine` at start-up) and shows a small polite banner reading “You're offline. Records are saved on this device.” while the browser reports that it is offline. `navigator.onLine` is only a hint — a device on a network without internet access may still report online — so the banner is informational, not a guarantee.
- **Nothing fancy.** There is no background sync, push notification, periodic background fetch or share target in the prototype. Data does not leave the device.

The user's records are **not** stored in the Cache Storage API and are unaffected when the service worker updates its caches. Clearing site data, however, removes both the caches and the records, so export a backup first if the records matter.

## Testing offline

1. Serve the app on `http://localhost:8000` (or HTTPS), open it in a desktop browser, sign in with the demo account and confirm My Records loads.
2. Reload once and open DevTools → **Application → Service Workers**. The worker for `sw.js` should show as activated and running.
3. Open **Application → Cache Storage**. There should be one cache named with the current version, containing the app shell files (including `Logos/IC.svg` and the icons). If it is missing or incomplete, check the browser console for a failed `addAll` and fix the precache list.
4. In the **Network** panel, reload. The shell files should be served by the service worker; there should be no third-party requests at all.
5. Switch DevTools to **Offline** (or stop the local server, or use airplane mode on a phone), then reload. The app should open, the offline banner should appear, and every tab — My Records, Travel, Map, Alerts, Profile, Routine schedule — should render and accept edits.
6. Still offline, add a vaccination, edit a record and flip a notification switch. Reload again: the changes are still there. Turn the network back on; the banner disappears.
7. To test an update, change a cached file, bump the cache version in `sw.js`, reload twice, and confirm the new behaviour and that the old cache was removed from Cache Storage.
8. To start completely fresh, use **Application → Storage → Clear site data**, or unregister the worker and delete the cache and local storage. Changing the port (for example `8001` instead of `8000`) also gives a clean origin with no cache and no stored data.

On a physical phone, load the page from an HTTPS host (or a local tunnel/port-forward for `localhost`), add it to the home screen, then turn on airplane mode and open it from the home screen. Remember that clearing site data also removes the records, so reset demo data first if the device holds anything you want to keep.

## Installing the app

| Platform | How |
| --- | --- |
| Chrome / Edge on desktop | Use the install icon in the address bar, or the browser menu → “Install ImmuneCheck” / “Apps → Install this site as an app”. It opens in its own window. |
| Chrome on Android | Menu → “Install app” or “Add to Home screen”. |
| Safari on iOS / iPadOS | Share sheet → “Add to Home Screen”. The home-screen icon comes from the linked icon in the document head. |

Browsers require a secure context and a valid manifest with suitable icons before offering installation, and some only show an automatic install prompt after the user has interacted with the site. An installed app shares the same origin storage as the browser tab, so the records created in one are visible in the other on the same device and browser profile — and nowhere else.

## Limits to keep in mind

- `file://` previews have no service worker and no ES modules.
- Plain HTTP on a LAN address runs the app but cannot register a service worker; use `localhost` or HTTPS for offline testing.
- Private browsing windows may discard the cache and `localStorage` when they close.
- Different ports, hosts, browsers or profiles are different origins with separate caches and separate records.
- Deleting site data removes records as well as the offline cache.
- The prototype never asks the service worker to cache user data, and it should stay that way unless a future design explicitly adds encrypted sync.
