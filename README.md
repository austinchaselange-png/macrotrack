# MacroTrack

A desktop nutrition tracker modeled after MacroFactor (Electron, Windows/macOS/Linux).

## Run

Double-click **Start MacroTrack.cmd**, or:

```
npm install
npm start
```

## Features

- **Food search**: one search box covering 231 built-in common foods (instant, offline, typo-tolerant), your custom foods and history, USDA FoodData Central, and Open Food Facts. Foods you log often rank higher.
- **Barcodes**: type a UPC/EAN in the Barcode tab (`Ctrl+B`) or paste the digits into search. It checks your foods, then Open Food Facts, then USDA. If nothing is found, you can create a custom food with that barcode.
- **Quick add**: log calories and macros directly.
- **Timeline food log**: date navigation, copy the previous day, re-log an entry, edit/delete with undo, and a nutrient breakdown.
- **Trend weight**: an EMA that smooths daily weigh-in noise.
- **Adaptive expenditure**: an estimate that starts from Mifflin-St Jeor and adjusts based on your logged intake and trend weight change. Unlogged days are ignored.
- **Strategy**: coached (lose/maintain/gain at a % of body weight per week, protein level, diet type) with weekly check-ins, or manual targets.
- Dark/light themes, lb/kg, and JSON export/import.

## Keyboard

| Key | Action |
| --- | --- |
| `Ctrl+K` | Open food search |
| `Ctrl+B` | Barcode entry |
| `↑ / ↓` | Move through results |
| `Enter` | Jump to amount, then log |
| `Ctrl+Enter` | Log the selected food instantly |
| `Esc` | Close |

## USDA API key

Without a key the app uses `DEMO_KEY`, which allows about 30 requests per hour. A free key from https://fdc.nal.usda.gov/api-key-signup.html raises that to 1,000 per hour. Paste it in **Settings**.

Data is stored in `%APPDATA%\MacroTrack\macrotrack-data.json`.
