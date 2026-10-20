'use strict';

const record = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const finite = (x) => typeof x === 'number' && Number.isFinite(x);
const dateKey = (s) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T12:00:00Z`);
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === s && +s.slice(0, 4) >= 1900;
};

/** Validate at every file/IPC boundary, before replacing a working copy. */
function validateState(data) {
  const fail = (message) => { throw new Error(`Invalid MacroTrack data: ${message}`); };
  if (!record(data) || !record(data.log) || !record(data.weights)) fail('food log and weights must be objects');
  if (data.version != null && (!Number.isInteger(data.version) || data.version < 1 || data.version > 2)) fail('unsupported backup version');
  function walk(x, depth = 0) {
    if (depth > 40) fail('nested data is too deep');
    if (typeof x === 'number' && !finite(x)) fail('numbers must be finite');
    if (!x || typeof x !== 'object') return;
    for (const [key, value] of Object.entries(x)) {
      if (['__proto__', 'prototype', 'constructor'].includes(key)) fail('unsafe object key');
      walk(value, depth + 1);
    }
  }
  walk(data);
  const nutrients = (n) => {
    if (!record(n) || Object.values(n).some((v) => !finite(v) || v < 0)) fail('nutrients must be nonnegative numbers');
  };
  const food = (f) => {
    if (!record(f) || typeof f.id !== 'string' || typeof f.name !== 'string') fail('food is missing its ID or name');
    nutrients(f.n);
    if (!Array.isArray(f.servings) || !f.servings.length || f.servings.some((s) => !record(s) || typeof s.label !== 'string' || !finite(s.g) || s.g <= 0)) fail('food serving sizes must be positive');
    if (f.recipe) {
      if (!record(f.recipe) || !finite(f.recipe.yield) || f.recipe.yield <= 0 || !Array.isArray(f.recipe.items)) fail('invalid recipe');
      for (const it of f.recipe.items) { if (!record(it) || !finite(it.grams) || it.grams <= 0) fail('invalid recipe amount'); food(it.food); }
    }
  };
  const entry = (e) => {
    if (!record(e) || typeof e.id !== 'string') fail('log entry is missing its ID');
    if (e.quick) { for (const k of ['kcal', 'p', 'c', 'f', 'fib', 'sod']) if (e[k] != null && e[k] !== '' && (!finite(e[k]) || e[k] < 0)) fail('invalid quick-add amount'); }
    else { food(e.food); if (!finite(e.grams) || e.grams <= 0) fail('logged grams must be positive'); }
  };
  for (const [day, entries] of Object.entries(data.log)) {
    if (!dateKey(day) || !Array.isArray(entries)) fail('invalid food log date or entries');
    const ids = new Set();
    for (const e of entries) { entry(e); if (ids.has(e.id)) fail('duplicate entry ID on one day'); ids.add(e.id); }
  }
  for (const [day, kg] of Object.entries(data.weights)) if (!dateKey(day) || !finite(kg) || kg <= 0) fail('invalid weigh-in');
  for (const k of ['profile', 'settings', 'goals', 'foodStats', 'nutrientTargets', 'enrich', 'backfilled', 'measures', 'remindLog']) if (data[k] != null && !record(data[k])) fail(`${k} must be an object`);
  for (const k of ['customFoods', 'favorites', 'meals']) if (data[k] != null && !Array.isArray(data[k])) fail(`${k} must be an array`);
  for (const f of data.customFoods || []) food(f);
  for (const m of data.meals || []) { if (!record(m) || !Array.isArray(m.items)) fail('invalid saved meal'); for (const e of m.items) entry(e); }
  if (data.settings?.reminders != null) {
    if (!record(data.settings.reminders)) fail('invalid reminders');
    for (const r of Object.values(data.settings.reminders)) if (!record(r) || typeof r.on !== 'boolean' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(r.time)) fail('invalid reminder');
  }
  // Members the interface reads directly (audit M-S03/M-S06).
  const pr = data.profile;
  if (pr) {
    if (pr.name != null && typeof pr.name !== 'string') fail('profile name must be text');
    if (pr.avatar != null && (typeof pr.avatar !== 'string' || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(pr.avatar))) fail('profile photo must be an image');
    for (const k of ['birthYear', 'heightCm', 'activity']) if (pr[k] != null && !finite(pr[k])) fail(`profile ${k} must be a number`);
    if (pr.bodyFat != null && !finite(pr.bodyFat)) fail('profile body fat must be a number');
    for (const k of ['sex', 'birthday', 'diet']) if (pr[k] != null && typeof pr[k] !== 'string') fail(`profile ${k} must be text`);
  }
  for (const f of [...(data.customFoods || [])]) if (f.source != null && typeof f.source !== 'string') fail('food source must be text');
  // Light check only: older saves may hold food snapshots in an earlier shape.
  for (const st of Object.values(data.foodStats || {})) {
    if (!record(st)) fail('invalid food statistics');
    if (st.food != null && (!record(st.food) || typeof st.food.id !== 'string' || typeof st.food.name !== 'string')) fail('invalid food statistics');
  }
  if (data.profile?.allergens != null && (!Array.isArray(data.profile.allergens) || data.profile.allergens.some((x) => typeof x !== 'string'))) fail('invalid allergens');
  if (data.settings?.pinned != null && (!Array.isArray(data.settings.pinned) || data.settings.pinned.some((x) => typeof x !== 'string'))) fail('invalid pinned nutrients');
  const g = data.goals;
  if (g) {
    if (g.protein != null && !['low', 'moderate', 'high', 'extra'].includes(g.protein)) fail('unknown protein level');
    if (g.type != null && !['lose', 'maintain', 'gain'].includes(g.type)) fail('unknown goal type');
    if (g.diet != null && !['balanced', 'lowfat', 'lowcarb', 'keto'].includes(g.diet)) fail('unknown diet');
    for (const key of ['manualTargets', 'targets']) if (g[key] != null) {
      if (!record(g[key]) || ['kcal', 'p', 'c', 'f'].some((k) => !finite(g[key][k]) || g[key][k] < 0) || g[key].kcal <= 0) fail('invalid macro targets');
    }
    if (g.schedule != null && (!record(g.schedule) || !Array.isArray(g.schedule.w) || g.schedule.w.length !== 7 || g.schedule.w.some((w) => !finite(w) || w <= 0))) fail('invalid weekly schedule');
  }
  return data;
}

module.exports = { validateState, dateKey };
