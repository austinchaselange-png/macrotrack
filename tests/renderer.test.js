'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const source = fs.readFileSync(path.join(__dirname, '../renderer/app.js'), 'utf8').split('/* ---------------- boot ---------------- */')[0];
function renderer(overrides = {}) {
  const events = {}, timers = new Map(); let timerId = 0;
  const node = { addEventListener() {}, classList: { add() {}, remove() {}, toggle() {} }, style: {}, querySelectorAll: () => [], querySelector: () => node, scrollTop: 0 };
  const context = vm.createContext({
    console, COMMON_FOODS: [], Charts: { tip() {} },
    MacroNutrition: require('../nutrition-core'),
    document: { querySelector: () => node, querySelectorAll: () => [], addEventListener() {}, documentElement: { dataset: {} }, body: node },
    window: { addEventListener: (name, fn) => { events[name] = fn; }, matchMedia: () => ({ matches: false, addEventListener() {} }) },
    setTimeout: (fn) => { timers.set(++timerId, fn); return timerId; }, clearTimeout: (id) => timers.delete(id), setInterval() {},
    api: { save: async () => ({ localSaved: true, savedAt: 10, enabled: false }), saveSync: () => ({ ok: true }), ...overrides },
  });
  vm.runInContext(source, context);
  vm.runInContext("toast = (message) => { globalThis.lastToast = message; }; setSyncIndicator = () => {};", context);
  return { run: (s) => vm.runInContext(s, context), events, context, timers };
}
const deferred = () => { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; };
test('partial legacy reminder settings hydrate nested defaults', () => {
  const r = renderer();
  const result = r.run("hydrate({ settings: { reminders: { weigh: { on: true } } } }).settings.reminders");
  assert.equal(result.weigh.on, true); assert.equal(result.weigh.time, '08:00'); assert.equal(result.log.time, '20:00');
});
test('future weigh-ins do not influence current weight or trend', () => {
  const r = renderer();
  r.run("S.weights = { [addDays(today(), -1)]: 75, [addDays(today(), 20)]: 100 }; dataVer++;");
  assert.equal(r.run('latestWeight()'), 75); assert.equal(r.run('firstWeight()'), 75);
  assert.equal(r.run('analytics().trendNow'), 75);
});
test('CSV quotes CR, comma and quotes, and neutralizes formula-like text', () => {
  const r = renderer();
  assert.equal(r.run('csvCell("=HYPERLINK(1)")'), "'=HYPERLINK(1)");
  assert.equal(r.run('csvCell(-2)'), '-2');
  assert.equal(r.run('csvCell("a\\rb")'), '"a\rb"');
  assert.equal(r.run('csvCell(\'a,"b"\')'), '"a,""b"""');
});
test('failed local save remains dirty and reports the failure', async () => {
  const r = renderer({ save: async () => { throw new Error('Disk full'); } });
  await r.run('save(); flushSave()');
  assert.equal(r.run('localDirty'), true);
  assert.match(r.context.lastToast, /Disk full/);
});
test('save queue serializes changes made while a write is in flight', async () => {
  const first = deferred(); let calls = 0;
  const r = renderer({ save: () => ++calls === 1 ? first.promise : Promise.resolve({ savedAt: 12 }) });
  const writing = r.run('save(); flushSave()');
  r.run('S.profile.name = "latest"; save();');
  await r.run('flushSave()'); assert.equal(calls, 1);
  first.resolve({ savedAt: 11 }); await writing;
  assert.equal(r.run('localDirty'), true);
  await r.run('flushSave()'); assert.equal(calls, 2); assert.equal(r.run('localDirty'), false);
});
test('closing immediately commits the latest snapshot synchronously', () => {
  let saved;
  const r = renderer({ saveSync: (data) => { saved = data.profile.name; return { ok: true }; } });
  r.run('S.profile.name = "last edit"; save();');
  r.events.beforeunload({ preventDefault: () => assert.fail('successful close must proceed') });
  assert.equal(saved, 'last edit'); assert.equal(r.run('localDirty'), false);
});
test('failed final save prevents closing and keeps unsaved changes', () => {
  let prevented = false;
  const r = renderer({ saveSync: () => ({ ok: false, error: 'Disk full' }) });
  r.run('save()'); const event = { preventDefault: () => { prevented = true; } };
  r.events.beforeunload(event);
  assert(prevented); assert.equal(event.returnValue, false); assert.equal(r.run('localDirty'), true);
});
test('import during an in-flight save schedules the replacement with a recovery backup', async () => {
  const first = deferred(); const calls = [];
  const r = renderer({ save: (data, options) => { calls.push({ name: data.profile.name, options }); return calls.length === 1 ? first.promise : Promise.resolve({ savedAt: 20 }); } });
  r.run('render = () => {}; applyTheme = () => {};');
  const old = r.run('save(); flushSave()');
  r.run('replaceState({ log: {}, weights: {}, profile: { name: "imported" } }, { recover: true }); save();');
  await r.run('flushSave()'); first.resolve({ savedAt: 10 }); await old;
  assert.equal(r.run('localDirty'), true); assert(r.timers.size > 0);
  await r.run('flushSave()');
  assert.equal(calls[1].name, 'imported'); assert.equal(calls[1].options.replace, true);
});
test('load failure blocks routine saves until explicit recovery', async () => {
  let calls = 0; const r = renderer({ save: async () => { calls++; return { savedAt: 20 }; } });
  r.run('dataLoadFailed = true; save();'); await r.run('flushSave()'); assert.equal(calls, 0);
  r.run('needsRecoveryBackup = true;'); await r.run('flushSave()'); assert.equal(calls, 1);
});
test('replacement checkpoint waits for an active write and preserves the latest local edit', async () => {
  const first = deferred(); let calls = 0;
  const r = renderer({ save: () => ++calls === 1 ? first.promise : Promise.resolve({ savedAt: 21 }) });
  const initial = r.run('save(); flushSave()');
  r.run('S.profile.name = "unsaved edit"; save();');
  let done = false;
  const checkpoint = r.run('checkpointBeforeReplace()').then(() => { done = true; });
  assert.equal(done, false);
  first.resolve({ savedAt: 20 }); await initial; await checkpoint;
  assert.equal(calls, 2); assert.equal(r.run('localDirty'), false);
});
test('older barcode response cannot replace a newer lookup', async () => {
  const a = deferred(), b = deferred(); const r = renderer();
  r.context.lookups = { a: a.promise, b: b.promise };
  r.run('fsRenderBarcodeStatus = () => {}; fsSelect = () => {}; lookupBarcode = (code) => code === "11111111" ? lookups.a : lookups.b; FS = { bc: { code: "11111111" } };');
  const old = r.run('fsDoBarcode()'); r.run('FS.bc.code = "22222222";'); const current = r.run('fsDoBarcode()');
  b.resolve({ food: { id: 'new' } }); await current;
  a.resolve({ food: { id: 'old' } }); await old;
  assert.equal(r.run('FS.bc.food.id'), 'new');
});
test('barcode result from a closed modal cannot enter a newly opened modal', async () => {
  const lookup = deferred(), r = renderer(); r.context.lookup = lookup.promise;
  r.run('fsRenderBarcodeStatus = () => {}; fsSelect = () => {}; lookupBarcode = () => lookup; FS = { bc: { code: "11111111" } };');
  const old = r.run('fsDoBarcode()'); r.run('FS = { bc: { code: "11111111", food: null } };');
  lookup.resolve({ food: { id: 'stale' } }); await old;
  assert.equal(r.run('FS.bc.food'), null);
});
test('online search rejects results belonging to an older modal', async () => {
  const query = deferred(), r = renderer(); r.context.query = query.promise;
  r.run('fsBuildResults = () => {}; searchOnline = () => query; FS = { q: "apple", m: { querySelector: () => null } };');
  const old = r.run('fsRunOnline()'); r.run('FS = { q: "apple", m: { querySelector: () => null }, online: null };');
  query.resolve({ usda: [], off: [] }); await old;
  assert.equal(r.run('FS.online'), null);
});
test('partially failed online search is retried rather than cached', async () => {
  let usdaCalls = 0;
  const r = renderer({ usdaSearch: async () => { if (++usdaCalls === 1) throw new Error('Offline'); return []; }, offSearch: async () => [] });
  assert((await r.run('searchOnline("apple")')).usdaErr);
  assert.equal((await r.run('searchOnline("apple")')).usdaErr, null);
  await r.run('searchOnline("apple")'); assert.equal(usdaCalls, 2);
});
test('remote updates ask for a choice while unsaved or failed edits exist', async () => {
  let pulled = 0; const r = renderer({ sync: { pull: async () => { pulled++; } } });
  r.run('openConflictSheet = () => { globalThis.conflictShown = true; }; localDirty = true;');
  await r.run('handleRemoteChange({ device: "other" })');
  assert.equal(pulled, 0); assert.equal(r.context.conflictShown, true);
});
test('recipe nutrients and calendar arithmetic retain their existing behavior', () => {
  const r = renderer();
  const food = r.run('buildRecipeFood("recipe", 2, [{ grams: 200, food: { n: { kcal: 150, p: 10, c: 20, f: 3 } } }])');
  assert.equal(food.n.kcal, 150); assert.equal(food.servings[0].g, 100);
  assert.equal(r.run('daysBetween("2026-03-07", "2026-03-09")'), 2);
  assert.equal(r.run('addDays("2026-03-08", 1)'), '2026-03-09');
});
test('food edits reopen a completed day before adaptive intake can use it', () => {
  const r = renderer();
  r.run('const day = addDays(today(), -1); S.completeDays[day] = true; S.log[day] = [{ id: "one", quick: true, kcal: 500 }]; dataVer++;');
  assert.equal(r.run('analytics().intake.size'), 1);
  r.run('addEntry(day, { id: "two", quick: true, kcal: 100 });');
  assert.equal(r.run('isComplete(day)'), false);
  assert.equal(r.run('analytics().intake.size'), 0);
});
test('weekly nutrient report excludes incomplete and poorly covered days', () => {
  const r = renderer();
  r.run('const day = addDays(today(), -1); S.log[day] = [{ id: "a", quick: true, kcal: 900 }, { id: "b", quick: true, kcal: 100, sod: 0 }]; S.completeDays[day] = true;');
  assert(r.run('nutrientStats([day]).cov.sod') < 0.2);
  assert.match(r.run('weekReport([day], nutrientTargets())'), /Insufficient data/);
  r.run('delete S.completeDays[day];');
  assert.equal(r.run('weekReport([day], nutrientTargets())'), '');
});
test('historical fuzzy nutrient matches do not count as measured coverage', () => {
  const r = renderer();
  r.run('const day = addDays(today(), -1); S.log[day] = [{ id: "old", food: { id: "common:test", source: "common", name: "Test", n: { kcal: 100, p: 1, c: 1, f: 1, sod: 10 }, servings: [{ label: "g", g: 1 }] }, grams: 100 }]; S.enrich["common:test"] = { n: { sod: 10 }, match: "Other" };');
  assert.equal(r.run('nutrientStats([day]).cov.sod'), 0);
});
test('calorie schedule changes remain draft until Apply', () => {
  const r = renderer();
  r.run('Charts.line = () => {}; render = () => {}; renderStrategy(); pageActions.schedToggle();');
  assert.equal(r.run('S.goals.schedule'), undefined);
  assert.equal(r.run('draftGoals.schedule.enabled'), true);
  r.run('pageActions.reset();');
  assert.equal(r.run('draftGoals'), null);
  assert.equal(r.run('S.goals.schedule'), undefined);
});
