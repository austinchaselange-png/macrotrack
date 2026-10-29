'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const N = require('../nutrition-core');

test('missing energy uses macros and flags a conflicting source value', () => {
  assert.deepEqual(N.resolveEnergy(NaN, { p: 10, c: 20, f: 5 }), { kcal: 165, estimated: true, inconsistent: false });
  assert.equal(N.resolveEnergy(0, { p: 10, c: 20, f: 5 }).kcal, 165);
  assert.equal(N.resolveEnergy(100, { p: 10, c: 20, f: 5 }).inconsistent, true);
});
test('volume is not silently converted to mass', () => {
  assert.equal(N.massInGrams(250, 'ml'), null);
  assert.equal(N.massInGrams(2, 'oz'), 56.69904625);
  assert.equal(N.massInGrams(100, 'g'), 100);
});
test('barcode validation respects check digits and permitted zero prefixes', () => {
  assert.equal(N.validGtin('036000291452'), true);
  assert.equal(N.validGtin('036000291453'), false);
  assert.equal(N.sameGtin('036000291452', '0036000291452'), true);
  assert.equal(N.sameGtin('036000291452', '00036000291452'), true);
  assert.equal(N.sameGtin('96385074', '0000096385074'), false);
});

// Load the real main-process normalizers with inert Electron and storage adapters.
// No app profile or network connection is opened by this fixture.
function normalizers() {
  let userData = 'C:\\MacroTrack-test-profile';
  const handlers = new Map();
  const electron = {
    app: { setName() {}, setPath(_key, value) { userData = value; }, getPath: (key) => key === 'appData' ? 'C:\\MacroTrack-test-profile' : userData,
      requestSingleInstanceLock: () => true, on() {}, whenReady: () => new Promise(() => {}), setAppUserModelId() {} },
    ipcMain: { handle: (key, fn) => handlers.set(key, fn), on() {} },
    BrowserWindow: { getAllWindows: () => [] }, dialog: {}, shell: {}, session: {},
  };
  const context = vm.createContext({
    __dirname: path.join(__dirname, '..'), process: { env: {}, platform: 'win32' },
    require: (name) => name === 'electron' ? electron : name === './storage' ? { createStore: () => ({ config: () => ({}) }), writeAtomic() {} }
      : name.startsWith('./') ? require(path.join(__dirname, '..', name)) : require(name),
    URL, AbortController, fetch: () => { throw new Error('Unexpected network access'); }, setTimeout, clearTimeout, console,
  });
  const source = fs.readFileSync(path.join(__dirname, '../main.js'), 'utf8');
  vm.runInContext(source + '\nglobalThis.fixture = { normalizeOFF, normalizeUSDA, usdaServings };', context);
  return context.fixture;
}
test('Open Food Facts fixture estimates missing calories and skips a volume serving', () => {
  const { normalizeOFF } = normalizers();
  const food = normalizeOFF({ code: '036000291452', product_name: 'Test Soup', serving_quantity: 250, serving_quantity_unit: 'ml',
    serving_size: '250 ml', nutriments: { proteins_100g: 10, carbohydrates_100g: 20, fat_100g: 5 } });
  assert.equal(food.n.kcal, 165);
  assert.equal(food.energyEstimated, true);
  assert.equal(food.servings.some((s) => s.label.startsWith('serving')), false);
  assert.match(food.servingWarning, /gram weight is unknown/);
});
test('USDA fixture retains reported energy and requires gram weight for volume', () => {
  const { normalizeUSDA } = normalizers();
  const food = normalizeUSDA({ fdcId: 12, description: 'Test Drink', servingSize: 250, servingSizeUnit: 'ml',
    foodNutrients: [{ nutrientId: 1008, value: 120 }, { nutrientId: 1003, value: 3 }, { nutrientId: 1005, value: 8 }, { nutrientId: 1004, value: 2 }] });
  assert.equal(food.n.kcal, 120);
  assert.equal(food.energyEstimated, false);
  assert.equal(food.servings.some((s) => s.label.startsWith('serving')), false);
  assert.match(food.servingWarning, /volume serving/);
});
