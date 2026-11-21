# Deen Islam for Windows

A standalone Electron React application. The renderer bundles the website's existing React screens, CSS, icons, images, translations and fonts. It loads `deen://app/` from files shipped with the app, not the hosted website or a localhost web server. This keeps the same design without maintaining a second copy of every screen.

## Development

```powershell
npm --prefix desktop install
npm run desktop
```

Inside `desktop/`, use `npm run dev` or `npm start` instead. One command builds the local UI and opens its window. **Do not start the web server.** After changing shared UI sources, close the desktop window and run the command again to rebuild. Development profile and cache are stored in `desktop/.runtime/`, separately from installed builds.

UI, navigation, bundled artwork/fonts, translations and local tools such as Tasbih work without the website. Live content, account actions, remote audio and other online services still require their API/network connections. Bundling UI does not download all religious content for offline use.

## API

Development defaults to `http://localhost:6002`, matching the web development backend. Start it with `npm run server`. Packaged builds default to the live backend `https://api.deenislam.app`, separately from the website origin. An explicit override works in either mode for testing:

```powershell
$env:DEEN_DESKTOP_API_URL = 'http://localhost:6002'
npm run desktop
```

Only the API server needs to run for backend features. Packaged builds use production unless an explicit `DEEN_DESKTOP_API_URL` override is set. `DEEN_DESKTOP_URL` is no longer used. All first-party `/api/` requests go through a narrowly scoped main-process handler to that configured backend. The renderer receives no Node APIs or filesystem bridge. Web security, sandboxing, context isolation and a Content Security Policy remain enabled. External links require confirmation and open in the default application.

The website's server layout, Google AdSense/Ad Manager scripts, tag manager and web analytics tags are not included. Web rewarded ads are omitted. Google sign-in from the custom desktop origin needs a desktop-compatible OAuth flow before release; email/password login uses the existing API. Background push/prayer alerts and binary auto-update are not implemented.

## Build Windows installer

```powershell
npm run check:desktop
npm --prefix desktop run smoke
npm --prefix desktop run pack
npm run desktop:dist
```

Output: `desktop/dist/Deen-Islam-Setup-0.1.0-x64.exe`. The installer supports a user-selected installation directory and desktop/Start menu shortcuts. `npm --prefix desktop run pack` creates an unpacked build for testing.

Packaging builds the UI first and includes `renderer-dist/`. The old 0.1.0 executable was a website wrapper; rebuild before testing the standalone UI. `smoke` renders the real Electron UI with all internet access blocked, checks home/navigation/deep links/Tasbih persistence, and writes screenshots/results to `desktop/.runtime/smoke/`.

`npm --prefix desktop run portable` builds a separate `Deen-Islam-Portable-0.1.0-x64.exe` that runs without installation.

Build note: on the current Windows environment, the NSIS setup build fails with `spawn UNKNOWN` when executing its generated uninstaller helper. Any `.incomplete` output is not a working installer. Resolve that execution failure before distributing a Setup build.

Unsigned builds have been blocked by Smart App Control on this machine. Use the Electron development command for current testing. Public distribution requires testing installation, uninstall, login, audio, downloads and location on a clean Windows machine, plus proper signing or Store certification.

## Microsoft Store package

```powershell
npm --prefix desktop run store
node desktop/verify-store-package.cjs
```

This separate target creates `desktop/dist/store/Deen-Islam-Store-1.0.0-x64.appx` for Partner Center's **Packages** section. AppX is an accepted Store upload format. Identity, reserved display name and publisher values are in `store-identity.json`, and packaging options are in `electron-builder.store.cjs`. Store version is `1.0.0.0`; future submissions need an increased version. The existing EXE targets keep their development version.

Store product ID: `9NDQ1TL405RW`. Package identity: `DIGITALNEXGEN.21795EE0CCB5C`. These replace the previous listing's ID/identity. The supplied reserved display name is Deen Islam - Quran, Hadith, Prayer Times & Islamic App. Version 1.0.0 was rebuilt at the user's request for this identity. Use the freshly generated package in Microsoft-Store-Upload, not an older copy with the same filename from a previous listing. The Store application ID is `DeenIslam`. The resulting AUMID is the supplied package family name followed by `!DeenIslam`. PFN and SID are derived Windows identities; they are not passwords or signing credentials. The AppX manifest declares full-trust desktop execution, internet access and location for Qibla/prayer features. Explain full-trust execution in the Store submission's restricted-capability justification.

The package is unsigned for Store submission; Microsoft signs it after certification. It is not a signed sideload installer. Building it does not publish the listing or guarantee certification. The manifest display name must exactly match the reserved name `Deen Islam - Quran, Hadith, Prayer Times & Islamic App` (including punctuation and spaces); both Properties and VisualElements are checked by `verify-store-package.cjs`. Before submission, run the Windows App Certification Kit and test Store installation plus production API/login/content on a clean Windows machine. Existing desktop OAuth, notification and update limitations noted above still apply. Complete listing screenshots, privacy policy, age rating and reviewer notes in Partner Center.

The previous production 404 issue was caused by pointing API requests to the website origin. The packaged API origin is now `https://api.deenislam.app`: `/health`, `/api/quran/surahs?language=en` (114 Surahs) and `/api/masala?language=en` return JSON with HTTP 200. An empty Masala list means no matching published content; it is not an API connection failure. Run `npm --prefix desktop run test:production` after building the UI to verify the real Quran list in sandboxed Electron against the packaged default, without a local API or an environment override. This does not test account login, payments or all production features.

Account verification: `npm --prefix desktop run test:auth` exercises wrong-password feedback, successful email login, session reload, signup and authenticated profile loading against isolated fixtures. No real accounts are created. `test:production` additionally posts empty login/signup requests to verify that the live API returns the expected JSON validation (401/400), rather than a proxy connection error. These checks do not use real passwords or validate Google OAuth. The refreshed standalone EXE is in `dist/windows/win-unpacked/`; older EXEs already copied elsewhere still need to be replaced.

## Shared page coverage

All feature and detail routes render the web application's Home / FeatureWorkspace components with the same CSS and assets. Notification detail routes render the shared web notification article, including its extracted stylesheet. The footer remains owned by the web SiteFooter component and stylesheet.

Run `npm run test:pages` inside `desktop/` to exercise 38 page routes in sandboxed Electron, plus notification detail/back navigation, Masala category/reader pagination and reload, and saved Tasbih counts. Test fixtures replace notification and Masala API responses; other online calls are deliberately unavailable. Results and screenshots are written to `.runtime/parity/`. This verifies desktop routing and local interaction, not production account, payment, AI or email delivery.

Clipboard writes are permitted only from the trusted local application origin. Clipboard reading remains denied. On Windows builds without Web Share, Share copies the text/public URL for pasting into another application; blog links use the public website URL.
