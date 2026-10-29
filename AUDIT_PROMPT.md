Audit MacroTrack. READ-ONLY. Follow AGENTS.md exactly.

Read these files in this order and nothing else:
1. package.json            (Electron version + deps only)
2. main.js                 ← entry point; note every BrowserWindow option and IPC handler
3. preload.js              ← list everything exposed to the renderer
4. storage.js
5. state-validation.js
6. renderer/index.html     ← CSP, script tags
7. renderer/app.js
8. renderer/foods.js
9. renderer/charts.js

Context: single-user desktop app. Data is the user's personal food/macro log stored
locally on disk. The renderer handles user-typed text and scanned barcode data, which are
both untrusted input.

## Part 1 — Security & correctness
1. Electron hardening: contextIsolation, nodeIntegration, sandbox, webSecurity,
   navigation/new-window handling, shell.openExternal use, CSP in index.html.
2. preload/IPC: is the exposed API minimal? Does main.js validate every IPC argument
   (types, paths, sizes)? Any channel that lets the renderer read/write arbitrary files?
3. XSS: innerHTML / insertAdjacentHTML / template strings fed with food names, notes,
   barcode results or stored data.
4. Storage: atomic writes (temp file + rename), corruption handling, what happens on a
   partial write or crash, path handling, schema validation on load.
5. state-validation.js: can malformed or hostile saved state slip through or crash the app?
6. Number/date correctness: macro totals, rounding, timezone/day-boundary bugs.

## Part 2 — Resource efficiency (make it lighter)
- Startup cost: what loads/executes before the first window paints?
- Re-rendering: full DOM rebuilds where a targeted update would do; charts redrawn when
  data hasn't changed; listeners added repeatedly and never removed (leaks).
- Storage: rewriting the whole file on every keystroke/change; missing debounce.
- Barcode scanning: camera/decoder loop left running when not scanning; frame rate higher
  than needed; ZXing loaded eagerly when it could load on demand.
- Food search: linear scans or repeated sorting/filtering of large lists per keystroke.
- Memory: unbounded arrays/caches, retained history.
- Electron config: unneeded windows/processes, dev tooling left on in production,
  background throttling settings.

For every efficiency finding, say whether it changes behavior. Only suggest changes that
keep the app behaving the same.

## Report format (both parts)
| ID | Severity (sec) / Impact (perf) | File:line | Issue | Why it matters / scenario | Fix (describe only) | Confidence |

Limit: top 10 security, top 10 efficiency, ranked most important first.

End with:
- Invariants the app relies on
- Things you could not verify
- Out of scope — flagged (one line each)
