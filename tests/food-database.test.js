'use strict';
// Smoke tests for the food-database fixes of 2026-10-29. Fixtures mirror real products from the owner's log.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const N = require('../nutrition-core');

const OPTIFIBER = { id: 'off:0096619177707', source: 'off', name: 'OPTIFIBER Prebiotic Fiber Supplement', brand: 'KIRKLAND Signature', barcode: '0096619177707', n: { kcal: 375, p: 0, c: 0, f: 0, asug: 0 }, servings: [{ label: 'g', g: 1 }] };
const SPAGHETTI = { id: 'off:0810026810275', source: 'off', name: 'Spaghetti', brand: 'Antonio Amato', barcode: '0810026810275', n: { kcal: 341.18, p: 0, c: 83.04, f: 1.38 }, servings: [{ label: 'g', g: 1 }] };
const BREAD = { id: 'off:0068721002512', source: 'off', name: '100% Whole Wheat Bread', n: { kcal: 239.44, p: 9.86, c: 45.07, f: 2.82 }, servings: [{ label: 'g', g: 1 }] };
const COFFEE = { id: 'common:coffee-black', source: 'common', name: 'Coffee, black', aliases: 'coffee brewed americano', n: { kcal: 1, p: 0.1, c: 0, f: 0 }, servings: [{ label: 'g', g: 1 }] };

test('quality check flags calories with no macros (OPTIFIBER)', () => {
  const codes = N.qualityIssues(OPTIFIBER).map((x) => x.code);
  assert.ok(codes.includes('energy'));
  assert.ok(codes.includes('carbs'));
});
test('quality check flags zero protein in pasta, passes normal bread and coffee', () => {
  assert.deepEqual(N.qualityIssues(SPAGHETTI).map((x) => x.code), ['protein']);
  assert.deepEqual(N.qualityIssues(BREAD), []);
  assert.deepEqual(N.qualityIssues(COFFEE), []);
});
test('unreported macros are reported as missing, not as a real zero', () => {
  const f = { ...SPAGHETTI, missing: ['p'] };
  const codes = N.qualityIssues(f).map((x) => x.code);
  assert.ok(codes.includes('missing'));
  assert.ok(!codes.includes('protein'));
});
test('barcode records merge: the complete source wins and fills gaps', () => {
  const usda = { id: 'usda:1', source: 'usda', name: 'Optifiber', barcode: '096619177707', n: { kcal: 375, p: 0, c: 100, f: 0, fib: 75 }, servings: [{ label: 'serving (2 tsp)', g: 4 }, { label: 'g', g: 1 }] };
  const merged = N.mergeProducts(OPTIFIBER, usda);
  assert.equal(merged.source, 'usda');
  assert.equal(merged.n.c, 100);
  assert.equal(N.mergeProducts(null, usda), usda);
  const partial = { ...SPAGHETTI, missing: ['p'] };
  const other = { id: 'usda:2', source: 'usda', name: 'Spaghetti', n: { kcal: 350, p: 12.5, c: 72, f: 1.5 }, servings: [{ label: 'g', g: 1 }] };
  const m2 = N.mergeProducts(partial, other);
  assert.equal(m2.n.p > 0, true);
});
test('GTIN keys match UPC-A and EAN-13 forms of one product', () => {
  assert.equal(N.gtinKey('096619177707'), N.gtinKey('0096619177707'));
  assert.equal(N.validGtin('077890515577'), false); // the mistyped Wegmans code in the owner's data
});
test('ALL-CAPS names are tidied, mixed case left alone', () => {
  assert.equal(N.tidyName('HICKORY SMOKED UNCURED TURKEY BACON'), 'Hickory Smoked Uncured Turkey Bacon');
  assert.equal(N.tidyName("Hellmann's Real Mayonnaise"), "Hellmann's Real Mayonnaise");
});

// ---- renderer search and replacement behaviour ----
const source = fs.readFileSync(path.join(__dirname, '../renderer/app.js'), 'utf8').split('/* ---------------- boot ---------------- */')[0];
function renderer(foods = []) {
  const node = { addEventListener() {}, classList: { add() {}, remove() {}, toggle() {} }, style: {}, querySelectorAll: () => [], querySelector: () => node };
  const context = vm.createContext({
    console, COMMON_FOODS: foods, Charts: { tip() {} }, MacroNutrition: N,
    document: { querySelector: () => node, querySelectorAll: () => [], addEventListener() {}, documentElement: { dataset: {} }, body: node },
    window: { addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) },
    setTimeout: () => 0, clearTimeout() {}, setInterval() {},
    api: { save: async () => ({ localSaved: true }), saveSync: () => ({ ok: true }), offBarcode: async () => null, usdaBarcode: async () => null },
  });
  vm.runInContext(source, context);
  vm.runInContext('toast = () => {}; setSyncIndicator = () => {};', context);
  return (s) => vm.runInContext(s, context);
}
const common = (name, aliases, kcal = 100) => ({ id: 'common:' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), source: 'common', name, aliases, n: { kcal, p: 1, c: 10, f: 1 }, servings: [{ label: 'g', g: 1 }] });
const FOODS = [COFFEE, common('Potato, baked', 'potatoes russet'), common('Tomato', 'tomatoes'), common('Potato chips', 'chips lays'), common('Peanut butter', 'pb jif'), common('Strawberries', 'strawberry')];

test('everyday phrasing finds local foods: "cup of coffee", "pb & j"', () => {
  const run = renderer(FOODS);
  assert.equal(run('rankFoods(COMMON_FOODS, "cup of coffee")[0]?.name'), 'Coffee, black');
  assert.equal(run('rankFoods(COMMON_FOODS, "pb & j")[0]?.name'), 'Peanut butter');
});
test('"potatoes" ranks potatoes and never matches tomato by typo', () => {
  const run = renderer(FOODS);
  const names = run('rankFoods(COMMON_FOODS, "potatoes").map((f) => f.name)');
  assert.equal(names[0].startsWith('Potato'), true);
  assert.equal(names.includes('Tomato'), false);
  assert.equal(run('rankFoods(COMMON_FOODS, "strawberry")[0]?.name'), 'Strawberries');
});
test('online results are de-duplicated by barcode and ranked by relevance', () => {
  const run = renderer();
  run(`globalThis.res = rankOnline([
    { id: 'off:a', source: 'off', name: 'Nudeln Bio', barcode: '4000000000001', n: { kcal: 350, p: 12, c: 70, f: 1 }, servings: [] },
    { id: 'off:0810026810275', source: 'off', name: 'Spaghetti', barcode: '0810026810275', n: { kcal: 341, p: 0, c: 83, f: 1.4 }, servings: [] },
    { id: 'usda:9', source: 'usda', name: 'Spaghetti', barcode: '810026810275', n: { kcal: 350, p: 12.5, c: 72, f: 1.5 }, servings: [] },
  ], 'spaghetti')`);
  const ids = JSON.parse(run('JSON.stringify(res.map((f) => f.id))'));
  assert.deepEqual(ids, ['usda:9', 'off:a']);
});
test('a custom version replaces the original: search, favourites and barcode', async () => {
  const run = renderer();
  run(`S.foodStats[${JSON.stringify(OPTIFIBER.id)}] = { count: 2, last: 1, food: ${JSON.stringify(OPTIFIBER)} };
       S.favorites = [${JSON.stringify(OPTIFIBER.id)}];
       globalThis.mine = { id: 'custom:x', source: 'custom', name: 'OPTIFIBER Prebiotic Fiber Supplement', barcode: '', n: { kcal: 375, p: 0, c: 100, f: 0, fib: 75 }, servings: [{ label: '2 tsp', g: 4 }], basedOn: { id: ${JSON.stringify(OPTIFIBER.id)}, name: 'x', source: 'off' } };
       S.customFoods.push(mine);`);
  // Before replacing, the original offers "You saved your own version".
  assert.equal(run(`customVersionsOf(findFoodById(${JSON.stringify(OPTIFIBER.id)})).length`), 1);
  run(`supersede(mine, ${JSON.stringify(OPTIFIBER)})`);
  assert.equal(run(`findFoodById(${JSON.stringify(OPTIFIBER.id)}).id`), 'custom:x');
  assert.equal(run('mine.barcode'), '0096619177707');
  assert.deepEqual(JSON.parse(run('JSON.stringify(S.favorites)')), ['custom:x']);
  assert.deepEqual(JSON.parse(run('JSON.stringify(myFoods().map((f) => f.id))')), ['custom:x']);
  assert.deepEqual(JSON.parse(run('JSON.stringify(recentFoods().map((f) => f.id))')), ['custom:x']);
  const hit = await run('lookupBarcode("096619177707")');
  assert.equal(hit.food.id, 'custom:x');
});
test('barcode scan prefers your customized copy even before "Always use mine"', async () => {
  const run = renderer();
  run(`S.foodStats[${JSON.stringify(OPTIFIBER.id)}] = { count: 2, last: 1, food: ${JSON.stringify(OPTIFIBER)} };
       S.customFoods.push({ id: 'custom:y', source: 'custom', name: 'Mine', barcode: '0096619177707', n: { kcal: 375, p: 0, c: 100, f: 0 }, servings: [{ label: '2 tsp', g: 4 }], basedOn: { id: ${JSON.stringify(OPTIFIBER.id)}, name: 'x', source: 'off' } });`);
  const hit = await run('lookupBarcode("0096619177707")');
  assert.equal(hit.food.id, 'custom:y');
});
test('offline errors read as plain words', () => {
  const run = renderer();
  assert.match(run(`friendlyNetError(new Error("Error invoking remote method 'usda:search': TypeError: fetch failed"))`), /offline/);
});
test('alcoholic drinks are not flagged for missing calories', () => {
  assert.deepEqual(N.qualityIssues({ name: 'Alcoholic beverage, liqueur, coffee, 53 proof', n: { kcal: 336, p: 0.1, c: 46.8, f: 0.3 } }), []);
});
test('your saved version outranks the original in search', () => {
  const run = renderer();
  run(`S.foodStats[${JSON.stringify(OPTIFIBER.id)}] = { count: 2, last: 1, food: ${JSON.stringify(OPTIFIBER)} };
       S.favorites = [${JSON.stringify(OPTIFIBER.id)}];
       S.customFoods.push({ id: 'custom:z', source: 'custom', name: 'OPTIFIBER Prebiotic Fiber Supplement', barcode: '', n: { kcal: 375, p: 0, c: 100, f: 0 }, servings: [{ label: '2 tsp', g: 4 }], basedOn: { id: ${JSON.stringify(OPTIFIBER.id)}, name: 'x', source: 'off' } });`);
  assert.equal(run('rankFoods(myFoods(), "optifiber")[0].id'), 'custom:z');
});
