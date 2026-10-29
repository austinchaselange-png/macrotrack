# MacroTrack â€” project handoff

## Update 2026-10-29: version 2.7.0 installed
- **2.7.0** = the 2.6.2 fixes (overwritten by a 2.6.0 reinstall on Oct 18) plus food-database and data-safety fixes. See `audits/full-audit-2026-10-29.md` and `git log` (this folder is now a git repo).
- Tests: `npm test` (59, including `tests/food-database.test.js`). Test profile: set `MACROTRACK_USER_DATA` to an absolute folder before `npm start`.
- The USDA key lives in git-ignored `local-secrets.json`, which is packaged into the build. `MACROTRACK_USDA_KEY` or a key in Settings overrides it.
- Runtime: Electron 44.8.0 / electron-builder 26.15.3 (pinned). After `npm ci`, run `node node_modules/electron/install.js`.
- **Claude desktop sessions run sandboxed.** An Oct 16 write left a stale shadow copy at `%LOCALAPPDATA%\Packages\Claude_pzs8sxrjxfjjc\LocalCache\Roaming\MacroTrack`, so from inside Claude `%APPDATA%\MacroTrack` shows old data. Never launch the installed app from a Claude session and never trust that read; verify data with the Drive mirror `G:\My Drive\Projects\MacroTrack`.
- Backups from this build: `..\macrotrack-backups\2026-10-29-pre-food-db\` (source, the 2.6.0 app, Drive data + SHA-256). Rollback installer for 2.6.0: `..\chrono\dist\MacroTrack Setup 2.6.0.exe`.
- Expenditure now learns only from days marked complete (Food Log → "Mark complete").

_Earlier notes (2026-10-16, version 2.6.0) follow._

MacroTrack is a desktop nutrition tracker built with Electron and modeled on MacroFactor. It covers food logging, macros and nutrients, trend weight, adaptive expenditure, and coached or manual strategy, and it syncs across computers through a cloud-drive folder. It runs on Windows and belongs to Austin. Its look is the house style that the sister app **Chrono** now copies (see `projects\chrono-app\HANDOFF.md`).

## Start here (for the next session)
This project folder (`C:\Users\Win 11\Downloads\projects\macrotrack\`) is MacroTrack's home from now on.
- Every app file here was checked byte for byte against the installed 2.6.0 `app.asar` and matches. `package.json` is the only exception, because electron-builder strips build settings when it packages the app; both say version 2.6.0.
- The barcode library (`renderer\vendor\zxing.min.js` and its license) was restored from the installed build on 2026-10-16.

1. Run `npm install`. There is no `node_modules` yet, and it downloads Electron and electron-builder.
2. **Don't run `npm start` yet.** It uses the live data folder (see **Open items** #1). Add the test-profile switch first.
3. Read **Owner preferences** and **Open items**.

## Where things are
| What | Path |
| --- | --- |
| Source (2.6.0) | this folder |
| Earlier copy of the source | root of `...\projects\chrono\` (mixed in with Chrono's history; no longer the working copy) |
| Unfinished 2.6.1 work | `...\projects\MacroTrack-Revised-2.6.1\source\`: the same 2.6.0 files plus two new modules, `storage.js` (atomic, validated persistence) and `state-validation.js`. Nothing loads them yet. They were started 2026-10-16 around 12:40 PM and are not in this folder; review them before porting. |
| Old installers | `...\projects\chrono\dist\` (`MacroTrack Setup 1.0.0`â€“`2.6.0.exe`, about 80 MB each, plus `win-unpacked\`) |
| Installed app | `%LOCALAPPDATA%\Programs\macrotrack\` (per-user NSIS, `MacroTrack.exe`, `resources\app.asar` dated 2026-10-15 1:57 PM) |
| Live data | `%APPDATA%\MacroTrack\macrotrack-data.json` |
| Sync config | `%APPDATA%\MacroTrack\macrotrack-config.json` (`deviceId`, `syncDir: "G:\My Drive"`, last-sync markers) |
| Local backups | `%APPDATA%\MacroTrack\backups\` (daily `macrotrack-YYYY-MM-DD.json` plus `â€¦-before-sync`, keeps 30) |
| Cloud copy | `G:\My Drive\MacroTrack\macrotrack-data.json` and `Backups\` (Google Drive for desktop) |
| Food cache | `%APPDATA%\MacroTrack\cnf-foods.json` (Canadian Nutrient File list) |

## Architecture
Electron (`devDependencies`: electron ^33.2.1, electron-builder ^24.13.3). There's no bundler; the renderer uses plain scripts.

- **`main.js`** (about 30 KB) is the main process:
  - A frameless 1400Ã—900 window with renderer-drawn traffic lights. The background is `#1e1e1e` or `#f5f5f7` depending on theme.
  - JSON persistence with atomic writes, plus daily backups.
  - **Folder sync:** every save is mirrored to `<syncDir>\MacroTrack\` and stamped with `savedAt`, `savedBy` (deviceId) and `savedByName` (hostname). `fs.watchFile` polls the cloud file every 4 s and tells the renderer (`sync:remote`). On load, the newer side wins unless both changed since `lastSyncedVersion`, in which case it raises a conflict for the person to choose. The local copy is backed up before a cloud copy replaces it. `sync:detect` finds `X:\My Drive`, `~/Google Drive`, OneDrive and Dropbox.
  - **Food data proxies:** Open Food Facts (barcode and search), USDA FoodData Central (search, food, barcode, generic), and the Canadian Nutrient File (`food-nutrition.canada.ca`).
  - It contains an owner-supplied **default USDA API key** (`DEFAULT_USDA_KEY`). A key saved in Settings takes precedence. Keep the repo private, or move the key out before publishing.
- **`preload.js`** exposes `window.api` (data, sync, food lookups, theme, window controls, profile photo).
- **`renderer/`:**
  - `app.js`: about 259 KB of routes, views and state.
  - `foods.js`: 231 built-in foods and fuzzy search.
  - `charts.js`: SVG charts.
  - `styles.css`: the design system.
  - `fonts/Inter.woff2`, and `vendor/zxing.min.js` (camera barcode scanning).
- **Views (`NAV`):** Summary (`dashboard`), Food Log, Nutrients Â· Insights: Weight, Expenditure, Strategy Â· Library: Foods, Settings.
- **Data keys:** `version, onboarded, profile, settings, goals, log, weights, customFoods, foodStats, favorites, nutrientTargets, enrich, backfilled, meals, measures, remindLog, savedAt, savedBy, savedByName`.

## Design system (the house style)
`renderer/styles.css` uses a macOS-like design language.

- **Font:** `'SF Pro Text', 'Inter', 'Segoe UI Variable Text', 'Segoe UI', system-ui`. Base size 13 px, letter-spacing âˆ’0.003em.
- **Dark:** accent `#0a84ff`, window `#1e1e1e`, sidebar `#282828`, box `#2a2a2c` / `#323234`, raised `#3a3a3c`, separator `rgba(255,255,255,.1)`, text `rgba(255,255,255,.9)`, muted `rgba(235,235,245,.6)`.
- **Light:** accent `#007aff`, window `#f5f5f7`, sidebar `#e8e8ea`, box `#fff`, text `#1d1d1f`.
- **Macro colors:** calories `#5e5ce6`, protein `#ff375f`, fat `#ff9f0a`, carbs `#30d158`. Light-theme variants are listed in the CSS.
- **Metrics:** sidebar 228 px, toolbar 52 px, box corners 10 px, control corners 6 px. Nav rows are 28 px with 16 px accent-colored icons; section labels are 11/600 muted. Page titles are 26/700 at âˆ’0.022em, card titles 13/600, metric values 28/600.
- **Icon:** `assets/icon.png` / `icon.ico` / `build/icon.png`. It's a `#17181e` rounded tile with a three-part ring: green `#3ecf8e`, pink `#ff5d73` and amber `#ffb547`.

## Build, run and install
- Run from source: `npm install`, then `npm start`, or double-click `Start MacroTrack.cmd`.
- Installer: `npm run dist` (electron-builder, NSIS one-click per-user, appId `com.macrotrack.desktop`) writes `dist\MacroTrack Setup <version>.exe`. **Bump `version` in `package.json` first.** `rcedit` is in `%LOCALAPPDATA%\electron-builder\Cache\winCodeSign\`.
- **Ask the owner before installing.** Close MacroTrack normally first, and back up `%APPDATA%\MacroTrack` (data, config and backups). Uninstall keeps app data (`deleteAppDataOnUninstall: false`).

## Owner preferences
- Austin likes this app's look and uses it as the template for his other apps (Chrono was restyled to match on 2026-10-15).
- Always back up before installing, and confirm before replacing the installed app or touching live data.
- Real personal data lives in `%APPDATA%\MacroTrack` and `G:\My Drive\MacroTrack`. Never test against them. Use a separate `userData` (for example `app.setPath('userData', â€¦)` behind an environment variable) for tests.

## Open items
1. **There's no test-profile switch.** `npm start` uses the product name "MacroTrack", so it reads and writes the real `%APPDATA%\MacroTrack`, and with sync on, `G:\My Drive\MacroTrack` too. Before running from source, add an environment override such as `if (process.env.MACROTRACK_USER_DATA) app.setPath('userData', â€¦)` at the top of `main.js`, and use it.
2. **Unfinished 2.6.1 work** is in `projects\MacroTrack-Revised-2.6.1\source\` (`storage.js`, `state-validation.js`; see **Where things are**). Decide whether to port it here. Don't run two copies in parallel.
3. **Old installers:** `projects\chrono\dist\` holds about 560 MB of setup files for 1.0.0â€“2.6.0. A new `npm run dist` writes to `dist\` in this folder. Archive or delete the old ones only with the owner's OK.
4. There's no automated test suite. Add tests before refactoring `app.js` or the sync logic. Chrono's `node --test` setup with a fake cloud is a good model.
5. The folder sync uses `fs.watchFile` and last-writer timestamps. Conflicts are detected but not merged, and the person chooses which copy wins.
