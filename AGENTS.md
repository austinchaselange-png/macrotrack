# AGENTS.md — MacroTrack audit rules

MacroTrack is an Electron desktop app (plain JavaScript) for tracking food and macros,
with barcode scanning (ZXing) and local storage.

## Mode
READ-ONLY AUDIT. Do not edit, create, rename or delete any file except the report below.
Do not run `npm install`, builds, or the app. Do not browse the web.

## Scope — read ONLY these files
- main.js            ← entry point (Electron main process)
- preload.js         ← bridge between main and renderer
- storage.js
- state-validation.js
- renderer/index.html
- renderer/app.js
- renderer/charts.js
- renderer/foods.js
- package.json       ← for Electron version, dependencies and build config only

## Never read
node_modules/, dist/, build/, .git/, tests/, package-lock.json,
renderer/vendor/ (minified third-party ZXing), renderer/fonts/, images.

## Stay on task
- No refactors, no style/naming/formatting comments, no "while I'm here" work.
- If something outside scope looks relevant, add ONE line under
  "Out of scope — flagged" in the report. Do not go read it.
- Only report issues you can point to by file:line. No generic best-practice filler.

## Output
Write the report to `audits/macrotrack.md`. Nothing else.
