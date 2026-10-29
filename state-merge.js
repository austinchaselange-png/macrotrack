'use strict';

// Three-way merge for MacroTrack data written by two apps at once (MacroTrack and the Chronus panel).
// base   = the copy this app last read or wrote
// theirs = what is on disk now (another app changed it)
// ours   = what this app is about to save
// Changes the other app made since `base` are folded into `ours`, item by item, keyed by id:
// food-log entries, completed days, custom foods, food history and favourites. Everything else
// (settings, goals, weights, profile) keeps our version.
const MacroMerge = (() => {
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const clone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

  function mergeById(baseList = [], theirList = [], ourList = []) {
    const byId = (l) => new Map(l.filter((x) => x && x.id != null).map((x) => [x.id, x]));
    const b = byId(baseList), t = byId(theirList);
    const out = [];
    for (const item of ourList) {
      const id = item && item.id;
      if (id == null) { out.push(item); continue; }
      const inBase = b.has(id), inTheirs = t.has(id);
      if (inBase && !inTheirs && same(item, b.get(id))) continue; // they deleted it, we didn't touch it
      if (inBase && inTheirs && same(item, b.get(id)) && !same(t.get(id), b.get(id))) { out.push(clone(t.get(id))); continue; } // they edited it
      out.push(item);
    }
    const have = new Set(out.map((x) => x && x.id));
    for (const item of theirList) if (item && item.id != null && !b.has(item.id) && !have.has(item.id)) out.push(clone(item)); // they added it
    return out;
  }

  function mergeKeys(base = {}, theirs = {}, ours = {}, pick) {
    const out = { ...ours };
    for (const k of new Set([...Object.keys(base), ...Object.keys(theirs)])) {
      const bv = base[k], tv = theirs[k], ov = ours[k];
      if (same(tv, bv)) continue; // they didn't change this key
      if (tv === undefined) { if (same(ov, bv)) delete out[k]; continue; } // they removed it
      if (ov === undefined || same(ov, bv)) out[k] = clone(tv); // only they changed it
      else if (pick) out[k] = pick(ov, tv); // both changed it
    }
    return out;
  }

  function merge(base, theirs, ours) {
    if (!base || !theirs) return ours;
    const out = { ...ours };
    const log = {};
    for (const day of new Set([...Object.keys(base.log || {}), ...Object.keys(theirs.log || {}), ...Object.keys(ours.log || {})])) {
      const list = mergeById((base.log || {})[day], (theirs.log || {})[day], (ours.log || {})[day] || []);
      if (list.length) log[day] = list;
    }
    out.log = log;
    out.completeDays = mergeKeys(base.completeDays, theirs.completeDays, ours.completeDays || {});
    out.customFoods = mergeById(base.customFoods, theirs.customFoods, ours.customFoods || []);
    out.foodStats = mergeKeys(base.foodStats, theirs.foodStats, ours.foodStats || {}, (o, t) => ({
      ...((t.last || 0) > (o.last || 0) ? t : o), count: Math.max(o.count || 0, t.count || 0),
    }));
    const bf = new Set(base.favorites || []), tf = new Set(theirs.favorites || []);
    const favs = (ours.favorites || []).filter((id) => !(bf.has(id) && !tf.has(id)));
    for (const id of theirs.favorites || []) if (!bf.has(id) && !favs.includes(id)) favs.push(id);
    out.favorites = favs;
    return out;
  }

  return { merge, mergeById, mergeKeys };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MacroMerge;
if (typeof window !== 'undefined') window.MacroMerge = MacroMerge;
