'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createStore, writeAtomic, fingerprint } = require('../storage');
const { validateState } = require('../state-validation');
const state = (name = 'test') => ({ version: 2, log: {}, weights: { '2026-10-15': 75 }, profile: { name } });
function setup(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'macrotrack-audit-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const userDir = path.join(dir, 'user'), drive = path.join(dir, 'drive');
  fs.mkdirSync(drive);
  let clock = Date.UTC(2026, 9, 16, 12);
  const store = createStore({ userDir, hostname: 'audit-device', now: () => clock++ });
  return { dir, userDir, drive, store, clock: (v) => { clock = v; } };
}
test('local save/reopen preserves data and does not mutate the renderer snapshot', (t) => {
  const { store, userDir } = setup(t), d = state();
  assert.equal(store.load().source, 'none');
  assert.equal(store.save(d).localSaved, true);
  assert.equal(d.savedAt, undefined);
  const reopened = createStore({ userDir, hostname: 'audit-device' });
  assert.equal(reopened.load().data.profile.name, 'test');
  assert.equal(store.backups().length, 1);
});
test('invalid saves leave the previous working bytes untouched', (t) => {
  const { store } = setup(t); store.save(state());
  const original = fs.readFileSync(store.dataFile);
  const d = state(); d.weights['2026-02-30'] = 80;
  assert.throws(() => store.save(d), /weigh-in/);
  assert.deepEqual(fs.readFileSync(store.dataFile), original);
});
test('unreadable working data is not silently replaced; explicit recovery preserves raw bytes', (t) => {
  const { store } = setup(t);
  writeAtomic(store.dataFile, '{broken');
  assert.match(store.load().loadError, /left untouched/);
  assert.throws(() => store.save(state()), /blocked/);
  assert.equal(fs.readFileSync(store.dataFile, 'utf8'), '{broken');
  store.save(state('recovered'), { replace: true });
  assert.equal(store.load().data.profile.name, 'recovered');
  assert(store.backups().some((b) => fs.readFileSync(b.file, 'utf8') === '{broken'));
});
test('import/restore replacement backs up current data before overwrite', (t) => {
  const { store } = setup(t); store.save(state('before'));
  store.save(state('after'), { replace: true });
  assert(store.backups().filter((b) => b.name.includes('before-replace')).some((b) => store.readBackup(b.file).profile.name === 'before'));
});
test('sync uses a separate namespace and leaves original cloud files unchanged', (t) => {
  const { store, drive } = setup(t);
  const original = path.join(drive, 'MacroTrack', 'macrotrack-data.json');
  writeAtomic(original, JSON.stringify(state('original')));
  store.save(state()); store.enable(drive); store.keepLocal(); store.save(state('revised'));
  assert.equal(JSON.parse(fs.readFileSync(original)).profile.name, 'original');
  assert.equal(path.basename(store.cloudDir()), 'MacroTrack Revised');
  assert.equal(JSON.parse(fs.readFileSync(store.cloudFile())).profile.name, 'revised');
});
test('an older remote clock still triggers a conflict and is never overwritten', (t) => {
  const { store, drive } = setup(t);
  store.save(state()); store.enable(drive); store.keepLocal(); store.save(state());
  const remote = { ...state('remote'), savedAt: 1, savedBy: 'other' };
  writeAtomic(store.cloudFile(), JSON.stringify(remote));
  assert.equal(store.remoteChange().device, 'Unknown device');
  const result = store.save(state('my edit'));
  assert(result.remote);
  assert.equal(JSON.parse(fs.readFileSync(store.cloudFile())).profile.name, 'remote');
  assert(store.load().conflict);
});
test('pull adopts remote durably and retains previous local version', (t) => {
  const { store, drive } = setup(t);
  store.save(state('local')); store.enable(drive); store.keepLocal(); store.save(state('local'));
  writeAtomic(store.cloudFile(), JSON.stringify({ ...state('remote'), savedAt: 2 }));
  assert.equal(store.pull().profile.name, 'remote');
  assert.equal(JSON.parse(fs.readFileSync(store.dataFile)).profile.name, 'remote');
  assert(store.backups().some((b) => b.name.includes('before-sync') && store.readBackup(b.file).profile.name === 'local'));
});
test('keeping local backs up discarded remote; a subsequent remote change is protected', (t) => {
  const { store, drive } = setup(t);
  store.save(state('local')); store.enable(drive);
  writeAtomic(store.cloudFile(), JSON.stringify(state('discarded')));
  store.keepLocal();
  assert(store.backups().some((b) => b.name.includes('discarded-cloud') && store.readBackup(b.file).profile.name === 'discarded'));
  writeAtomic(store.cloudFile(), JSON.stringify(state('changed again')));
  assert(store.save(state('local')).remote);
});
test('load persists an adopted cloud copy, including a remote with an older timestamp', (t) => {
  const { store, drive } = setup(t);
  store.save(state()); store.enable(drive); store.keepLocal(); store.save(state());
  writeAtomic(store.cloudFile(), JSON.stringify({ ...state('older remote'), savedAt: 1 }));
  assert.equal(store.load().source, 'cloud');
  assert.equal(JSON.parse(fs.readFileSync(store.dataFile)).profile.name, 'older remote');
});
test('first load from cloud is persisted locally before returning', (t) => {
  const { store, drive } = setup(t); store.enable(drive);
  writeAtomic(store.cloudFile(), JSON.stringify(state('cloud only')));
  assert.equal(store.load().source, 'cloud');
  fs.rmSync(store.cloudFile());
  assert.equal(store.load().data.profile.name, 'cloud only');
});
test('corrupt cloud cannot replace local data or be silently overwritten', (t) => {
  const { store, drive } = setup(t); store.save(state()); store.enable(drive);
  writeAtomic(store.cloudFile(), 'broken');
  assert.equal(store.load().data.profile.name, 'test');
  assert.match(store.save(state()).error, /JSON|Unexpected/);
  assert.equal(fs.readFileSync(store.cloudFile(), 'utf8'), 'broken');
});
test('unavailable sync folder still permits a durable local save', (t) => {
  const { store, drive } = setup(t); store.enable(drive); fs.rmSync(drive, { recursive: true });
  assert.match(store.save(state('offline')).error, /unavailable/);
  assert.equal(store.load().data.profile.name, 'offline');
});
test('backup readers reject sibling prefix traversal and arbitrary filenames', (t) => {
  const { store, userDir } = setup(t); store.save(state());
  const sibling = path.join(userDir, 'backups-evil', 'macrotrack-secret.json');
  writeAtomic(sibling, JSON.stringify(state('secret')));
  assert.equal(store.readBackup(sibling), null);
  assert.equal(store.readBackup(store.dataFile), null);
  assert(store.readBackup(store.backups()[0].file));
});
test('manual backups made in the same millisecond remain distinct', (t) => {
  const { userDir } = setup(t);
  const store = createStore({ userDir, hostname: 'test', now: () => 100000 });
  store.save(state()); store.backupNow(); store.backupNow();
  assert.equal(store.backups().filter((b) => b.name.includes('-manual')).length, 2);
});
test('retention prunes daily copies and preserves recovery snapshots', (t) => {
  const { store, clock } = setup(t); store.save(state()); store.backupNow();
  for (let i = 0; i < 40; i++) { clock(Date.UTC(2026, 10, 1 + i, 12)); store.save(state()); }
  assert.equal(store.backups().filter((b) => /^macrotrack-\d{4}-\d{2}-\d{2}\.json$/.test(b.name)).length, 30);
  assert(store.backups().some((b) => b.name.includes('-manual')));
});
test('fingerprints ignore object-key order and preserve array order', () => {
  assert.equal(fingerprint({ a: 1, b: 2 }), fingerprint({ b: 2, a: 1 }));
  assert.notEqual(fingerprint([1, 2]), fingerprint([2, 1]));
});
test('atomic writes clean temporary files on rename failure', (t) => {
  const { dir } = setup(t), target = path.join(dir, 'folder'); fs.mkdirSync(target);
  assert.throws(() => writeAtomic(target, 'test'));
  assert.equal(fs.readdirSync(dir).filter((f) => f.endsWith('.tmp')).length, 0);
});
test('validation rejects dangerous keys and malformed containers', () => {
  const inputs = [[], { log: [], weights: {} }, { log: {}, weights: [] }, JSON.parse('{"log":{},"weights":{},"__proto__":{}}'), { ...state(), customFoods: {} }, { ...state(), goals: { protein: 'invalid' } }, { ...state(), weights: { '2026-10-16': Infinity } }];
  for (const input of inputs) assert.throws(() => validateState(input), /Invalid/);
});
test('validation rejects malformed food, serving, quick-add and duplicate IDs', () => {
  const f = { id: 'f', name: 'food', n: { kcal: 100 }, servings: [{ label: 'g', g: 1 }] };
  const entry = { id: 'a', food: f, grams: 100 };
  for (const entries of [[{ ...entry, grams: -2 }], [{ ...entry, food: { ...f, servings: [{ label: 'g', g: 0 }] } }], [{ id: 'a', quick: true, kcal: -1 }], [entry, entry]]) {
    assert.throws(() => validateState({ ...state(), log: { '2026-10-16': entries } }), /Invalid/);
  }
});
test('validation rejects profile values the interface cannot show safely', () => {
  const bad = [
    { ...state(), profile: { name: 42 } },
    { ...state(), profile: { name: 'x', avatar: 'x" onerror="alert(1)' } },
    { ...state(), profile: { name: 'x', avatar: 'https://example.com/a.png' } },
    { ...state(), foodStats: { f: null } },
    { ...state(), foodStats: { f: { count: 1, food: { id: 1 } } } },
  ];
  for (const input of bad) assert.throws(() => validateState(input), /Invalid/);
  const photo = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
  assert.doesNotThrow(() => validateState({ ...state(), profile: { name: 'x', avatar: photo, heightCm: 180, activity: 1.45, bodyFat: null } }));
  assert.doesNotThrow(() => validateState({ ...state(), foodStats: { f: { count: 2, food: { id: 'f', name: 'Oats' } } } }), 'older snapshots without servings still load');
});
