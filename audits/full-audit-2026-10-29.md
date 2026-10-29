# MacroTrack: full audit, 2026-10-29

Audited build: **2.6.0**, installed at `%LOCALAPPDATA%\Programs\macrotrack`. It matches this folder byte for byte (only the icon differs).
How: read `main.js`, `preload.js`, `renderer/app.js` (4,076 lines), `foods.js`, and `index.html`. Ran the installed build from a scratch copy against a **copy** of your data, with sync off. Searched 10 foods, looked up 4 barcodes, and took screenshots (saved in `audits/screenshots-2026-10-29/`). Your real data was read only and never changed. No code was changed.

---

## 0. Read this first

**A. The fixes you installed on Oct 16 are no longer running.**
On 2026-10-16 at 13:02, the audited 2.6.1 build (source later marked 2.6.2) was installed over 2.6.0. The record is in `MacroTrack-Revised-2.6.1/upgrade/audit/installation-result.json`. On 2026-10-18 at 11:43, the 2.6.0 installer was run again: `MacroTrack.exe` and `app.asar` are dated Oct 18, and later icon rebuilds on Oct 20 and Oct 22 were built from this 2.6.0 folder. As a result, everything in `upgrade/source/IMPLEMENTATION_PLAN.md` is gone from the app you use, including its 45 tests. That plan covered:
- estimated-calorie markers and energy-vs-macro checks
- keeping volume and mass separate
- barcode check-digit validation and matching
- a pure `nutrition-core.js` module
- the complete-day marker

The only trace left is the `completeDays: {}` key in your data, which 2.6.0 carries along without using it.
→ The best first step for the food database is to **port that work into this folder**, not rewrite it.

**B. Claude desktop sessions see an out-of-date copy of your data folder.**
The Claude app runs sandboxed. On Oct 16 an earlier session wrote to `%APPDATA%\MacroTrack`, and Windows redirected that write into `…\Packages\Claude_pzs8sxrjxfjjc\LocalCache\Roaming\MacroTrack\`. From inside Claude, that copy now hides the real files. It shows `macrotrack-data.json` from Oct 16 with 2 logged days, and `syncDir: "G:\My Drive"`. Your real data is fine. Its current mirror is `G:\My Drive\Projects\MacroTrack\macrotrack-data.json` (Oct 27, 6 logged days, 5 custom foods).
→ When we build, back up and verify **outside** the sandbox: use the Drive copy plus a PowerShell check that you run, or move this work to a terminal session. Never trust a `%APPDATA%` read from inside Claude.

---

## 1. Fix next (most serious first)

### Food database (what's been going wrong)

**1. Customizing a scanned food drops its barcode, so the bad version keeps coming back**: `renderer/app.js:2604`
The Barcode field is filled from `existing.barcode` or the `barcode` argument. When you customize (`base`), neither is set, so `base.barcode` is lost.
Your data shows the result: the corrected *OPTIFIBER* (100 g carbs, 75 g fibre) and *Hellmann's* customs both have `barcode: ""`. Scanning `0096619177707` again returns the Open Food Facts entry with **0 g carbs**. I confirmed this in the test run, with both the 12- and 13-digit code.
Fix: default the field to `base.barcode` when customizing.

**2. Customizing doesn't replace the original anywhere**: `app.js:2681-2689`, `app.js:649-653`
The original stays in Favourites, History, "Your foods" search results and the local barcode match (`app.js:733` returns the first barcode hit, which is the original's history snapshot).
Your Favourites currently star the **broken** OPTIFIBER, not your fix (screenshot `foods-favourites-broken-optifiber.png`). History lists both (`foods-history-duplicates.png`).
Fix: save `supersedes: base.id` on the custom food. Move the favourite over, hide the superseded id in `myFoods()`, `recentFoods()` and search, and prefer the custom food in barcode lookup.

**3. Missing macros are stored as real zeros**: `main.js:355`, `main.js:333-336`, `app.js:211`
`offNutrients` always writes `p`, `c` and `f` through `num()`, which turns *missing* into `0`. `mapNutrients` (`main.js:476`) does the same for USDA and CNF.
Your log shows the result:
- *Antonio Amato Spaghetti*: protein 0 (real pasta has about 13 g per 100 g)
- *OPTIFIBER*: 375 kcal, but 0 carbs and 0 fibre
- *Concord Grape Jelly*: protein 0, which is fine, but nothing can tell it apart from "unknown"

The file comment at `main.js:445` promises "unknown stays distinguishable from 0", but macros break that promise.
Fix: keep macros `null` when not reported, mark the food `incomplete`, and show "—" instead of 0.

**4. No sanity check on food data**: `main.js:398` (the only validation), `app.js:2141`
Nothing compares calories with 4·P + 4·C + 9·F (+7·alcohol).
- OPTIFIBER: 375 kcal against 0 kcal from its macros. That's 100% off, and it was accepted silently.
- Spaghetti: 341 kcal against 344, so the check passes, but protein 0 for a grain should be flagged as implausible.

Fix: run an Atwater check and a few category checks (for example, grain or meat with p = 0, or a sum of macros above 100 g per 100 g). Show a "Check label" chip in results and the detail panel, and offer "Fix with label values" (customize, with the barcode kept per #1).

**5. Barcode lookup stops at the first source, even when its data is incomplete**: `app.js:737-738`
USDA is tried only when Open Food Facts returns nothing. Many US products have complete label data in USDA Branded while the OFF entry is incomplete.
Fix: query both at once and merge field by field, preferring the complete one. Show the source of each field.

**6. US region searches the whole world**: `main.js:429-433`
Only `region === 'ca'` filters by country. Searching "spaghetti" as a US user returned Carrefour, Auchan, Rewe, "Nudeln Spaghetti Bio", "Pâtes Spaghetti 2", and so on: 25 of the 30 OFF hits were European.
Fix: for `us`, run the same two-pass search with `countries_tags:"en:united-states"` first, and drop `langs=fr` for non-Canadian users.

**7. Online results aren't ranked or de-duplicated**: `app.js:2189-2199`
USDA and OFF hits show in API order. Branded is simply `[...off, ...usdaBranded]`, so the same product (same UPC) can appear twice.
Fix: run online hits through `rankFoods` with the same scorer, and de-duplicate by normalized GTIN (pad to 14 digits) and by name + brand.

**8. Local search fails on everyday phrasing**: `app.js:609-625`, `app.js:581`, `app.js:617`
- Every query word must match, and there are no stop words, so "cup of coffee" and "pb & j" return **nothing** locally (screenshot `search-cup-of-coffee-no-results.png`).
- Plurals only strip a trailing "s": "potatoes" becomes "potatoe".
- The typo matcher then ranks **Tomato above Potato chips** for "potatoes" (edit distance 2).

Fix: drop stop words (of, with, and, the, a, cup, slice, …), add proper stemming (ies→y, oes→o, es), skip fuzzy matches on the first letter, and treat "pb" as peanut butter (alias).

**9. History rewrites old log entries' nutrients without telling you**: `app.js:384-391`
On launch, `runBackfill` deletes every micronutrient on matching logged entries and replaces it with whatever the source says *today*. Open Food Facts entries are community-edited, so past days can change silently.
Fix: only fill keys that are missing, never delete, and record `backfilledAt`.

**10. Volume treated as weight in custom foods**: `app.js:2606`
The Serving size field says "g / ml" and stores ml as grams. Your *Psyllium Fiber* custom has a serving labelled `ml` with `g: 5.8`. The label and the number disagree, so logging "40 g" was the only safe path. (2.6.2 fixed this for source data.)
Fix: offer a unit picker (g, ml) and store a density only when the label gives both.

### Data safety

**11. Save failures are swallowed**: `app.js:126`
`catch { /* local write failed */ }` gives no toast and leaves the sync indicator saying OK. A full disk, a locked file or a permission error means you keep logging into memory, and it's lost on close.
Fix: show a persistent "Couldn't save" banner, retry with backoff, and keep a `localStorage` safety copy.

**12. "Erase all data" also erases the cloud copy, but says "from this computer"**: `app.js:3931`
`S = DEFAULT_STATE(); save()` is mirrored to the Drive folder.
Fix: back up first (`sync.backupNow`), make the wording honest, or turn sync off before erasing.

**13. Import replaces everything with no confirmation and no backup**: `app.js:3922-3928`
Restore backs up first (`app.js:3826`); Import doesn't. Choosing an old export quietly replaces current data, which then syncs.
Fix: back up first and show the same two-version comparison card used for sync conflicts.

**14. A corrupt data file opens onboarding, which overwrites it**: `main.js:95`, `main.js:147`, `app.js:4054`
`readJSON` returns `null` on any parse error, so you see a fresh app. Finishing onboarding saves an empty profile over the corrupt file, and that also becomes today's backup.
Fix: in `data:load`, tell "missing" apart from "unreadable". If unreadable, copy the file aside and offer Restore instead of onboarding.

**15. The daily backup is taken *after* your first change, using the UTC date**: `main.js:107`, `main.js:163`
The first save of the day writes that day's backup, so the backup already contains the change. `toISOString()` also means evening saves (Eastern Time) land in tomorrow's file.
Fix: back up the file as it was before writing, and use the local date.

**16. Closing within 250 ms of an edit can lose it**: `app.js:130`
`beforeunload` fires an async `api.save` that the app may not finish before quitting.
Fix: do a final synchronous save on close: `ipcRenderer.sendSync`, or a main-process `before-quit` handshake like Chrono's.

**17. No test-profile switch and no tests**: `main.js:5`
`npm start` uses the live profile and the Drive folder. (2.6.2 added both; port them along with the rest.)

**18. Hard-coded USDA API key in source**: `main.js:8`
It's your key and the repo is private, so the risk is low. It ships in every build.
Fix: move it to the config file.

---

## 2. Polish

- **Settings says Open Food Facts is "Online" even when it isn't** (`app.js:3887`, static text). The test run was offline and it still showed ✓ Online. Ping it or drop the badge.
- **Raw errors in search**: "USDA: TypeError: fetch failed" (`app.js:2225`). Say "You're offline. Showing your foods and built-ins."
- **ALL-CAPS product names** from Open Food Facts ("HICKORY SMOKED UNCURED TURKEY BAC…", "REAL MAYONNAISE"). USDA Branded names are title-cased (`main.js:528`) but OFF names aren't (`main.js:373`).
- **Serving labels**: "serving (1 Tbsp (13 g))" (`main.js:385`), "1 × 1 Tbsp (13 g)", "0.50 × serving (0.25 tsp)" (`app.js:688`). Show "1 Tbsp · 13 g", and "½ serving" instead of "0.50 ×".
- **The default amount reuses the last odd quantity** (`app.js:674-678`): beans default to "15.50 oz" and canola oil to "1 g". Reuse the last *serving*, but snap the amount to 1 unless the last amount is used repeatedly.
- **USDA generic foods only offer g/oz** because search results carry no portions (`main.js:498-513`). Fetch portions when a USDA food is selected, the way OFF already does (`app.js:2334`).
- **Foods with 0 kcal from macros show an empty grey ring** (Cooking spray, Goya seasoning, broken OPTIFIBER). Use a neutral dot.
- **The Foods filter re-renders the whole page on every keystroke** (`app.js:3373`) and then restores focus by hand. Re-render only the table.
- **"Remove from history" has no undo** (`app.js` `forget` action), and it also silently drops the food from Favourites, because `findFoodById` falls back to `foodStats`.
- **Editing an entry counts as another use** (`bumpStats` at `app.js:2516`), which skews "Logged 3×" and ranking.
- **Built-in foods**: two maple syrups (`foods.js:233`, `foods.js:301`). Ids come from names (`foods.js:315`), so renaming a built-in orphans its history. There's no salt, spices, water or plain tea. The README says 231 foods; the app has 269.
- **Summary "Today" card**: when empty, the ring floats in a tall box with about 150 px of dead space above it (`dashboard.png`). Collapse it to a compact empty state.
- **"kcal left" appears three times at once**: sidebar glance, Log header ring, Summary. Pick two at most.
- **Today in the week strip is red** (`food-log.png`). In this app red means protein or "over limit"; use the accent colour.
- **Nutrients with no target** (Sugars, Cholesterol) show an empty bar and no "No data yet" line, unlike the rows around them (`nutrients.png`).
- **The sidebar footer has carousel-style dots under the profile** with no label or obvious purpose.
- **The brand gets cut to "KIRK…"** in result rows (`max-width:140px` at `app.js:2154`) while the serving text runs long. Truncate the serving instead.
- **The enrichment match is loose**: a raw "Egg, whole" took its micronutrients from "Egg, whole, cooked, poached". It's shown in tiny text only.

---

## 3. Feature ideas

| # | Idea | Why | Beta? |
|---|---|---|---|
| 1 | **Offline USDA reference pack**: bundle Foundation + SR Legacy (about 8k foods, full micros and portions, 2–3 MB) instead of 269 hand-typed rows | Fixes the most search misses, works offline, removes the guesswork of enrichment | |
| 2 | **"Fix this food" flow**: one click from a flagged food to the label editor, keeping the barcode and replacing the original everywhere | Directly fixes the OPTIFIBER and mayo situation | |
| 3 | **Data-quality chips** ("Incomplete", "Check label", "Estimated") in results and the log | Shows where your numbers are shaky | |
| 4 | **Label photo → values**: take a picture of a nutrition label and fill the custom-food form (a Claude call, or local OCR) | The fastest way to fix bad OFF entries | Beta |
| 5 | **Complete-day toggle** (already built in 2.6.2) so half-logged days don't skew Expenditure | Your log has gaps (Oct 18–22); adaptive expenditure needs this | |
| 6 | **Recipes from a pasted URL or ingredient text** | You cook (rice, beans, sauce); building recipes by hand is slow | Beta |
| 7 | **"Usual breakfast" suggestions**: offer the foods you log at this time of day, in one tap | Your mornings repeat (bread, PB, jelly, fibre, coffee) | |
| 8 | **Fibre-supplement / water quick buttons** on the Log page | You log fibre supplements most days | |
| 9 | **Per-meal targets** (protein per meal) | The Highlights card already says "anchor each meal around protein" but nothing tracks it | Beta |
| 10 | **Weekly food-quality report**: share of calories from complete data, top sodium sources | Builds on the existing coverage math (`nutrientStats`) | |
| 11 | **Chrono tile**: today's kcal and protein left in Chrono's sidebar | The first step toward the sidebar goal (see §5) | Beta |
| 12 | **Grocery barcode history**: everything you've scanned, with "scanned 3×, never logged" cleanup | Your history fills up with one-off products | |
| 13 | **Restaurant quick-add presets** (Chipotle, Tim Hortons builders) | Quick add is free-form only | Beta |

---

## 4. Design ideas (Things 3 style, dark mode)

- **One card system.** There are currently at least three card looks: Summary cards, the Settings grouped list, and the search modal's panes. Standardize on Things 3's single grouped surface (one radius of 10, one hairline separator, 16 px inner padding) and use it for Log, Nutrients and Settings.
- **Fewer coloured numbers.** Macro colours are used for labels, values, bars, rings and dots at once. Things 3 uses colour as an accent. Keep colour on the bar or ring only, and make the number white.
- **Buttons.** Three primaries can sit side by side (Copy previous day as a link, Quick add as grey, Add food as blue). Use one filled button per view and make the rest plain text buttons.
- **Food rows.** Swap the macro donut avatar for a Things-style checkbox-sized coloured dot (protein-dominant, carb-dominant, fat-dominant). It reads at 16 px and fixes the empty grey ring.
- **Summary layout.** The big rings with "0 / 2,130" four times look dated. Use a Things "Today" style: one headline ("1,480 left · 62 g protein to go") and compact bars.
- **Motion.** Count-up animations run on every render (`animateCounts`). Limit them to real changes (after logging), plus a 150 ms list insert, like Things adding a to-do.
- **Accent.** MacroTrack uses system blue; Chrono settled on **graphite**. Matching it now makes the Chrono move seamless.
- **Icon.** The three-arc ring on near-black is good. Add a graphite variant to sit with Chrono's icon.

---

## 5. Getting ready for Chrono's sidebar

Chrono is Tauri 2 with plain-JavaScript panels (`things-panel.js`, `calendar-panel.js`) and sidebar tiles. MacroTrack would fit as a **tile plus a side panel**, not a full page. Today it's blocked by:

1. **One 259 KB global script.** `app.js` owns `#main`, `#nav` and globals (`S`, `FS`, `go`, `$`). Split out a DOM-free `nutrition-core.js` (math, targets, trend weight, TDEE, search scoring). 2.6.2 started this, so port it. Views should mount into an element they're given.
2. **Food lookups live in Electron IPC** (`main.js:317-631`). Move the normalizers into the shared core and let each host supply `fetchJSON`: Electron IPC here, a Tauri command or HTTP plugin in Chrono.
3. **Two sync systems.** MacroTrack mirrors a Drive folder; Chrono uses Drive `appdata` OAuth. Pick one owner. Phase 1: Chrono **reads** `macrotrack-data.json` for the tile and never writes. Phase 2: logging from Chrono goes through MacroTrack's save path, or a shared repository with Chrono's verified atomic writes.
4. **CSS collisions.** `styles.css` uses global names (`.card`, `.btn`, `.row`, `.chip`) that Chrono also uses. Prefix them (`.mt-`), or render the panel in a shadow root, and map colours to Chrono's `tokens.css`.
5. **Shortcut clash.** Both apps use Ctrl+K. In Chrono, use something like Ctrl+Alt+F for "log food".

Suggested order: port 2.6.2 → fix food items 1–10 → extract the core → read-only Chrono tile (Beta) → panel with logging.
