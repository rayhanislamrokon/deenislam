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

The default backend is `https://deenislam.app`. For local backend testing only:

```powershell
$env:DEEN_DESKTOP_API_URL = 'http://localhost:6002'
npm run desktop
```

Only the API server needs to run for backend features. Packaged builds always use the production backend. `DEEN_DESKTOP_URL` is no longer used. All first-party `/api/` requests go through a narrowly scoped main-process handler to that configured backend. The renderer receives no Node APIs or filesystem bridge. Web security, sandboxing, context isolation and a Content Security Policy remain enabled. External links require confirmation and open in the default application.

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
