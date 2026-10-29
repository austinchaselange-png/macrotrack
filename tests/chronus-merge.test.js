'use strict';
// MacroTrack and the Chronus panel both write macrotrack-data.json. These tests make sure neither
// app's save can erase the other's food-log changes.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { merge } = require('../state-merge');
const { createStore } = require('../storage');

const food = (id, kcal = 100) => ({ id, source: 'custom', name: id, n: { kcal, p: 1, c: 1, f: 1 }, servings: [{ label: 'g', g: 1 }] });
const entry = (id, foodId = 'custom:a', grams = 100) => ({ id, time: '08:00', food: food(foodId), servingLabel: 'g', qty: grams, grams, servingText: `${grams} g` });
const state = (log = {}, extra = {}) => ({ version: 1, log, weights: { '2026-10-01': 80 }, customFoods: [], foodStats: {}, favorites: [], completeDays: {}, ...extra });

test('merge keeps entries the other app added, on the same day and on new days', () => {
  const base = state({ '2026-10-29': [entry('a')] });
  const theirs = state({ '2026-10-29': [entry('a'), entry('chronus1')], '2026-10-30': [entry('chronus2')] });
  const ours = state({ '2026-10-29': [entry('a'), entry('mine')] });
  const out = merge(base, theirs, ours);
  assert.deepEqual(out.log['2026-10-29'].map((e) => e.id), ['a', 'mine', 'chronus1']);
  assert.deepEqual(out.log['2026-10-30'].map((e) => e.id), ['chronus2']);
});
test('merge applies the other app’s deletes and edits, but not over our own edits', () => {
  const base = state({ d: [entry('x'), entry('y'), entry('z')] });
  const theirs = state({ d: [entry('y', 'custom:a', 250), entry('z', 'custom:a', 300)] }); // deleted x, edited y and z
  const ours = state({ d: [entry('x'), entry('y'), entry('z', 'custom:a', 50)] }); // we edited z
  const out = merge(base, theirs, ours);
  assert.deepEqual(out.log.d.map((e) => [e.id, e.grams]), [['y', 250], ['z', 50]]);
});
test('merge combines food history counts and favourites', () => {
  const base = state({}, { foodStats: { f1: { count: 2, last: 10 } }, favorites: ['f1'] });
  const theirs = state({}, { foodStats: { f1: { count: 3, last: 30 }, f2: { count: 1, last: 31 } }, favorites: ['f1', 'f2'] });
  const ours = state({}, { foodStats: { f1: { count: 3, last: 20 } }, favorites: [] });
  const out = merge(base, theirs, ours);
  assert.equal(out.foodStats.f1.count, 3);
  assert.equal(out.foodStats.f1.last, 30);
  assert.deepEqual(out.foodStats.f2, { count: 1, last: 31 });
  assert.deepEqual(out.favorites, ['f2']); // we removed f1; they added f2
});

function tmpStore() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mt-merge-'));
  return { dir, store: createStore({ userDir: dir, hostname: 'test', namespace: 'MacroTrack' }) };
}
test('a MacroTrack save after Chronus wrote the file keeps Chronus’s food', () => {
  const { dir, store } = tmpStore();
  const file = path.join(dir, 'macrotrack-data.json');
  fs.writeFileSync(file, JSON.stringify(state({ '2026-10-29': [entry('a')] })));
  const loaded = store.load().data;
  // Chronus writes a new entry straight into the file.
  const onDisk = JSON.parse(fs.readFileSync(file, 'utf8'));
  onDisk.log['2026-10-29'].push(entry('from-chronus'));
  fs.writeFileSync(file, JSON.stringify(onDisk));
  assert.equal(store.localChange().log['2026-10-29'].length, 2);
  // Meanwhile MacroTrack (holding the old copy) logs something else and saves.
  loaded.log['2026-10-29'].push(entry('from-macrotrack'));
  const result = store.save(loaded);
  assert.ok(result.merged, 'save reports that it merged');
  const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.deepEqual(saved.log['2026-10-29'].map((e) => e.id).sort(), ['a', 'from-chronus', 'from-macrotrack']);
  assert.equal(store.localChange(), null, 'nothing pending after our own write');
});
test('without outside changes, a save does not merge', () => {
  const { dir, store } = tmpStore();
  fs.writeFileSync(path.join(dir, 'macrotrack-data.json'), JSON.stringify(state({ '2026-10-29': [entry('a')] })));
  const loaded = store.load().data;
  loaded.log['2026-10-29'] = [];
  const result = store.save(loaded);
  assert.equal(result.merged, undefined);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, 'macrotrack-data.json'), 'utf8')).log['2026-10-29'], []);
});
