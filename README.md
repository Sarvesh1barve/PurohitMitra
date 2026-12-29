# पुरोहित मित्र — Purohit Mitra

**आपल्या धार्मिक कार्यांचे डिजिटल व्यवस्थापन**

A free, Marathi and English, offline-first PWA for Guruji. No mandatory account, backend, analytics, ads, paid service, or runtime dependency. User records stay in IndexedDB on the device. The optional Drive integration runs only when explicitly configured and authorized.

## Language and booking selection

Use the **मराठी / English** selector in the header, or the language setting in your profile. The preference is saved in IndexedDB, included in backups, and works offline. Navigation, forms, dialogs, errors, help, reports, sharing copy, dates and amounts follow the chosen language. Names, addresses, personal notes and custom work names remain exactly as entered. Starter pooja labels have English display names without rewriting the stored category names. Native date/time pickers and browser permission dialogs use the browser's own language.

The booking form uses a standard native **Pooja / work type** dropdown, including active categories and the current historical category when editing. Choose **+ New pooja / work type** to enter a new name. Selecting an existing category applies its duration, Dakshina, preparation, travel buffer and materials defaults. This replaces the old browser-dependent `datalist` autocomplete.

## Run locally

Node.js 22+ (no `npm install` needed):

```sh
npm run dev
```

Open **http://localhost:8000/PurohitMitra/**. The development server also emulates the GitHub Pages repository path. Use HTTP localhost or HTTPS, not `file://`. `npm run check` checks JavaScript syntax; `npm run build` copies only the public application files into `dist/`. No test suite is included.

## Publish on GitHub Pages

Repository: https://github.com/Sarvesh1barve/PurohitMitra

Expected application URL: **https://sarvesh1barve.github.io/PurohitMitra/**

In repository **Settings → Pages → Source**, select **GitHub Actions**. Push `main` to run `.github/workflows/pages.yml`. It checks syntax, prepares `dist/`, and deploys it with the official Pages actions. Repository administration/Pages permission is required. All assets, module imports, manifest URLs, and the service worker use relative paths; navigation uses hashes. Private backups and development output are excluded from Git and from the deployment artifact.

## Installation and offline behavior

- Android Chrome: browser menu → Install app / Add to Home screen.
- iPhone/iPad: open in Safari → Share → Add to Home Screen. Browser/OS versions affect installation and storage behavior.
- Open the app fully online once and let its service worker finish preparing. Its application shell is then cached; bookings, people, categories, expenses, reports, recurrence generation, local backup and restore work offline. Maps, WhatsApp delivery, online Panchang and Google Drive need a connection and their own apps/services.
- A new shell waits for the user to choose **अद्यतन करा**. Save open forms first. Worker updates never clear IndexedDB. Request persistent storage in Settings; the browser decides whether to grant it. Clearing browser data, uninstalling the app, storage eviction or device loss can still destroy local records. Keep external backups.

## Main workflows

Home shows today's agenda, upcoming work, tentative follow-ups, a monthly backup reminder and a small calendar. Calendar shows working hours, blocks and buffered availability. Unknown/partial booking times are explicitly uncertain. Known free slots can be selected and shared without names, addresses, booking details or personal block reasons. Time conflicts warn and permit an intentional override.

Bookings support quick/detailed entry, multiple events per date, edit, duplicate, cancel, confirmed deletion, contact/map links, editable Sahitya with completion checkboxes, sharing and print/PDF. Category names and contact details are snapshots in each booking, so archiving/renaming masters preserves history. The directory is independently editable; matching names/phone numbers prompt the user before creating a separate person. Search supports Marathi and editable English category aliases; it is not full transliteration.

Financial reports explicitly distinguish expected amounts, recorded receipts, outstanding amounts and categorized expenses. They include tentative, confirmed and completed bookings and exclude cancelled bookings. Reports are grouped by **booking date**, not receipt date; this is not accounting or tax software. CSV uses UTF-8 BOM and spreadsheet formula neutralization. Home amounts can be hidden in Settings.

Gregorian daily/weekly/monthly/yearly recurrences preview every generated date, create linked tentative occurrences with zero receipts/expenses, and support individual edits/cancellation and cancellation of future unfinished series occurrences. Month/year overflow clamps to that month's last day (Jan 31 → Feb 28/29); no Hindu Tithi recurrence is approximated.

## Backup and restore

**अधिक → बॅकअप** supports plain or password-protected JSON downloads. A download timestamp records that the download was requested, not proof the file reached disk or Drive. Verify the file in Downloads, then optionally upload it to Drive yourself. There is a separate timestamp for a Drive API-confirmed upload.

Restore accepts V1/V2/V3 JSON and V2 encrypted envelopes, validates the schema/dates/times/amounts/IDs/materials/URLs, previews counts and date range, offers export of current data and requires acknowledgement before replacing it. It does not silently merge devices. A transaction keeps a local safety copy before every replacement; these are available in Backup. They also disappear if browser data is cleared, so they are not a substitute for an external copy. Import limit: 20 MB.

New encrypted files use browser Web Crypto, PBKDF2-HMAC-SHA-256 (600,000 iterations, random 16-byte salt) and AES-256-GCM (random 12-byte IV). Passwords must have at least eight characters and are never persisted. **A forgotten password cannot be recovered.** The local database is not encrypted; no app-lock security is claimed. Protect the device with its screen lock. Plain JSON contains private information.

On a new device: install/open the app, download your backup from Drive or transfer the file, choose **बॅकअप फाईल निवडा**, enter its password if needed, review the preview, export any current records, and confirm replacement. Connecting the same OAuth app also exposes that app's permitted Drive snapshots. Never attach a real backup to a public GitHub issue.

### V2 migration and preservation

The supplied V2 used database `purohit-mitra`, store `data`, key `state`. V3 reads it only when `state-v3` does not exist, validates/converts categories, templates, bookings, blocks and expenses, and builds a real Yajman directory. The **original `state` record is never overwritten or removed**. Partially specified V2 booking times are kept and treated as uncertain. Unknown V2 extension fields remain in the original local record; unimplemented arbitrary extensions are not exposed as V3 features. Supplied V2 `recurrences` was unused; generated bookings remain independent because V2 did not persist their series relationships. Invalid migration stops without deleting data.

IndexedDB is scoped to the browser/origin, not to your Windows project folder. A V2 installation opened from `file://`, a different hostname or another device must export its V2 JSON before moving. The original source files are also preserved locally outside this repository in `../PurohitMitra-v2-reference/`.

## Optional Google Drive setup

Local backup works without any Google setup. To use direct upload/restore:

1. Create a free Google Cloud project and enable **Google Drive API**. No billing backend is needed by this application.
2. Configure **Google Auth Platform** Branding, Audience and Data Access. For an External app in Testing, add the intended Google accounts as test users. Google may require verification/domain ownership/branding review for public distribution; follow the requirements shown by your console.
3. Declare only `https://www.googleapis.com/auth/drive.file`. It limits access to files created by, opened with or explicitly granted to this OAuth app. Full Drive access is never requested.
4. Create an OAuth **Web application** client. Add authorized JavaScript origin `https://sarvesh1barve.github.io` (no `/PurohitMitra/` path). For local development add `http://localhost:8000`. This uses the Google Identity Services token popup model; no client secret or backend redirect handler is used.
5. Enter the **Client ID** under Backup, save, press **Google जोडणी तयार करा** to load GIS, then **Google शी जोडा** to open Google's consent popup in a user gesture. Only the public Client ID is saved. Access tokens remain in memory and expire. Reconnect when asked; Google authorization may be restricted by browser/popup/account policy.
6. Use **Drive वर नवीन बॅकअप** or **Drive मधील बॅकअप पाहा**. Uploads always create timestamped snapshots in My Drive. The app never modifies/deletes existing files. If it sees a snapshot not previously seen on this device, it asks before creating another, suggesting restoring/reviewing the other device's copy. Append-only uploads avoid the overwrite race altogether.
7. The optional monthly setting attempts one unencrypted snapshot while the app is open, online and already authorized. An unseen remote snapshot stops that automatic attempt. It never opens authorization by itself. Password-protected snapshots are manual. Failed automatic attempts are surfaced; a manual retry remains available. Nothing promises upload while closed or after token expiry. The UI says connected only with a current in-memory token.

Folder picker/grants for arbitrary existing folders are not implemented. The app lists the latest 100 permitted snapshots plus permitted legacy `PurohitMitra_Backup.json` files; manually uploaded files may require downloading from Drive and using the local file picker instead. No unrelated Drive files are touched. Direct multipart upload is limited to 4 MB; larger backups can be downloaded and uploaded manually. Google storage quotas and OAuth policies still apply. Copies accumulate intentionally; manage obsolete files yourself in Drive. End-to-end Google consent/upload cannot be verified without your OAuth client/account setup.

Official references: [GIS token model](https://developers.google.com/identity/oauth2/web/guides/use-token-model), [Drive scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth), [Drive upload API](https://developers.google.com/workspace/drive/api/guides/manage-uploads), [GitHub Pages workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

## Panchang, reminders and other limitations

V2 contains only external Panchang links; no licensed offline ephemeris or validated Amanta calculation engine exists in the provided project. V3 honestly provides an online Drik Panchang reference and local date-specific personal notes. No Tithi, Nakshatra, festival, Muhurta or proprietary Kalnirnay content is invented/reproduced. A future integration needs licensed astronomical data/calculation software, configured coordinates and timezone, Maharashtrian Amanta rules, source attribution, and validation against expert-approved references.

Times are floating device-local Gregorian dates/times, including `.ics` exports. Check them if changing timezone. Overnight work must be entered as two bookings. Unknown times produce a tentative all-day calendar event. Optional reminder text adds a 30-minute-before alarm to timed `.ics` events; the user's calendar app controls importing and delivering it. Automatic WhatsApp, server push and reliable closed-app notifications are not implemented. Share messages require the Guruji to review/send; browser print offers PDF only where supported. Native Android/iOS installation, storage retention, calling and calendar behavior need real-device checks.

## Maintenance and safety

The code is ES modules: `data.js` (schema/migration/atomic storage), `domain.js` (availability/recurrence/exports), `editors.js` (booking/master dialogs), `backup.js` (Web Crypto and GIS/Drive), `ui.js` (escaped templates/dialogs), `app.js` (views and actions), and `i18n.js` / `translations-en.js` (local application translations). Add new UI copy to the translation dictionary and use `tr()` or the `html` template tag; keep user content in escaped interpolation values rather than translating records. Imported/user text is HTML-escaped, map links require HTTPS, CSV cells are neutralized, and Drive tokens/passwords never enter the exported schema. Third parties are contacted only for an explicitly selected link/share/Google connection. GitHub naturally receives the request to load static app assets.

For updates, edit source, bump `RELEASE` in `sw.js`, run `npm run check` and `npm run build`, then commit/push `main`. Users accept the update banner after saving forms. Schema changes need a new migration that retains old records. Do not publish backups, personal data, OAuth tokens, passwords or client secrets. Client IDs are public configuration, not credentials. IndexedDB is shared by same-origin apps; use a trusted browser/profile. There is no centralized sync or automatic cross-device merge.
