'use strict';
/* =========================================================================
   MacroTrack — a MacroFactor-style desktop nutrition coach
   `api` is the global exposed by preload.js via contextBridge (do not redeclare it).
   ========================================================================= */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const fmt = (n, d = 0) => (Number.isFinite(n) ? n : 0).toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d });
const r1 = (n) => Math.round(n * 10) / 10;
const signed = (v, d = 0) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${fmt(Math.abs(v), d)}`;

/* ---------------- icons ---------------- */
const ICONS = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/>',
  log: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  weight: '<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M8 10a5.5 5.5 0 0 1 8 0"/><path d="M12 10.5l1.5-2"/>',
  expenditure: '<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.2 1-3.6 2-4.5.3 1.8 1.2 2.7 2 3 0-3.5-.5-5.5 1-8.5z"/>',
  strategy: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  foods: '<path d="M12 7.5c-1.5-1.2-5-1.6-6.5 1.2-1.6 3 .2 8.3 2.5 10.6 1.3 1.3 2.6 1 4 .3 1.4.7 2.7 1 4-.3 2.3-2.3 4.1-7.6 2.5-10.6C17 5.9 13.5 6.3 12 7.5z"/><path d="M12 7.5c0-2 1-3.5 3-4.5"/>',
  settings: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/>',
  chevL: '<path d="M15 6l-6 6 6 6"/>',
  chevR: '<path d="M9 6l6 6-6 6"/>',
  arrowR: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  barcode: '<path d="M3 5v14M6.5 5v14M9 5v14M12.5 5v14M15 5v14M18 5v14M21 5v14"/>',
  star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  bolt: '<path d="M13 3L5 13h6l-1 8 8-10h-6z"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
  trendDown: '<path d="M3 7l6 6 4-4 8 8"/><path d="M21 12v5h-5"/>',
  trendUp: '<path d="M3 17l6-6 4 4 8-8"/><path d="M21 12V7h-5"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  fork: '<path d="M7 3v7a2 2 0 0 0 2 2v9M7 3v4M11 3v4M7 7h4M17 3c-1.7 1.3-2.5 3.3-2.5 6s.8 3.4 2.5 4v8"/>',
  flask: '<path d="M9 3h6M10 3v6l-5.2 9.1A2 2 0 0 0 6.5 21h11a2 2 0 0 0 1.7-2.9L14 9V3"/><path d="M7.3 15h9.4"/>',
  cloudOk: '<path d="M7 18.5a4.5 4.5 0 0 1-.7-8.95A6 6 0 0 1 17.9 9a4.25 4.25 0 0 1-.4 9.5z"/><path d="M9.5 13.8l1.9 1.9 3.6-3.7"/>',
  cloudWarn: '<path d="M7 18.5a4.5 4.5 0 0 1-.7-8.95A6 6 0 0 1 17.9 9a4.25 4.25 0 0 1-.4 9.5z"/><path d="M12 11.2v3M12 16.4v.1"/>',
  cloudSync: '<path d="M7 18.5a4.5 4.5 0 0 1-.7-8.95A6 6 0 0 1 17.9 9a4.25 4.25 0 0 1-.4 9.5z"/><path d="M9.6 14.6a2.6 2.6 0 0 0 4.6.6M14.4 12.4a2.6 2.6 0 0 0-4.6-.6"/>',
  monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  person: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1.4-3.4 4.3-5 7.5-5s6.1 1.6 7.5 5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  ruler: '<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
  bowl: '<path d="M3 11h18a9 9 0 0 1-18 0z"/><path d="M8 7c0-1.5 1-2 1-3.5M12 7c0-1.5 1-2 1-3.5M16 7c0-1.5 1-2 1-3.5"/>',
  check2: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
  circle: '<circle cx="12" cy="12" r="9"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
  plusCircle: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
};
const icon = (n, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${ICONS[n]}</svg>`;

/* ---------------- dates ---------------- */
const p2 = (n) => String(n).padStart(2, '0');
const dkey = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const parseKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (k, n) => { const d = parseKey(k); d.setDate(d.getDate() + n); return dkey(d); };
const daysBetween = (a, b) => { const [ya, ma, da] = a.split('-').map(Number); const [yb, mb, db] = b.split('-').map(Number); return Math.round((Date.UTC(yb, mb - 1, db) - Date.UTC(ya, ma - 1, da)) / 86400000); };
const keyTime = (k) => parseKey(k).getTime();
const nowTime = () => { const d = new Date(); return `${p2(d.getHours())}:${p2(d.getMinutes())}`; };
const today = () => dkey();
function dayLabel(k) {
  const diff = daysBetween(today(), k);
  if (diff === 0) return 'Today';
  if (diff === -1) return 'Yesterday';
  if (diff === 1) return 'Tomorrow';
  return parseKey(k).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: parseKey(k).getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined });
}
const longDate = (k) => parseKey(k).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
const shortDate = (k) => parseKey(k).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
function fmtTime(t) {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${p2(m)} ${h >= 12 ? 'PM' : 'AM'}`;
}

/* ---------------- state ---------------- */
const DEFAULT_STATE = () => ({
  version: 2,
  onboarded: false,
  profile: { name: '', sex: 'male', birthYear: 1995, birthday: '', heightCm: 178, activity: 1.45, bodyFat: null, diet: 'omnivore', allergens: [], avatar: null },
  settings: {
    units: 'imperial', theme: 'auto', usdaKey: '', region: 'ca', pinned: ['sod', 'fib', 'asug', 'pot'],
    reminders: { weigh: { on: false, time: '08:00' }, log: { on: false, time: '20:00' } },
  },
  goals: {
    type: 'lose', rate: 0.5, protein: 'moderate', diet: 'balanced', goalWeight: null,
    manual: false, manualTargets: { kcal: 2200, p: 160, c: 220, f: 70 },
    targets: null, lastCheckin: null, initialTDEE: null,
  },
  log: {}, completeDays: {}, weights: {}, customFoods: [], foodStats: {}, favorites: [],
  nutrientTargets: {}, enrich: {}, backfilled: {},
  meals: [], measures: {}, remindLog: {},
});
let S = DEFAULT_STATE();
let dataVer = 0;
let saveTimer = null;
let hasDefaultKey = false;
let syncState = { enabled: false };
let syncCandidates = [];
let localDirty = false;
let saveInFlight = false;
let activeSave = null;
let needsRecoveryBackup = false;
let dataLoadFailed = false;
let saveEpoch = 0;
function save() {
  dataVer++;
  localDirty = true;
  clearTimeout(saveTimer);
  setSyncIndicator('pending');
  saveTimer = setTimeout(flushSave, 250);
}
async function flushSave() {
  clearTimeout(saveTimer); saveTimer = null;
  if (!localDirty || saveInFlight) return;
  if (dataLoadFailed && !needsRecoveryBackup) { toast('Saving is paused to protect unreadable data. Import or restore a backup first.', { icon: 'info' }); return; }
  saveInFlight = true;
  const ver = dataVer, epoch = saveEpoch, replace = needsRecoveryBackup;
  const sent = JSON.parse(JSON.stringify(S));
  try {
    activeSave = api.save(S, { replace });
    const st = await activeSave;
    if (epoch !== saveEpoch) return;
    if (st && typeof st === 'object') {
      if (st.merged) {
        // Chronus logged something since our last read; storage merged it in. Show the merged copy,
        // folding in anything edited here while the save was running.
        const merged = st.merged;
        delete st.merged;
        S = hydrate(ver === dataVer ? merged : MacroMerge.merge(sent, merged, S));
        memo = { ver: -1 };
        for (const f of COMMON_FOODS) applyEnrichment(f);
        if (ver === dataVer) setTimeout(() => { if (typeof render === 'function' && S.onboarded) { if (FS && FS.tab === 'search') fsBuildResults(); render(); } }, 0);
        toast('Updated with food logged in Chronus', { icon: 'refresh' });
      }
      syncState = st;
      if (st.savedAt) S.savedAt = st.savedAt;
      if (replace) { needsRecoveryBackup = false; dataLoadFailed = false; }
      if (ver === dataVer) localDirty = false;
      if (st.remote) handleRemoteChange(st.remote, true);
    }
  } catch (error) {
    if (epoch === saveEpoch) {
      const first = syncState.error !== 'Local save failed';
      syncState = { ...syncState, error: 'Local save failed' };
      if (first) toast('Could not save your changes: ' + String(error.message || error), { icon: 'info' });
      // Keep retrying quietly; the toolbar warning stays until a save succeeds.
      clearTimeout(saveTimer); saveTimer = setTimeout(flushSave, 5000);
    }
  } finally {
    saveInFlight = false;
    activeSave = null;
    if (localDirty && (epoch !== saveEpoch || ver !== dataVer)) saveTimer = setTimeout(flushSave, 0);
    setSyncIndicator();
  }
}
async function checkpointBeforeReplace() {
  clearTimeout(saveTimer); saveTimer = null;
  if (activeSave) await activeSave.catch(() => {});
  if (localDirty && !dataLoadFailed) await flushSave();
  if (localDirty && !dataLoadFailed) throw new Error('Save your current changes before replacing this version.');
}
window.addEventListener('beforeunload', (event) => {
  if (!localDirty && !saveInFlight) return;
  clearTimeout(saveTimer); saveTimer = null;
  const result = api.saveSync(S, { replace: needsRecoveryBackup });
  if (!result.ok) {
    event.preventDefault(); event.returnValue = false;
    toast('Could not save. The window will stay open: ' + result.error, { icon: 'info' });
  } else { localDirty = false; needsRecoveryBackup = false; }
});

function hydrate(d) {
  const base = DEFAULT_STATE();
  if (!d || typeof d !== 'object') return base;
  return {
    ...base, ...d,
    completeDays: { ...base.completeDays, ...(d.completeDays || {}) },
    profile: { ...base.profile, ...(d.profile || {}) },
    settings: { ...base.settings, ...(d.settings || {}), reminders: {
      weigh: { ...base.settings.reminders.weigh, ...(d.settings?.reminders?.weigh || {}) },
      log: { ...base.settings.reminders.log, ...(d.settings?.reminders?.log || {}) },
    } },
    goals: { ...base.goals, ...(d.goals || {}), manualTargets: { ...base.goals.manualTargets, ...((d.goals || {}).manualTargets || {}) } },
  };
}

/* ---------------- units ---------------- */
const KG_PER_LB = 0.45359237;
const metric = () => S.settings.units === 'metric';
const wUnit = () => (metric() ? 'kg' : 'lb');
const wDisp = (kg) => (metric() ? kg : kg / KG_PER_LB);
const wFromDisp = (v) => (metric() ? v : v * KG_PER_LB);
const fmtW = (kg, d = 1) => (kg == null ? '—' : fmt(wDisp(kg), d));
const canada = () => S.settings.region === 'ca';

/* ---------------- nutrition math ---------------- */
/* NUTRIENTS / NKEYS are defined in the nutrient engine below */
const isLogged = (k) => (S.log[k] || []).length > 0;

/* ---------------- nutrient engine ---------------- */
// All food values are per 100 g. A missing key means "not reported", which is different from 0.
const NUTRIENTS = [
  { k: 'kcal', label: 'Calories', unit: 'kcal', dec: 0 },
  { k: 'p', label: 'Protein', unit: 'g', dec: 1 },
  { k: 'f', label: 'Fat', unit: 'g', dec: 1 },
  { k: 'c', label: 'Carbohydrates', unit: 'g', dec: 1 },
  { k: 'fib', label: 'Fibre', unit: 'g', dec: 1 },
  { k: 'sug', label: 'Sugars', unit: 'g', dec: 1 },
  { k: 'asug', label: 'Added sugars', unit: 'g', dec: 1 },
  { k: 'sat', label: 'Saturated fat', unit: 'g', dec: 1 },
  { k: 'trans', label: 'Trans fat', unit: 'g', dec: 1 },
  { k: 'om3', label: 'Omega-3', unit: 'g', dec: 2 },
  { k: 'chol', label: 'Cholesterol', unit: 'mg', dec: 0 },
  { k: 'sod', label: 'Sodium', unit: 'mg', dec: 0 },
  { k: 'pot', label: 'Potassium', unit: 'mg', dec: 0 },
  { k: 'calc', label: 'Calcium', unit: 'mg', dec: 0 },
  { k: 'iron', label: 'Iron', unit: 'mg', dec: 1 },
  { k: 'mag', label: 'Magnesium', unit: 'mg', dec: 0 },
  { k: 'zinc', label: 'Zinc', unit: 'mg', dec: 1 },
  { k: 'vitA', label: 'Vitamin A', unit: 'µg', dec: 0 },
  { k: 'vitC', label: 'Vitamin C', unit: 'mg', dec: 0 },
  { k: 'vitD', label: 'Vitamin D', unit: 'µg', dec: 1 },
  { k: 'vitE', label: 'Vitamin E', unit: 'mg', dec: 1 },
  { k: 'vitK', label: 'Vitamin K', unit: 'µg', dec: 0 },
  { k: 'b12', label: 'Vitamin B12', unit: 'µg', dec: 1 },
  { k: 'fol', label: 'Folate', unit: 'µg', dec: 0 },
  { k: 'caff', label: 'Caffeine', unit: 'mg', dec: 0 },
  { k: 'alc', label: 'Alcohol', unit: 'g', dec: 1 },
];
const NUT = Object.fromEntries(NUTRIENTS.map((x) => [x.k, x]));
const NKEYS = NUTRIENTS.map((x) => x.k);
const MACRO_KEYS = ['kcal', 'p', 'c', 'f'];
const MICRO_KEYS = NKEYS.filter((k) => !MACRO_KEYS.includes(k));
const NUT_GROUPS = [
  ['Limits', ['sod', 'sat', 'asug', 'trans', 'caff']],
  ['Carbohydrates & Fats', ['fib', 'sug', 'om3', 'chol']],
  ['Minerals', ['pot', 'calc', 'iron', 'mag', 'zinc']],
  ['Vitamins', ['vitA', 'vitC', 'vitD', 'vitE', 'vitK', 'b12', 'fol']],
  ['Other', ['alc']],
];
const QUICK_KEYS = ['kcal', 'p', 'f', 'c', 'fib', 'sod'];

function fmtN(k, v) {
  if (v == null || !Number.isFinite(v)) return '—';
  let d = NUT[k] ? NUT[k].dec : 0;
  if (Math.abs(v) >= 100) d = 0;
  else if (Math.abs(v) >= 10) d = Math.min(d, 1);
  return fmt(v, v % 1 ? d : 0);
}

function entryN(e) {
  const out = {};
  if (e.quick) { for (const k of NKEYS) out[k] = +e[k] || 0; return out; }
  const mult = (e.grams || 0) / 100;
  for (const k of NKEYS) out[k] = (e.food.n[k] || 0) * mult;
  return out;
}
function dayTotals(k) {
  const t = Object.fromEntries(NKEYS.map((x) => [x, 0]));
  for (const e of S.log[k] || []) { const n = entryN(e); for (const x of NKEYS) t[x] += n[x]; }
  return t;
}
const hasNutrient = (e, k) => (e.quick ? QUICK_KEYS.includes(k) && e[k] != null && e[k] !== '' : e.food.n[k] != null && !(e.food.estimatedNutrients || []).includes(k) && !(e.food.source === 'common' && S.enrich[e.food.id]?.legacyN?.[k] != null) && !(e.food.source === 'common' && S.enrich[e.food.id]?.matchVersion !== 2 && S.enrich[e.food.id]?.n?.[k] != null));
const isComplete = (k) => S.completeDays?.[k] === true;
const REPORT_COVERAGE = 0.8;

/** Daily-average totals for a set of days, plus how much of the calories eaten had data for each nutrient. */
function nutrientStats(days) {
  const logged = days.filter(isLogged);
  const total = Object.fromEntries(NKEYS.map((k) => [k, 0]));
  const known = Object.fromEntries(NKEYS.map((k) => [k, 0]));
  let weight = 0;
  for (const d of logged) {
    for (const e of S.log[d]) {
      const n = entryN(e);
      const w = Math.max(n.kcal, 1);
      weight += w;
      for (const k of NKEYS) { total[k] += n[k]; if (hasNutrient(e, k)) known[k] += w; }
    }
  }
  const avg = {}, cov = {};
  for (const k of NKEYS) { avg[k] = logged.length ? total[k] / logged.length : 0; cov[k] = weight ? known[k] / weight : 0; }
  return { days: logged.length, avg, cov };
}

/** Which foods supplied a nutrient over a set of days. */
function contributors(k, days) {
  const map = new Map();
  let sum = 0;
  for (const d of days) for (const e of S.log[d] || []) {
    const v = entryN(e)[k];
    if (!v) continue;
    sum += v;
    const id = e.quick ? 'quick:' + (e.name || 'Quick add') : e.food.id;
    const cur = map.get(id) || { name: e.quick ? e.name || 'Quick add' : e.food.name, v: 0, n: 0, food: e.quick ? null : e.food };
    cur.v += v; cur.n++;
    map.set(id, cur);
  }
  return [...map.values()].sort((a, b) => b.v - a.v).map((x) => ({ ...x, share: sum ? x.v / sum : 0 }));
}

/* Reference intakes (Health Canada Dietary Reference Intakes, adults) */
function referenceTargets() {
  const male = S.profile.sex !== 'female';
  const a = age();
  const kcal = targets().kcal;
  return {
    sod: { type: 'limit', v: 2300, src: 'Chronic disease risk reduction intake' },
    sat: { type: 'limit', v: Math.round((kcal * 0.1) / 9), src: 'Less than 10% of calories' },
    asug: { type: 'limit', v: Math.round((kcal * 0.1) / 4), src: 'Less than 10% of calories' },
    trans: { type: 'limit', v: 2, src: 'Keep as low as possible' },
    caff: { type: 'limit', v: 400, src: 'Health Canada maximum for adults' },
    fib: { type: 'goal', v: male ? (a > 50 ? 30 : 38) : (a > 50 ? 21 : 25), src: 'Adequate Intake' },
    om3: { type: 'goal', v: male ? 1.6 : 1.1, src: 'Adequate Intake' },
    pot: { type: 'goal', v: male ? 3400 : 2600, src: 'Adequate Intake' },
    calc: { type: 'goal', v: a > 70 || (!male && a > 50) ? 1200 : 1000, ul: a > 50 ? 2000 : 2500, src: 'Recommended Dietary Allowance' },
    iron: { type: 'goal', v: male || a > 50 ? 8 : 18, ul: 45, src: 'Recommended Dietary Allowance' },
    mag: { type: 'goal', v: male ? (a > 30 ? 420 : 400) : (a > 30 ? 320 : 310), src: 'Recommended Dietary Allowance' },
    zinc: { type: 'goal', v: male ? 11 : 8, ul: 40, src: 'Recommended Dietary Allowance' },
    vitA: { type: 'goal', v: male ? 900 : 700, src: 'Recommended Dietary Allowance' },
    vitC: { type: 'goal', v: male ? 90 : 75, ul: 2000, src: 'Recommended Dietary Allowance' },
    vitD: { type: 'goal', v: a > 70 ? 20 : 15, ul: 100, src: 'Recommended Dietary Allowance' },
    vitE: { type: 'goal', v: 15, src: 'Recommended Dietary Allowance' },
    vitK: { type: 'goal', v: male ? 120 : 90, src: 'Adequate Intake' },
    b12: { type: 'goal', v: 2.4, src: 'Recommended Dietary Allowance' },
    fol: { type: 'goal', v: 400, src: 'Recommended Dietary Allowance' },
  };
}
function nutrientTargets() {
  const T = referenceTargets();
  for (const [k, v] of Object.entries(S.nutrientTargets || {})) {
    if (!(v > 0)) continue;
    T[k] = { ...(T[k] || { type: 'goal' }), v, src: 'Custom target', custom: true };
  }
  return T;
}
/** ok | warn | over | met | low | none */
function nutrientState(t, v) {
  if (!t) return 'none';
  const pct = v / t.v;
  if (t.type === 'limit') return pct > 1 ? 'over' : pct >= 0.8 ? 'warn' : 'ok';
  if (t.ul && v > t.ul) return 'over';
  return pct >= 1 ? 'met' : 'low';
}

/* ---- built-in foods: attach micronutrients from the best-matching USDA generic food ---- */
function applyEnrichment(food) {
  const en = S.enrich[food.id];
  if (!en || en.matchVersion !== 2 || !en.n) return food;
  const applied = [];
  for (const [k, v] of Object.entries(en.n)) if (food.n[k] == null) { food.n[k] = v; applied.push(k); }
  food.enrichedFrom = en.match;
  food.estimatedNutrients = [...new Set([...(food.estimatedNutrients || []), ...applied])];
  return food;
}
function bestUsdaMatch(food, cands) {
  const qt = toks(food.name.replace(/\(.*?\)/g, ''));
  let best = null, bestScore = -Infinity;
  for (const c of cands) {
    if (!c.n || !c.n.kcal) continue;
    const kr = c.n.kcal / Math.max(food.n.kcal, 1);
    if (food.n.kcal > 20 && (kr < 0.9 || kr > 1.1)) continue;
    if (food.n.p > 3 && (c.n.p / food.n.p < 0.8 || c.n.p / food.n.p > 1.25)) continue;
    const ct = toks(c.name);
    if (!qt.every((t) => ct.includes(t))) continue;
    let s = 0;
    for (const t of qt) s += ct.includes(t) ? 2 : ct.some((w) => w.startsWith(t) || t.startsWith(w)) ? 1 : 0;
    s -= Math.abs(1 - kr) * 4 + ct.length * 0.08;
    if (s > bestScore) { bestScore = s; best = c; }
  }
  return bestScore >= 2 ? best : null;
}
const enrichInFlight = new Map();
function enrichCommon(food) {
  if (food.source !== 'common') return Promise.resolve(food);
  if (S.enrich[food.id]?.matchVersion === 2) return Promise.resolve(applyEnrichment(food));
  if (enrichInFlight.has(food.id)) return enrichInFlight.get(food.id);
  const q = food.name.replace(/\(.*?\)/g, '').replace(/,/g, ' ').replace(/\s+/g, ' ').trim();
  const p = api.usdaGeneric(q, S.settings.usdaKey).then((cands) => {
    const m = bestUsdaMatch(food, cands);
    const n = {};
    if (m) for (const k of MICRO_KEYS) if (m.n[k] != null && food.n[k] == null) n[k] = m.n[k];
    const legacyN = S.enrich[food.id]?.legacyN || (S.enrich[food.id]?.matchVersion !== 2 ? S.enrich[food.id]?.n : null);
    S.enrich[food.id] = m ? { n, match: m.name, matchId: m.id, matchVersion: 2, ...(legacyN ? { legacyN } : {}) } : { none: true, matchVersion: 2, ...(legacyN ? { legacyN } : {}) };
    save();
    return applyEnrichment(food);
  }).finally(() => enrichInFlight.delete(food.id));
  enrichInFlight.set(food.id, p);
  return p;
}

/* ---- fill in nutrients for foods logged before full tracking existed ---- */
const backfill = { running: false, done: 0, total: 0 };
function pendingBackfill() {
  const ids = new Set();
  for (const list of Object.values(S.log)) for (const e of list) {
    if (e.quick || e.food.source === 'custom' || S.backfilled[e.food.id]) continue;
    ids.add(e.food.id);
  }
  return ids;
}
async function fetchMicros(food) {
  const [src, ...rest] = food.id.split(':');
  const code = rest.join(':');
  if (src === 'usda') return (await api.usdaFood(code, S.settings.usdaKey)).n;
  if (src === 'off') { const f = await api.offBarcode(code); return f ? f.n : null; }
  if (src === 'cnf') return (await api.cnfFood(code, food.name)).n;
  if (src === 'common') {
    const base = COMMON_FOODS.find((x) => x.id === food.id);
    if (!base) return null;
    await enrichCommon(base);
    return base.n;
  }
  return null;
}
async function runBackfill() {
  if (backfill.running) return;
  const ids = [...pendingBackfill()].slice(0, 200);
  if (!ids.length) return;
  backfill.running = true;
  backfill.done = 0;
  backfill.total = ids.length;
  const byId = new Map();
  for (const list of Object.values(S.log)) for (const e of list) if (!e.quick && ids.includes(e.food.id)) (byId.get(e.food.id) || byId.set(e.food.id, []).get(e.food.id)).push(e);
  const queue = [...ids];
  const worker = async () => {
    while (queue.length) {
      const id = queue.shift();
      const entries = byId.get(id) || [];
      try {
        const fresh = await fetchMicros(entries[0].food);
        if (fresh) {
          // Keep logged macros and reported micronutrients. A common-food match remains an estimate.
          const update = (food) => {
            for (const k of MICRO_KEYS) if (fresh[k] != null && food.n[k] == null) {
              food.n[k] = fresh[k];
              if (id.startsWith('common:')) food.estimatedNutrients = [...new Set([...(food.estimatedNutrients || []), k])];
            }
          };
          for (const e of entries) update(e.food);
          if (S.foodStats[id] && S.foodStats[id].food) update(S.foodStats[id].food);
        }
        S.backfilled[id] = true;
      } catch { /* network problem: leave it for next time */ }
      backfill.done++;
      const el = $('#bfStatus');
      if (el) el.textContent = `Completing nutrient data… ${backfill.done} of ${backfill.total}`;
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  backfill.running = false;
  save();
  if (!modalStack.length) render();
}

/* ---------------- analytics: trend weight & expenditure ---------------- */
let memo = { ver: -1 };
/** Exact age from the birthday when known, otherwise from the birth year. */
function age() {
  const b = S.profile.birthday;
  if (b) {
    const d = parseKey(b), n = new Date();
    let a = n.getFullYear() - d.getFullYear();
    if (n.getMonth() < d.getMonth() || (n.getMonth() === d.getMonth() && n.getDate() < d.getDate())) a--;
    return a;
  }
  return new Date().getFullYear() - (S.profile.birthYear || 1990);
}
/** Resting metabolic rate. Katch-McArdle (lean-mass based) when body fat is known, else Mifflin-St Jeor. */
function bmrInfo(kg) {
  kg = kg || latestWeight() || 75;
  const bf = S.profile.bodyFat;
  if (bf > 3 && bf < 60) return { v: Math.round(370 + 21.6 * kg * (1 - bf / 100)), formula: 'Katch-McArdle' };
  return { v: Math.round(10 * kg + 6.25 * S.profile.heightCm - 5 * age() + (S.profile.sex === 'female' ? -161 : 5)), formula: 'Mifflin-St Jeor' };
}
function latestWeight() {
  const ks = Object.keys(S.weights).filter((k) => k <= today() && Number.isFinite(S.weights[k]) && S.weights[k] > 0).sort();
  return ks.length ? S.weights[ks[ks.length - 1]] : null;
}
function firstWeight() {
  const ks = Object.keys(S.weights).filter((k) => k <= today() && Number.isFinite(S.weights[k]) && S.weights[k] > 0).sort();
  return ks.length ? S.weights[ks[0]] : null;
}
function estimateTDEE(kg) {
  kg = kg || latestWeight() || 75;
  return Math.round(bmrInfo(kg).v * (S.profile.activity || 1.4));
}

function analytics() {
  if (memo.ver === dataVer && memo.day === today()) return memo;
  const td = today();
  // trend weight: EMA (α = 0.1) over daily weights, linearly interpolated between weigh-ins
  const ws = Object.entries(S.weights).filter(([k, v]) => k <= td && Number.isFinite(v) && v > 0).sort(([a], [b]) => (a < b ? -1 : 1));
  const trend = new Map();
  const trendArr = [];
  if (ws.length) {
    let idx = 0, t = ws[0][1];
    const end = ws[ws.length - 1][0] > td ? ws[ws.length - 1][0] : td;
    for (let k = ws[0][0]; k <= end; k = addDays(k, 1)) {
      while (idx + 1 < ws.length && ws[idx + 1][0] <= k) idx++;
      let w = null;
      if (ws[idx][0] === k) w = ws[idx][1];
      else if (idx + 1 < ws.length) {
        const [ka, wa] = ws[idx], [kb, wb] = ws[idx + 1];
        w = wa + ((wb - wa) * daysBetween(ka, k)) / daysBetween(ka, kb);
      }
      if (w != null) t = k === ws[0][0] ? w : t + 0.1 * (w - t);
      trend.set(k, t);
      trendArr.push({ k, t, scale: S.weights[k] ?? null });
    }
  }
  const intake = new Map();
  for (const k of Object.keys(S.completeDays || {})) if (k < td && isComplete(k)) intake.set(k, dayTotals(k).kcal);

  // adaptive expenditure: nudge toward (avg intake − energy stored in trend change) each day
  const E0 = S.goals.initialTDEE || estimateTDEE(ws.length ? ws[0][1] : null);
  const firstLog = [...intake.keys()].sort()[0];
  const firstTrend = trendArr[0]?.k;
  let start = [firstLog, firstTrend].filter(Boolean).sort()[0] || td;
  if (daysBetween(start, td) > 400) start = addDays(td, -400);
  const expArr = [];
  let E = E0;
  const WIN = 14;
  for (let k = start; k <= td; k = addDays(k, 1)) {
    if (trend.has(k) && firstTrend) {
      const wStart = addDays(k, -(WIN - 1));
      const recentWeights = ws.filter(([day]) => day >= wStart && day <= k);
      if (recentWeights.length >= 2) {
        const from = recentWeights[0][0], to = recentWeights.at(-1)[0];
        const span = daysBetween(from, to);
        let n = 0, sum = 0;
        for (let j = from; j <= to; j = addDays(j, 1)) if (intake.has(j)) { n++; sum += intake.get(j); }
        if (n >= 4 && span >= 6) {
          const raw = clamp(sum / n - ((trend.get(to) - trend.get(from)) * 7700) / span, 900, 6500);
          E += 0.1 * (n / WIN) * (raw - E);
        }
      }
    }
    expArr.push({ k, E });
  }
  const trendNow = trendArr.length ? trend.get(td) ?? trendArr[trendArr.length - 1].t : null;
  memo = { ver: dataVer, day: td, trend, trendArr, intake, expArr, E: Math.round(E), E0, trendNow };
  return memo;
}
function loggingStreak() {
  let k = isLogged(today()) ? today() : addDays(today(), -1);
  let n = 0;
  while (isLogged(k)) { n++; k = addDays(k, -1); }
  return n;
}

/* ---------------- targets ---------------- */
const PROTEIN_LEVELS = {
  low: { label: 'Low', gPerLb: 0.7, desc: '0.7 g per lb' },
  moderate: { label: 'Moderate', gPerLb: 0.85, desc: '0.85 g per lb' },
  high: { label: 'High', gPerLb: 1.0, desc: '1.0 g per lb' },
  extra: { label: 'Extra high', gPerLb: 1.2, desc: '1.2 g per lb' },
};
const DIETS = {
  balanced: { label: 'Balanced', desc: '~30% of calories from fat' },
  lowfat: { label: 'Low fat', desc: '~20% of calories from fat' },
  lowcarb: { label: 'Low carb', desc: '~45% of calories from fat' },
  keto: { label: 'Keto', desc: 'Carbs fixed at 30 g' },
};
const RATES = { lose: [0.25, 0.5, 0.75, 1.0], gain: [0.1, 0.25, 0.5], maintain: [0] };

function weeklyChangeKg(goals, kg) {
  if (goals.type === 'maintain') return 0;
  return (goals.type === 'lose' ? -1 : 1) * (goals.rate / 100) * kg;
}
function computeTargets(E, kg, goals = S.goals) {
  kg = kg || latestWeight() || 75;
  let kcal = E + (weeklyChangeKg(goals, kg) * 7700) / 7;
  kcal = Math.max(Math.round(kcal / 10) * 10, S.profile.sex === 'female' ? 1200 : 1400);
  const p = Math.round((kg / KG_PER_LB) * PROTEIN_LEVELS[goals.protein].gPerLb);
  let f, c;
  if (goals.diet === 'keto') {
    c = 30;
    f = Math.max(0, (kcal - p * 4 - c * 4) / 9);
  } else {
    const pct = { balanced: 0.3, lowfat: 0.2, lowcarb: 0.45 }[goals.diet] ?? 0.3;
    f = (kcal * pct) / 9;
    c = Math.max(0, (kcal - p * 4 - f * 9) / 4);
  }
  return { kcal, p, c: Math.round(c), f: Math.round(f) };
}
function baseTargets() {
  if (S.goals.manual) return S.goals.manualTargets;
  if (S.goals.targets) return S.goals.targets;
  const a = analytics();
  return computeTargets(a.E, a.trendNow);
}
const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const dowIndex = (k) => (parseKey(k).getDay() + 6) % 7;
/** Day weights normalised so the weekly average stays at the base target. */
function scheduleFactors() {
  const sch = S.goals.schedule;
  if (!sch || !sch.enabled || !Array.isArray(sch.w) || sch.w.length !== 7) return null;
  const mean = sch.w.reduce((a, b) => a + b, 0) / 7;
  return mean > 0 ? sch.w.map((w) => w / mean) : null;
}
/** Targets for a given day (calorie schedule aware). Without a date: the base (weekly average) targets. */
function targets(dateKey) {
  const t = baseTargets();
  const fac = dateKey ? scheduleFactors() : null;
  if (!fac) return t;
  const f = fac[dowIndex(dateKey)];
  if (Math.abs(f - 1) < 0.001) return t;
  const kcal = Math.round((t.kcal * f) / 10) * 10;
  const fat = Math.round(t.f * f);
  // protein stays fixed; carbs absorb the rest of the calorie change
  const c = Math.max(0, Math.round(t.c + (kcal - t.kcal - (fat - t.f) * 9) / 4));
  return { kcal, p: t.p, f: fat, c };
}
function checkinDue() {
  if (S.goals.manual) return false;
  return !S.goals.lastCheckin || daysBetween(S.goals.lastCheckin, today()) >= 7;
}
function checkinQuality() {
  const td = today(), start = addDays(td, -14);
  const weighIns = Object.keys(S.weights).filter((k) => k >= start && k <= td && Number.isFinite(S.weights[k]) && S.weights[k] > 0).sort();
  const from = weighIns[0], to = weighIns.at(-1);
  const days = Object.keys(S.completeDays || {}).filter((k) => k >= start && k < td && isComplete(k) && (!from || (k >= from && k <= to)));
  return { days: days.length, weighIns: weighIns.length, ready: days.length >= 4 && weighIns.length >= 2 && daysBetween(weighIns[0], weighIns.at(-1)) >= 6 };
}

/* ---------------- food glyph ---------------- */
// A tiny ring showing where a food's calories come from (protein / fat / carbs).
function avatar(food, size = '') {
  const px = size === 'sm' ? 22 : size === 'lg' ? 40 : 28;
  const st = size === 'lg' ? 6 : size === 'sm' ? 3.5 : 4.5;
  const n = food && food.n;
  const parts = n ? [{ value: (n.p || 0) * 4, color: 'var(--pro)' }, { value: (n.f || 0) * 9, color: 'var(--fat)' }, { value: (n.c || 0) * 4, color: 'var(--carb)' }] : [];
  return `<div class="fav">${Charts.donut(parts, px, st)}</div>`;
}
/* ---------------- food search engine ---------------- */
function norm(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ').replace(/[%]/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
}
/** Singular form: berries → berry, potatoes → potato, peaches → peach, eggs → egg. */
function stem(w) {
  if (w.length <= 3 || /\d/.test(w)) return w;
  if (w.endsWith('ies') && w.length > 4) return w.slice(0, -3) + 'y';
  if (/(oes|ches|shes|sses|xes|zes)$/.test(w)) return w.slice(0, -2);
  if (w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us')) return w.slice(0, -1);
  return w;
}
function toks(s) { return norm(s).split(' ').filter(Boolean).map(stem); }
// Words that describe how much or how, not what — dropped from queries so "cup of coffee" finds Coffee.
const STOP_WORDS = new Set(['a', 'an', 'the', 'of', 'and', 'with', 'in', 'on', 'for', 'some', 'my', 'cup', 'cups', 'slice', 'slices', 'piece', 'pieces', 'serving', 'servings', 'bowl', 'glass', 'plate', 'handful', 'tbsp', 'tsp', 'tablespoon', 'teaspoon', 'oz', 'g', 'gram', 'grams']);
const QUERY_SYNONYMS = { pb: 'peanut butter', pbj: 'peanut butter jelly', oj: 'orange juice', evoo: 'olive oil', bbq: 'barbecue', mac: 'macaroni', choc: 'chocolate' };
function queryToks(q) {
  const words = norm(q).split(' ').filter(Boolean).flatMap((w) => (QUERY_SYNONYMS[w] ? QUERY_SYNONYMS[w].split(' ') : [w]));
  let kept = words.filter((w) => !STOP_WORDS.has(w));
  if (kept.length > 1) kept = kept.filter((w) => w.length > 1 || /\d/.test(w)); // "pb & j" → peanut butter
  return (kept.length ? kept : words).map(stem);
}
function lev(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}
const idxCache = new WeakMap();
function indexOf(food) {
  let ix = idxCache.get(food);
  if (!ix) {
    ix = { name: norm(food.name), nameW: toks(food.name), altW: toks(`${food.aliases || ''} ${food.brand || ''}`) };
    idxCache.set(food, ix);
  }
  return ix;
}
function scoreFood(food, qTokens, qNorm) {
  const ix = indexOf(food);
  let total = 0;
  for (const qt of qTokens) {
    let best = 0;
    const tryW = (w, mult) => {
      let s = 0;
      if (w === qt) s = 10;
      else if (w.startsWith(qt)) s = 8 - Math.min(2, (w.length - qt.length) * 0.25);
      else if (qt.length >= 3 && w.includes(qt)) s = 4.5;
      // Typos: same first letter only, so "potatoes" doesn't match "tomato".
      else if (qt.length >= 4 && w.length >= 3 && w[0] === qt[0] && lev(w, qt, qt.length >= 7 ? 2 : 1) <= (qt.length >= 7 ? 2 : 1)) s = 4;
      else if (qt.startsWith(w) && w.length >= 4) s = 3;
      if (s * mult > best) best = s * mult;
    };
    for (const w of ix.nameW) tryW(w, 1);
    for (const w of ix.altW) tryW(w, 0.75);
    if (!best) return 0;
    total += best;
  }
  if (ix.name === qNorm) total += 12;
  else if (ix.name.startsWith(qNorm)) total += 6;
  if (ix.nameW[0] === qTokens[0]) total += 3;
  total -= ix.nameW.length * 0.35;
  const st = S.foodStats[food.id];
  if (st) total += Math.min(10, Math.log2(st.count + 1) * 3);
  if (S.favorites.includes(food.id)) total += 4;
  if (food.ca && canada()) total += 1.5;
  if (food.n && foodIssues(food).length) total -= 3;
  if (food.source !== "custom" && customVersionsOf(food).length) total -= 6; // your saved version ranks first
  return total;
}
function rankFoods(list, q, limit = 50) {
  const qt = queryToks(q);
  const qn = qt.join(' ');
  if (!qt.length) return [];
  return list.map((f) => ({ f, s: scoreFood(f, qt, qn) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, limit).map((x) => x.f);
}
/**
 * Online results arrive in each service's own order. Rank them with the same scorer (keeping
 * non-matching hits at the end, since the service matched them for a reason) and drop duplicates:
 * same barcode, or same name + brand. When two records collide, keep the more complete one.
 */
function rankOnline(list, q, exclude = new Set()) {
  const qt = queryToks(q), qn = qt.join(' ');
  const best = new Map();
  list.forEach((f, i) => {
    if (exclude.has(f.id) || supersededIds().has(f.id)) return;
    const key = MacroNutrition.gtinKey(f.barcode) || `${norm(f.name)}|${norm(f.brand)}`;
    const cur = best.get(key);
    if (!cur || MacroNutrition.completeness(f) > MacroNutrition.completeness(cur.f)) best.set(key, { f, i });
  });
  return [...best.values()]
    .map(({ f, i }) => ({ f, s: (qt.length ? scoreFood(f, qt, qn) : 0) + (f.local ? 2 : 0), i }))
    .sort((a, b) => (b.s > 0) - (a.s > 0) || b.s - a.s || a.i - b.i)
    .map((x) => x.f);
}
const issueCache = new WeakMap();
function foodIssues(food) {
  if (!food || !food.n) return [];
  let v = issueCache.get(food);
  if (!v) { v = MacroNutrition.qualityIssues(food); issueCache.set(food, v); }
  return v;
}
function highlight(name, q) {
  const out = esc(name);
  const words = norm(q).split(' ').filter((w) => w.length >= 2).sort((a, b) => b.length - a.length);
  if (!words.length) return out;
  const re = new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  return out.replace(re, '<mark>$1</mark>');
}
/* A custom food can replace the food it was made from ("supersedes"): the original then disappears
   from search, history, favourites and barcode matches, and the custom version shows instead. */
function supersededIds() {
  return new Set(S.customFoods.map((f) => f.supersedes).filter(Boolean));
}
function replacementFor(id) {
  return S.customFoods.find((f) => f.supersedes === id) || null;
}
/** Your own saved versions of a food that don't yet replace it. */
function customVersionsOf(food) {
  return food ? S.customFoods.filter((f) => f.id !== food.id && f.basedOn && f.basedOn.id === food.id && f.supersedes !== food.id) : [];
}
function myFoods() {
  const map = new Map();
  const gone = supersededIds();
  for (const f of S.customFoods) map.set(f.id, f);
  for (const [id, st] of Object.entries(S.foodStats)) if (!map.has(id) && !gone.has(id) && st.food) map.set(id, st.food);
  return [...map.values()];
}
function recentFoods(limit = 40) {
  const seen = new Set();
  return Object.entries(S.foodStats)
    .filter(([, st]) => st.food && st.count > 0)
    .sort((a, b) => b[1].last - a[1].last)
    .map(([id, st]) => replacementFor(id) || S.customFoods.find((c) => c.id === st.food.id) || st.food)
    .filter((f) => !seen.has(f.id) && seen.add(f.id))
    .slice(0, limit);
}
function findFoodById(id) {
  return replacementFor(id) || S.customFoods.find((f) => f.id === id) || S.foodStats[id]?.food || COMMON_FOODS.find((f) => f.id === id);
}
/** Make a custom food stand in for the original everywhere, carrying over its barcode and favourite. */
function supersede(custom, original) {
  if (!custom || !original || custom.id === original.id) return;
  custom.supersedes = original.id;
  if (!custom.barcode && original.barcode) custom.barcode = original.barcode;
  const i = S.favorites.indexOf(original.id);
  if (i >= 0) { if (S.favorites.includes(custom.id)) S.favorites.splice(i, 1); else S.favorites[i] = custom.id; }
  if (S.foodStats[custom.id]) S.foodStats[custom.id].food = snapshot(custom);
}
function snapshot(food) {
  const { id, source, name, brand, barcode, n, servings, ca, allergens, basedOn, note } = food;
  const out = { id, source, name, brand: brand || '', barcode: barcode || '', n: { ...n }, servings: servings.map((s) => ({ ...s })), ca: Boolean(ca) };
  if (allergens && allergens.length) out.allergens = [...allergens];
  if (basedOn) out.basedOn = basedOn;
  if (note) out.note = note;
  for (const key of ['packageSize', 'retrievedAt', 'energyEstimated', 'energyInconsistent', 'servingWarning', 'enrichedFrom', 'estimatedNutrients', 'missing', 'filledFrom', 'supersedes', 'volumeMl']) {
    if (food[key] != null) out[key] = Array.isArray(food[key]) ? [...food[key]] : food[key];
  }
  return out;
}
function defaultServing(food) {
  const st = S.foodStats[food.id];
  if (st && st.servingLabel) {
    const i = food.servings.findIndex((s) => s.label === st.servingLabel);
    if (i >= 0) return { idx: i, qty: st.qty || 1 };
  }
  const i = food.servings.findIndex((s) => s.label !== 'g' && s.label !== 'oz');
  if (i >= 0) return { idx: i, qty: 1 };
  return { idx: Math.max(0, food.servings.findIndex((s) => s.label === 'g')), qty: 100 };
}
function servingText(food, idx, qty) {
  const s = food.servings[idx];
  if (!s) return '';
  if (s.label === 'g') return `${fmt(qty, qty % 1 ? 1 : 0)} g`;
  if (s.label === 'oz') return `${fmt(qty, qty % 1 ? 2 : 0)} oz`;
  return `${fmt(qty, qty % 1 ? 2 : 0)} × ${s.label}`;
}
const SOURCE_LABEL = { common: 'Common', usda: 'USDA', off: 'Open Food Facts', custom: 'Custom', cnf: 'Health Canada', recipe: 'Recipe' };
const sourceChip = (src) => `<span class="chip ${Object.hasOwn(SOURCE_LABEL, src) ? esc(src) : ''}">${esc(SOURCE_LABEL[src] || src)}</span>`;

/* Canadian Nutrient File: name list loaded lazily, nutrients fetched on select */
let cnfFoods = null;
let cnfLoading = null;
function loadCnf() {
  if (cnfFoods || cnfLoading) return cnfLoading;
  cnfLoading = api.cnfList().then((list) => {
    cnfFoods = list.map(([code, name]) => ({ id: 'cnf:' + code, source: 'cnf', cnfCode: code, name, brand: 'Health Canada', n: null, servings: [{ label: 'g', g: 1 }, { label: 'oz', g: 28.3495 }] }));
    if (FS && FS.tab === 'search') fsBuildResults();
  }).catch(() => { cnfFoods = []; });
  return cnfLoading;
}
async function ensureCnfDetails(food) {
  if (food.source !== 'cnf' || food.n) return food;
  const full = await api.cnfFood(food.cnfCode, food.name);
  food.n = full.n;
  food.servings = full.servings;
  return food;
}

/* online caches */
const onlineCache = new Map();
const barcodeCache = new Map();
async function searchOnline(q) {
  const key = `${S.settings.region}|${q.toLowerCase().trim()}`;
  if (onlineCache.has(key)) return onlineCache.get(key);
  const [usda, off] = await Promise.allSettled([api.usdaSearch(q, S.settings.usdaKey), api.offSearch(q, S.settings.region)]);
  const res = {
    usda: usda.status === 'fulfilled' ? usda.value : [],
    off: off.status === 'fulfilled' ? off.value : [],
    usdaErr: usda.status === 'rejected' ? clean(usda.reason) : null,
    offErr: off.status === 'rejected' ? clean(off.reason) : null,
  };
  if (!res.usdaErr && !res.offErr) onlineCache.set(key, res);
  return res;
}
async function lookupBarcode(raw) {
  const code = String(raw).replace(/\D/g, '');
  if (!MacroNutrition.validGtin(code)) return { food: null, code, err: 'Enter a valid 8, 12, 13 or 14 digit barcode.' };
  let local = myFoods().filter((f) => f.barcode && MacroNutrition.sameGtin(f.barcode, code));
  // Your own version of a scanned product wins over the original it was made from.
  const mine = local.filter((f) => f.source === 'custom' || f.source === 'recipe');
  if (mine.length && local.length > mine.length) local = local.filter((f) => mine.includes(f) || !mine.some((c) => c.basedOn && c.basedOn.id === f.id));
  if (local.length > 1) return { food: null, matches: local, code };
  if (local.length) return { food: local[0], code };
  if (barcodeCache.has(code)) return { food: barcodeCache.get(code), code };
  // Ask both databases at once and combine: one source often has the label the other is missing.
  const [off, usda] = await Promise.allSettled([api.offBarcode(code), api.usdaBarcode(code, S.settings.usdaKey)]);
  const food = MacroNutrition.mergeProducts(off.value || null, usda.value || null);
  const err = food ? null : off.status === 'rejected' && usda.status === 'rejected' ? friendlyNetError(off.reason) : null;
  if (food) barcodeCache.set(code, food);
  return { food, code, err };
}
/** Electron's raw network errors ("Error invoking remote method…: TypeError: fetch failed") in plain words. */
function friendlyNetError(e) {
  const s = String(e?.message || e || '').replace(/^Error invoking remote method '[^']+': (Error: )?/, '');
  if (/fetch failed|ENOTFOUND|ECONNREFUSED|ECONNRESET|network|aborted|ETIMEDOUT/i.test(s)) return 'Couldn’t reach it — you may be offline.';
  if (/429|rate limit/i.test(s)) return 'Too many searches for now (rate limit). Add your own USDA key in Settings or try again later.';
  return s;
}
const clean = friendlyNetError;

/* ---------------- logging ---------------- */
function bumpStats(food, servingLabel, qty) {
  const st = S.foodStats[food.id] || { count: 0 };
  S.foodStats[food.id] = { ...st, count: st.count + 1, last: Date.now(), food: snapshot(food), servingLabel, qty };
}
function addEntry(date, entry) { (S.log[date] = S.log[date] || []).push(entry); delete S.completeDays[date]; save(); }
function removeEntry(date, id) {
  const list = S.log[date] || [];
  const i = list.findIndex((e) => e.id === id);
  if (i < 0) return null;
  const [e] = list.splice(i, 1);
  if (!list.length) delete S.log[date];
  delete S.completeDays[date];
  save();
  return e;
}
function sortedEntries(date) { return [...(S.log[date] || [])].sort((a, b) => (a.time || '').localeCompare(b.time || '')); }
const entryName = (e) => (e.quick ? e.name || 'Quick add' : e.food.name);

/* ---------------- UI infra ---------------- */
function toast(msg, opts = {}) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span class="ti">${icon(opts.icon || 'check')}</span><span>${esc(msg)}</span>${opts.undo ? '<button>Undo</button>' : ''}`;
  $('#toasts').appendChild(el);
  const kill = () => { el.classList.add('out'); setTimeout(() => el.remove(), 260); };
  if (opts.undo) el.querySelector('button').onclick = () => { opts.undo(); kill(); };
  setTimeout(kill, opts.undo ? 5000 : 2600);
  while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove();
}

const modalStack = [];
function openModal(html, { size = '', onKey, onClose } = {}) {
  const bd = document.createElement('div');
  bd.className = 'modal-backdrop';
  const m = document.createElement('div');
  m.className = `modal ${size}`;
  m.innerHTML = html;
  document.body.append(bd, m);
  const rec = { bd, m, onKey, onClose };
  modalStack.push(rec);
  bd.addEventListener('mousedown', () => closeModal(rec));
  m.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeModal(rec); });
  return m;
}
function closeModal(rec = modalStack[modalStack.length - 1]) {
  if (!rec) return;
  const i = modalStack.indexOf(rec);
  if (i >= 0) modalStack.splice(i, 1);
  rec.bd.remove();
  rec.m.remove();
  Charts.tip(null);
  rec.onClose && rec.onClose();
}

document.addEventListener('keydown', (e) => {
  const top = modalStack[modalStack.length - 1];
  if (e.key === 'Escape' && top) { e.preventDefault(); closeModal(top); return; }
  if (top && top.onKey && top.onKey(e)) return;
  if (!S.onboarded) return;
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'k') { e.preventDefault(); if (!top) openFoodSearch({ date: route === 'log' ? logDate : today() }); }
  if ((e.ctrlKey || e.metaKey) && k === 'b') { e.preventDefault(); if (!top) openFoodSearch({ date: route === 'log' ? logDate : today(), tab: 'barcode' }); }
  if ((e.ctrlKey || e.metaKey) && k === 'w' && !top) { e.preventDefault(); openWeightModal(); }
  if ((e.ctrlKey || e.metaKey) && /^[1-9]$/.test(e.key) && !top) { const r = NAV_ROUTES()[+e.key - 1]; if (r) { e.preventDefault(); go(r); } }
  if ((e.ctrlKey || e.metaKey) && (e.key === '/' || e.key === '?') && !top) { e.preventDefault(); openShortcutsSheet(); }
  if ((e.ctrlKey || e.metaKey) && e.key === ',' && !top) { e.preventDefault(); go('settings'); }
});

// Generic hover tooltips: any element with data-tip
document.addEventListener('mouseover', (e) => {
  const t = e.target.closest('[data-tip]');
  if (t) { const r = t.getBoundingClientRect(); Charts.tip(esc(t.dataset.tip), r.left + r.width / 2, r.top); }
});
document.addEventListener('mouseout', (e) => { if (e.target.closest('[data-tip]')) Charts.tip(null); });

/* count-up numbers */
const countCache = new Map();
function animateCounts(root) {
  for (const el of $$('[data-count]', root)) {
    const to = parseFloat(el.dataset.count);
    const d = +(el.dataset.dec || 0);
    const key = el.dataset.key;
    const from = key && countCache.has(key) ? countCache.get(key) : 0;
    if (key) countCache.set(key, to);
    if (from === to || !Number.isFinite(to)) { el.textContent = fmt(to, d); continue; }
    const t0 = performance.now();
    const dur = 900;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      const ease = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(from + (to - from) * ease, d);
      if (p < 1) requestAnimationFrame(step);
    };
    el.textContent = fmt(from, d);
    requestAnimationFrame(step);
  }
}
const cnt = (v, key, d = 0) => `<span data-count="${Number.isFinite(v) ? v : 0}" data-dec="${d}" ${key ? `data-key="${key}"` : ''}>${fmt(v, d)}</span>`;

/* ---------------- popover menus ---------------- */
let openMenuEl = null;
function closeMenu() { if (openMenuEl) { openMenuEl.remove(); openMenuEl = null; } }
/** items: { label, icon, kbd, action, disabled } | { sep: true } | { header } */
function openMenu(anchor, items, { place = 'above-left', at = null } = {}) {
  closeMenu();
  const el = document.createElement('div');
  el.className = 'menu';
  el.innerHTML = items.map((it, i) => (it.sep ? '<div class="menu-sep"></div>'
    : it.header ? `<div class="menu-header">${esc(it.header)}</div>`
      : `<button class="menu-item" data-i="${i}" ${it.disabled ? 'disabled' : ''}>${it.icon ? icon(it.icon) : '<span class="menu-ic"></span>'}<span class="menu-label">${esc(it.label)}</span>${it.kbd ? `<kbd>${it.kbd}</kbd>` : ''}</button>`)).join('');
  document.body.appendChild(el);
  const r = at ? { top: at.y, bottom: at.y, left: at.x, right: at.x } : anchor.getBoundingClientRect();
  const mr = el.getBoundingClientRect();
  let top = place.startsWith('above') ? r.top - mr.height - 6 : r.bottom + 6;
  let left = place.endsWith('left') ? r.left : r.right - mr.width;
  top = clamp(top, 8, window.innerHeight - mr.height - 8);
  left = clamp(left, 8, window.innerWidth - mr.width - 8);
  el.style.top = top + 'px';
  el.style.left = left + 'px';
  el.addEventListener('click', (e) => {
    const b = e.target.closest('.menu-item');
    if (!b || b.disabled) return;
    const it = items[+b.dataset.i];
    closeMenu();
    it.action && it.action();
  });
  openMenuEl = el;
  return el;
}
document.addEventListener('mousedown', (e) => { if (openMenuEl && !e.target.closest('.menu') && !e.target.closest('#qaBtn')) closeMenu(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && openMenuEl) { e.stopPropagation(); closeMenu(); } }, true);

function copyDay(from, to) {
  const src = S.log[from] || [];
  if (!src.length) { toast(`Nothing logged on ${dayLabel(from).toLowerCase()}`, { icon: 'info' }); return; }
  const added = src.map((e) => ({ ...JSON.parse(JSON.stringify(e)), id: uid() }));
  for (const e of added) addEntry(to, e);
  render();
  toast(`Copied ${added.length} item${added.length === 1 ? '' : 's'} to ${dayLabel(to).toLowerCase()}`, { icon: 'copy', undo: () => { for (const e of added) removeEntry(to, e.id); render(); } });
}

function quickActions(anchor) {
  const day = route === 'log' ? logDate : today();
  const meals = (S.meals || []).slice(0, 6);
  openMenu(anchor, [
    { label: 'Log Food…', icon: 'search', kbd: 'Ctrl K', action: () => openFoodSearch({ date: day }) },
    { label: 'Scan Barcode…', icon: 'barcode', kbd: 'Ctrl B', action: () => openFoodSearch({ date: day, tab: 'barcode', camera: true }) },
    { label: 'Quick Add…', icon: 'bolt', action: () => openFoodSearch({ date: day, tab: 'quick' }) },
    { sep: true },
    { label: 'Log Weight…', icon: 'weight', kbd: 'Ctrl W', action: () => openWeightModal() },
    { label: 'Log Measurements…', icon: 'ruler', action: () => openWeightModal(today(), { measure: true }) },
    { sep: true },
    { header: 'Saved Meals' },
    ...(meals.length ? meals.map((m) => ({ label: m.name, icon: 'fork', action: () => logMeal(m, day) })) : [{ label: 'No saved meals yet', disabled: true }]),
    { label: `Copy Yesterday to ${dayLabel(day)}`, icon: 'copy', action: () => copyDay(addDays(day, -1), day) },
    { sep: true },
    { label: 'New Recipe…', icon: 'bowl', action: () => openRecipeModal(null) },
    { label: 'New Custom Food…', icon: 'edit', action: () => openCustomFoodModal(null) },
  ]);
}

/* ---------------- About, shortcuts, context menus ---------------- */
const APP_VERSION = '2.7.1';
function openAboutSheet() {
  openModal(`<div class="about">
      <button class="icon-btn about-x" data-close>${icon('x')}</button>
      <img src="../assets/icon.png" width="84" height="84" alt="">
      <h2>MacroTrack</h2>
      <div class="muted small">Version ${APP_VERSION}</div>
      <p>An adaptive nutrition coach. MacroTrack learns your real energy expenditure from what you eat and how your weight trends, and adjusts your targets every week.</p>
      <div class="about-grid">
        <div><b>Food data</b><span>Health Canada · Canadian Nutrient File<br>USDA FoodData Central<br>Open Food Facts (ODbL)</span></div>
        <div><b>Open source</b><span>Electron · Inter typeface (OFL)<br>ZXing barcode reader (Apache 2.0)</span></div>
      </div>
      <div class="muted xs">Your data is stored on this computer; optional sync mirrors it to your chosen folder.</div>
      <div class="row" style="justify-content:center;margin-top:14px"><button class="btn" data-shortcuts>Keyboard Shortcuts</button><button class="btn btn-primary" data-close>Done</button></div>
    </div>`, { size: 'small' }).addEventListener('click', (e) => { if (e.target.closest('[data-shortcuts]')) { closeModal(); openShortcutsSheet(); } });
}
function openShortcutsSheet() {
  const rows = [
    ['Search foods', 'Ctrl K'], ['Scan or enter a barcode', 'Ctrl B'], ['Log weight', 'Ctrl W'],
    ['Go to page 1–8 (Summary … Settings)', 'Ctrl 1–8'], ['Settings', 'Ctrl ,'], ['This list', 'Ctrl /'],
    ['Move through search results', '↑ ↓'], ['Jump to amount, then log', 'Enter'], ['Log instantly with default serving', 'Ctrl Enter'],
    ['More options on a log entry', 'Right-click'], ['Close a sheet or menu', 'Esc'],
  ];
  openModal(`<div class="modal-head"><h2>Keyboard Shortcuts</h2><div class="spacer"></div><button class="icon-btn ghost" data-close>${icon('x')}</button></div>
    <div class="modal-body" style="padding-top:8px">${rows.map(([l, k]) => `<div class="kb-row"><span>${l}</span><span class="kb">${k.split(' ').map((x) => `<kbd class="key">${x}</kbd>`).join('')}</span></div>`).join('')}</div>`, { size: 'small' });
}

/* right-click menus */
document.addEventListener('contextmenu', (e) => {
  if (e.target.closest('input, textarea')) return;
  e.preventDefault();
  if (modalStack.length || !S.onboarded) return;
  const at = { x: e.clientX, y: e.clientY };
  const entryEl = e.target.closest('.entry[data-id]');
  if (route === 'log' && entryEl && !logSel) {
    const k = logDate;
    const en = (S.log[k] || []).find((x) => x.id === entryEl.dataset.id);
    if (!en) return;
    openMenu(entryEl, [
      { label: 'Edit…', icon: 'edit', action: () => openFoodSearch({ date: k, edit: en }) },
      ...(en.quick ? [] : [{ label: 'Customize Food…', icon: 'copy', action: () => openCustomFoodModal(S.customFoods.find((x) => x.id === en.food.id) || null, { base: S.customFoods.find((x) => x.id === en.food.id) ? null : en.food, entry: en, entryDate: k, onSave: () => render() }) }]),
      { label: 'Log Again Now', icon: 'plus', action: () => { addEntry(k, { ...JSON.parse(JSON.stringify(en)), id: uid(), time: nowTime() }); render(); toast(`Logged ${entryName(en)} again`); } },
      { label: 'Copy to…', icon: 'calendar', action: () => openCopyToModal([en], k) },
      { label: 'Save as Meal…', icon: 'fork', action: () => openSaveMealModal([en], entryName(en)) },
      { sep: true },
      { label: 'Delete', icon: 'trash', action: () => { const r = removeEntry(k, en.id); render(); if (r) toast(`Deleted ${entryName(r)}`, { icon: 'trash', undo: () => { addEntry(k, r); render(); } }); } },
    ], { at, place: 'below-left' });
    return;
  }
  const wRow = e.target.closest('tr [data-act="edit"][data-k]') || (e.target.closest('tr') && e.target.closest('tr').querySelector('[data-act="edit"][data-k]'));
  if (route === 'weight' && wRow) {
    const d = wRow.dataset.k;
    openMenu(wRow, [
      { label: 'Edit Weigh-In…', icon: 'edit', action: () => openWeightModal(d) },
      { label: 'Add Measurements…', icon: 'ruler', action: () => openWeightModal(d, { measure: true }) },
      { sep: true },
      { label: 'Delete', icon: 'trash', action: () => { const v = S.weights[d]; delete S.weights[d]; save(); render(); toast('Weigh-in deleted', { icon: 'trash', undo: () => { S.weights[d] = v; save(); render(); } }); } },
    ], { at, place: 'below-left' });
  }
});
document.addEventListener('click', (e) => { if (e.target.closest('.side-brand')) openAboutSheet(); });

/* ---------------- routing ---------------- */
const NAV = [
  ['dashboard', 'Summary', 'dashboard'],
  ['log', 'Food Log', 'log'],
  ['nutrients', 'Nutrients', 'flask'],
  ['Insights'],
  ['weight', 'Weight', 'weight'],
  ['expenditure', 'Expenditure', 'expenditure'],
  ['strategy', 'Strategy', 'strategy'],
  ['Library'],
  ['foods', 'Foods', 'foods'],
  ['settings', 'Settings', 'settings'],
];
let route = 'dashboard';
let lastRendered = null;
let logDate = today();
let pageActions = {};
let draftGoals = null;
const NAV_ROUTES = () => NAV.filter((n) => n.length > 1).map((n) => n[0]);
function go(r) { if (r !== route) { draftGoals = null; logSel = null; } route = r; render(true); $('#main').scrollTop = 0; }

function renderNav() {
  const td0 = today();
  const todayItems = (S.log[td0] || []).length;
  const st0 = todayItems ? nutrientStats([td0]) : null;
  const T0 = st0 ? nutrientTargets() : {};
  const overLimit = st0 ? Object.keys(T0).filter((k) => T0[k].type === 'limit' && st0.cov[k] > 0 && st0.avg[k] > T0[k].v) : [];
  const extra = {
    log: todayItems ? `<span class="nav-count">${todayItems}</span>` : '',
    nutrients: overLimit.length ? `<span class="nav-badge warn" title="Over today: ${overLimit.map((k) => NUT[k].label).join(', ')}"></span>` : '',
    weight: S.weights[td0] ? '<span class="nav-check" title="Weighed in today">' + icon('check') + '</span>' : '',
    strategy: checkinDue() ? '<span class="nav-badge" title="Weekly check-in ready"></span>' : '',
  };
  let idx = 0;
  $('#navItems').innerHTML = NAV.map((n) => (n.length === 1
    ? `<div class="nav-label">${n[0]}</div>`
    : `<button class="nav-item ${route === n[0] ? 'active' : ''}" data-route="${n[0]}" title="${n[1]} (Ctrl+${++idx})">${icon(n[2])}<span>${n[1]}</span>${extra[n[0]] || ''}</button>`)).join('');
  const act = $('#navItems .nav-item.active');
  const sel = $('#navSel');
  if (act && sel) {
    sel.style.transform = `translateY(${act.offsetTop}px)`;
    sel.style.height = act.offsetHeight + 'px';
    sel.style.opacity = 1;
    requestAnimationFrame(() => sel.classList.add('ready'));
  } else if (sel) sel.style.opacity = 0;
  const a = analytics();
  const streak = loggingStreak();
  const td = today();
  const monday = addDays(td, -((parseKey(td).getDay() + 6) % 7));
  $('#sideCard').innerHTML = `
    <div class="side-foot-row"><button class="qa-btn" id="qaBtn" title="Quick Actions">${icon('plus')}</button>
    <button class="me-chip ${route === 'profile' ? 'active' : ''}" data-route="profile" title="Your profile">${avatarHtml(30)}
      <span class="me-text"><span class="me-name">${esc(S.profile.name || 'Profile')}</span><span class="me-sub">${a.trendNow != null ? `${fmtW(a.trendNow)} ${wUnit()}` : 'No weigh-ins'}${streak >= 2 ? ` · ${streak}d streak` : ''}</span></span>
    </button></div>
    <div class="week-dots">${Array.from({ length: 7 }, (_, i) => { const k = addDays(monday, i); return `<i class="${isLogged(k) ? 'on' : ''} ${k === td ? 'today' : ''}" data-tip="${dayLabel(k)}: ${isLogged(k) ? fmt(dayTotals(k).kcal) + ' kcal' : 'not logged'}"></i>`; }).join('')}</div>`;
  renderGlance();
}

/** Sidebar "at a glance": today's budget, watched nutrients and goal progress. */
function renderGlance() {
  const el = $('#sideGlance');
  if (!el) return;
  const td = today();
  const t = dayTotals(td);
  const tg = targets(td);
  const left = tg.kcal - t.kcal;
  const bar = (v, max, color, cls = '') => `<div class="sg-bar ${cls}"><i style="width:${max > 0 ? clamp(v / max, 0, 1) * 100 : 0}%;${color ? `background:${color}` : ''}"></i></div>`;
  const macro = (lbl, v, max, color) => `<div class="sg-mac"><span>${lbl}</span><b>${fmt(v)}<small> / ${fmt(max)} g</small></b>${bar(v, max, color)}</div>`;

  const st = (S.log[td] || []).length ? nutrientStats([td]) : null;
  const T = nutrientTargets();
  const pins = (S.settings.pinned || []).filter((k) => NUT[k] && T[k]).slice(0, 4);
  const nut = pins.map((k) => {
    const v = st ? st.avg[k] : 0;
    const known = st && st.cov[k] > 0;
    const state = known ? nutrientState(T[k], v) : 'none';
    return `<div class="sg-nut"><span>${NUT[k].label}</span><b class="${state === 'over' ? 'neg' : ''}">${known ? fmtN(k, v) : '—'}<small> / ${fmtN(k, T[k].v)} ${NUT[k].unit}</small></b><div class="nbar sg-bar ${known ? state : 'none'}"><i style="width:${known ? Math.min(v / T[k].v, 1) * 100 : 0}%"></i></div></div>`;
  }).join('');

  const g = goalInfo();
  const goal = g ? `<button class="sg-block" data-route="weight" title="Weight">
      <div class="sg-head"><span>Goal</span><span>${g.reached ? 'Reached' : `${Math.round(g.pct * 100)}%`}</span></div>
      <div class="sg-big">${fmtW(g.goal)}<small> ${wUnit()}</small></div>
      ${bar(g.pct, 1, 'var(--accent)')}
      <div class="sg-sub">${g.reached ? 'Nice work — set a new goal in Strategy.' : `${fmtW(Math.abs(g.remaining))} ${wUnit()} to go${g.eta ? ` · ${shortDate(g.eta)}` : ''}`}</div>
    </button>` : '';

  el.innerHTML = `
    <button class="sg-block" data-route="log" title="Food Log">
      <div class="sg-head"><span>Today</span><span>${fmt(t.kcal)} / ${fmt(tg.kcal)}</span></div>
      <div class="sg-big ${left < 0 ? 'neg' : ''}">${fmt(Math.abs(left))}<small> kcal ${left >= 0 ? 'left' : 'over'}</small></div>
      ${bar(t.kcal, tg.kcal, left < 0 ? 'var(--danger)' : 'var(--cal)')}
      <div class="sg-macs">${macro('Protein', t.p, tg.p, 'var(--pro)')}${macro('Fat', t.f, tg.f, 'var(--fat)')}${macro('Carbs', t.c, tg.c, 'var(--carb)')}</div>
    </button>
    ${nut ? `<button class="sg-block sg-nuts" data-route="nutrients" title="Nutrients"><div class="sg-head"><span>Watching</span></div>${nut}</button>` : ''}
    ${goal}`;
}
const PAGE_TITLES = { profile: 'Profile', dashboard: 'Summary', log: 'Food Log', nutrients: 'Nutrients', weight: 'Weight', expenditure: 'Expenditure', strategy: 'Strategy', foods: 'Foods', settings: 'Settings' };
function renderTopbar() {
  $('#tbTitle').textContent = PAGE_TITLES[route] || '';
  $('#tbRight').innerHTML = `
    <button class="tb-btn" id="tbWeigh" title="Log Weight (Ctrl+W)">${icon('weight')}</button>
    <button class="tb-btn" id="tbAdd" title="Log Food (Ctrl+K)">${icon('plus')}</button>`;
  $('#tbWeigh').onclick = () => openWeightModal();
  $('#tbAdd').onclick = () => openFoodSearch({ date: route === 'log' ? logDate : today() });
}
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
const resolvedTheme = () => (S.settings.theme === 'auto' ? (darkQuery.matches ? 'dark' : 'light') : S.settings.theme);
function applyTheme() {
  const t = resolvedTheme();
  document.documentElement.dataset.theme = t;
  if (api.setTheme) api.setTheme(t);
}
darkQuery.addEventListener('change', () => { if (S.settings.theme === 'auto') { applyTheme(); render(); } });

function render(nav = false) {
  Charts.tip(null);
  const main = $('#main');
  const app = $('.app');
  if (!S.onboarded) {
    app.classList.add('bare');
    renderOnboarding();
    return;
  }
  app.classList.remove('bare');
  main.classList.toggle('no-anim', !nav && lastRendered === route);
  lastRendered = route;
  renderNav();
  renderTopbar();
  pageActions = {};
  const pages = { profile: renderProfile, dashboard: renderDashboard, log: renderLog, nutrients: renderNutrients, weight: renderWeight, expenditure: renderExpenditure, strategy: renderStrategy, foods: renderFoods, settings: renderSettings };
  (pages[route] || renderDashboard)();
  animateCounts(main);
  $('#toolbar').classList.toggle('scrolled', main.scrollTop > 44);
}

/* window chrome: traffic lights, focus state, toolbar */
const trafficHtml = () => $('#traffic').outerHTML.replace('id="traffic"', '');
document.addEventListener('click', (e) => { const b = e.target.closest('[data-ctl]'); if (b) api.winCtl && api.winCtl(b.dataset.ctl); });
if (api.onWinState) api.onWinState((s) => document.body.classList.toggle('inactive', !s.focused));
$('#toolbar').addEventListener('dblclick', (e) => { if (!e.target.closest('.no-drag') && api.winCtl) api.winCtl('max'); });
$('#main').addEventListener('scroll', () => $('#toolbar').classList.toggle('scrolled', $('#main').scrollTop > 44), { passive: true });

$('#nav').addEventListener('click', (e) => { const b = e.target.closest('[data-route]'); if (b) go(b.dataset.route); });
$('#sideCard').addEventListener('click', (e) => {
  const b = e.target.closest('#qaBtn');
  if (b) { if (openMenuEl) closeMenu(); else quickActions(b); return; }
  const r = e.target.closest('[data-route]');
  if (r) go(r.dataset.route);
});
$('#sideGlance').addEventListener('click', (e) => { const r = e.target.closest('[data-route]'); if (r) go(r.dataset.route); });
$('#syncInd').addEventListener('click', () => { go('settings'); setTimeout(() => { const g = $('#syncGroup'); if (g) g.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 60); });
$('#cmdPill').addEventListener('click', () => openFoodSearch({ date: route === 'log' ? logDate : today() }));
$('#main').addEventListener('click', (e) => {
  const a = e.target.closest('[data-act]');
  if (a && pageActions[a.dataset.act]) pageActions[a.dataset.act](a, e);
});
let resizeT;
window.addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(() => { if (!modalStack.length && S.onboarded) render(); }, 150); });
/* ---------------- shared widgets ---------------- */
function macroRow(key, label, val, target, unit = 'g') {
  const pct = target ? (val / target) * 100 : 0;
  const left = target - val;
  return `<div class="macro-row">
    <div class="top"><span class="lbl"><i class="dot bg-${key}"></i>${label}</span><span class="val">${cnt(val, 'mr-' + key)}<small> / ${fmt(target)}${unit}</small></span></div>
    <div class="bar"><i class="bg-${key} ${pct > 100 ? 'over' : ''}" style="--w:${Math.min(pct, 100)}%"></i></div>
    <div class="sub">${left >= 0 ? `${fmt(left)}${unit} remaining` : `<span class="neg">${fmt(-left)}${unit} over</span>`} · ${Math.round(pct)}%</div>
  </div>`;
}
function macroTiles(t, tg) {
  const tile = (key, label, val, target, unit) => {
    const pct = target ? (val / target) * 100 : 0;
    const left = target - val;
    return `<div class="macro-tile">
      <div class="label"><span class="dot bg-${key}"></span>${label}</div>
      <div class="val">${cnt(val, 'mt-' + key)}<small> / ${fmt(target)}${unit}</small></div>
      <div class="bar"><i class="bg-${key} ${pct > 100 ? 'over' : ''}" style="--w:${Math.min(pct, 100)}%"></i></div>
      <div class="sub">${left >= 0 ? `${fmt(left)}${unit} left` : `<span class="neg">${fmt(-left)}${unit} over</span>`}</div>
    </div>`;
  };
  return `<div class="macro-tiles">${tile('cal', 'Calories', t.kcal, tg.kcal, '')}${tile('pro', 'Protein', t.p, tg.p, 'g')}${tile('fat', 'Fat', t.f, tg.f, 'g')}${tile('carb', 'Carbs', t.c, tg.c, 'g')}</div>`;
}
function macroInline(n) {
  return `<span class="macro-inline"><span><i class="dot bg-pro"></i>${fmt(n.p)}P</span><span><i class="dot bg-fat"></i>${fmt(n.f)}F</span><span><i class="dot bg-carb"></i>${fmt(n.c)}C</span></span>`;
}
function splitBar(n) {
  const pk = n.p * 4, fk = n.f * 9, ck = n.c * 4, tot = pk + fk + ck || 1;
  return `<div class="split-bar"><i class="bg-pro" style="width:${(pk / tot) * 100}%"></i><i class="bg-fat" style="width:${(fk / tot) * 100}%"></i><i class="bg-carb" style="width:${(ck / tot) * 100}%"></i></div>
  <div class="row between mt-s xs b"><span class="c-pro">Protein ${Math.round((pk / tot) * 100)}%</span><span class="c-fat">Fat ${Math.round((fk / tot) * 100)}%</span><span class="c-carb">Carbs ${Math.round((ck / tot) * 100)}%</span></div>`;
}
/**
 * Nutrition Facts table with % of your targets.
 * cov: coverage map for day totals (0 → shown as unknown). foodMode: hide unreported micronutrients and list them below.
 */
function nutrientTable(n, { cov = null, foodMode = false } = {}) {
  const T = nutrientTargets();
  const tg = targets();
  const tv = (k) => ({ kcal: tg.kcal, p: tg.p, f: tg.f, c: tg.c }[k] ?? (T[k] ? T[k].v : null));
  const val = (k) => (cov && cov[k] === 0 ? null : n[k]);
  const row = (k, cls = '') => {
    const v = val(k);
    const t = tv(k);
    const st = T[k] && v != null && (!cov || cov[k] >= REPORT_COVERAGE) ? nutrientState(T[k], v) : '';
    return `<tr class="${cls}"><td>${NUT[k].label}</td><td>${v == null ? '—' : `${fmtN(k, v)} ${NUT[k].unit}`}</td><td class="pct ${st}">${t && v != null ? `${Math.round((v / t) * 100)}%` : ''}</td></tr>`;
  };
  const main = [['kcal', 'major'], ['f', 'major'], ['sat', 'indent'], ['trans', 'indent'], ['om3', 'indent'], ['chol', ''], ['sod', ''], ['c', 'major'], ['fib', 'indent'], ['sug', 'indent'], ['asug', 'indent'], ['p', 'major']];
  const micro = ['pot', 'calc', 'iron', 'mag', 'zinc', 'vitA', 'vitC', 'vitD', 'vitE', 'vitK', 'b12', 'fol'];
  const extras = ['caff', 'alc'].filter((k) => (val(k) || 0) > 0);
  const shownMain = foodMode ? main.filter(([k, c]) => c === 'major' || val(k) != null) : main;
  const shownMicro = foodMode ? micro.filter((k) => val(k) != null) : micro;
  const missing = [...main.map(([k]) => k), ...micro].filter((k) => val(k) == null);
  return `<table class="nutrient-table"><thead><tr><th></th><th>Amount</th><th class="pct">% Target</th></tr></thead><tbody>
      ${shownMain.map(([k, c]) => row(k, c)).join('')}
      ${shownMicro.length || extras.length ? `<tr class="sec"><td colspan="3">Vitamins &amp; Minerals</td></tr>${[...shownMicro, ...extras].map((k) => row(k)).join('')}` : ''}
    </tbody></table>
    ${foodMode && missing.length ? `<div class="muted xs mt-s" style="line-height:1.5">Not reported: ${missing.map((k) => NUT[k].label).join(', ')}.</div>` : ''}`;
}
function budgetEq(target, food) {
  const rem = target - food;
  return `<div class="budget">
    <div class="term"><b>${fmt(target)}</b><span>Target</span></div><div class="op">−</div>
    <div class="term"><b>${cnt(food, 'bud-food')}</b><span>Food</span></div><div class="op">=</div>
    <div class="term"><b class="${rem < 0 ? 'neg' : ''}">${cnt(Math.abs(rem), 'bud-rem')}</b><span>${rem < 0 ? 'Over' : 'Remaining'}</span></div>
  </div>`;
}
function rangeSeg(id, cur) {
  return `<div class="seg sm" id="${id}">${[[30, '1M'], [90, '3M'], [180, '6M'], [365, '1Y'], [0, 'All']].map(([v, l]) => `<button data-v="${v}" class="${cur === v ? 'active' : ''}">${l}</button>`).join('')}</div>`;
}
const tipRows = (title, rows) => `<div class="t">${title}</div>${rows.map(([l, v, c]) => `<div class="r"><span>${c ? `<i class="dot" style="background:${c}"></i>` : ''}${l}</span><b>${v}</b></div>`).join('')}`;

/* ---------------- nutrient coaching ---------------- */
/** Foods (favouring ones you actually eat) that supply a lot of nutrient k per normal serving, per calorie. */
function suggestFoods(k, limit = 4) {
  const t = nutrientTargets()[k];
  const seen = new Set();
  const cands = [];
  for (const f of recentFoods(200)) if (!seen.has(f.id)) { seen.add(f.id); cands.push([f, true]); }
  for (const f of COMMON_FOODS) if (!seen.has(f.id)) { seen.add(f.id); cands.push([f, false]); }
  const out = [];
  for (const [f, mine] of cands) {
    if (!f.n || !f.n[k]) continue;
    const ds = defaultServing(f);
    const s = f.servings[ds.idx];
    if (!s) continue;
    const g = s.g * ds.qty;
    const amt = (f.n[k] * g) / 100;
    const kc = (f.n.kcal * g) / 100;
    if (t && amt < t.v * 0.08) continue;
    const st = S.foodStats[f.id];
    const freq = st ? Math.log2(1 + st.count) : 0;
    const score = (amt / (t ? t.v : 1)) * (1 + 0.35 * freq) * (mine ? 1.4 : 1) / Math.max(0.35, kc / 250);
    out.push({ f, amt, kc, text: servingText(f, ds.idx, ds.qty), score });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, limit);
}

/** Warnings when adding n (nutrients of the amount being logged) would cross a daily limit. */
function limitWarnings(date, n, exclude) {
  const T = nutrientTargets();
  const day = dayTotals(date);
  if (exclude) { const x = entryN(exclude); for (const k of NKEYS) day[k] -= x[k]; }
  const out = [];
  for (const k of ['sod', 'sat', 'asug', 'trans', 'caff']) {
    const t = T[k];
    if (!t || !n[k]) continue;
    const before = day[k];
    const after = before + n[k];
    if (after > t.v) out.push({ level: 'over', text: `${before > t.v ? 'Adds to' : 'Puts you over'} your ${NUT[k].label.toLowerCase()} limit · ${fmtN(k, after)} of ${fmtN(k, t.v)} ${NUT[k].unit}` });
    else if (after >= t.v * 0.8 && before < t.v * 0.8) out.push({ level: 'warn', text: `Brings ${NUT[k].label.toLowerCase()} to ${Math.round((after / t.v) * 100)}% of your daily limit` });
  }
  return out.slice(0, 2);
}

/** The goal nutrient you're furthest behind on today (only where data coverage is decent). */
function lowestNutrientToday() {
  if (new Date().getHours() < 13 || !isLogged(today())) return null;
  const st = nutrientStats([today()]);
  const T = nutrientTargets();
  const keys = [...new Set([...(S.settings.pinned || []), 'fib', 'pot', 'calc', 'vitD', 'iron', 'mag'])].filter((k) => T[k] && T[k].type === 'goal' && st.cov[k] >= 0.6);
  let best = null;
  for (const k of keys) { const pct = st.avg[k] / T[k].v; if (pct < 0.5 && (!best || pct < best.pct)) best = { k, pct, v: st.avg[k], t: T[k].v }; }
  return best;
}

/* ---------------- insights ---------------- */
function goalInfo() {
  const a = analytics();
  const goal = S.goals.goalWeight;
  const start = firstWeight();
  const cur = a.trendNow;
  if (!goal || cur == null || start == null) return null;
  const total = start - goal;
  const done = start - cur;
  const pct = total !== 0 ? clamp(done / total, 0, 1) : 1;
  const remaining = goal - cur;
  // Observed pace: trend change over up to the last 28 days (needs at least a week of trend).
  const span = Math.min(28, a.trendArr.length - 1);
  const back = span >= 7 ? a.trend.get(addDays(today(), -span)) : null;
  const paceObs = back != null ? (cur - back) / span : null; // kg per day
  const pacePlan = weeklyChangeKg(S.goals, cur) / 7;
  const toward = (p) => p != null && Math.abs(p) > 0.002 && Math.sign(p) === Math.sign(remaining);
  const etaFor = (p) => {
    if (!toward(p)) return null;
    const d = Math.round(remaining / p);
    return d > 0 && d < 1100 ? addDays(today(), d) : null;
  };
  const etaObs = etaFor(paceObs);
  const etaPlan = etaFor(pacePlan);
  const reached = Math.abs(remaining) < 0.25 || (total > 0 ? cur <= goal : cur >= goal);
  return { goal, start, cur, pct, remaining, paceObs, pacePlan, etaObs, etaPlan, eta: etaObs || etaPlan, reached };
}
/** Upcoming round-number milestones between now and the goal, with predicted dates. */
function goalMilestones(g, count = 4) {
  if (!g || g.reached) return [];
  const pace = g.etaObs ? g.paceObs : g.etaPlan ? g.pacePlan : null;
  const step = metric() ? 2 : 5; // display units
  const cur = wDisp(g.cur), goal = wDisp(g.goal);
  const dir = Math.sign(goal - cur);
  const out = [];
  let m = dir < 0 ? Math.floor(cur / step) * step : Math.ceil(cur / step) * step;
  if (m === cur) m += dir * step;
  while (out.length < count && (dir < 0 ? m > goal : m < goal)) {
    const days = pace ? Math.round((wFromDisp(m) - g.cur) / pace) : null;
    out.push({ w: m, date: days && days > 0 ? addDays(today(), days) : null });
    m += dir * step;
  }
  out.push({ w: goal, date: g.eta, goal: true });
  return out;
}
const fmtDateLong = (k) => (k ? parseKey(k).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: parseKey(k).getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined }) : '—');
const weeksUntil = (k) => (k ? Math.max(0, Math.round(daysBetween(today(), k) / 7)) : null);
function insights() {
  const a = analytics();
  const tg = targets();
  const td = today();
  const out = [];
  const days7 = Array.from({ length: 7 }, (_, i) => addDays(td, i - 7));
  const logged = days7.filter(isLogged);
  if (logged.length >= 2) {
    const avg = logged.reduce((s, k) => s + dayTotals(k).kcal, 0) / logged.length;
    const diff = avg - tg.kcal;
    out.push({ i: 'target', tint: 'var(--cal)', t: `Averaging ${fmt(avg)} kcal / day`, s: Math.abs(diff) < tg.kcal * 0.05 ? 'Right on target over your last week of logging.' : `${fmt(Math.abs(diff))} kcal ${diff < 0 ? 'under' : 'over'} target across ${logged.length} logged days.` });
    const hit = logged.filter((k) => dayTotals(k).p >= tg.p * 0.9).length;
    out.push({ i: 'bolt', tint: 'var(--pro)', t: `Protein goal hit ${hit} of ${logged.length} days`, s: hit === logged.length ? 'Perfect protein consistency — great for keeping muscle.' : hit >= logged.length / 2 ? 'Solid. A protein-forward snack closes the gap.' : 'Try anchoring each meal around a protein source.' });
  }
  const t7 = a.trend.get(addDays(td, -7));
  if (a.trendNow != null && t7 != null) {
    const wk = a.trendNow - t7;
    const plan = weeklyChangeKg(S.goals, a.trendNow);
    let s = 'Holding steady.';
    if (S.goals.type !== 'maintain' && plan) {
      const ratio = wk / plan;
      s = ratio > 1.3 ? 'Faster than planned — your targets will adapt at check-in.' : ratio > 0.7 ? 'Right on plan. Keep it up.' : ratio > 0 ? 'A bit slower than planned — the coach will adjust.' : 'Moving opposite to your goal — the check-in will correct this.';
    }
    out.push({ i: wk <= 0 ? 'trendDown' : 'trendUp', tint: 'var(--accent)', t: `Trend ${signed(wDisp(wk), 1)} ${wUnit()} this week`, s });
  }
  const low = lowestNutrientToday();
  if (low) {
    const sug = suggestFoods(low.k, 3).map((x) => x.f.name.split(',')[0]).join(', ');
    out.splice(1, 0, { i: 'flask', tint: 'var(--carb)', t: `Low on ${NUT[low.k].label.toLowerCase()} today`, s: `${fmtN(low.k, low.v)} of ${fmtN(low.k, low.t)} ${NUT[low.k].unit}.${sug ? ` Good sources you eat: ${sug}.` : ''}` });
  }
  const streak = loggingStreak();
  if (streak >= 2) out.push({ i: 'expenditure', tint: 'var(--fat)', t: `${streak}-day logging streak`, s: 'Consistent logging is what keeps your expenditure estimate accurate.' });
  const e7 = a.expArr.find((x) => x.k === addDays(td, -7));
  if (e7 && Math.abs(a.E - e7.E) >= 15) out.push({ i: 'chart', tint: 'var(--carb)', t: `Expenditure ${a.E > e7.E ? 'up' : 'down'} ${fmt(Math.abs(a.E - e7.E))} kcal`, s: 'Compared with this time last week.' });
  if (!out.length) {
    out.push({ i: 'info', tint: 'var(--accent)', t: 'Welcome to MacroTrack', s: 'Log your food and weigh in each morning — personal insights appear after a few days.' });
    out.push({ i: 'search', tint: 'var(--carb)', t: 'Search anything', s: `Press Ctrl K to search ${canada() ? 'Canadian products, Health Canada data, ' : ''}USDA and Open Food Facts.` });
    out.push({ i: 'barcode', tint: 'var(--fat)', t: 'Type any barcode', s: 'Press Ctrl B and enter the digits printed under the barcode.' });
  }
  return out.slice(0, 4);
}

/* =========================================================================
   DASHBOARD
   ========================================================================= */
function todayPreview(k) {
  const entries = sortedEntries(k);
  if (!entries.length) {
    return `<div class="row between" style="gap:16px">
      <div><div class="b">No food logged today</div><div class="muted small">Search foods or enter a barcode to get started.</div></div>
      <div class="row"><button class="btn btn-sm" data-act="dashBarcode">Enter Barcode</button><button class="btn btn-sm btn-primary" data-act="logfood">Log Food</button></div></div>`;
  }
  const shown = entries.slice(-5).reverse();
  return `<div class="row between" style="margin-bottom:8px"><span class="card-title">Recently Logged</span><span class="muted small">${entries.length} item${entries.length === 1 ? '' : 's'}</span></div>
    <div class="entries">${shown.map((e) => {
      const n = entryN(e);
      return `<div class="entry" data-act="gotolog">
        ${avatar(e.quick ? { n: e } : e.food, 'sm')}
        <div style="min-width:0"><div class="name ellipsis">${esc(entryName(e))}</div><div class="meta">${fmtTime(e.time)} · ${e.quick ? 'Quick add' : esc(e.servingText)}</div></div>
        <div class="entry-right">${macroInline(n)}<div class="kcal">${fmt(n.kcal)}<small>kcal</small></div></div></div>`;
    }).join('')}</div>`;
}
/** Shared page header: large title, one-line subtitle, optional controls on the right. */
function pageHead(title, sub = '', right = '') {
  return `<header class="page-head"><div class="ph-text"><h1 class="page-title">${title}</h1>${sub ? `<div class="page-sub">${sub}</div>` : ''}</div>${right ? `<div class="ph-actions">${right}</div>` : ''}</header>`;
}
function renderDashboard() {
  const a = analytics();
  const tg = targets(today());
  const td = today();
  const t = dayTotals(td);
  const hr = new Date().getHours();
  const greet = hr < 5 ? 'Good night' : hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
  const name = S.profile.name ? `, ${esc(S.profile.name.trim().split(/\s+/)[0])}` : '';
  const trendNow = a.trendNow;
  const trend7 = a.trend.get(addDays(td, -7));
  const wkChange = trendNow != null && trend7 != null ? trendNow - trend7 : null;
  const exp7 = a.expArr.find((x) => x.k === addDays(td, -7));
  const expChange = exp7 ? a.E - exp7.E : null;
  const g = goalInfo();
  const rem = tg.kcal - t.kcal;
  const days7 = Array.from({ length: 7 }, (_, i) => addDays(td, i - 6));

  $('#main').innerHTML = `<div class="page">
    ${pageHead('Summary', `${greet}${name} · ${longDate(td)}`)}

    ${checkinDue() ? `<div class="banner"><div class="ic">${icon('sparkle')}</div>
      <div style="flex:1"><b>Weekly check-in available</b> <span>· Expenditure is now ${fmt(a.E)} kcal. Review your new targets.</span></div>
      <button class="btn btn-sm" data-act="strategy">Review</button></div>` : ''}

    <div class="grid g-hero">
      <div class="card today-card">
        <div class="card-head"><span class="card-title">Today</span><button class="card-link" data-act="gotolog">Show Log ${icon('chevR')}</button></div>
        <div class="fitness">
          ${Charts.rings([
            { value: t.kcal, target: tg.kcal, color: 'var(--cal)' },
            { value: t.p, target: tg.p, color: 'var(--pro)' },
            { value: t.f, target: tg.f, color: 'var(--fat)' },
            { value: t.c, target: tg.c, color: 'var(--carb)' },
          ], 184, 16, 3)}
          <div class="ring-legend">
            ${[['cal', 'Calories', t.kcal, tg.kcal, ' kcal'], ['pro', 'Protein', t.p, tg.p, ' g'], ['fat', 'Fat', t.f, tg.f, ' g'], ['carb', 'Carbs', t.c, tg.c, ' g']].map(([k, l, v, g, u]) => {
              const left = g - v;
              return `<div class="rl"><span class="sw bg-${k}"></span><span class="n">${l}</span><span class="v c-${k}">${cnt(v, 'rl-' + k)}<small> / ${fmt(g)}${u}</small></span><span class="r">${left >= 0 ? `${fmt(left)}${u.trim() === 'g' ? ' g' : ''} left` : `<span class="neg">${fmt(-left)} over</span>`}</span></div>`;
            }).join('')}
          </div>
        </div>
        <div class="divider"></div>
        <div class="today-recent">${todayPreview(td)}</div>
      </div>
      <div class="stack hero-side">
      <div class="card">
        <div class="card-head"><span class="card-title">Highlights</span></div>
        <div class="stack" style="gap:0">${insights().slice(0, 3).map((x) => `<div class="insight" style="--tint:${x.tint}"><div class="ic">${icon(x.i)}</div><div><b>${esc(x.t)}</b><span>${esc(x.s)}</span></div></div>`).join('')}</div>
      </div>
      ${pinnedNutrientsCard(td)}
      </div>
    </div>

    <div class="grid g-3 mt">
      <div class="card clickable" data-act="expenditure">
        <div class="card-head"><span class="card-title">${icon('expenditure')}Expenditure</span>${expChange != null ? `<span class="delta ${expChange >= 0 ? 'up' : 'down'}">${signed(expChange)} this week</span>` : '<span class="delta info">Estimating</span>'}</div>
        <div class="metric-val">${cnt(a.E, 'dash-e')}<small>kcal / day</small></div>
        <div id="dExp" class="mt-s"></div>
      </div>
      <div class="card clickable" data-act="weight">
        <div class="card-head"><span class="card-title">${icon('weight')}Trend weight</span>${wkChange != null ? `<span class="delta ${(S.goals.type === 'gain' ? wkChange >= 0 : wkChange <= 0) ? 'up' : 'down'}">${signed(wDisp(wkChange), 1)} ${wUnit()} / wk</span>` : ''}</div>
        <div class="metric-val">${trendNow != null ? cnt(r1(wDisp(trendNow)), 'dash-w', 1) : '—'}<small>${wUnit()}</small></div>
        <div id="dWeight" class="mt-s"></div>
      </div>
      <div class="card clickable" data-act="weight">
        <div class="card-head"><span class="card-title">${icon('strategy')}Goal Forecast</span>${g ? `<span class="delta info">${Math.round(g.pct * 100)}%</span>` : ''}</div>
        ${g ? `<div class="metric-val">${g.reached ? 'Reached' : `${fmtW(Math.abs(g.cur - g.goal))}<small>${wUnit()} to go</small>`}</div>
          <div class="goal-track" style="--w:${g.pct * 100}%"><i></i><span class="knob"></span></div>
          <div class="row between small"><span class="muted">Start <b class="text-2">${fmtW(g.start)}</b></span><span class="muted">Goal <b class="text-2">${fmtW(g.goal)} ${wUnit()}</b></span></div>
          <div class="divider" style="margin:14px 0"></div>
          ${g.reached ? '<div class="muted small">You’ve reached your goal weight. Set a new one in Strategy.</div>' : `<div class="stack" style="gap:7px">
            <div class="row between small"><span class="muted">At current pace</span><b>${g.etaObs ? `<span class="c-cal">${fmtDateLong(g.etaObs)}</span> <span class="muted" style="font-weight:400">· ${weeksUntil(g.etaObs)} wk</span>` : (g.paceObs == null ? 'Need a week of data' : 'Not trending toward goal')}</b></div>
            <div class="row between small"><span class="muted">At planned pace</span><b>${g.etaPlan ? `${fmtDateLong(g.etaPlan)} <span class="muted" style="font-weight:400">· ${weeksUntil(g.etaPlan)} wk</span>` : '—'}</b></div></div>`}`
        : `<div class="metric-val md">Set a goal weight</div><p class="muted small" style="margin:8px 0 14px">Add a target weight to see your progress and a projected arrival date.</p><button class="btn btn-sm" data-act="strategy">Set goal ${icon('arrowR')}</button>`}
      </div>
    </div>

    <div class="grid g-main mt">
      <div class="card">
        <div class="card-head"><span class="card-title">Nutrition · last 7 days</span>
          <div class="legend"><span><i class="dot-i bg-pro"></i>Protein</span><span><i class="dot-i bg-fat"></i>Fat</span><span><i class="dot-i bg-carb"></i>Carbs</span><span><i class="dash"></i>Target</span></div></div>
        <div id="dWeek"></div>
      </div>
      <div class="card">
        <div class="card-head"><span class="card-title">Consistency</span><span class="muted xs">Last 15 weeks</span></div>
        <div id="dHeat"></div>
      </div>
    </div>
  </div>`;

  const exp30 = a.expArr.slice(-30).map((x) => ({ x: keyTime(x.k), y: x.E }));
  Charts.line($('#dExp'), { height: 110, minSpan: 200, series: [{ points: exp30, color: 'var(--cal)', area: true, endDot: true }], emptyText: 'Log food and weight to estimate',
    tipFmt: (x, v) => tipRows(shortDate(dkey(new Date(x))), [['Expenditure', `${fmt(v[0]?.y)} kcal`, 'var(--cal)']]) });
  const tr30 = a.trendArr.slice(-30);
  Charts.line($('#dWeight'), {
    height: 110, minSpan: metric() ? 2 : 4, emptyText: 'Log your weight to see your trend',
    series: [
      { type: 'dots', points: tr30.filter((x) => x.scale != null).map((x) => ({ x: keyTime(x.k), y: wDisp(x.scale) })), color: 'var(--muted)', r: 2.5 },
      { points: tr30.map((x) => ({ x: keyTime(x.k), y: wDisp(x.t) })), color: 'var(--accent)', area: true, endDot: true },
    ],
    yFmt: (v) => fmt(v, 0),
    tipFmt: (x, v) => tipRows(shortDate(dkey(new Date(x))), [...(v[0] ? [['Scale', `${fmt(v[0].y, 1)} ${wUnit()}`, 'var(--muted)']] : []), ['Trend', `${fmt(v[1]?.y, 1)} ${wUnit()}`, 'var(--accent)']]),
  });
  Charts.bars($('#dWeek'), {
    height: 230, target: targets().kcal, barWidth: 34,
    bars: days7.map((k) => {
      const d = dayTotals(k);
      const pk = d.p * 4, fk = d.f * 9, ck = d.c * 4;
      const other = Math.max(0, d.kcal - pk - fk - ck);
      return {
        label: k === td ? 'Today' : parseKey(k).toLocaleDateString(undefined, { weekday: 'short' }),
        value: Math.max(d.kcal, pk + fk + ck), bold: k === td, dim: !isLogged(k),
        stack: [{ value: pk, color: 'var(--pro)' }, { value: fk, color: 'var(--fat)' }, { value: ck, color: 'var(--carb)' }, { value: other, color: 'var(--muted)' }],
        tip: tipRows(dayLabel(k), [['Calories', `${fmt(d.kcal)} / ${fmt(targets(k).kcal)}`, 'var(--cal)'], ['Protein', `${fmt(d.p)} g`, 'var(--pro)'], ['Fat', `${fmt(d.f)} g`, 'var(--fat)'], ['Carbs', `${fmt(d.c)} g`, 'var(--carb)']]),
        onClick: () => { logDate = k; go('log'); },
      };
    }),
  });
  renderHeatmap($('#dHeat'), tg);

  pageActions = {
    weigh: () => openWeightModal(),
    logfood: () => openFoodSearch({ date: td }),
    dashBarcode: () => openFoodSearch({ date: td, tab: 'barcode' }),
    gotolog: () => { logDate = td; go('log'); },
    expenditure: () => go('expenditure'),
    weight: () => go('weight'),
    strategy: () => go('strategy'),
    nutrients: () => go('nutrients'),
  };
}

function renderHeatmap(el, tg) {
  const td = today();
  const weeks = 15;
  const lastMonday = addDays(td, -((parseKey(td).getDay() + 6) % 7));
  const start = addDays(lastMonday, -(weeks - 1) * 7);
  let cells = '';
  let onTarget = 0, loggedN = 0;
  for (let i = 0; i < weeks * 7; i++) {
    const k = addDays(start, i);
    let cls = '';
    let tipTxt = `${dayLabel(k)} · not logged`;
    if (k > td) { cls = 'fut'; tipTxt = dayLabel(k); }
    else if (isLogged(k)) {
      loggedN++;
      const kc = dayTotals(k).kcal;
      const tk = targets(k).kcal;
      const dev = Math.abs(kc - tk) / tk;
      cls = dev <= 0.1 ? 'l3' : dev <= 0.2 ? 'l2' : 'l1';
      if (dev <= 0.1) onTarget++;
      tipTxt = `${dayLabel(k)} · ${fmt(kc)} kcal (${dev <= 0.1 ? 'on target' : `${Math.round(dev * 100)}% off`})`;
    }
    cells += `<i class="${cls}" data-tip="${esc(tipTxt)}" style="animation-delay:${i * 4}ms"></i>`;
  }
  el.innerHTML = `<div class="row" style="gap:10px;align-items:stretch">
      <div style="display:grid;grid-template-rows:repeat(7,1fr);gap:4px;font-size:10px;color:var(--muted);font-weight:650">${['M', '', 'W', '', 'F', '', 'S'].map((d) => `<span style="line-height:1;display:flex;align-items:center">${d}</span>`).join('')}</div>
      <div class="heat" style="flex:1">${cells}</div></div>
    <div class="heat-legend mt"><span><i style="background:var(--track)"></i>None</span><span><i style="background:color-mix(in srgb,var(--fat) 55%,var(--track))"></i>Off</span><span><i style="background:color-mix(in srgb,var(--carb) 45%,var(--track))"></i>Close</span><span><i style="background:var(--carb)"></i>On target</span></div>
    <div class="grid g-2 mt">
      <div class="stat"><div class="k">Days logged</div><div class="v">${cnt(loggedN, 'hm-l')}<small> / ${daysBetween(start, td) + 1}</small></div></div>
      <div class="stat"><div class="k">On target ±10%</div><div class="v">${cnt(onTarget, 'hm-o')}<small> days</small></div></div>
    </div>`;
}

/* =========================================================================
   FOOD LOG
   ========================================================================= */
const PERIODS = [
  { name: 'Morning', test: (h) => h >= 4 && h < 11 },
  { name: 'Midday', test: (h) => h >= 11 && h < 15 },
  { name: 'Afternoon', test: (h) => h >= 15 && h < 18 },
  { name: 'Evening', test: (h) => h >= 18 && h < 22 },
  { name: 'Late night', test: () => true },
];
function periodOf(time) {
  const h = parseInt((time || '12:00').split(':')[0], 10);
  return PERIODS.find((p) => p.test(h));
}

function renderLog() {
  const k = logDate;
  const tg = targets(k);
  const t = dayTotals(k);
  const entries = sortedEntries(k);
  const groups = [];
  for (const e of entries) {
    const p = periodOf(e.time);
    const g = groups.find((x) => x.p === p);
    if (g) g.items.push(e); else groups.push({ p, items: [e] });
  }
  const d = parseKey(k);
  const monday = addDays(k, -((d.getDay() + 6) % 7));
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const rem = tg.kcal - t.kcal;
  const macroK = t.p * 4 + t.f * 9 + t.c * 4 || 1;

  $('#main').innerHTML = `<div class="page">
    ${pageHead('Food Log', (S.log[k] || []).length ? `${(S.log[k] || []).length} item${(S.log[k] || []).length === 1 ? '' : 's'} · ${fmt(dayTotals(k).kcal)} of ${fmt(targets(k).kcal)} kcal` : 'Nothing logged yet', `<div class="date-nav">
        <button class="icon-btn ghost" data-act="prev" title="Previous day">${icon('chevL')}</button>
        <div class="date-label">${dayLabel(k)}<span class="muted">${parseKey(k).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}</span><input type="date" id="logDatePick" value="${k}"></div>
        <button class="icon-btn ghost" data-act="next" title="Next day">${icon('chevR')}</button>
        ${k !== today() ? '<button class="btn btn-sm" data-act="today" style="margin-left:4px">Today</button>' : ''}
      </div>`)}

    <div class="card glow">
      <div class="row" style="gap:30px">
        ${Charts.ring(t.kcal, tg.kcal, 'var(--cal)', 132, 13, `<b>${cnt(Math.abs(rem), 'log-rem')}</b><span>${rem >= 0 ? 'kcal left' : 'kcal over'}</span>`)}
        <div style="flex:1;min-width:0">${macroTiles(t, tg)}</div>
      </div>
    </div>
    <div class="banner mt"><div class="ic">${icon(isComplete(k) ? 'check' : 'info')}</div>
      <div style="flex:1"><b>${isComplete(k) ? 'Day marked complete' : 'Was your food log complete?'}</b><span> · Check-ins use only days you confirm. Any food edit reopens the day.</span></div>
      <button class="btn btn-sm" data-act="completeDay" ${k > today() ? 'disabled' : ''}>${isComplete(k) ? 'Reopen day' : 'Mark complete'}</button></div>

    <div class="grid g-main mt">
      <div class="card">
        <div class="card-head">
          <span class="card-title">${logSel ? `${logSel.size} Selected` : 'Timeline'}</span>
          ${logSel ? `<div class="log-actions">
            <button class="btn btn-sm" data-act="selSaveMeal" ${logSel.size ? '' : 'disabled'}>Save as Meal</button>
            <button class="btn btn-sm" data-act="selCopy" ${logSel.size ? '' : 'disabled'}>Copy to…</button>
            <button class="btn btn-sm btn-danger" data-act="selDelete" ${logSel.size ? '' : 'disabled'}>Delete</button>
            <button class="btn btn-sm btn-primary" data-act="selDone">Done</button>
          </div>` : `<div class="log-actions">
            ${entries.length ? '<button class="btn btn-sm btn-ghost" data-act="selStart">Select</button>' : ''}
            <button class="btn btn-sm btn-ghost" data-act="copyprev" title="Copy all entries from the previous day">${icon('copy')}Copy previous day</button>
            <button class="btn btn-sm" data-act="quick">${icon('bolt')}Quick add</button>
            <button class="btn btn-sm btn-primary" data-act="add">${icon('plus')}Add food</button>
          </div>`}
        </div>
        ${entries.length ? groups.map((g) => {
          const gt = g.items.reduce((s, e) => { const n = entryN(e); s.kcal += n.kcal; s.p += n.p; s.f += n.f; s.c += n.c; return s; }, { kcal: 0, p: 0, f: 0, c: 0 });
          return `<div class="meal"><div class="meal-head"><b>${g.p.name}</b><span class="line"></span>${logSel ? `<button class="card-link" data-act="selGroup" data-ids="${g.items.map((e) => e.id).join(',')}">${g.items.every((e) => logSel.has(e.id)) ? 'Deselect All' : 'Select All'}</button>` : `<span class="tot">${macroInline(gt)}<b>${fmt(gt.kcal)} kcal</b></span>`}</div>
            <div class="entries">${g.items.map((e, i) => {
              const n = entryN(e);
              return `<div class="entry ${logSel && logSel.has(e.id) ? 'picked' : ''}" data-act="${logSel ? 'selToggle' : 'edit'}" data-id="${e.id}" style="animation-delay:${i * 30}ms">
                ${logSel ? `<div class="fav checkmark">${icon(logSel.has(e.id) ? 'check2' : 'circle')}</div>` : avatar(e.quick ? { n: e } : e.food)}
                <div style="min-width:0"><div class="name ellipsis">${esc(entryName(e))}</div>
                  <div class="meta ellipsis">${fmtTime(e.time)} · ${e.quick ? 'Quick add' : `${esc(e.servingText)}${e.food.brand && e.food.source !== 'cnf' ? ' · ' + esc(e.food.brand) : ''}`}</div></div>
                <div class="entry-right">${macroInline(n)}<div class="kcal">${fmt(n.kcal)}<small>kcal</small></div>
                  <div class="actions"><button class="icon-btn ghost" data-act="dup" data-id="${e.id}" title="Log again now">${icon('copy')}</button><button class="icon-btn ghost danger" data-act="del" data-id="${e.id}" title="Delete">${icon('trash')}</button></div></div>
              </div>`;
            }).join('')}</div></div>`;
        }).join('')
        : `<div class="empty"><h3>Nothing logged ${k === today() ? 'yet today' : 'on this day'}</h3>
            <p>Press <kbd>Ctrl</kbd> <kbd>K</kbd> to search foods, or <kbd>Ctrl</kbd> <kbd>B</kbd> to enter a barcode.</p>
            <div class="row mt"><button class="btn" data-act="copyprev">${icon('copy')}Copy previous day</button><button class="btn btn-primary" data-act="add">${icon('plus')}Add food</button></div></div>`}
      </div>

      <div class="stack" style="gap:16px">
        <div class="card tight">
          <div class="card-head"><span class="card-title">This week</span><span class="muted xs">${fmt(week.reduce((s, x) => s + dayTotals(x).kcal, 0))} kcal total</span></div>
          <div class="week-strip">${week.map((wk) => {
            const kc = dayTotals(wk).kcal;
            return `<div class="week-day ${wk === k ? 'active' : ''} ${wk === today() ? 'today' : ''}" data-act="pick" data-k="${wk}" data-tip="${dayLabel(wk)}: ${fmt(kc)} kcal">
              <div class="wd">${parseKey(wk).toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2)}</div>
              <div class="dn">${parseKey(wk).getDate()}</div>
              <div class="mini">${Charts.ring(kc, targets(wk).kcal, 'var(--cal)', 26, 3.5)}</div>
            </div>`;
          }).join('')}</div>
        </div>
        <div class="card tight">
          <div class="card-head"><span class="card-title">Calorie split</span></div>
          <div class="row" style="gap:20px">
            ${Charts.donut([{ value: t.p * 4, color: 'var(--pro)' }, { value: t.f * 9, color: 'var(--fat)' }, { value: t.c * 4, color: 'var(--carb)' }], 112, 13, `<b style="font-size:17px">${fmt(t.kcal)}</b><span>kcal</span>`)}
            <div class="stack" style="flex:1;gap:10px">${[['pro', 'Protein', t.p * 4, t.p], ['fat', 'Fat', t.f * 9, t.f], ['carb', 'Carbs', t.c * 4, t.c]].map(([c, l, kc, gr]) => `<div class="row between small"><span class="row" style="gap:8px"><i class="dot bg-${c}"></i><b>${l}</b></span><span class="tnum"><b>${Math.round((kc / macroK) * 100)}%</b> <span class="muted">· ${fmt(gr)} g</span></span></div>`).join('')}</div>
          </div>
        </div>
        <div class="card tight">
          <div class="card-head"><span class="card-title">Nutrients</span><span class="muted xs">${entries.length} item${entries.length === 1 ? '' : 's'}</span></div>
          ${nutrientTable(t, { cov: nutrientStats([k]).cov })}
        </div>
      </div>
    </div>
  </div>`;

  $('#logDatePick').addEventListener('change', (e) => { if (e.target.value) { logDate = e.target.value; render(true); } });
  const find = (id) => (S.log[k] || []).find((e) => e.id === id);
  pageActions = {
    completeDay: () => { if (isComplete(k)) delete S.completeDays[k]; else if (k <= today()) S.completeDays[k] = true; save(); render(); },
    prev: () => { logSel = null; logDate = addDays(k, -1); render(true); },
    next: () => { logSel = null; logDate = addDays(k, 1); render(true); },
    today: () => { logSel = null; logDate = today(); render(true); },
    pick: (el) => { logSel = null; logDate = el.dataset.k; render(true); },
    selStart: () => { logSel = new Set(); render(); },
    selDone: () => { logSel = null; render(); },
    selToggle: (el) => { if (logSel.has(el.dataset.id)) logSel.delete(el.dataset.id); else logSel.add(el.dataset.id); render(); },
    selGroup: (el) => {
      const ids = el.dataset.ids.split(',');
      const all = ids.every((id) => logSel.has(id));
      for (const id of ids) { if (all) logSel.delete(id); else logSel.add(id); }
      render();
    },
    selSaveMeal: () => {
      const picked = sortedEntries(k).filter((e) => logSel.has(e.id));
      const period = periodOf(picked[0].time);
      openSaveMealModal(picked, `${period.name} meal`, () => { logSel = null; render(); });
    },
    selCopy: () => openCopyToModal(sortedEntries(k).filter((e) => logSel.has(e.id)), k, () => { logSel = null; render(); }),
    selDelete: () => {
      const removed = [...logSel].map((id) => removeEntry(k, id)).filter(Boolean);
      logSel = null;
      render();
      toast(`Deleted ${removed.length} item${removed.length === 1 ? '' : 's'}`, { icon: 'trash', undo: () => { for (const e of removed) addEntry(k, e); render(); } });
    },
    add: () => openFoodSearch({ date: k }),
    barcode: () => openFoodSearch({ date: k, tab: 'barcode' }),
    quick: () => openFoodSearch({ date: k, tab: 'quick' }),
    edit: (el) => { const e = find(el.dataset.id); if (e) openFoodSearch({ date: k, edit: e }); },
    del: (el, ev) => {
      ev.stopPropagation();
      const e = removeEntry(k, el.dataset.id);
      render();
      if (e) toast(`Deleted ${entryName(e)}`, { icon: 'trash', undo: () => { addEntry(k, e); render(); } });
    },
    dup: (el, ev) => {
      ev.stopPropagation();
      const e = find(el.dataset.id);
      if (!e) return;
      addEntry(k, { ...JSON.parse(JSON.stringify(e)), id: uid(), time: nowTime() });
      render();
      toast(`Logged ${entryName(e)} again`);
    },
    copyprev: () => {
      const prev = addDays(k, -1);
      const src = S.log[prev] || [];
      if (!src.length) { toast(`Nothing logged on ${dayLabel(prev).toLowerCase()}`, { icon: 'info' }); return; }
      const added = src.map((e) => ({ ...JSON.parse(JSON.stringify(e)), id: uid() }));
      for (const e of added) addEntry(k, e);
      render();
      toast(`Copied ${added.length} item${added.length === 1 ? '' : 's'}`, { icon: 'copy', undo: () => { for (const e of added) removeEntry(k, e.id); render(); } });
    },
  };
}

/* ---------------- saved meals ---------------- */
let logSel = null; // Set of selected entry ids while the Food Log is in selection mode
const mealItem = (e) => { const c = JSON.parse(JSON.stringify(e)); delete c.id; delete c.time; return c; };
const mealTotals = (meal) => meal.items.reduce((t, it) => { const n = entryN(it); for (const k of ['kcal', 'p', 'f', 'c']) t[k] += n[k]; return t; }, { kcal: 0, p: 0, f: 0, c: 0 });

function logMeal(meal, date = today(), time = nowTime()) {
  const added = meal.items.map((it) => ({ ...JSON.parse(JSON.stringify(it)), id: uid(), time }));
  for (const e of added) {
    addEntry(date, e);
    if (!e.quick) bumpStats(e.food, e.servingLabel, e.qty);
  }
  meal.used = (meal.used || 0) + 1;
  meal.last = Date.now();
  save();
  if (!modalStack.length) render();
  toast(`Logged ${meal.name} · ${fmt(mealTotals(meal).kcal)} kcal`, { undo: () => { for (const e of added) removeEntry(date, e.id); render(); } });
  return added;
}

function openSaveMealModal(entries, defName = 'My meal', done) {
  const tot = mealTotals({ items: entries });
  const m = openModal(`
    <div class="modal-head"><h2>Save as Meal</h2><div class="spacer"></div><button class="icon-btn ghost" data-close>${icon('x')}</button></div>
    <div class="modal-body">
      <label class="field"><span class="field-label">Name</span><input class="input" id="smName" value="${esc(defName)}"></label>
      <div class="entries mt">${entries.map((e) => `<div class="entry"><div class="fav">${avatar(e.quick ? { n: e } : e.food, 'sm')}</div><div style="min-width:0"><div class="name ellipsis">${esc(entryName(e))}</div><div class="meta">${e.quick ? 'Quick add' : esc(e.servingText)}</div></div><div class="kcal">${fmt(entryN(e).kcal)}<small>kcal</small></div></div>`).join('')}</div>
      <div class="row between mt small"><span class="muted">${entries.length} item${entries.length === 1 ? '' : 's'}</span><span class="tnum"><b>${fmt(tot.kcal)} kcal</b> · ${fmt(tot.p)}P · ${fmt(tot.f)}F · ${fmt(tot.c)}C</span></div>
    </div>
    <div class="modal-foot"><button class="btn" data-close>Cancel</button><button class="btn btn-primary" id="smSave">Save Meal</button></div>`, { size: 'small' });
  const inp = $('#smName', m);
  inp.focus(); inp.select();
  const submit = () => {
    const name = inp.value.trim();
    if (!name) { toast('Give the meal a name', { icon: 'info' }); return; }
    S.meals = S.meals || [];
    S.meals.unshift({ id: uid(), name, items: entries.map(mealItem), created: Date.now() });
    save();
    closeModal();
    toast(`Saved “${name}”`);
    if (done) done();
  };
  $('#smSave', m).onclick = submit;
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
}

function openCopyToModal(entries, fromDate, done) {
  const def = fromDate === today() ? addDays(today(), 1) : today();
  const m = openModal(`
    <div class="modal-head"><h2>Copy ${entries.length} Item${entries.length === 1 ? '' : 's'}</h2><div class="spacer"></div><button class="icon-btn ghost" data-close>${icon('x')}</button></div>
    <div class="modal-body">
      <div class="form-grid">
        <label class="field"><span class="field-label">Copy to</span><input class="input" type="date" id="ctDate" value="${def}"></label>
        <label class="field"><span class="field-label">Time</span><select class="input" id="ctTime"><option value="keep">Keep original times</option><option value="now">Use current time</option></select></label>
      </div>
    </div>
    <div class="modal-foot"><button class="btn" data-close>Cancel</button><button class="btn btn-primary" id="ctGo">Copy</button></div>`, { size: 'small' });
  $('#ctGo', m).onclick = () => {
    const d = $('#ctDate', m).value;
    if (!d) return;
    const now = nowTime();
    const keep = $('#ctTime', m).value === 'keep';
    const added = entries.map((e) => ({ ...JSON.parse(JSON.stringify(e)), id: uid(), time: keep ? e.time : now }));
    for (const e of added) addEntry(d, e);
    closeModal();
    toast(`Copied to ${dayLabel(d).toLowerCase()}`, { icon: 'copy', undo: () => { for (const e of added) removeEntry(d, e.id); render(); } });
    if (done) done(); else render();
  };
}

/* =========================================================================
   NUTRIENTS
   ========================================================================= */
let nutPeriod = 'day';
let nutDate = today();
let nutSel = 'sod';

function nutBar(k, v, t, cov, { sel = false, compact = false, assessable = true } = {}) {
  const st = nutrientState(t, v);
  const pct = t ? (v / t.v) * 100 : 0;
  const known = cov > 0;
  const status = !t ? '' : !known ? 'No data yet' : !assessable ? 'Complete the day to assess this goal' : cov < REPORT_COVERAGE ? 'Insufficient source data to assess goal'
    : st === 'over' ? (t.type === 'limit' ? `${fmtN(k, v - t.v)} ${NUT[k].unit} over limit` : 'Above upper limit')
      : t.type === 'limit' ? `${fmtN(k, t.v - v)} ${NUT[k].unit} under limit`
        : st === 'met' ? 'Goal met' : `${fmtN(k, t.v - v)} ${NUT[k].unit} to go`;
  return `<div class="nrow ${sel ? 'sel' : ''} ${compact ? 'compact' : ''}" data-nk="${k}">
    <div class="top"><span class="lbl">${NUT[k].label}${t && t.type === 'limit' ? '<span class="tag">Limit</span>' : ''}</span>
      <span class="val"><b>${known ? fmtN(k, v) : '—'}</b><small>${t ? ` / ${fmtN(k, t.v)}` : ''} ${NUT[k].unit}</small></span></div>
    <div class="nbar ${known && assessable && cov >= REPORT_COVERAGE ? st : 'none'}"><i style="width:${known ? Math.min(pct, 100) : 0}%"></i></div>
    <div class="sub"><span class="${assessable && cov >= REPORT_COVERAGE && st === 'over' ? 'neg' : ''}">${status}</span>${known && cov < 0.95 ? `<span class="cov" title="Share of calories eaten that came from foods reporting ${NUT[k].label}">Data for ${Math.round(cov * 100)}%</span>` : ''}</div>
  </div>`;
}

function pinnedNutrientsCard(day) {
  const st = nutrientStats([day]);
  const T = nutrientTargets();
  const pins = (S.settings.pinned || []).filter((k) => NUT[k]);
  return `<div class="card">
    <div class="card-head"><span class="card-title">Nutrients</span><button class="card-link" data-act="nutrients">Show All ${icon('chevR')}</button></div>
    ${pins.length ? `<div class="nlist plain">${pins.map((k) => nutBar(k, st.avg[k], T[k], st.cov[k], { compact: true, assessable: isComplete(day) })).join('')}</div>` : '<div class="muted small">Pin nutrients from the Nutrients page to see them here.</div>'}
  </div>`;
}

/** Week in review: how many logged days stayed under each limit / met each goal. */
function weekReport(days, T) {
  const logged = days.filter((d) => isLogged(d) && isComplete(d));
  if (!logged.length) return '';
  const per = logged.map((d) => nutrientStats([d]));
  const keys = [...new Set(['sod', 'sat', 'asug', 'fib', 'pot', ...(S.settings.pinned || [])])].filter((k) => T[k]).slice(0, 8);
  const tiles = keys.map((k) => {
    const t = T[k];
    const withData = per.filter((s) => s.cov[k] >= REPORT_COVERAGE);
    if (!withData.length) return `<div class="report-tile"><div class="k">${NUT[k].label}</div><div class="v">—</div><div class="was">Insufficient data</div></div>`;
    const good = withData.filter((s) => (t.type === 'limit' ? s.avg[k] <= t.v : s.avg[k] >= t.v)).length;
    const ratio = good / withData.length;
    return `<div class="report-tile ${ratio >= 0.85 ? 'good' : ratio >= 0.5 ? 'mid' : 'bad'}"><div class="k">${NUT[k].label}</div><div class="v">${good}<small>/${withData.length} days</small></div><div class="was">${t.type === 'limit' ? 'within limit' : 'goal met'} · ${logged.length - withData.length} excluded</div></div>`;
  }).join('');
  return `<div class="card" style="margin-bottom:14px"><div class="card-head"><span class="card-title">Week in Review</span><span class="muted xs">${logged.length} logged day${logged.length === 1 ? '' : 's'}</span></div><div class="report">${tiles}</div></div>`;
}

function renderNutrients() {
  const T = nutrientTargets();
  const days = nutPeriod === 'day' ? [nutDate] : Array.from({ length: nutPeriod === 'week' ? 7 : 30 }, (_, i) => addDays(today(), -i)).reverse();
  const st = nutrientStats(days);
  const k = NUT[nutSel] ? nutSel : 'sod';
  const t = T[k];
  const v = st.avg[k];
  const pend = pendingBackfill().size;
  const pinned = (S.settings.pinned || []).includes(k);
  const contrib = contributors(k, days).slice(0, 8);
  const periodLabel = nutPeriod === 'day' ? dayLabel(nutDate) : `Daily average · ${st.days} logged day${st.days === 1 ? '' : 's'} in the last ${days.length}`;

  $('#main').innerHTML = `<div class="page">
    ${pageHead('Nutrients', periodLabel, `<div class="row" style="gap:10px">
        ${nutPeriod === 'day' ? `<div class="date-nav">
          <button class="icon-btn ghost" data-act="nprev" title="Previous day">${icon('chevL')}</button>
          <div class="date-label">${dayLabel(nutDate)}<input type="date" id="nutDatePick" value="${nutDate}"></div>
          <button class="icon-btn ghost" data-act="nnext" title="Next day">${icon('chevR')}</button></div>` : ''}
        <div class="seg" id="nutPeriod">${[['day', 'Day'], ['week', '7 Days'], ['month', '30 Days']].map(([p, l]) => `<button data-v="${p}" class="${nutPeriod === p ? 'active' : ''}">${l}</button>`).join('')}</div>
      </div>`)}

    ${pend ? `<div class="banner"><div class="ic">${icon('refresh')}</div><div style="flex:1"><b id="bfStatus">${backfill.running ? `Completing nutrient data… ${backfill.done} of ${backfill.total}` : `${pend} logged food${pend === 1 ? ' is' : 's are'} missing detailed nutrients`}</b> <span>· Older entries were saved with calories and macros only.</span></div>${backfill.running ? '<span class="spinner"></span>' : '<button class="btn btn-sm" data-act="backfill">Complete Data</button>'}</div>` : ''}

    ${nutPeriod === 'week' ? weekReport(days, T) : ''}
    <div class="grid g-main">
      <div>
        ${NUT_GROUPS.map(([g, keys]) => `<div class="settings-group"><div class="settings-title">${g}</div>
           <div class="card flush nlist">${keys.map((key) => nutBar(key, st.avg[key], T[key], st.cov[key], { sel: key === k, assessable: days.filter(isLogged).every(isComplete) })).join('')}</div></div>`).join('')}
      </div>
      <div class="ndetail">
        <div class="card">
          <div class="card-head"><span class="card-title" style="font-size:15px">${NUT[k].label}</span>
            <button class="icon-btn" data-act="pin" title="${pinned ? 'Unpin from Summary' : 'Pin to Summary'}" style="${pinned ? 'color:var(--fat)' : ''}">${icon('star', pinned ? 'fill="currentColor"' : '')}</button></div>
          <div class="metric-val">${st.cov[k] > 0 ? fmtN(k, v) : '—'}<small>${NUT[k].unit}${nutPeriod === 'day' ? '' : ' / day'}</small></div>
          ${t ? `<div class="muted small mt-s">${t.type === 'limit' ? 'Limit' : 'Goal'} ${fmtN(k, t.v)} ${NUT[k].unit} · ${Math.round((v / t.v) * 100)}%${t.ul ? ` · Upper limit ${fmtN(k, t.ul)} ${NUT[k].unit}` : ''}</div>` : '<div class="muted small mt-s">No reference target</div>'}
          <div class="divider"></div>
          <div class="row between">
            <span class="small">${t && t.custom ? 'Custom target' : 'Daily target'}<br><span class="muted xs">${t ? esc(t.src) : 'Set your own if you like'}</span></span>
            <div class="row"><div class="input-suffix" style="width:120px"><input class="input num" type="number" min="0" step="any" id="nutTarget" value="${t ? r1(t.v) : ''}" placeholder="None"><span>${NUT[k].unit}</span></div>
            ${t && t.custom ? '<button class="btn btn-sm" data-act="resetTarget">Reset</button>' : ''}</div>
          </div>
          <div class="divider"></div>
          <div class="card-title" style="margin-bottom:8px">Last 14 days</div>
          <div id="nutChart"></div>
          <div class="divider"></div>
          <div class="row between" style="margin-bottom:8px"><span class="card-title">Top sources</span><span class="muted xs">${nutPeriod === 'day' ? dayLabel(nutDate) : `Last ${days.length} days`}</span></div>
          ${contrib.length ? `<div class="contrib">${contrib.map((x) => `<div class="crow">
              ${avatar(x.food || null, 'sm')}
              <div style="min-width:0"><div class="ellipsis">${esc(x.name)}</div><div class="cbar"><i style="width:${Math.max(2, x.share * 100)}%"></i></div></div>
              <div class="cval"><b>${fmtN(k, x.v / (nutPeriod === 'day' ? 1 : Math.max(st.days, 1)))}</b> ${NUT[k].unit}<br><span class="muted xs">${Math.round(x.share * 100)}%</span></div></div>`).join('')}</div>`
            : `<div class="muted small">No ${NUT[k].label} recorded ${nutPeriod === 'day' ? 'on this day' : 'in this period'}.</div>`}
          ${t && t.type === 'goal' && v < t.v ? (() => {
            const sug = suggestFoods(k, 4);
            return sug.length ? `<div class="divider"></div><div class="row between" style="margin-bottom:8px"><span class="card-title">Good Sources</span><span class="muted xs">Per usual serving</span></div>
              <div class="contrib">${sug.map((x) => `<div class="crow sug">${avatar(x.f, 'sm')}<div style="min-width:0"><div class="ellipsis">${esc(x.f.name)}</div><div class="muted xs">${esc(x.text)} · ${fmt(x.kc)} kcal</div></div><div class="row" style="gap:6px"><span class="cval"><b>${fmtN(k, x.amt)}</b> ${NUT[k].unit}</span><button class="icon-btn" data-act="sugLog" data-id="${esc(x.f.id)}" title="Log this food">${icon('plus')}</button></div></div>`).join('')}</div>` : '';
          })() : ''}
          ${st.cov[k] > 0 && st.cov[k] < 0.95 ? `<div class="muted xs mt">Foods without ${NUT[k].label} data made up ${Math.round((1 - st.cov[k]) * 100)}% of calories, so the true total is likely higher.</div>` : ''}
        </div>
      </div>
    </div>
  </div>`;

  const chartDays = Array.from({ length: 14 }, (_, i) => addDays(today(), i - 13));
  Charts.bars($('#nutChart'), {
    height: 150, target: t ? t.v : 0, barWidth: 14,
    bars: chartDays.map((d, i) => {
      const s = nutrientStats([d]);
      const val = s.avg[k];
      const stt = nutrientState(t, val);
      return {
        label: i % 2 === 1 ? parseKey(d).getDate() : '', value: val, bold: d === today(), dim: !isLogged(d),
        color: stt === 'over' ? 'var(--danger)' : stt === 'warn' ? 'var(--fat)' : t && t.type === 'limit' ? 'var(--carb)' : 'var(--accent)',
        tip: tipRows(dayLabel(d), [[NUT[k].label, isLogged(d) ? `${fmtN(k, val)} ${NUT[k].unit}` : 'Not logged']]),
        onClick: () => { nutPeriod = 'day'; nutDate = d; render(); },
      };
    }),
  });

  $('#nutPeriod').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) { nutPeriod = b.dataset.v; render(); } });
  const dp = $('#nutDatePick');
  if (dp) dp.addEventListener('change', () => { if (dp.value) { nutDate = dp.value; render(); } });
  $('#nutTarget').addEventListener('change', (e) => {
    const val = parseFloat(e.target.value);
    if (val > 0) S.nutrientTargets[k] = val; else delete S.nutrientTargets[k];
    save(); render();
  });
  $$('.nrow[data-nk]', $('#main')).forEach((row) => row.addEventListener('click', () => { nutSel = row.dataset.nk; render(); }));
  pageActions = {
    nprev: () => { nutDate = addDays(nutDate, -1); render(); },
    nnext: () => { nutDate = addDays(nutDate, 1); render(); },
    pin: () => {
      const p = S.settings.pinned || (S.settings.pinned = []);
      const i = p.indexOf(k);
      if (i >= 0) p.splice(i, 1); else { p.push(k); if (p.length > 6) p.shift(); }
      save(); render();
    },
    resetTarget: () => { delete S.nutrientTargets[k]; save(); render(); },
    backfill: () => { runBackfill(); render(); },
    sugLog: (el) => { const f = findFoodById(el.dataset.id); openFoodSearch({ date: nutPeriod === 'day' ? nutDate : today() }); if (f) fsSelect(f); },
  };
}

/* =========================================================================
   FOOD SEARCH MODAL (search / barcode / quick add)
   ========================================================================= */
let FS = null;
function openFoodSearch({ date = today(), tab = 'search', edit = null, camera = false } = {}) {
  if (FS) closeModal(FS.rec);
  FS = {
    date, tab, q: '', filter: 'all', list: [], sel: -1, food: null, servingIdx: 0, qty: 1, time: nowTime(),
    edit, online: null, onlineQ: '', loading: false, debounce: null, bc: { code: '', status: '', food: null, loading: false }, count: 0,
  };
  if (edit) {
    if (edit.quick) FS.tab = 'quick';
    else {
      FS.food = edit.food;
      FS.servingIdx = Math.max(0, edit.food.servings.findIndex((s) => s.label === edit.servingLabel));
      FS.qty = edit.qty;
      FS.time = edit.time;
    }
  }
  if (canada()) loadCnf();
  const m = openModal(`
    <div class="modal-head">
      <div class="tabs" id="fsTabs">
        <button data-tab="search">${icon('search')}Search</button>
        <button data-tab="barcode">${icon('barcode')}Barcode</button>
        <button data-tab="quick">${icon('bolt')}Quick add</button>
      </div>
      <div class="spacer"></div>
      <span class="delta up hidden" id="fsCount"></span>
      <span class="muted small">${edit ? 'Editing entry on' : 'Logging to'} <b style="color:var(--text)">${dayLabel(date)}</b></span>
      <button class="icon-btn ghost" data-close title="Close (Esc)">${icon('x')}</button>
    </div>
    <div id="fsBody" style="flex:1;min-height:0;display:flex;flex-direction:column"></div>`, {
    onKey: fsKey,
    onClose: () => { stopCamera(); clearTimeout(FS?.debounce); FS = null; render(); },
  });
  FS.rec = modalStack[modalStack.length - 1];
  FS.m = m;
  FS.camera = camera;
  $('#fsTabs', m).addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (!b || b.dataset.tab === FS.tab) return;
    FS.tab = b.dataset.tab;
    if (!FS.edit) FS.food = null;
    fsRenderBody();
  });
  fsRenderBody();
}

function fsRenderBody() {
  stopCamera();
  const m = FS.m;
  $$('#fsTabs button', m).forEach((b) => b.classList.toggle('active', b.dataset.tab === FS.tab));
  const body = $('#fsBody', m);
  if (FS.tab === 'search') {
    const filters = [['all', 'All'], ['mine', 'My Foods'], ['common', 'Common'], ...(canada() ? [['cnf', 'Health Canada']] : []), ['online', 'Online']];
    body.innerHTML = `<div class="search-shell">
      <div class="search-left">
        <div class="search-top">
          <div class="search-box">${icon('search')}<input class="input lg" id="fsQ" placeholder="Search foods, brands, or type a barcode…" autocomplete="off" spellcheck="false" value="${esc(FS.q)}"><span class="spin hidden" id="fsSpin"><span class="spinner"></span></span></div>
          <div class="filter-chips" id="fsFilters">${filters.map(([v, l]) => `<button data-f="${v}" class="${FS.filter === v ? 'active' : ''}">${l}</button>`).join('')}</div>
        </div>
        <div class="results" id="fsResults"></div>
        <div class="search-foot"><span><kbd>↑</kbd><kbd>↓</kbd> navigate</span><span><kbd>Enter</kbd> amount</span><span><kbd>Ctrl</kbd><kbd>Enter</kbd> quick log</span><span><kbd>Esc</kbd> close</span></div>
      </div>
      <div class="search-right" id="fsDetail"></div>
    </div>`;
    const inp = $('#fsQ', m);
    inp.addEventListener('input', () => {
      FS.q = inp.value;
      FS.sel = FS.q ? 0 : -1;
      if (!FS.edit) FS.food = null;
      fsBuildResults();
      if (!FS.food) fsRenderDetail();
      fsScheduleOnline();
    });
    $('#fsFilters', m).addEventListener('click', (e) => {
      const b = e.target.closest('[data-f]');
      if (!b) return;
      FS.filter = b.dataset.f;
      $$('#fsFilters button', m).forEach((x) => x.classList.toggle('active', x === b));
      FS.sel = FS.q ? 0 : -1;
      if (!FS.edit) FS.food = null;
      fsBuildResults();
      if (!FS.food) fsRenderDetail();
      if (FS.filter === 'online') fsRunOnline();
    });
    $('#fsResults', m).addEventListener('click', (e) => {
      const it = e.target.closest('[data-i]');
      if (it) { FS.sel = +it.dataset.i; fsSelect(FS.list[FS.sel]); fsHighlight(); return; }
      const ml = e.target.closest('[data-meal]');
      if (ml) { FS.meal = (S.meals || []).find((x) => x.id === ml.dataset.meal); FS.food = null; FS.sel = -1; fsHighlight(); $$('.res-item[data-meal]', FS.m).forEach((x) => x.classList.toggle('sel', x === ml)); fsRenderDetail(); return; }
      const bc = e.target.closest('[data-bc]');
      if (bc) { FS.tab = 'barcode'; FS.bc.code = bc.dataset.bc; fsRenderBody(); fsDoBarcode(); return; }
      if (e.target.closest('[data-online]')) fsRunOnline();
    });
    fsBuildResults();
    fsRenderDetail();
    inp.focus();
    inp.select();
  } else if (FS.tab === 'barcode') {
    body.innerHTML = `<div class="search-shell">
      <div class="search-left">
        <div class="barcode-hero">
          <div class="scanner" id="bcScanner"><span class="corner c1"></span><span class="corner c2"></span><span class="corner c3"></span><span class="corner c4"></span>
            <svg viewBox="0 0 150 70"><g fill="currentColor">${[0, 6, 9, 16, 21, 24, 31, 36, 41, 45, 52, 57, 60, 67, 73, 77, 82, 88, 92, 99, 104, 110, 114, 121, 127, 132, 137, 143].map((x, i) => `<rect x="${x + 2}" y="4" width="${i % 3 === 0 ? 3.4 : i % 3 === 1 ? 1.6 : 2.4}" height="62" rx=".6"/>`).join('')}</g></svg></div>
          <div><div style="font-size:20px;font-weight:750;letter-spacing:-.02em">Enter a barcode</div><div class="muted mt-s small" style="line-height:1.55">Hold the barcode up to your camera, or type the digits printed under it.<br>We check your foods, ${canada() ? 'Canadian &amp; global ' : ''}Open Food Facts, then USDA.</div></div>
          <input class="input lg barcode-input" id="bcInput" inputmode="numeric" placeholder="0 6 2 0 0 0 0 0 0 0 0 0" value="${esc(FS.bc.code)}" autocomplete="off">
          <div class="row"><button class="btn btn-lg" id="bcCam">${icon('camera')}Use Camera</button><button class="btn btn-primary btn-lg" id="bcGo" style="min-width:130px">${icon('search')}Look Up</button></div>
          <div id="bcStatus" style="min-height:44px"></div>
        </div>
      </div>
      <div class="search-right" id="fsDetail"></div>
    </div>`;
    const inp = $('#bcInput', m);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); FS.bc.code = inp.value; fsDoBarcode(); } });
    inp.addEventListener('input', () => { FS.bc.code = inp.value; });
    $('#bcGo', m).addEventListener('click', () => { FS.bc.code = inp.value; fsDoBarcode(); });
    $('#bcCam', m).addEventListener('click', () => { if (camReader) { stopCamera(); restoreScanner(); } else startCamera(); });
    if (FS.camera) { FS.camera = false; startCamera(); }
    fsRenderBarcodeStatus();
    fsRenderDetail();
    inp.focus();
    inp.select();
  } else {
    const e = FS.edit && FS.edit.quick ? FS.edit : null;
    body.innerHTML = `<div style="max-width:560px;margin:0 auto;padding:40px 24px;width:100%;overflow-y:auto">
      <div class="row" style="gap:14px;margin-bottom:24px"><div><div style="font-size:21px;font-weight:750;letter-spacing:-.02em">Quick add</div>
      <div class="muted small">Log calories and macros directly — perfect for restaurant meals or estimates.</div></div></div>
      <div class="form-grid">
        <label class="field full"><span class="field-label">Label (optional)</span><input class="input" id="qaName" placeholder="e.g. Lunch at the office" value="${esc(e?.name || '')}"></label>
        <label class="field"><span class="field-label">Calories</span><div class="input-suffix"><input class="input num" id="qaKcal" type="number" min="0" step="any" value="${e ? e.kcal : ''}" placeholder="auto"><span>kcal</span></div></label>
        <label class="field"><span class="field-label">Time</span><input class="input" id="qaTime" type="time" value="${e ? e.time : nowTime()}"></label>
        <label class="field"><span class="field-label c-pro">Protein</span><div class="input-suffix"><input class="input num" id="qaP" type="number" min="0" step="any" value="${e ? e.p : ''}"><span>g</span></div></label>
        <label class="field"><span class="field-label c-fat">Fat</span><div class="input-suffix"><input class="input num" id="qaF" type="number" min="0" step="any" value="${e ? e.f : ''}"><span>g</span></div></label>
        <label class="field"><span class="field-label c-carb">Carbs</span><div class="input-suffix"><input class="input num" id="qaC" type="number" min="0" step="any" value="${e ? e.c : ''}"><span>g</span></div></label>
        <label class="field"><span class="field-label">Fibre</span><div class="input-suffix"><input class="input num" id="qaFib" type="number" min="0" step="any" value="${e ? e.fib || '' : ''}"><span>g</span></div></label>
        <label class="field"><span class="field-label">Sodium</span><div class="input-suffix"><input class="input num" id="qaSod" type="number" min="0" step="any" value="${e && e.sod != null ? e.sod : ''}" placeholder="Optional"><span>mg</span></div></label>
      </div>
      <div class="card tight mt" id="qaCalc"></div>
      <div class="row mt">
        ${e ? `<button class="btn btn-danger" id="qaDel">${icon('trash')}Delete</button>` : ''}
        <div class="spacer"></div>
        <button class="btn btn-primary btn-lg" id="qaSave">${icon('check')}${e ? 'Save changes' : 'Add to log'}</button>
      </div>
    </div>`;
    const val = (id) => parseFloat($(id, m).value) || 0;
    const upd = () => {
      const p = val('#qaP'), f = val('#qaF'), c = val('#qaC');
      const calc = p * 4 + f * 9 + c * 4;
      const kc = $('#qaKcal', m).value === '' ? calc : val('#qaKcal');
      $('#qaCalc', m).innerHTML = `<div class="row between"><span class="muted small">${$('#qaKcal', m).value === '' ? 'Calories calculated from macros' : `Macros add up to ${fmt(calc)} kcal`}</span><b class="tnum" style="font-size:18px">${fmt(kc)} kcal</b></div><div class="mt-s">${splitBar({ p, f, c })}</div>`;
    };
    $$('input', body).forEach((i) => i.addEventListener('input', upd));
    upd();
    const submit = () => {
      const p = val('#qaP'), f = val('#qaF'), c = val('#qaC');
      const kcal = $('#qaKcal', m).value === '' ? p * 4 + f * 9 + c * 4 : val('#qaKcal');
      if ([kcal, p, f, c, val('#qaFib'), val('#qaSod')].some((x) => !Number.isFinite(x) || x < 0)) { toast('Enter nonnegative calories and nutrient amounts', { icon: 'info' }); return; }
      if (!kcal && !p && !f && !c) { toast('Enter calories or macros', { icon: 'info' }); return; }
      const entry = { id: e ? e.id : uid(), quick: true, name: $('#qaName', m).value.trim(), kcal, p, f, c, fib: val('#qaFib'), sod: $('#qaSod', m).value === '' ? undefined : val('#qaSod'), time: $('#qaTime', m).value || nowTime() };
      if (e) removeEntry(FS.date, e.id);
      addEntry(FS.date, entry);
      toast(e ? 'Entry updated' : `Logged ${fmt(kcal)} kcal`);
      closeModal(FS.rec);
    };
    $('#qaSave', m).addEventListener('click', submit);
    body.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); submit(); } });
    if (e) $('#qaDel', m).addEventListener('click', () => { removeEntry(FS.date, e.id); toast('Entry deleted', { icon: 'trash' }); closeModal(FS.rec); });
    ($('#qaKcal', m).value ? $('#qaKcal', m) : $('#qaName', m)).focus();
  }
}

/* ---- webcam barcode scanning (ZXing) ---- */
let camReader = null;
let scannerHtml = '';
function stopCamera() {
  if (camReader) { try { camReader.reset(); } catch { /* already stopped */ } camReader = null; }
}
function restoreScanner() {
  const box = FS && $('#bcScanner', FS.m);
  if (box && scannerHtml) { box.classList.remove('live'); box.innerHTML = scannerHtml; }
  const b = FS && $('#bcCam', FS.m);
  if (b) b.innerHTML = `${icon('camera')}Use Camera`;
}
async function startCamera() {
  const box = FS && $('#bcScanner', FS.m);
  if (!box) return;
  if (!window.ZXing) { toast('Barcode scanner failed to load', { icon: 'info' }); return; }
  scannerHtml = scannerHtml || box.innerHTML;
  const hints = new Map();
  hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS, [ZXing.BarcodeFormat.EAN_13, ZXing.BarcodeFormat.EAN_8, ZXing.BarcodeFormat.UPC_A, ZXing.BarcodeFormat.UPC_E, ZXing.BarcodeFormat.CODE_128]);
  hints.set(ZXing.DecodeHintType.TRY_HARDER, true);
  const reader = new ZXing.BrowserMultiFormatReader(hints, 250);
  camReader = reader;
  box.classList.add('live');
  box.innerHTML = '<video id="bcVideo" muted playsinline></video><span class="scanline"></span><span class="cam-hint">Hold the barcode steady, about 15 cm away</span>';
  const b = $('#bcCam', FS.m);
  if (b) b.innerHTML = `${icon('x')}Stop Camera`;
  try {
    await reader.decodeFromVideoDevice(undefined, $('#bcVideo', FS.m), (res) => {
      if (!res || camReader !== reader || !FS) return;
      const code = res.getText();
      stopCamera();
      restoreScanner();
      FS.bc.code = code;
      const inp = $('#bcInput', FS.m);
      if (inp) inp.value = code;
      fsDoBarcode();
    });
  } catch (e) {
    stopCamera();
    restoreScanner();
    const msg = /NotFound|DevicesNotFound|Requested device not found/i.test(String(e && (e.name || e.message))) ? 'No camera found on this computer' : /NotAllowed|Permission/i.test(String(e && (e.name || e.message))) ? 'Camera access was blocked' : 'Couldn’t start the camera';
    toast(msg, { icon: 'info' });
  }
}

function fsResultRow(food, i) {
  const fav = S.favorites.includes(food.id);
  let right, metaTail;
  if (food.n) {
    const ds = defaultServing(food);
    const s = food.servings[ds.idx] || { g: 100 };
    const g = s.g * ds.qty;
    const n = { kcal: (food.n.kcal * g) / 100, p: (food.n.p * g) / 100, f: (food.n.f * g) / 100, c: (food.n.c * g) / 100 };
    right = `<div class="kcal">${fmt(n.kcal)}<small>kcal</small></div>`;
    metaTail = `<span>${esc(servingText(food, ds.idx, ds.qty))}</span>·${macroInline(n)}`;
  } else {
    right = '<div class="kcal" style="color:var(--muted)">—<small>select</small></div>';
    metaTail = '<span>Canadian Nutrient File reference food</span>';
  }
  const flags = foodFlags(food);
  const issues = foodIssues(food);
  const chip = (flags.length ? `<span class="chip warn" title="May contain ${flags.map((x) => x.label.toLowerCase()).join(', ')}">${esc(flags[0].label)}${flags.length > 1 ? ` +${flags.length - 1}` : ''}</span>` : '')
    + (issues.length ? `<span class="chip warn" title="${esc(issues.map((x) => x.text).join(' '))}">Check label</span>` : '')
    + (food.source !== 'common' ? sourceChip(food.source) : '');
  return `<div class="res-item ${i === FS.sel ? 'sel' : ''}" data-i="${i}">
    ${avatar(food)}
    <div style="min-width:0">
      <div class="name">${fav ? '<span style="color:var(--fat)">★</span> ' : ''}${highlight(food.name, FS.q)}</div>
      <div class="meta">${chip}${food.brand && food.source !== 'cnf' ? `<span class="ellipsis" style="max-width:140px">${esc(food.brand)}</span>·` : ''}${metaTail}</div>
    </div>
    ${right}
  </div>`;
}

function fsBuildResults() {
  if (!FS || FS.tab !== 'search') return;
  const box = $('#fsResults', FS.m);
  const q = FS.q.trim();
  const sections = [];
  const f = FS.filter;
  const isBarcode = /^\d{8,14}$/.test(q.replace(/\s/g, ''));
  if (!q) {
    const favSeen = new Set();
    const favs = S.favorites.map(findFoodById).filter((x) => x && !favSeen.has(x.id) && favSeen.add(x.id));
    const recents = recentFoods(40).filter((x) => !S.favorites.includes(x.id));
    if (f === 'common') sections.push(['Common foods', COMMON_FOODS.slice(0, 80)]);
    else if (f !== 'cnf' && f !== 'online') {
      if (favs.length) sections.push(['Favourites', favs]);
      if (recents.length) sections.push(['Recent', recents]);
      if (f !== 'mine' && !favs.length && !recents.length) {
        const pop = COMMON_FOODS.filter((x) => /^(Egg, whole|Chicken breast, cooked|White rice, cooked|Banana|Oats, rolled|Greek yogurt, nonfat|Whey protein|Peanut butter|Apple|Salmon, cooked|Broccoli, cooked|Avocado|Milk, 2%|Sweet potato|Ground beef 90)/.test(x.name));
        if (canada()) pop.unshift(...COMMON_FOODS.filter((x) => /^(Tim Hortons Double-Double|Kraft Dinner|Peameal)/.test(x.name)));
        sections.push(['Popular', pop]);
      }
    }
  } else {
    const mine = rankFoods(myFoods(), q, 25);
    const mineIds = new Set(mine.map((x) => x.id));
    const common = rankFoods(COMMON_FOODS.filter((x) => !mineIds.has(x.id)), q, 40);
    const cnf = cnfFoods && (canada() || f === 'cnf') ? rankFoods(cnfFoods.filter((x) => !mineIds.has(x.id)), q, f === 'cnf' ? 60 : 8) : [];
    const on = FS.online && FS.onlineQ === q ? FS.online : null;
    if ((f === 'all' || f === 'mine') && mine.length) sections.push(['Your foods', mine]);
    if ((f === 'all' || f === 'common') && common.length) sections.push(['Common foods', common]);
    if ((f === 'all' || f === 'cnf') && cnf.length) sections.push(['Health Canada', cnf]);
    if ((f === 'all' || f === 'online') && on) {
      // Ranked like local results, with duplicates (same barcode or name + brand) merged away.
      const generic = rankOnline(on.usda.filter((x) => x.dataType !== 'Branded'), q, mineIds);
      const products = rankOnline([...on.off, ...on.usda.filter((x) => x.dataType === 'Branded')], q, mineIds);
      const caProducts = products.filter((x) => x.ca && canada());
      const branded = products.filter((x) => !(x.ca && canada()));
      const lim = f === 'online' ? 60 : 20;
      if (caProducts.length) sections.push(['Canadian Products', caProducts.slice(0, lim)]);
      if (generic.length) sections.push(['USDA', generic.slice(0, f === 'online' ? 40 : 12)]);
      if (branded.length) sections.push(['Branded', branded.slice(0, lim)]);
    }
  }
  FS.list = sections.flatMap(([, l]) => l);
  if (FS.sel >= FS.list.length) FS.sel = FS.list.length - 1;
  let i = 0;
  let html = '';
  const qn = norm(q);
  const meals = f === 'all' || f === 'mine' ? (S.meals || []).filter((m) => !q || norm(m.name).includes(qn) || toks(q).every((t) => toks(m.name).some((w) => w.startsWith(t)))).slice(0, q ? 6 : 5) : [];
  if (meals.length) {
    html += `<div class="res-section">Saved Meals<span class="line"></span><span>${meals.length}</span></div>` + meals.map((m) => {
      const t = mealTotals(m);
      return `<div class="res-item ${FS.meal === m ? 'sel' : ''}" data-meal="${m.id}"><div class="fav" style="color:var(--accent)">${icon('fork', 'width=20 height=20')}</div><div style="min-width:0"><div class="name">${highlight(m.name, FS.q)}</div><div class="meta">${m.items.length} item${m.items.length === 1 ? '' : 's'} · ${macroInline(t)}</div></div><div class="kcal">${fmt(t.kcal)}<small>kcal</small></div></div>`;
    }).join('');
  }
  if (isBarcode) {
    const code = q.replace(/\s/g, '');
    html += `<div class="res-section">Barcode<span class="line"></span></div><div class="res-item" data-bc="${code}"><div class="fav" style="color:var(--accent)">${icon('barcode', 'width=20 height=20')}</div><div><div class="name">Look up barcode ${esc(code)}</div><div class="meta">Searches Open Food Facts and USDA branded foods</div></div><div class="kcal">${icon('arrowR', 'width=18 height=18')}</div></div>`;
  }
  for (const [title, list] of sections) {
    if (!list.length) continue;
    html += `<div class="res-section">${title}<span class="line"></span><span>${list.length}</span></div>`;
    html += list.map((x) => fsResultRow(x, i++)).join('');
  }
  if (q && f !== 'mine' && f !== 'common' && f !== 'cnf') {
    if (FS.loading) html += `<div class="res-section">Searching online<span class="line"></span></div>${'<div class="skel"><i style="width:40px;height:40px;border-radius:12px"></i><div><i style="width:70%;height:12px"></i><i style="width:45%;height:10px;margin-top:8px"></i></div><i style="width:40px;height:14px"></i></div>'.repeat(3)}`;
    else if (FS.online && FS.onlineQ === q) {
      const offline = FS.online.usdaErr && FS.online.offErr && /offline/.test(FS.online.usdaErr) && /offline/.test(FS.online.offErr);
      const errs = offline ? ['You seem to be offline. Showing your foods and the built-in list.'] : [FS.online.usdaErr && `USDA: ${FS.online.usdaErr}`, FS.online.offErr && `Open Food Facts: ${FS.online.offErr}`].filter(Boolean);
      if (errs.length) html += `<div class="res-note">${icon('info', 'width=16 height=16')}<span>${errs.map(esc).join('<br>')}</span></div>`;
      if (!FS.online.usda.length && !FS.online.off.length && !errs.length) html += '<div class="res-note">No online matches.</div>';
    } else if (q.length >= 2) html += `<div class="res-note"><button class="btn btn-sm" data-online>${icon('search')}Search online databases</button><span>or press <kbd>Enter</kbd></span></div>`;
  }
  if (f === 'cnf' && !cnfFoods) html += '<div class="res-note"><span class="spinner"></span>Loading the Canadian Nutrient File…</div>';
  else if (f === 'cnf' && !q) html += '<div class="empty"><h3>Health Canada’s nutrient database</h3><p>Over 5,000 generic reference foods from the Canadian Nutrient File. Start typing to search.</p></div>';
  if (!html) html = `<div class="empty"><h3>${q ? 'No matches' : 'Search for a food'}</h3><p>${q ? 'Try fewer words, check spelling, or search online.' : 'Your recent and favourite foods will appear here.'}</p></div>`;
  box.innerHTML = html;
  if (FS.sel >= 0 && !FS.food && FS.list[FS.sel]) fsSelect(FS.list[FS.sel]);
  // Fill in calories for the top Health Canada hits in the background.
  const todo = FS.list.filter((x) => x.source === 'cnf' && !x.n && !x._fetching).slice(0, 6);
  for (const food of todo) {
    food._fetching = true;
    ensureCnfDetails(food).then(fsRefreshSoon).catch(() => { food._fetching = false; });
  }
}
let fsRefreshT = null;
function fsRefreshSoon() {
  clearTimeout(fsRefreshT);
  fsRefreshT = setTimeout(() => {
    if (!FS || FS.tab !== 'search') return;
    const sel = FS.sel;
    fsBuildResults();
    FS.sel = sel;
    fsHighlight();
  }, 120);
}

function fsHighlight() {
  $$('.res-item[data-i]', FS.m).forEach((el) => el.classList.toggle('sel', +el.dataset.i === FS.sel));
  const el = $(`.res-item[data-i="${FS.sel}"]`, FS.m);
  if (el) el.scrollIntoView({ block: 'nearest' });
}

function fsScheduleOnline() {
  clearTimeout(FS.debounce);
  const q = FS.q.trim();
  if (FS.filter === 'mine' || FS.filter === 'common' || FS.filter === 'cnf') return;
  if (/^\d{8,14}$/.test(q.replace(/\s/g, ''))) return;
  if (q.length >= 3) FS.debounce = setTimeout(() => fsRunOnline(), 550);
}

async function fsRunOnline() {
  if (!FS) return;
  const context = FS;
  const request = (FS.onlineRequest || 0) + 1; FS.onlineRequest = request;
  const q = FS.q.trim();
  if (q.length < 2) return;
  if (FS.onlineQ === q && FS.online) return;
  FS.loading = true;
  const spin = $('#fsSpin', FS.m); if (spin) spin.classList.remove('hidden');
  fsBuildResults();
  const res = await searchOnline(q);
  if (FS !== context || FS.onlineRequest !== request || FS.q.trim() !== q) return;
  FS.loading = false;
  FS.online = res;
  FS.onlineQ = q;
  const sp = $('#fsSpin', FS.m); if (sp) sp.classList.add('hidden');
  const selId = FS.food && FS.food.id;
  fsBuildResults();
  if (selId) { const ni = FS.list.findIndex((x) => x.id === selId); if (ni >= 0) { FS.sel = ni; fsHighlight(); } }
}

async function fsDoBarcode() {
  if (!FS) return;
  const context = FS;
  const request = (FS.barcodeRequest || 0) + 1; FS.barcodeRequest = request;
  const code = FS.bc.code.replace(/\D/g, '');
  if (!code) return;
  FS.bc = { code, loading: true, status: '', food: null };
  fsRenderBarcodeStatus();
  const res = await lookupBarcode(code);
  if (FS !== context || FS.barcodeRequest !== request || FS.bc.code !== code) return;
  FS.bc.loading = false;
  FS.bc.food = res.food;
  FS.bc.matches = res.matches || [];
  FS.bc.status = res.matches?.length ? 'multiple' : res.food ? 'found' : res.err && !/HTTP 404/.test(res.err) ? 'error:' + res.err : 'notfound';
  fsRenderBarcodeStatus();
  if (res.food) fsSelect(res.food);
}
function fsRenderBarcodeStatus() {
  const el = $('#bcStatus', FS.m);
  if (!el) return;
  const st = FS.bc;
  if (st.loading) el.innerHTML = `<div class="row muted"><span class="spinner"></span>Looking up ${esc(st.code)}…</div>`;
  else if (st.status === 'found') el.innerHTML = `<span class="ok-pill">${icon('check')}Found: ${esc(st.food.name)}</span>`;
  else if (st.status === 'multiple') {
    el.innerHTML = `<div class="stack"><div class="muted small">Several saved foods use this barcode. Choose the matching product and package.</div>${st.matches.map((f, i) => `<button class="btn btn-sm" data-bc-choice="${i}">${esc(f.name)}${f.brand ? ` · ${esc(f.brand)}` : ''}${f.packageSize ? ` · ${esc(f.packageSize)}` : ''}</button>`).join('')}</div>`;
    $$('[data-bc-choice]', el).forEach((button) => button.onclick = () => { const food = st.matches[+button.dataset.bcChoice]; st.food = food; st.status = 'found'; fsRenderBarcodeStatus(); fsSelect(food); });
  }
  else if (st.status === 'notfound' || st.status.startsWith('error')) {
    el.innerHTML = `<div class="stack" style="align-items:center">
      <div class="muted small">${st.status === 'notfound' ? `No product found for <b>${esc(st.code)}</b>.` : esc(st.status.slice(6))}</div>
      <button class="btn btn-sm" id="bcCreate">${icon('plus')}Create custom food with this barcode</button></div>`;
    $('#bcCreate', FS.m).onclick = () => openCustomFoodModal(null, { barcode: st.code, onSave: (f) => { FS.bc.status = 'found'; FS.bc.food = f; fsRenderBarcodeStatus(); fsSelect(f); } });
  } else el.innerHTML = '';
}

function fsSelect(food) {
  if (!food || !FS) return;
  FS.meal = null;
  $$('.res-item[data-meal]', FS.m).forEach((x) => x.classList.remove('sel'));
  if (FS.food !== food) {
    FS.food = food;
    if (food.n) { const ds = defaultServing(food); FS.servingIdx = ds.idx; FS.qty = ds.qty; }
  }
  fsRenderDetail();
  if (food.source === 'cnf' && !food.n) {
    ensureCnfDetails(food).then(() => {
      if (!FS || FS.food !== food) return;
      const ds = defaultServing(food); FS.servingIdx = ds.idx; FS.qty = ds.qty;
      fsRenderDetail();
      const sel = FS.sel; fsBuildResults(); FS.sel = sel; fsHighlight();
    }).catch(() => { if (FS && FS.food === food) $('#fsDetail', FS.m).innerHTML = '<div class="empty" style="margin:auto"><h3>Couldn’t reach Health Canada</h3><p>Check your connection and try again.</p></div>'; });
  }
  // Built-in foods: attach vitamins & minerals from the closest USDA generic food (once, then cached).
  if (food.source === 'common' && !S.enrich[food.id]) enrichCommon(food).then(() => { if (FS && FS.food === food) fsRenderDetail(); }).catch(() => {});
  // Open Food Facts search hits lack serving sizes — fetch the full product once.
  if (food.source === 'off' && !food._full && food.barcode && !S.foodStats[food.id]) {
    food._full = true;
    api.offBarcode(food.barcode).then((full) => {
      if (!full) return;
      const hadServing = food.servings.some((s) => s.label.startsWith('serving'));
      food.servings = full.servings;
      for (const k of NKEYS) if (full.n[k] != null && !food.n[k]) food.n[k] = full.n[k];
      if (FS && FS.food === food && !hadServing) {
        const ds = defaultServing(food); FS.servingIdx = ds.idx; FS.qty = ds.qty;
        fsRenderDetail();
      }
      if (FS && FS.tab === 'search') { const sel = FS.sel; fsBuildResults(); FS.sel = sel; fsHighlight(); }
    }).catch(() => {});
  }
}

function fsRenderDetail() {
  const el = $('#fsDetail', FS.m);
  if (!el) return;
  const food = FS.food;
  if (!food && FS.meal) { fsRenderMeal(el, FS.meal); return; }
  if (!food) {
    el.innerHTML = FS.tab === 'barcode'
      ? '<div class="empty" style="margin:auto"><h3>No product yet</h3><p>Look up a barcode and the product will appear here, ready to log.</p></div>'
      : '<div class="empty" style="margin:auto"><h3>Select a food</h3><p>Use <kbd>↑</kbd> <kbd>↓</kbd> to move and <kbd>Enter</kbd> to choose. <kbd>Ctrl</kbd> <kbd>Enter</kbd> logs instantly with the default serving.</p></div>';
    return;
  }
  if (!food.n) {
    el.innerHTML = `<div class="detail-head">${avatar(food, 'lg')}<div><div class="detail-name">${esc(food.name)}</div><div class="row mt-s">${sourceChip('cnf')}</div></div></div><div class="empty" style="margin:auto"><span class="spinner"></span><p class="mt">Loading nutrients from Health Canada…</p></div>`;
    return;
  }
  const fav = S.favorites.includes(food.id);
  const editing = FS.edit && !FS.edit.quick;
  el.innerHTML = `
    <div class="detail-head">
      ${avatar(food, 'lg')}
      <div style="min-width:0;flex:1">
        <div class="detail-name">${esc(food.name)}</div>
        <div class="row mt-s wrap" style="gap:6px">${sourceChip(food.source)}${food.ca && food.source !== 'cnf' ? '<span class="chip ca">Canada</span>' : ''}${food.brand && food.source !== 'cnf' ? `<span class="muted small">${esc(food.brand)}</span>` : ''}${food.barcode ? `<span class="muted small">· ${esc(food.barcode)}</span>` : ''}</div>
      </div>
      <button class="icon-btn" id="fdCustom" title="${food.source === 'custom' ? 'Edit this food' : 'Customize — adjust nutrients and save your own version'}">${icon('edit')}</button>
      <button class="icon-btn" id="fdFav" title="${fav ? 'Remove from favourites' : 'Add to favourites'}" style="${fav ? 'color:var(--fat)' : ''}">${icon('star', fav ? 'fill="currentColor"' : '')}</button>
    </div>
    ${food.packageSize ? `<div class="muted small">Package: ${esc(food.packageSize)}</div>` : ''}
    ${food.retrievedAt ? `<div class="muted xs">Retrieved ${esc(new Date(food.retrievedAt).toLocaleDateString())} from ${esc(SOURCE_LABEL[food.source] || food.source)}</div>` : ''}
    ${food.energyEstimated ? `<div class="heads-up">${icon('info')}<span>Calories estimated from the reported protein, fat and carbs. Check the package label.</span></div>` : ''}
    ${(() => {
      const issues = foodIssues(food);
      if (!issues.length) return '';
      const canFix = food.source !== 'recipe';
      return `<div class="heads-up over">${icon('info')}<span><b>Check the label.</b> ${issues.map((x) => esc(x.text)).join(' ')}${canFix ? ` <button class="btn btn-sm" id="fdFixLabel" type="button" style="margin-left:4px">${food.source === 'custom' ? 'Edit values' : 'Fix with label values'}</button>` : ''}</span></div>`;
    })()}
    ${customVersionsOf(food).slice(0, 1).map((mine) => `<div class="heads-up">${icon('copy')}<span>You saved your own version: <b>${esc(mine.name)}</b>. <button class="btn btn-sm" id="fdUseMine" type="button">Use mine</button> <button class="btn btn-sm" id="fdAlwaysMine" type="button" title="Show your version instead of this one in search, favourites and barcode scans">Always use mine</button></span></div>`).join('')}
    ${food.filledFrom ? `<div class="muted xs">Missing values filled from ${esc(SOURCE_LABEL[food.filledFrom.source] || food.filledFrom.source)}: ${food.filledFrom.keys.map((k) => esc(NUT[k]?.label || k).toLowerCase()).join(', ')}.</div>` : ''}
    ${food.servingWarning ? `<div class="heads-up">${icon('info')}<span>${esc(food.servingWarning)} Use a weighed amount in grams.</span></div>` : ''}
    ${food.estimatedNutrients?.length ? `<div class="heads-up">${icon('info')}<span>Some vitamins and minerals are estimated from ${esc(food.enrichedFrom || 'a similar food')}; they are excluded from data coverage.</span></div>` : ''}
    ${foodFlags(food).map((x) => `<div class="heads-up over">${icon('info')}<span>May contain <b>${esc(x.label.toLowerCase())}</b> — ${x.why}. Check the label.</span></div>`).join('')}
    <div id="fdDyn"></div>
    <div class="qty-row">
      <label class="field"><span class="field-label">Amount</span>
        <div class="stepper"><button id="fdMinus" tabindex="-1" type="button">−</button><input id="fdQty" type="number" min="0" step="any" value="${FS.qty}"><button id="fdPlus" tabindex="-1" type="button">+</button></div></label>
      <label class="field"><span class="field-label">Serving</span><select class="input" id="fdServ">${food.servings.map((s, i) => `<option value="${i}" ${i === FS.servingIdx ? 'selected' : ''}>${esc(s.label)}${s.label !== 'g' ? ` (${fmt(s.g, s.g % 1 ? 1 : 0)} g)` : ''}</option>`).join('')}</select></label>
    </div>
    <div class="quick-mult" id="fdMult">${[[0.5, '½'], [1, '1'], [1.5, '1½'], [2, '2'], [3, '3']].map(([v, l]) => `<button data-m="${v}" type="button">${l}×</button>`).join('')}</div>
    <div class="qty-row">
      <label class="field"><span class="field-label">Time</span><input class="input" id="fdTime" type="time" value="${FS.time}"></label>
      <div style="display:flex;align-items:flex-end;gap:8px">
        ${editing ? `<button class="btn btn-danger" id="fdDel" title="Delete entry" style="height:42px">${icon('trash')}</button>` : ''}
        <button class="btn btn-primary" id="fdLog" style="flex:1;height:42px">${icon('check')}${editing ? 'Save changes' : 'Add to log'}</button>
      </div>
    </div>
    <div class="card tight" id="fdTable"></div>
    <div class="muted xs" style="line-height:1.6">Per 100 g: ${fmt(food.n.kcal)} kcal · ${fmt(food.n.p, 1)} g protein · ${fmt(food.n.f, 1)} g fat · ${fmt(food.n.c, 1)} g carbs${food.source === 'common' ? `<br>Built-in reference values are approximate.${food.enrichedFrom ? `<br>Vitamins &amp; minerals matched to USDA: ${esc(food.enrichedFrom)}.` : ''}` : food.source === 'cnf' ? '<br>Source: Health Canada, Canadian Nutrient File.' : ''}${food.basedOn ? `<br>Customized from ${esc(food.basedOn.name)}${food.note ? ` · ${esc(food.note)}` : ''}.` : ''}</div>`;
  const upd = () => {
    const s = food.servings[FS.servingIdx];
    const g = (s?.g || 0) * (FS.qty || 0);
    const n = {};
    for (const k of NKEYS) n[k] = food.n[k] == null ? null : (food.n[k] * g) / 100;
    const miss = new Set(food.missing || []);
    const d1 = (x, k) => (miss.has(k) ? '<span title="Not reported by the source">—</span>' : fmt(x, x < 10 && x % 1 ? 1 : 0));
    $('#fdDyn', el).innerHTML = `
      <div class="detail-macros">
        <div style="--c:var(--cal)"><b class="c-cal">${fmt(n.kcal)}</b><span>kcal</span></div>
        <div style="--c:var(--pro)"><b>${d1(n.p, 'p')}</b><span>Protein</span></div>
        <div style="--c:var(--fat)"><b>${d1(n.f, 'f')}</b><span>Fat</span></div>
        <div style="--c:var(--carb)"><b>${d1(n.c, 'c')}</b><span>Carbs</span></div>
      </div>
      <div class="mt">${splitBar(n)}</div>
      <div class="muted xs mt-s">${fmt(g, g % 1 ? 1 : 0)} g total · ${fmt((n.kcal / (targets(FS.date).kcal || 1)) * 100)}% of your daily calories</div>
      ${limitWarnings(FS.date, n, FS.edit && !FS.edit.quick ? FS.edit : null).map((w) => `<div class="heads-up ${w.level}">${icon('info')}<span>${w.text}</span></div>`).join('')}`;
    $('#fdTable', el).innerHTML = nutrientTable(n, { foodMode: true });
    $$('#fdMult button', el).forEach((b) => b.classList.toggle('active', +b.dataset.m === FS.qty));
  };
  upd();
  const qty = $('#fdQty', el);
  const setQty = (v) => { FS.qty = Math.max(0, Math.round(v * 100) / 100); qty.value = FS.qty; upd(); };
  qty.addEventListener('input', () => { FS.qty = parseFloat(qty.value) || 0; upd(); });
  qty.addEventListener('focus', () => qty.select());
  const stepSize = () => (food.servings[FS.servingIdx]?.label === 'g' ? 10 : 0.5);
  $('#fdMinus', el).onclick = () => setQty((FS.qty || 0) - stepSize());
  $('#fdPlus', el).onclick = () => setQty((FS.qty || 0) + stepSize());
  $('#fdMult', el).addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (b) setQty(+b.dataset.m); });
  $('#fdServ', el).addEventListener('change', (e) => {
    const old = food.servings[FS.servingIdx];
    FS.servingIdx = +e.target.value;
    const nw = food.servings[FS.servingIdx];
    const isUnit = (s) => s.label === 'g' || s.label === 'oz';
    if ((isUnit(old) || isUnit(nw)) && FS.qty) {
      const v = (old.g * FS.qty) / nw.g;
      FS.qty = nw.label === 'g' ? Math.round(v) : Math.round(v * 100) / 100;
    } else if (!FS.qty) FS.qty = 1;
    qty.value = FS.qty;
    upd();
  });
  $('#fdTime', el).addEventListener('change', (e) => { FS.time = e.target.value; });
  $('#fdLog', el).addEventListener('click', fsLog);
  $('#fdCustom', el).addEventListener('click', () => {
    const entry = FS.edit && !FS.edit.quick ? FS.edit : null;
    const after = (nf, updated) => {
      if (!FS) { render(); return; }
      if (updated) { closeModal(FS.rec); return; }
      if (FS.tab === 'search') fsBuildResults();
      fsSelect(nf);
    };
    const own = S.customFoods.find((x) => x.id === food.id);
    if (own && own.recipe) { openRecipeModal(own); return; }
    if (own) openCustomFoodModal(own, { servingIdx: FS.servingIdx, entry, entryDate: FS.date, onSave: after });
    else openCustomFoodModal(null, { base: food, servingIdx: FS.servingIdx, entry, entryDate: FS.date, onSave: after });
  });
  const fix = $('#fdFixLabel', el);
  if (fix) fix.addEventListener('click', () => $('#fdCustom', el).click());
  const mine = customVersionsOf(food)[0];
  const useMine = $('#fdUseMine', el), alwaysMine = $('#fdAlwaysMine', el);
  if (useMine && mine) useMine.addEventListener('click', () => fsSelect(mine));
  if (alwaysMine && mine) alwaysMine.addEventListener('click', () => {
    supersede(mine, food);
    save();
    toast(`“${mine.name}” now replaces the original`, { icon: 'check' });
    if (FS.tab === 'search') fsBuildResults();
    fsSelect(mine);
  });
  $('#fdFav', el).addEventListener('click', () => {
    const i = S.favorites.indexOf(food.id);
    if (i >= 0) S.favorites.splice(i, 1);
    else {
      S.favorites.push(food.id);
      if (!S.foodStats[food.id] && !S.customFoods.find((c) => c.id === food.id)) S.foodStats[food.id] = { count: 0, last: 0, food: snapshot(food) };
      toast('Added to favourites', { icon: 'star' });
    }
    save();
    fsRenderDetail();
    if (FS.tab === 'search') { const sel = FS.sel; fsBuildResults(); FS.sel = sel; fsHighlight(); }
  });
  const del = $('#fdDel', el);
  if (del) del.addEventListener('click', () => { removeEntry(FS.date, FS.edit.id); toast('Entry deleted', { icon: 'trash' }); closeModal(FS.rec); });
  [qty, $('#fdTime', el)].forEach((i) => i.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); fsLog(); } }));
}

function fsRenderMeal(el, meal) {
  const t = mealTotals(meal);
  el.innerHTML = `
    <div class="detail-head"><div class="fav" style="color:var(--accent)">${icon('fork', 'width=30 height=30')}</div>
      <div style="min-width:0;flex:1"><div class="detail-name">${esc(meal.name)}</div><div class="muted small mt-s">Saved meal · ${meal.items.length} item${meal.items.length === 1 ? '' : 's'}${meal.used ? ` · logged ${meal.used}×` : ''}</div></div></div>
    <div class="detail-macros">
      <div style="--c:var(--cal)"><b>${fmt(t.kcal)}</b><span>kcal</span></div>
      <div style="--c:var(--pro)"><b>${fmt(t.p)}</b><span>Protein</span></div>
      <div style="--c:var(--fat)"><b>${fmt(t.f)}</b><span>Fat</span></div>
      <div style="--c:var(--carb)"><b>${fmt(t.c)}</b><span>Carbs</span></div>
    </div>
    <div class="entries">${meal.items.map((it) => `<div class="entry"><div class="fav">${avatar(it.quick ? { n: it } : it.food, 'sm')}</div><div style="min-width:0"><div class="name ellipsis">${esc(entryName(it))}</div><div class="meta">${it.quick ? 'Quick add' : esc(it.servingText)}</div></div><div class="kcal">${fmt(entryN(it).kcal)}<small>kcal</small></div></div>`).join('')}</div>
    <div class="qty-row">
      <label class="field"><span class="field-label">Time</span><input class="input" id="fmTime" type="time" value="${FS.time}"></label>
      <div style="display:flex;align-items:flex-end;gap:8px"><button class="btn btn-danger" id="fmDel" title="Delete saved meal">${icon('trash')}</button><button class="btn btn-primary" id="fmLog" style="flex:1">${icon('check')}Log Meal</button></div>
    </div>`;
  $('#fmLog', el).onclick = () => {
    logMeal(meal, FS.date, $('#fmTime', el).value || nowTime());
    FS.count += meal.items.length;
    const c = $('#fsCount', FS.m); c.textContent = `✓ ${FS.count} logged`; c.classList.remove('hidden');
  };
  $('#fmDel', el).onclick = () => {
    const i = S.meals.indexOf(meal);
    if (i < 0) return;
    S.meals.splice(i, 1);
    save();
    FS.meal = null;
    fsBuildResults();
    fsRenderDetail();
    toast(`Deleted “${meal.name}”`, { icon: 'trash', undo: () => { S.meals.splice(i, 0, meal); save(); if (FS) fsBuildResults(); } });
  };
}

function fsLog() {
  const food = FS.food;
  if (!food || !food.n) return;
  const s = food.servings[FS.servingIdx];
  if (!Number.isFinite(FS.qty) || FS.qty <= 0) { toast('Enter an amount', { icon: 'info' }); return; }
  const entry = {
    id: FS.edit && !FS.edit.quick ? FS.edit.id : uid(),
    time: FS.time || nowTime(),
    food: snapshot(food),
    servingLabel: s.label,
    qty: FS.qty,
    grams: s.g * FS.qty,
    servingText: servingText(food, FS.servingIdx, FS.qty),
  };
  if (FS.edit && !FS.edit.quick) {
    removeEntry(FS.date, FS.edit.id);
    addEntry(FS.date, entry);
    bumpStats(food, s.label, FS.qty);
    save();
    toast('Entry updated');
    closeModal(FS.rec);
    return;
  }
  addEntry(FS.date, entry);
  bumpStats(food, s.label, FS.qty);
  save();
  FS.count++;
  const date = FS.date;
  toast(`Logged ${food.name} · ${fmt((food.n.kcal * entry.grams) / 100)} kcal`, { undo: () => { removeEntry(date, entry.id); if (!FS) render(); } });
  const c = $('#fsCount', FS.m);
  c.textContent = `✓ ${FS.count} logged`;
  c.classList.remove('hidden');
  if (FS.tab === 'search') {
    FS.food = null;
    const inp = $('#fsQ', FS.m);
    fsBuildResults();
    fsRenderDetail();
    inp.focus();
    inp.select();
  } else {
    FS.food = null;
    FS.bc = { code: '', status: '', food: null, loading: false };
    fsRenderBody();
  }
}

function fsKey(e) {
  if (!FS || modalStack[modalStack.length - 1] !== FS.rec) return false;
  const tag = document.activeElement?.id;
  if (FS.tab === 'search') {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const t = document.activeElement?.tagName;
      if (tag !== 'fsQ' && (t === 'INPUT' || t === 'SELECT')) return false;
      e.preventDefault();
      if (!FS.list.length) return true;
      FS.sel = clamp(FS.sel + (e.key === 'ArrowDown' ? 1 : -1), 0, FS.list.length - 1);
      fsHighlight();
      fsSelect(FS.list[FS.sel]);
      return true;
    }
    if (e.key === 'Enter' && tag === 'fsQ') {
      e.preventDefault();
      const q = FS.q.trim().replace(/\s/g, '');
      if (/^\d{8,14}$/.test(q)) { FS.tab = 'barcode'; FS.bc.code = q; fsRenderBody(); fsDoBarcode(); return true; }
      if (e.ctrlKey && FS.food) { fsLog(); return true; }
      fsRunOnline();
      if (FS.food && FS.sel >= 0) { const q2 = $('#fdQty', FS.m); if (q2) { q2.focus(); q2.select(); } }
      return true;
    }
  }
  return false;
}

/* =========================================================================
   CUSTOM FOOD MODAL
   ========================================================================= */
/**
 * Create or edit a custom food.
 * existing: a custom food to edit in place.
 * base:     any other food to start from (USDA, Open Food Facts, built-in…). Saving creates a new
 *           custom food; the original is never changed.
 * entry/entryDate: the log entry this was opened from — offers to apply the new values to it.
 */
function openCustomFoodModal(existing, { barcode = '', onSave, base = null, servingIdx = null, entry = null, entryDate = null } = {}) {
  const src = existing || base;
  let serv = { label: '1 serving', g: 100 };
  if (src) {
    const pick = servingIdx != null && src.servings[servingIdx] && !['g', 'oz'].includes(src.servings[servingIdx].label)
      ? servingIdx : src.servings.findIndex((s) => s.label !== 'g' && s.label !== 'oz');
    serv = pick >= 0 ? src.servings[pick] : { label: '100 g', g: 100 };
  }
  const round2 = (v) => Math.round(v * 100) / 100;
  // Values the source never reported start blank, so the label value gets typed in rather than a fake 0.
  // When the source data looks wrong, its zero macros start blank too (old records don't say what was missing).
  const suspect = base && foodIssues(base).length;
  const per = (k) => (src && src.n[k] != null && !(src.missing || []).includes(k) && !(suspect && ['p', 'c', 'f'].includes(k) && !(src.n[k] > 0)) ? round2((src.n[k] * serv.g) / 100) : '');
  const startUnit = src && src.volumeMl ? 'ml' : 'g';
  const nf = (id, label, unit, cls = '') => `<label class="field"><span class="field-label ${cls}">${label}</span><div class="input-suffix"><input class="input num" id="cf_${id}" type="number" min="0" step="any" value="${per(id)}"><span>${unit}</span></div></label>`;
  const usedIn = existing ? Object.values(S.log).reduce((s, list) => s + list.filter((e) => !e.quick && e.food.id === existing.id).length, 0) : 0;
  const adjustments = [];
  const title = existing ? 'Edit Custom Food' : base ? 'Customize Food' : 'New Custom Food';
  const m = openModal(`
    <div class="modal-head"><h2>${title}</h2><div class="spacer"></div><button class="icon-btn ghost" data-close>${icon('x')}</button></div>
    <div class="modal-body">
      ${base ? `<div class="banner" style="margin-bottom:10px"><div class="ic">${icon('copy')}</div><div style="flex:1"><b>Based on ${esc(base.name)}</b> <span>· ${SOURCE_LABEL[base.source] || base.source}. Your version is saved as a new food; the original's data isn't changed.</span></div></div>
        <label class="check" style="margin-bottom:14px"><input type="checkbox" id="cfSupersede" checked><span>Use my version instead of the original in search, favourites and barcode scans</span></label>` : ''}
      ${base && foodIssues(base).length ? `<div class="heads-up over" style="margin-bottom:14px">${icon('info')}<span>${foodIssues(base).map((x) => esc(x.text)).join(' ')} Copy the values from the package label below.</span></div>` : ''}
      ${existing && existing.basedOn ? `<div class="muted small" style="margin-bottom:12px">Customized from ${esc(existing.basedOn.name)}${existing.note ? ` · ${esc(existing.note)}` : ''}</div>` : ''}
      <div class="form-grid">
        <label class="field full"><span class="field-label">Name</span><input class="input" id="cfName" value="${esc(existing ? existing.name : base ? base.name : '')}" placeholder="e.g. PC Blue Menu Protein Bar"></label>
        <label class="field"><span class="field-label">Brand</span><input class="input" id="cfBrand" value="${esc(src && src.source !== 'cnf' ? src.brand || '' : '')}" placeholder="Optional"></label>
        <label class="field"><span class="field-label">Barcode</span><input class="input num" id="cfBarcode" value="${esc(existing ? existing.barcode || '' : barcode || (base && base.barcode) || '')}" inputmode="numeric" placeholder="Optional"></label>
        <label class="field"><span class="field-label">Serving name</span><input class="input" id="cfServName" value="${esc(serv.label.replace(/^serving \((.*)\)$/, '$1'))}" placeholder="1 bar"></label>
        <label class="field"><span class="field-label">Serving size</span><div class="row" style="gap:6px"><input class="input num" id="cfServG" type="number" min="0" step="any" value="${round2(src && src.volumeMl ? src.volumeMl : serv.g)}" style="flex:1"><select class="input" id="cfServU" style="width:72px"><option value="g" ${startUnit === 'g' ? 'selected' : ''}>g</option><option value="ml" ${startUnit === 'ml' ? 'selected' : ''}>ml</option></select></div></label>
        <div class="muted xs full hidden" id="cfMlNote">Volume is counted as 1 g per ml (water). For powders, oils or syrups, use the grams printed on the label for accuracy.</div>
      </div>
      <div class="adjust mt">
        <div class="row wrap" style="gap:8px">
          <b style="font-weight:600">Adjust</b>
          <select class="input" id="cfAdjK" style="width:170px">${NUTRIENTS.map((x) => `<option value="${x.k}" ${x.k === 'sod' ? 'selected' : ''}>${x.label}</option>`).join('')}</select>
          <span class="muted">by</span>
          <div class="input-suffix" style="width:96px"><input class="input num" id="cfAdjPct" type="number" step="any" placeholder="-25"><span>%</span></div>
          <button class="btn" id="cfAdjGo">Apply</button>
        </div>
        <div class="row wrap mt-s" style="gap:6px">
          <span class="muted xs">Typical for canned beans &amp; vegetables:</span>
          <button class="btn btn-sm" data-preset="-9">Drained · sodium −9%</button>
          <button class="btn btn-sm" data-preset="-41">Drained &amp; rinsed · sodium −41%</button>
        </div>
        <div class="muted xs mt-s" id="cfAdjList"></div>
      </div>
      <div class="divider"></div>
      <div class="row between" style="margin-bottom:12px"><b>Nutrition per serving</b><span class="muted xs">${base ? 'Edit any value' : 'Copy straight from the label'}</span></div>
      <div class="form-grid cols-4">
        ${nf('kcal', 'Calories', 'kcal')}${nf('p', 'Protein', 'g', 'c-pro')}${nf('f', 'Fat', 'g', 'c-fat')}${nf('c', 'Carbs', 'g', 'c-carb')}
        ${nf('fib', 'Fibre', 'g')}${nf('sug', 'Sugars', 'g')}${nf('sat', 'Sat. fat', 'g')}${nf('sod', 'Sodium', 'mg')}
      </div>
      <details class="more" ${src && MICRO_KEYS.some((k) => !['fib', 'sug', 'sat', 'sod'].includes(k) && src.n[k] != null) ? 'open' : ''}><summary>More nutrients</summary>
        <div class="form-grid cols-4 mt">${MICRO_KEYS.filter((k) => !['fib', 'sug', 'sat', 'sod'].includes(k)).map((k) => nf(k, NUT[k].label, NUT[k].unit)).join('')}</div>
      </details>
      ${entry ? `<label class="check mt"><input type="checkbox" id="cfApplyEntry" checked><span>Also update the logged entry (${esc(entry.servingText)} on ${dayLabel(entryDate).toLowerCase()})</span></label>` : ''}
      ${!entry && usedIn ? `<label class="check mt"><input type="checkbox" id="cfApplyAll"><span>Also update ${usedIn} past log entr${usedIn === 1 ? 'y' : 'ies'} that use this food</span></label>` : ''}
    </div>
    <div class="modal-foot"><button class="btn" data-close>Cancel</button><button class="btn btn-primary" id="cfSave">${icon('check')}${base ? 'Save Customized Food' : 'Save Food'}</button></div>`, { size: 'medium' });

  const applyAdjust = (k, pct) => {
    const inp = $('#cf_' + k, m);
    if (!Number.isFinite(pct) || pct === 0) { toast('Enter a percentage, e.g. -25', { icon: 'info' }); return; }
    if (!inp || inp.value === '') { toast(`This food has no ${NUT[k].label.toLowerCase()} value to adjust`, { icon: 'info' }); return; }
    const before = parseFloat(inp.value);
    const after = Math.max(0, round2(before * (1 + pct / 100)));
    inp.value = after;
    if (k !== 'kcal' && k !== 'p' && k !== 'f' && k !== 'c') { const d = $('details.more', m); if (d && inp.closest('details')) d.open = true; }
    inp.classList.add('flash');
    setTimeout(() => inp.classList.remove('flash'), 900);
    adjustments.push(`${NUT[k].label} ${pct > 0 ? '+' : '−'}${Math.abs(pct)}%`);
    $('#cfAdjList', m).textContent = `Applied: ${adjustments.join(', ')} · ${NUT[k].label} ${fmtN(k, before)} → ${fmtN(k, after)} ${NUT[k].unit}`;
    if (!existing && base && !/\(adjusted\)|drained|rinsed/i.test($('#cfName', m).value)) $('#cfName', m).value = `${base.name} (adjusted)`;
  };
  $('#cfAdjGo', m).onclick = () => applyAdjust($('#cfAdjK', m).value, parseFloat($('#cfAdjPct', m).value));
  $('#cfAdjPct', m).addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); applyAdjust($('#cfAdjK', m).value, parseFloat(e.target.value)); } });
  $$('[data-preset]', m).forEach((b) => b.addEventListener('click', () => {
    const pct = +b.dataset.preset;
    $('#cfAdjK', m).value = 'sod';
    $('#cfAdjPct', m).value = pct;
    applyAdjust('sod', pct);
    if (base && !existing) $('#cfName', m).value = `${base.name} (${pct === -41 ? 'drained & rinsed' : 'drained'})`;
  }));
  const mlNote = () => $('#cfMlNote', m).classList.toggle('hidden', $('#cfServU', m).value !== 'ml');
  $('#cfServU', m).addEventListener('change', mlNote);
  mlNote();
  (base ? (foodIssues(base).length ? $('#cfServG', m) : $('#cfAdjPct', m)) : $('#cfName', m)).focus();

  $('#cfSave', m).onclick = () => {
    const name = $('#cfName', m).value.trim();
    const g = parseFloat($('#cfServG', m).value);
    const unit = $('#cfServU', m).value;
    const code = $('#cfBarcode', m).value.replace(/\D/g, '');
    if (!name) { toast('Give the food a name', { icon: 'info' }); return; }
    if (!Number.isFinite(g) || !(g > 0)) { toast('Enter a serving size', { icon: 'info' }); return; }
    if (code && !MacroNutrition.validGtin(code)) { toast('That barcode’s digits don’t check out (likely a typo). Fix it or leave it blank.', { icon: 'info' }); $('#cfBarcode', m).focus(); return; }
    if (/^(g|ml|oz|grams?)$/i.test($('#cfServName', m).value.trim())) { toast('Give the serving a name like “1 scoop” or “2 tsp” — the unit goes in Serving size', { icon: 'info' }); $('#cfServName', m).focus(); return; }
    const n = {};
    for (const k of NKEYS) {
      const v = $('#cf_' + k, m).value;
      if (v !== '' && (!Number.isFinite(Number(v)) || Number(v) < 0)) { toast('Enter a nonnegative number for ' + NUT[k].label, { icon: 'info' }); return; }
      if (v !== '') n[k] = Math.round((Number(v) / g) * 100 * 10000) / 10000;
      else if (MACRO_KEYS.includes(k)) n[k] = 0;
    }
    if (!$('#cf_kcal', m).value) n.kcal = r1(n.p * 4 + n.f * 9 + n.c * 4);
    const servName = $('#cfServName', m).value.trim() || '1 serving';
    const servLabel = unit === 'ml' && !/\bml\b/i.test(servName) ? `${servName} (${round2(g)} ml)` : servName;
    const extra = (src ? src.servings : []).filter((s) => s.label !== servLabel && s.label !== 'g' && s.label !== 'oz' && Math.abs(s.g - g) >= 0.5);
    const food = {
      id: existing ? existing.id : 'custom:' + uid(),
      source: 'custom', name, brand: $('#cfBrand', m).value.trim(), barcode: code,
      n, servings: [{ label: servLabel, g }, ...extra, { label: 'g', g: 1 }, { label: 'oz', g: 28.3495 }],
    };
    if (unit === 'ml') food.volumeMl = g;
    const basedOn = base ? { id: base.id, name: base.name, source: base.source } : existing && existing.basedOn;
    if (basedOn) food.basedOn = basedOn;
    if (existing && existing.supersedes) food.supersedes = existing.supersedes;
    if (base && !existing && $('#cfSupersede', m)?.checked) supersede(food, base);
    const note = [existing && existing.note, ...adjustments].filter(Boolean).join(', ');
    if (note) food.note = note;
    if (existing) {
      const i = S.customFoods.findIndex((x) => x.id === existing.id);
      S.customFoods[i] = food;
      if (S.foodStats[food.id]) S.foodStats[food.id].food = snapshot(food);
    } else S.customFoods.push(food);

    // Point log entries at the new values, keeping the amount eaten (grams) the same.
    const retarget = (e) => {
      e.food = snapshot(food);
      const oldG = e.qty ? e.grams / e.qty : e.grams;
      const s = food.servings.find((x) => x.label === e.servingLabel) || food.servings.find((x) => x.label !== 'g' && x.label !== 'oz' && Math.abs(x.g - oldG) < 0.5);
      if (s) { e.servingLabel = s.label; e.qty = Math.round((e.grams / s.g) * 100) / 100; }
      else { e.servingLabel = 'g'; e.qty = Math.round(e.grams); }
      const idx = food.servings.findIndex((x) => x.label === e.servingLabel);
      e.servingText = servingText(food, idx, e.qty);
    };
    let updated = 0;
    if (entry && $('#cfApplyEntry', m) && $('#cfApplyEntry', m).checked) {
      const e = (S.log[entryDate] || []).find((x) => x.id === entry.id);
      if (e) { retarget(e); updated = 1; bumpStats(food, e.servingLabel, e.qty); }
    }
    if (existing && $('#cfApplyAll', m) && $('#cfApplyAll', m).checked) {
      for (const list of Object.values(S.log)) for (const e of list) if (!e.quick && e.food.id === existing.id) { retarget(e); updated++; }
    }
    save();
    closeModal();
    toast(updated ? `Saved “${name}” and updated ${updated} log entr${updated === 1 ? 'y' : 'ies'}` : existing ? 'Food updated' : base ? `Saved “${name}”` : 'Custom food saved');
    if (onSave) onSave(food, updated); else render();
  };
}

/* =========================================================================
   RECIPE BUILDER
   ========================================================================= */
/** Turn a list of ingredients into a food with per-100 g nutrients. Micronutrients are kept only when
 *  ingredients reporting them make up at least 80% of the recipe's calories. */
function buildRecipeFood(name, servingsYield, items, existingId) {
  const totalG = items.reduce((s, it) => s + it.grams, 0);
  const totals = Object.fromEntries(NKEYS.map((k) => [k, 0]));
  const known = Object.fromEntries(NKEYS.map((k) => [k, 0]));
  let kcalAll = 0;
  for (const it of items) {
    const m = it.grams / 100;
    const w = Math.max((it.food.n.kcal || 0) * m, 1);
    kcalAll += w;
    for (const k of NKEYS) if (it.food.n[k] != null) { totals[k] += it.food.n[k] * m; known[k] += w; }
  }
  const n = {};
  for (const k of NKEYS) if (MACRO_KEYS.includes(k) || (kcalAll && known[k] / kcalAll >= 0.8)) n[k] = Math.round(((totals[k] / totalG) * 100) * 100) / 100;
  const per = totalG / Math.max(servingsYield, 1);
  return {
    id: existingId || 'recipe:' + uid(), source: 'recipe', name, brand: 'Recipe', barcode: '', n,
    servings: [{ label: '1 serving', g: Math.round(per * 10) / 10 }, { label: 'whole recipe', g: Math.round(totalG * 10) / 10 }, { label: 'g', g: 1 }, { label: 'oz', g: 28.3495 }],
    recipe: { yield: servingsYield, items },
  };
}

function openRecipeModal(existing) {
  const R = {
    name: existing ? existing.name : '',
    yield: existing ? existing.recipe.yield : 4,
    items: existing ? JSON.parse(JSON.stringify(existing.recipe.items)) : [],
    q: '', results: [], online: null, loading: false,
  };
  const m = openModal(`
    <div class="modal-head"><h2>${existing ? 'Edit Recipe' : 'New Recipe'}</h2><div class="spacer"></div><button class="icon-btn ghost" data-close>${icon('x')}</button></div>
    <div class="modal-body">
      <div class="form-grid" style="grid-template-columns:1fr 140px">
        <label class="field"><span class="field-label">Recipe name</span><input class="input" id="rcName" placeholder="e.g. Turkey chili" value="${esc(R.name)}"></label>
        <label class="field"><span class="field-label">Makes</span><div class="input-suffix"><input class="input num" type="number" min="1" step="1" id="rcYield" value="${R.yield}"><span>servings</span></div></label>
      </div>
      <div class="field mt"><span class="field-label">Ingredients</span>
        <div class="search-box rc-search">${icon('search')}<input class="input" id="rcQ" placeholder="Add an ingredient — search foods, press Enter for online results" autocomplete="off"><div class="rc-drop hidden" id="rcDrop"></div></div>
      </div>
      <div id="rcItems" class="mt"></div>
      <div id="rcTotals" class="mt"></div>
    </div>
    <div class="modal-foot">${existing ? '<button class="btn btn-danger" id="rcDelete">Delete Recipe</button><div class="spacer"></div>' : ''}<button class="btn" data-close>Cancel</button><button class="btn btn-primary" id="rcSave">Save Recipe</button></div>`, { size: 'medium' });
  m.style.width = 'min(720px, calc(100vw - 80px))';

  const drop = $('#rcDrop', m);
  const qInp = $('#rcQ', m);
  const renderItems = () => {
    $('#rcItems', m).innerHTML = R.items.length ? `<div class="entries">${R.items.map((it, i) => {
      const n = entryN(it);
      return `<div class="entry rc-item" data-ri="${i}">
        <div class="fav">${avatar(it.food, 'sm')}</div>
        <div style="min-width:0"><div class="name ellipsis">${esc(it.food.name)}</div><div class="meta">${macroInline(n)}</div></div>
        <div class="row" style="gap:6px">
          <input class="input num" style="width:64px" type="number" min="0" step="any" data-rq="${i}" value="${it.qty}">
          <select class="input" style="width:150px" data-rs="${i}">${it.food.servings.map((s) => `<option ${s.label === it.servingLabel ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}</select>
          <div class="kcal" style="min-width:52px">${fmt(n.kcal)}<small>kcal</small></div>
          <button class="icon-btn" data-rx="${i}" title="Remove">${icon('x')}</button>
        </div></div>`;
    }).join('')}</div>` : '<div class="muted small" style="padding:10px 2px">No ingredients yet. Search above to add some.</div>';
    const totalG = R.items.reduce((s, it) => s + it.grams, 0);
    const y = Math.max(parseInt($('#rcYield', m).value, 10) || 1, 1);
    const t = R.items.reduce((acc, it) => { const n = entryN(it); for (const k of ['kcal', 'p', 'f', 'c']) acc[k] += n[k] / y; return acc; }, { kcal: 0, p: 0, f: 0, c: 0 });
    $('#rcTotals', m).innerHTML = R.items.length ? `<div class="detail-macros">
        <div style="--c:var(--cal)"><b>${fmt(t.kcal)}</b><span>kcal / serving</span></div>
        <div style="--c:var(--pro)"><b>${fmt(t.p)}</b><span>Protein</span></div>
        <div style="--c:var(--fat)"><b>${fmt(t.f)}</b><span>Fat</span></div>
        <div style="--c:var(--carb)"><b>${fmt(t.c)}</b><span>Carbs</span></div></div>
      <div class="muted xs mt-s">Whole recipe: ${fmt(totalG)} g · ${fmt(t.kcal * y)} kcal · one serving ≈ ${fmt(totalG / y)} g. Vitamins and minerals are included where the ingredients report them.</div>` : '';
  };
  const setItem = (i, qty, label) => {
    const it = R.items[i];
    const s = it.food.servings.find((x) => x.label === label) || it.food.servings[0];
    it.qty = qty; it.servingLabel = s.label; it.grams = s.g * qty;
    it.servingText = servingText(it.food, it.food.servings.indexOf(s), qty);
  };
  const addFood = async (food) => {
    drop.classList.add('hidden');
    qInp.value = ''; R.q = '';
    try {
      if (food.source === 'cnf') await ensureCnfDetails(food);
      if (food.source === 'common') await enrichCommon(food).catch(() => {});
      if (food.source === 'off' && food.barcode) { const full = await api.offBarcode(food.barcode).catch(() => null); if (full) { food.servings = full.servings; for (const k of NKEYS) if (full.n[k] != null && food.n[k] == null) food.n[k] = full.n[k]; } }
    } catch { toast('Couldn’t load that food’s details', { icon: 'info' }); return; }
    const snap = snapshot(food);
    const ds = defaultServing(snap);
    R.items.push({ food: snap, servingLabel: snap.servings[ds.idx].label, qty: ds.qty, grams: snap.servings[ds.idx].g * ds.qty, servingText: servingText(snap, ds.idx, ds.qty) });
    renderItems();
    qInp.focus();
  };
  const renderDrop = () => {
    const q = R.q.trim();
    if (!q) { drop.classList.add('hidden'); return; }
    const local = [...rankFoods(myFoods().filter((f) => f.source !== 'recipe' || !existing || f.id !== existing.id), q, 5), ...rankFoods(COMMON_FOODS, q, 6), ...(cnfFoods ? rankFoods(cnfFoods, q, 4) : [])];
    const online = R.online && R.online.q === q ? [...R.online.res.usda.filter((x) => x.dataType !== 'Branded').slice(0, 6), ...R.online.res.off.slice(0, 6), ...R.online.res.usda.filter((x) => x.dataType === 'Branded').slice(0, 4)] : [];
    R.results = [...local, ...online];
    drop.innerHTML = R.results.map((f, i) => `<div class="res-item" data-rr="${i}">${avatar(f, 'sm')}<div style="min-width:0"><div class="name">${highlight(f.name, q)}</div><div class="meta">${f.source !== 'common' ? sourceChip(f.source) : ''}${f.brand && f.source !== 'cnf' ? esc(f.brand) : ''}</div></div><div class="kcal">${f.n ? fmt(f.n.kcal) : '—'}<small>/100 g</small></div></div>`).join('')
      + (R.loading ? '<div class="res-note"><span class="spinner"></span>Searching online…</div>' : !online.length ? '<div class="res-note">Press Enter to search USDA &amp; Open Food Facts</div>' : '');
    drop.classList.remove('hidden');
  };
  qInp.addEventListener('input', () => { R.q = qInp.value; renderDrop(); });
  qInp.addEventListener('keydown', async (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const q = R.q.trim();
    if (q.length < 2) return;
    R.loading = true; renderDrop();
    const res = await searchOnline(q);
    R.loading = false;
    if (R.q.trim() === q) { R.online = { q, res }; renderDrop(); }
  });
  drop.addEventListener('mousedown', (e) => { const r = e.target.closest('[data-rr]'); if (r) { e.preventDefault(); addFood(R.results[+r.dataset.rr]); } });
  qInp.addEventListener('blur', () => setTimeout(() => drop.classList.add('hidden'), 150));
  qInp.addEventListener('focus', renderDrop);
  $('#rcItems', m).addEventListener('input', (e) => {
    const qi = e.target.dataset.rq;
    if (qi != null) { const it = R.items[+qi]; setItem(+qi, parseFloat(e.target.value) || 0, it.servingLabel); renderTotalsOnly(); }
  });
  $('#rcItems', m).addEventListener('change', (e) => {
    const si = e.target.dataset.rs;
    if (si != null) { const it = R.items[+si]; setItem(+si, it.qty, e.target.value); renderItems(); }
  });
  $('#rcItems', m).addEventListener('click', (e) => { const x = e.target.closest('[data-rx]'); if (x) { R.items.splice(+x.dataset.rx, 1); renderItems(); } });
  const renderTotalsOnly = () => { const f = document.activeElement; const id = f && f.dataset.rq; renderItems(); if (id != null) { const el = $(`[data-rq="${id}"]`, m); if (el) { el.focus(); const v = el.value; el.value = ''; el.value = v; } } };
  $('#rcYield', m).addEventListener('input', renderItems);
  $('#rcSave', m).onclick = () => {
    const name = $('#rcName', m).value.trim();
    const y = Math.max(parseInt($('#rcYield', m).value, 10) || 1, 1);
    if (!name) { toast('Give the recipe a name', { icon: 'info' }); return; }
    if (!R.items.length || !R.items.some((it) => it.grams > 0)) { toast('Add at least one ingredient', { icon: 'info' }); return; }
    const food = buildRecipeFood(name, y, R.items.filter((it) => it.grams > 0), existing && existing.id);
    if (existing) {
      const i = S.customFoods.findIndex((x) => x.id === existing.id);
      if (i >= 0) S.customFoods[i] = food; else S.customFoods.push(food);
      if (S.foodStats[food.id]) S.foodStats[food.id].food = snapshot(food);
    } else S.customFoods.push(food);
    save();
    closeModal();
    toast(`Saved recipe “${name}” · ${fmt((food.n.kcal * food.servings[0].g) / 100)} kcal per serving`);
    render();
  };
  const del = $('#rcDelete', m);
  if (del) del.onclick = () => {
    const i = S.customFoods.findIndex((x) => x.id === existing.id);
    if (i >= 0) S.customFoods.splice(i, 1);
    save(); closeModal(); render();
    toast(`Deleted recipe “${existing.name}”`, { icon: 'trash', undo: () => { S.customFoods.splice(i, 0, existing); save(); render(); } });
  };
  renderItems();
  if (canada()) loadCnf();
  (existing ? qInp : $('#rcName', m)).focus();
}

/* =========================================================================
   WEIGHT
   ========================================================================= */
let weightRange = 90;
let weightMetric = 'weight';
let showForecast = true;

/* body measurements: body fat in %, lengths stored in cm */
const MEASURES = [
  { k: 'bf', label: 'Body fat', unit: '%' },
  { k: 'waist', label: 'Waist', len: true },
  { k: 'hips', label: 'Hips', len: true },
  { k: 'chest', label: 'Chest', len: true },
  { k: 'arm', label: 'Arm', len: true },
  { k: 'thigh', label: 'Thigh', len: true },
  { k: 'neck', label: 'Neck', len: true },
];
const MEAS = Object.fromEntries(MEASURES.map((m) => [m.k, m]));
const lenUnit = () => (metric() ? 'cm' : 'in');
const measUnit = (k) => (MEAS[k].len ? lenUnit() : MEAS[k].unit);
const measDisp = (k, v) => (MEAS[k].len && !metric() ? v / 2.54 : v);
const measFromDisp = (k, v) => (MEAS[k].len && !metric() ? v * 2.54 : v);
function measureSeries(k) {
  return Object.entries(S.measures || {}).filter(([, m]) => m && m[k] != null).sort(([a], [b]) => (a < b ? -1 : 1)).map(([d, m]) => ({ d, v: m[k] }));
}

function openWeightModal(date = today(), { measure = false } = {}) {
  const cur = S.weights[date];
  const last = latestWeight();
  const mcur = (S.measures || {})[date] || {};
  const open = measure || Object.keys(mcur).length > 0;
  const m = openModal(`
    <div class="modal-head"><h2>${measure ? 'Log Measurements' : 'Log Weight'}</h2><div class="spacer"></div><button class="icon-btn ghost" data-close>${icon('x')}</button></div>
    <div class="modal-body">
      <div class="form-grid">
        <label class="field"><span class="field-label">Date</span><input class="input" type="date" id="wmDate" value="${date}"></label>
        <label class="field"><span class="field-label">Weight</span><div class="input-suffix"><input class="input num" style="font-weight:600" type="number" step="0.1" min="0" id="wmVal" value="${cur ? r1(wDisp(cur)) : ''}" placeholder="${last ? r1(wDisp(last)) : ''}"><span>${wUnit()}</span></div></label>
      </div>
      <details class="more" ${open ? 'open' : ''}><summary>Body measurements</summary>
        <div class="form-grid cols-3 mt">${MEASURES.map((x) => `<label class="field"><span class="field-label">${x.label}</span><div class="input-suffix"><input class="input num" type="number" step="0.1" min="0" data-meas="${x.k}" value="${mcur[x.k] != null ? r1(measDisp(x.k, mcur[x.k])) : ''}"><span>${measUnit(x.k)}</span></div></label>`).join('')}</div>
        <div class="field-hint mt-s">Measure at the same time of day, relaxed, with the tape level. All fields are optional.</div>
      </details>
      <div class="callout mt"><div class="small">Weigh in first thing in the morning, after the bathroom and before eating. Daily swings are normal — your trend weight filters them out.</div></div>
    </div>
    <div class="modal-foot"><button class="btn" data-close>Cancel</button><button class="btn btn-primary" id="wmSave">Save</button></div>`, { size: 'small' });
  m.style.width = 'min(540px, calc(100vw - 80px))';
  const inp = $('#wmVal', m);
  if (measure) { const first = $('[data-meas]', m); if (first) first.focus(); } else { inp.focus(); inp.select(); }
  $('#wmDate', m).addEventListener('change', (e) => {
    const d = e.target.value;
    const v = S.weights[d]; inp.value = v ? r1(wDisp(v)) : '';
    const mm = (S.measures || {})[d] || {};
    $$('[data-meas]', m).forEach((i) => { const x = mm[i.dataset.meas]; i.value = x != null ? r1(measDisp(i.dataset.meas, x)) : ''; });
  });
  const submit = () => {
    const d = $('#wmDate', m).value;
    const v = parseFloat(inp.value);
    const meas = {};
    $$('[data-meas]', m).forEach((i) => { const x = parseFloat(i.value); if (x > 0) meas[i.dataset.meas] = measFromDisp(i.dataset.meas, x); });
    if (!d || (!(v > 0) && !Object.keys(meas).length)) { toast('Enter a weight or a measurement', { icon: 'info' }); return; }
    if (v > 0) S.weights[d] = wFromDisp(v);
    S.measures = S.measures || {};
    if (Object.keys(meas).length) S.measures[d] = meas; else delete S.measures[d];
    save();
    closeModal();
    toast(v > 0 ? `Weigh-in saved · ${fmt(v, 1)} ${wUnit()}` : 'Measurements saved', { icon: 'weight' });
    render();
  };
  $('#wmSave', m).onclick = submit;
  m.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') submit(); });
}

function forecastCard(g) {
  if (!g) {
    return `<div class="card mt"><div class="row between"><div><div class="card-title">Goal Forecast</div><div class="muted small mt-s">Set a goal weight to see when you’re likely to reach it.</div></div><button class="btn" data-act="strategy">Set Goal Weight</button></div></div>`;
  }
  if (g.reached) {
    return `<div class="card mt"><div class="card-title">Goal Forecast</div><div class="mt-s">You’ve reached your goal of <b>${fmtW(g.goal)} ${wUnit()}</b>. Set a new goal in Strategy.</div></div>`;
  }
  const ms = goalMilestones(g, 4);
  const pace = (p) => (p == null ? '—' : `${signed(wDisp(p * 7), 2)} ${wUnit()}/wk`);
  return `<div class="card mt">
    <div class="card-head"><span class="card-title">Goal Forecast</span><span class="muted small">${fmtW(Math.abs(g.remaining))} ${wUnit()} to go · ${Math.round(g.pct * 100)}% complete</span></div>
    <div class="grid g-4">
      <div class="stat"><div class="k">Current pace</div><div class="v">${pace(g.paceObs)}</div><div class="was">Trend over the last 4 weeks</div></div>
      <div class="stat"><div class="k">Planned pace</div><div class="v">${pace(g.pacePlan)}</div><div class="was">${S.goals.type === 'maintain' ? 'Maintenance' : `${S.goals.rate}% of body weight / week`}</div></div>
      <div class="stat"><div class="k">At current pace</div><div class="v c-cal">${g.etaObs ? fmtDateLong(g.etaObs) : '—'}</div><div class="was">${g.etaObs ? `In about ${weeksUntil(g.etaObs)} weeks` : g.paceObs == null ? 'Needs a week of weigh-ins' : 'Not currently trending toward goal'}</div></div>
      <div class="stat"><div class="k">At planned pace</div><div class="v">${g.etaPlan ? fmtDateLong(g.etaPlan) : '—'}</div><div class="was">${g.etaPlan ? `In about ${weeksUntil(g.etaPlan)} weeks` : 'Plan doesn’t move toward goal'}</div></div>
    </div>
    ${ms.length ? `<div class="divider"></div><div class="milestones">${ms.map((x) => `<div class="ms ${x.goal ? 'goal' : ''}"><i></i><b>${fmt(x.w, metric() ? 1 : 0)} ${wUnit()}</b><span>${x.date ? fmtDateLong(x.date) : '—'}</span></div>`).join('')}</div>` : ''}
  </div>`;
}

function renderWeight() {
  const a = analytics();
  const td = today();
  const tr = a.trendArr;
  const startK = weightRange ? addDays(td, -weightRange) : (tr[0]?.k || td);
  const shown = tr.filter((x) => x.k >= startK);
  const tNow = a.trendNow;
  const tAgo = (n) => a.trend.get(addDays(td, -n));
  const ch = (n) => (tNow != null && tAgo(n) != null ? tNow - tAgo(n) : null);
  const good = (v) => (S.goals.type === 'gain' ? v >= 0 : v <= 0);
  const deltaChip = (v) => (v == null ? '<span class="delta">—</span>' : `<span class="delta ${good(v) ? 'up' : 'down'}">${signed(wDisp(v), 1)} ${wUnit()}</span>`);
  const entries = Object.entries(S.weights).sort(([x], [y]) => (x < y ? 1 : -1));
  const todayW = S.weights[td];
  const g = goalInfo();
  const vals = shown.filter((x) => x.scale != null).map((x) => x.scale);
  const measKeys = MEASURES.filter((x) => measureSeries(x.k).length).map((x) => x.k);
  if (weightMetric !== 'weight' && !measKeys.includes(weightMetric)) weightMetric = 'weight';
  const canForecast = weightMetric === 'weight' && g && !g.reached && (g.etaObs || g.etaPlan);

  $('#main').innerHTML = `<div class="page">
    ${pageHead('Weight', Object.keys(S.weights).length ? `${fmt(Object.keys(S.weights).length)} weigh-ins${tNow != null ? ` · trending at ${fmtW(tNow)} ${wUnit()}` : ''}` : 'No weigh-ins yet', `<div class="row"><button class="btn" data-act="measure">Log Measurements</button><button class="btn btn-primary" data-act="log">${icon('plus')}Log Weight</button></div>`)}
    <div class="grid g-4">
      <div class="card"><div class="card-title">Trend weight</div><div class="metric-val mt-s">${tNow != null ? cnt(r1(wDisp(tNow)), 'w-t', 1) : '—'}<small>${wUnit()}</small></div><div class="mt-s">${deltaChip(ch(7))} <span class="muted xs">this week</span></div></div>
      <div class="card"><div class="card-title">Today’s scale</div><div class="metric-val mt-s">${todayW ? cnt(r1(wDisp(todayW)), 'w-s', 1) : '—'}<small>${todayW ? wUnit() : ''}</small></div><div class="mt-s">${todayW ? `<span class="muted xs">${tNow != null ? `${signed(wDisp(todayW - tNow), 1)} ${wUnit()} vs trend` : ''}</span>` : '<button class="card-link" data-act="log">Weigh in now</button>'}</div></div>
      <div class="card"><div class="card-title">30-day change</div><div class="metric-val mt-s md">${ch(30) != null ? signed(wDisp(ch(30)), 1) : '—'}<small>${wUnit()}</small></div><div class="mt-s muted xs">${ch(30) != null ? `≈ ${signed(wDisp((ch(30) / 30) * 7), 2)} ${wUnit()} per week` : 'Needs 30 days of data'}</div></div>
      <div class="card"><div class="card-title">Goal</div>${g ? `<div class="metric-val mt-s md">${fmtW(g.goal)}<small>${wUnit()}</small></div><div class="goal-track" style="--w:${g.pct * 100}%;margin:12px 0 0"><i></i></div><div class="muted xs mt-s">${Math.round(g.pct * 100)}% of the way there</div>` : '<div class="metric-val mt-s md">Not set</div><button class="card-link mt-s" data-act="strategy">Set a goal weight</button>'}</div>
    </div>
    <div class="card mt">
      <div class="card-head">
        ${measKeys.length ? `<div class="seg sm" id="wMetric">${[['weight', 'Weight'], ...measKeys.map((k) => [k, MEAS[k].label])].map(([v, l]) => `<button data-v="${v}" class="${weightMetric === v ? 'active' : ''}">${l}</button>`).join('')}</div>` : `<div class="legend"><span><i style="background:var(--accent)"></i>Trend</span><span><i class="dot-i" style="background:var(--muted)"></i>Scale</span>${g ? '<span><i style="background:var(--carb)"></i>Goal</span>' : ''}${canForecast && showForecast ? '<span><i class="dash"></i>Forecast</span>' : ''}</div>`}
        <div class="row">${canForecast ? `<button class="btn btn-sm" data-act="toggleForecast">${showForecast ? 'Hide' : 'Show'} Forecast</button>` : ''}${rangeSeg('wRange', weightRange)}</div>
      </div>
      <div id="wChart"></div>
    </div>
    ${weightMetric === 'weight' ? forecastCard(g) : ''}
    <div class="grid g-main mt">
      <div class="card flush">
        <div class="card-head" style="padding:14px 16px 0"><span class="card-title">History</span><span class="muted xs">${entries.length} weigh-ins</span></div>
        ${entries.length ? `<div style="max-height:420px;overflow-y:auto;padding:0 8px 8px"><table class="table"><thead><tr><th>Date</th><th class="num">Scale</th><th class="num">Trend</th><th class="num">vs Trend</th>${measKeys.includes('bf') ? '<th class="num">Body fat</th>' : ''}${measKeys.includes('waist') ? '<th class="num">Waist</th>' : ''}<th></th></tr></thead><tbody>
          ${entries.slice(0, 200).map(([k, v]) => { const t = a.trend.get(k); const mm = (S.measures || {})[k] || {}; return `<tr>
            <td><b>${dayLabel(k)}</b></td><td class="num">${fmtW(v)} <span class="muted xs">${wUnit()}</span></td><td class="num">${t != null ? fmtW(t) : '—'}</td>
            <td class="num">${t != null ? `<span class="muted">${signed(wDisp(v - t), 1)}</span>` : ''}</td>
            ${measKeys.includes('bf') ? `<td class="num">${mm.bf != null ? fmt(mm.bf, 1) + '%' : ''}</td>` : ''}${measKeys.includes('waist') ? `<td class="num">${mm.waist != null ? fmt(measDisp('waist', mm.waist), 1) + ' ' + lenUnit() : ''}</td>` : ''}
            <td class="num"><span class="row-actions"><button class="icon-btn ghost" data-act="edit" data-k="${k}" title="Edit">${icon('edit')}</button><button class="icon-btn ghost danger" data-act="del" data-k="${k}" title="Delete">${icon('trash')}</button></span></td></tr>`; }).join('')}
        </tbody></table></div>` : '<div class="empty"><h3>No weigh-ins yet</h3><p>Log your weight to start tracking your trend.</p></div>'}
      </div>
      <div class="stack" style="gap:14px">
        <div class="card">
          <div class="card-head"><span class="card-title">In This Range</span></div>
          <div class="grid g-2">
            <div class="stat"><div class="k">Lowest</div><div class="v">${vals.length ? fmtW(Math.min(...vals)) : '—'}<small> ${wUnit()}</small></div></div>
            <div class="stat"><div class="k">Highest</div><div class="v">${vals.length ? fmtW(Math.max(...vals)) : '—'}<small> ${wUnit()}</small></div></div>
            <div class="stat"><div class="k">Weigh-ins</div><div class="v">${vals.length}</div></div>
            <div class="stat"><div class="k">Trend change</div><div class="v">${shown.length > 1 ? signed(wDisp(shown[shown.length - 1].t - shown[0].t), 1) : '—'}<small> ${wUnit()}</small></div></div>
          </div>
        </div>
        <div class="card">
          <div class="card-head"><span class="card-title">Measurements</span><button class="card-link" data-act="measure">Add</button></div>
          ${measKeys.length ? `<div class="stack" style="gap:0">${measKeys.map((k) => {
            const s = measureSeries(k);
            const lastM = s[s.length - 1];
            const prev = s.filter((x) => daysBetween(x.d, lastM.d) >= 25).pop();
            const diff = prev ? lastM.v - prev.v : null;
            return `<div class="settings-row" style="padding:8px 0"><div class="lbl"><b>${MEAS[k].label}</b><span>${dayLabel(lastM.d)}</span></div><div class="row"><b class="tnum">${fmt(measDisp(k, lastM.v), 1)} ${measUnit(k)}</b>${diff != null ? `<span class="delta ${diff <= 0 ? 'up' : 'down'}">${signed(measDisp(k, diff), 1)}</span>` : ''}</div></div>`;
          }).join('')}</div>` : '<div class="muted small">Track body fat, waist and more alongside your weight.</div>'}
        </div>
      </div>
    </div>
  </div>`;

  const chartEl = $('#wChart');
  if (weightMetric === 'weight') {
    const series = [
      { type: 'dots', points: shown.filter((x) => x.scale != null).map((x) => ({ x: keyTime(x.k), y: wDisp(x.scale) })), color: 'var(--muted)', r: 3.2 },
      { points: shown.map((x) => ({ x: keyTime(x.k), y: wDisp(x.t) })), color: 'var(--accent)', area: true, width: 2.5, endDot: true },
    ];
    if (canForecast && showForecast && tNow != null) {
      const horizon = 182;
      const proj = (pace, eta) => {
        if (!eta) return [];
        const days = Math.min(daysBetween(td, eta), horizon);
        return [{ x: keyTime(td), y: wDisp(tNow) }, { x: keyTime(addDays(td, days)), y: wDisp(tNow + pace * days) }];
      };
      series.push({ points: proj(g.paceObs, g.etaObs), color: 'var(--cal)', dashed: true, straight: true, width: 2, endDot: true, name: 'Current pace' });
      series.push({ points: proj(g.pacePlan, g.etaPlan), color: 'var(--muted)', dashed: true, straight: true, width: 1.5, name: 'Planned pace' });
    }
    Charts.line(chartEl, {
      height: 320, minSpan: metric() ? 2 : 4, emptyText: 'Log your weight to see your trend',
      hlines: g ? [{ y: wDisp(g.goal), color: 'var(--carb)', label: `Goal ${fmtW(g.goal)}` }] : [],
      series,
      yFmt: (v) => fmt(v, 0),
      tipFmt: (x, v) => tipRows(dayLabel(dkey(new Date(x))), [
        ...(v[0] ? [['Scale', `${fmt(v[0].y, 1)} ${wUnit()}`, 'var(--muted)']] : []),
        ...(v[1] ? [['Trend', `${fmt(v[1].y, 1)} ${wUnit()}`, 'var(--accent)']] : []),
        ...(v[2] && x > keyTime(td) ? [['At current pace', `${fmt(v[2].y, 1)} ${wUnit()}`, 'var(--cal)']] : []),
        ...(v[3] && x > keyTime(td) ? [['At planned pace', `${fmt(v[3].y, 1)} ${wUnit()}`, 'var(--muted)']] : []),
      ]),
    });
  } else {
    const k = weightMetric;
    const pts = measureSeries(k).filter((x) => !weightRange || x.d >= startK).map((x) => ({ x: keyTime(x.d), y: measDisp(k, x.v) }));
    Charts.line(chartEl, {
      height: 320, minSpan: MEAS[k].len ? 4 : 3, emptyText: `No ${MEAS[k].label.toLowerCase()} measurements in this range`,
      series: [{ points: pts, color: 'var(--accent)', width: 2.5, area: true, endDot: true }, { type: 'dots', points: pts, color: 'var(--accent)', r: 3, fill: 'var(--accent)' }],
      yFmt: (v) => fmt(v, 0),
      tipFmt: (x, v) => tipRows(dayLabel(dkey(new Date(x))), [[MEAS[k].label, `${fmt(v[0]?.y, 1)} ${measUnit(k)}`, 'var(--accent)']]),
    });
  }
  $('#wRange').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) { weightRange = +b.dataset.v; render(); } });
  const wm = $('#wMetric');
  if (wm) wm.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) { weightMetric = b.dataset.v; render(); } });
  pageActions = {
    log: () => openWeightModal(),
    measure: () => openWeightModal(today(), { measure: true }),
    strategy: () => go('strategy'),
    toggleForecast: () => { showForecast = !showForecast; render(); },
    edit: (el) => openWeightModal(el.dataset.k),
    del: (el) => {
      const k = el.dataset.k, v = S.weights[k];
      delete S.weights[k]; save(); render();
      toast('Weigh-in deleted', { icon: 'trash', undo: () => { S.weights[k] = v; save(); render(); } });
    },
  };
}

/* =========================================================================
   EXPENDITURE
   ========================================================================= */
let expRange = 90;
function renderExpenditure() {
  const a = analytics();
  const td = today();
  const startK = expRange ? addDays(td, -expRange) : a.expArr[0]?.k || td;
  const shown = a.expArr.filter((x) => x.k >= startK);
  const intake = [...a.intake.entries()].filter(([k]) => k >= startK && k < td).map(([k, v]) => ({ x: keyTime(k), y: v }));
  const win = Array.from({ length: 14 }, (_, i) => addDays(td, -14 + i));
  const loggedWin = win.filter((k) => a.intake.has(k));
  const avgIn = loggedWin.length ? loggedWin.reduce((s, k) => s + a.intake.get(k), 0) / loggedWin.length : null;
  const t14 = a.trend.get(addDays(td, -14));
  const tCh = a.trendNow != null && t14 != null ? a.trendNow - t14 : null;
  const e7 = a.expArr.find((x) => x.k === addDays(td, -7));
  const conf = loggedWin.length >= 10 ? ['High', 'up'] : loggedWin.length >= 5 ? ['Medium', 'info'] : ['Low', 'down'];
  const balance = avgIn != null ? avgIn - a.E : null;

  $('#main').innerHTML = `<div class="page">
    ${pageHead('Expenditure', 'Estimated from what you eat and how your weight trends', `<span class="delta ${conf[1]}" style="height:26px;padding:0 11px">Data confidence: ${conf[0]}</span>`)}
    <div class="grid g-4">
      <div class="card glow"><div class="card-title">Current estimate</div><div class="metric-val mt-s c-cal">${cnt(a.E, 'x-e')}<small>kcal</small></div><div class="mt-s">${e7 ? `<span class="delta ${a.E - e7.E >= 0 ? 'up' : 'down'}">${signed(a.E - e7.E)} kcal</span> <span class="muted xs">vs last week</span>` : '<span class="muted xs">Starting estimate</span>'}</div></div>
      <div class="card"><div class="card-title">Avg intake · 14d</div><div class="metric-val mt-s md">${avgIn != null ? cnt(avgIn, 'x-i') : '—'}<small>kcal</small></div><div class="mt-s muted xs">${loggedWin.length} of 14 days logged</div></div>
      <div class="card"><div class="card-title">Trend change · 14d</div><div class="metric-val mt-s md">${tCh != null ? signed(wDisp(tCh), 1) : '—'}<small>${wUnit()}</small></div><div class="mt-s muted xs">${tCh != null ? `≈ ${fmt(Math.abs((tCh * 7700) / 14))} kcal / day ${tCh < 0 ? 'drawn from' : 'stored in'} body tissue` : 'Needs two weeks of weigh-ins'}</div></div>
      <div class="card"><div class="card-title">Energy balance</div><div class="metric-val mt-s md ${balance != null ? (balance < 0 ? 'pos' : 'neg') : ''}">${balance != null ? signed(balance) : '—'}<small>kcal / day</small></div><div class="mt-s muted xs">${balance != null ? `${balance < 0 ? 'Deficit' : 'Surplus'} ≈ ${fmtW(Math.abs((balance * 7) / 7700), 2)} ${wUnit()} / week` : 'Log food to calculate'}</div></div>
    </div>
    <div class="card mt">
      <div class="card-head">
        <div class="legend"><span><i style="background:var(--cal)"></i>Expenditure</span><span><i class="dot-i" style="background:var(--carb)"></i>Daily intake</span></div>
        ${rangeSeg('eRange', expRange)}
      </div>
      <div id="eChart"></div>
    </div>
    <div class="grid g-3 mt">
      <div class="callout" style="--tint:var(--cal)"><div><b>How it works.</b> Your starting estimate (${fmt(a.E0)} kcal) comes from your profile via Mifflin-St Jeor. Each day the algorithm compares your average logged intake with the change in your trend weight (≈7,700 kcal per kg) and nudges the estimate toward reality.</div></div>
      <div class="callout" style="--tint:var(--carb)"><div><b>Accuracy tips.</b> Log everything you eat, weigh in most mornings, and leave days you didn’t track completely empty — unlogged days are ignored, not treated as zero.</div></div>
      <div class="callout" style="--tint:var(--fat)"><div><b>Be patient.</b> The estimate settles after 2–3 weeks of data, then keeps adapting as your body, activity and weight change.</div></div>
    </div>
  </div>`;
  Charts.line($('#eChart'), {
    height: 340, minSpan: 300, emptyText: 'Log food and weight to see your expenditure',
    series: [
      { type: 'bars', points: intake, color: 'var(--carb)', opacity: 0.45 },
      { points: shown.map((x) => ({ x: keyTime(x.k), y: x.E })), color: 'var(--cal)', width: 3, area: true, glow: true, endDot: true },
    ],
    tipFmt: (x, v) => tipRows(dayLabel(dkey(new Date(x))), [['Expenditure', `${fmt(v[1]?.y)} kcal`, 'var(--cal)'], ...(v[0] ? [['Intake', `${fmt(v[0].y)} kcal`, 'var(--carb)']] : [])]),
  });
  $('#eRange').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) { expRange = +b.dataset.v; render(); } });
}

/* =========================================================================
   STRATEGY
   ========================================================================= */
/* ---- calorie schedule (weekly average is preserved) ---- */
const SCHEDULE_PRESETS = {
  even: { label: 'Even', w: [1, 1, 1, 1, 1, 1, 1] },
  weekend: { label: 'Higher Weekends', w: [0.94, 0.94, 0.94, 0.94, 1.0, 1.12, 1.12] },
  friSat: { label: 'Higher Fri & Sat', w: [0.95, 0.95, 0.95, 0.95, 1.1, 1.1, 1.0] },
  training: { label: 'Mon / Wed / Fri Training', w: [1.1, 0.93, 1.1, 0.93, 1.1, 0.93, 0.93] },
};
function scheduleCard(g, base) {
  const sch = g.schedule || { enabled: false, w: [1, 1, 1, 1, 1, 1, 1] };
  const mean = sch.w.reduce((a, b) => a + b, 0) / 7;
  const dayK = sch.w.map((w) => Math.round((base.kcal * w) / mean / 10) * 10);
  const todayIdx = dowIndex(today());
  const preset = Object.entries(SCHEDULE_PRESETS).find(([, p]) => p.w.every((x, i) => Math.abs(x - sch.w[i]) < 0.001));
  return `<div class="card mt">
    <div class="card-head"><span class="card-title">Calorie Schedule</span>
      <div class="row"><span class="muted small">Vary calories by day</span><button class="toggle ${sch.enabled ? 'on' : ''}" data-act="schedToggle" aria-label="Vary calories by day"></button></div></div>
    ${sch.enabled ? `<div class="row wrap" style="margin-bottom:14px">${Object.entries(SCHEDULE_PRESETS).map(([k, p]) => `<button class="btn btn-sm ${preset && preset[0] === k ? 'btn-primary' : ''}" data-act="schedPreset" data-p="${k}">${p.label}</button>`).join('')}</div>
      <div class="sched">${DOW.map((d, i) => `<div class="sched-day ${i === todayIdx ? 'today' : ''}">
        <div class="wd">${d}</div>
        <div class="sched-bar"><i style="height:${Math.round((dayK[i] / Math.max(...dayK)) * 100)}%"></i></div>
        <input class="input num" type="number" step="10" min="800" data-sched="${i}" value="${dayK[i]}">
      </div>`).join('')}</div>
      <div class="muted xs mt-s">Edit any day and the others rebalance so your weekly average stays at ${fmt(base.kcal)} kcal (${fmt(base.kcal * 7)} per week). Protein stays the same every day; fat and carbs scale with calories.</div>`
      : `<div class="muted small">Eat more on some days and less on others — for example higher on weekends — while keeping the same weekly total of ${fmt(base.kcal * 7)} kcal.</div>`}
  </div>`;
}
function renderStrategy() {
  const a = analytics();
  const kg = a.trendNow || latestWeight() || 75;
  const g = (draftGoals = draftGoals || JSON.parse(JSON.stringify(S.goals)));
  const cur = targets();
  const quality = checkinQuality();
  const planningE = quality.ready ? a.E : a.E0;
  const proposed = computeTargets(planningE, kg, g);
  const wk = weeklyChangeKg(g, kg);
  const due = checkinDue();
  const strip = (x) => JSON.stringify({ ...x, targets: null, lastCheckin: null, initialTDEE: null });
  const changed = strip(g) !== strip(S.goals);
  const stat = (k, l, v, u, old) => `<div class="stat"><div class="k"><span class="dot bg-${k}"></span>${l}</div><div class="v">${cnt(v, 'st-' + k + (old != null ? 'p' : 'c'))}<small> ${u}</small></div>${old != null ? `<div class="was">${old !== v ? `${signed(v - old)} from ${fmt(old)}` : 'No change'}</div>` : ''}</div>`;
  const lbl = (t) => `<div class="field-label" style="margin-bottom:10px">${t}</div>`;

  $('#main').innerHTML = `<div class="page">
    ${pageHead('Strategy', g.manual ? 'Fixed targets you set yourself' : 'Targets adapt to your expenditure at each weekly check-in', `<div class="seg" id="sgMode"><button data-v="auto" class="${!g.manual ? 'active' : ''}">Coached</button><button data-v="manual" class="${g.manual ? 'active' : ''}">Manual</button></div>`)}
    <div class="grid g-main">
      <div class="card">
        ${g.manual ? `
          <div class="card-head"><span class="card-title">Fixed daily targets</span></div>
          <p class="muted small" style="margin:0 0 16px">These won’t change at check-ins. Switch back to Coached anytime.</p>
          <div class="form-grid cols-4">
            <label class="field"><span class="field-label">Calories</span><input class="input num" type="number" data-mt="kcal" value="${g.manualTargets.kcal}"></label>
            <label class="field"><span class="field-label c-pro">Protein g</span><input class="input num" type="number" data-mt="p" value="${g.manualTargets.p}"></label>
            <label class="field"><span class="field-label c-fat">Fat g</span><input class="input num" type="number" data-mt="f" value="${g.manualTargets.f}"></label>
            <label class="field"><span class="field-label c-carb">Carbs g</span><input class="input num" type="number" data-mt="c" value="${g.manualTargets.c}"></label>
          </div>
          <div class="muted small mt" id="mtCalc"></div>` : `
          ${lbl('Goal')}
          <div class="seg block" id="sgType">${[['lose', 'Lose'], ['maintain', 'Maintain'], ['gain', 'Gain']].map(([v, l]) => `<button data-v="${v}" class="${g.type === v ? 'active' : ''}">${l}</button>`).join('')}</div>
          ${g.type !== 'maintain' ? `<div class="mt-l">${lbl('Rate · % of body weight per week')}
            <div class="choice-grid" id="sgRate">${RATES[g.type].map((r) => { const kgw = (r / 100) * kg; return `<div class="choice ${g.rate === r ? 'active' : ''}" data-v="${r}"><div><b>${r}% / week</b><span>≈ ${fmtW(kgw, 2)} ${wUnit()} · ${fmt((kgw * 7700) / 7)} kcal ${g.type === 'lose' ? 'deficit' : 'surplus'}</span></div><span class="radio"></span></div>`; }).join('')}</div></div>` : ''}
          <div class="mt-l">${lbl('Goal weight')}
            <div class="row"><div class="input-suffix" style="width:180px"><input class="input num" type="number" step="0.1" id="sgGoalW" value="${g.goalWeight ? r1(wDisp(g.goalWeight)) : ''}" placeholder="Optional"><span>${wUnit()}</span></div>
            <span class="muted small">${g.goalWeight ? `${fmtW(Math.abs(kg - g.goalWeight))} ${wUnit()} from your current trend` : 'Adds a progress bar and arrival date'}</span></div></div>
          <div class="mt-l">${lbl('Protein')}
            <div class="seg block" id="sgProt">${Object.entries(PROTEIN_LEVELS).map(([v, o]) => `<button data-v="${v}" class="${g.protein === v ? 'active' : ''}">${o.label}</button>`).join('')}</div>
            <div class="field-hint mt-s">${PROTEIN_LEVELS[g.protein].desc} of body weight → <b class="c-pro">${fmt(proposed.p)} g / day</b></div></div>
          <div class="mt-l">${lbl('Diet type')}
            <div class="seg block" id="sgDiet">${Object.entries(DIETS).map(([v, o]) => `<button data-v="${v}" class="${g.diet === v ? 'active' : ''}">${o.label}</button>`).join('')}</div>
            <div class="field-hint mt-s">${DIETS[g.diet].desc}</div></div>`}
        <div class="divider"></div>
        <div class="row">
          <span class="muted small">${S.goals.lastCheckin ? `Last check-in ${dayLabel(S.goals.lastCheckin).toLowerCase()}` : 'No check-ins yet'}</span>
          <div class="spacer"></div>
          ${changed ? '<button class="btn" data-act="reset">Discard</button>' : ''}
           <button class="btn btn-primary" data-act="apply" ${!changed && (!due || !quality.ready) && !g.manual ? 'disabled' : ''}>${icon(g.manual ? 'check' : 'sparkle')}${g.manual ? 'Save targets' : changed ? 'Apply new program' : due && quality.ready ? 'Run weekly check-in' : due ? 'Check-in needs more data' : 'Up to date'}</button>
        </div>
      </div>

      <div class="stack" style="gap:16px">
        <div class="card">
          <div class="card-head"><span class="card-title">Current daily targets</span></div>
          <div class="grid g-2">${stat('cal', 'Calories', cur.kcal, 'kcal')}${stat('pro', 'Protein', cur.p, 'g')}${stat('fat', 'Fat', cur.f, 'g')}${stat('carb', 'Carbs', cur.c, 'g')}</div>
        </div>
        ${!g.manual ? `<div class="card ${due || changed ? 'glow' : ''}">
          <div class="card-head"><span class="card-title">${changed ? 'New program preview' : 'Check-in preview'}</span>${due && !changed ? '<span class="delta info">Due now</span>' : !changed && S.goals.lastCheckin ? `<span class="muted xs">Next in ${Math.max(0, 7 - daysBetween(S.goals.lastCheckin, today()))} days</span>` : ''}</div>
          <div class="grid g-2">${stat('cal', 'Calories', proposed.kcal, 'kcal', cur.kcal)}${stat('pro', 'Protein', proposed.p, 'g', cur.p)}${stat('fat', 'Fat', proposed.f, 'g', cur.f)}${stat('carb', 'Carbs', proposed.c, 'g', cur.c)}</div>
          <div class="divider"></div>
          <div class="stack" style="gap:9px">
             <div class="row between small"><span class="muted">Expenditure${quality.ready ? '' : ' · profile estimate'}</span><b>${fmt(planningE)} kcal</b></div>
            <div class="row between small"><span class="muted">Trend weight</span><b>${fmtW(kg)} ${wUnit()}</b></div>
            <div class="row between small"><span class="muted">Expected change</span><b>${wk === 0 ? 'Maintain' : `${signed(wDisp(wk), 2)} ${wUnit()} / week`}</b></div>
          </div>
          ${!quality.ready ? `<div class="muted small mt">Adaptive check-ins need 4 completed food days in the last 14 days and 2 weigh-ins at least 6 days apart. You have ${quality.days} completed days and ${quality.weighIns} weigh-ins. Program edits use your profile estimate until then.</div>` : ''}
        </div>` : ''}
      </div>
    </div>
    ${scheduleCard(g, g.manual ? g.manualTargets : proposed)}
    ${!g.manual && g.type !== 'maintain' ? `<div class="card mt">
      <div class="card-head"><span class="card-title">Projection</span><div class="legend"><span><i style="background:var(--accent)"></i>Trend so far</span><span><i class="dash"></i>Planned path</span>${g.goalWeight ? '<span><i style="background:var(--carb)"></i>Goal</span>' : ''}</div></div>
      <div id="sgChart"></div>
    </div>` : ''}
  </div>`;

  const pc = $('#sgChart');
  if (pc) {
    const past = a.trendArr.slice(-42).map((x) => ({ x: keyTime(x.k), y: wDisp(x.t) }));
    const proj = [];
    let w = kg;
    const weeks = g.goalWeight && wk ? clamp(Math.ceil(Math.abs((g.goalWeight - kg) / wk)) + 1, 4, 52) : 16;
    for (let i = 0; i <= weeks; i++) {
      proj.push({ x: keyTime(addDays(today(), i * 7)), y: wDisp(w) });
      const nw = w + weeklyChangeKg(g, w);
      if (g.goalWeight && ((wk < 0 && nw <= g.goalWeight) || (wk > 0 && nw >= g.goalWeight))) { proj.push({ x: keyTime(addDays(today(), (i + 1) * 7)), y: wDisp(g.goalWeight) }); break; }
      w = nw;
    }
    Charts.line(pc, {
      height: 260, minSpan: metric() ? 2 : 4,
      hlines: g.goalWeight ? [{ y: wDisp(g.goalWeight), color: 'var(--carb)', label: `Goal ${fmtW(g.goalWeight)}` }] : [],
      series: [
        { points: past, color: 'var(--accent)', width: 3, area: true },
        { points: proj, color: 'var(--cal)', width: 2.5, dashed: true, straight: true, endDot: true },
      ],
      yFmt: (v) => fmt(v, 0),
      tipFmt: (x, v) => tipRows(shortDate(dkey(new Date(x))), [...(v[0] ? [['Trend', `${fmt(v[0].y, 1)} ${wUnit()}`, 'var(--accent)']] : []), ...(v[1] ? [['Projected', `${fmt(v[1].y, 1)} ${wUnit()}`, 'var(--cal)']] : [])]),
    });
  }

  const bindSeg = (id, fn) => { const el = $(id); if (el) el.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) { fn(b.dataset.v); render(); } }); };
  bindSeg('#sgMode', (v) => { g.manual = v === 'manual'; if (g.manual && !S.goals.manual) g.manualTargets = { ...cur }; });
  bindSeg('#sgType', (v) => { g.type = v; if (!RATES[v].includes(g.rate)) g.rate = v === 'lose' ? 0.5 : v === 'gain' ? 0.25 : 0; });
  bindSeg('#sgRate', (v) => { g.rate = +v; });
  bindSeg('#sgProt', (v) => { g.protein = v; });
  bindSeg('#sgDiet', (v) => { g.diet = v; });
  const gw = $('#sgGoalW');
  if (gw) gw.addEventListener('change', () => { const v = parseFloat(gw.value); g.goalWeight = v > 0 ? wFromDisp(v) : null; render(); });
  $$('[data-sched]').forEach((inp) => inp.addEventListener('change', () => {
    const sch = g.schedule;
    const base = (g.manual ? g.manualTargets : proposed).kcal;
    const i = +inp.dataset.sched;
    const v = clamp(parseFloat(inp.value) || base, base * 0.5, base * 1.6);
    const mean = sch.w.reduce((a, b) => a + b, 0) / 7;
    const cur = sch.w.map((w) => (base * w) / mean);
    const others = cur.reduce((s, x, j) => (j === i ? s : s + x), 0);
    const scale = others > 0 ? (base * 7 - v) / others : 1;
    sch.w = cur.map((x, j) => (j === i ? v / base : (x * scale) / base));
    render();
  }));
  const mtUpd = () => { const t = g.manualTargets; const el = $('#mtCalc'); if (el) el.textContent = `Macros add up to ${fmt(t.p * 4 + t.f * 9 + t.c * 4)} kcal.`; };
  $$('[data-mt]').forEach((i) => i.addEventListener('input', () => { g.manualTargets[i.dataset.mt] = parseFloat(i.value) || 0; mtUpd(); }));
  mtUpd();
  pageActions = {
    reset: () => { draftGoals = null; render(); },
    schedToggle: () => {
      const sch = g.schedule || (g.schedule = { enabled: false, w: [1, 1, 1, 1, 1, 1, 1] });
      sch.enabled = !sch.enabled;
      render();
    },
    schedPreset: (el) => {
      const sch = g.schedule || (g.schedule = { enabled: true, w: [1, 1, 1, 1, 1, 1, 1] });
      sch.w = SCHEDULE_PRESETS[el.dataset.p].w.slice();
      sch.enabled = true;
      render();
    },
    apply: () => {
      if (!g.manual && !changed && !quality.ready) { toast('Complete more food days and weigh-ins before checking in', { icon: 'info' }); return; }
      const keep = { lastCheckin: S.goals.lastCheckin, targets: S.goals.targets, initialTDEE: S.goals.initialTDEE };
      S.goals = { ...g, ...keep };
      if (!g.manual) { S.goals.targets = computeTargets(planningE, kg, g); if (quality.ready) S.goals.lastCheckin = today(); }
      draftGoals = null;
      save();
      toast(g.manual ? 'Targets saved' : quality.ready ? `Check-in complete · ${fmt(S.goals.targets.kcal)} kcal / day` : `Program saved with profile estimate · ${fmt(S.goals.targets.kcal)} kcal / day`, { icon: 'sparkle' });
      render(true);
    },
  };
}

/* =========================================================================
   MY FOODS
   ========================================================================= */
let foodsTab = 'custom';
let foodsQ = '';
function renderFoods() {
  const q = foodsQ.trim();
  let list = [];
  let meals = [];
  if (foodsTab === 'meals') meals = (S.meals || []).filter((m) => !q || norm(m.name).includes(norm(q)));
  else if (foodsTab === 'custom') list = S.customFoods;
  else if (foodsTab === 'favorites') list = S.favorites.map(findFoodById).filter(Boolean);
  else list = recentFoods(500);
  if (q && foodsTab !== 'meals') list = rankFoods(list, q, 500);
  const recipes = S.customFoods.filter((f) => f.recipe).length;
  const editable = (f) => f.source === 'custom' || f.source === 'recipe';

  const foodTable = () => (list.length ? `<div style="padding:4px 8px 8px"><table class="table"><thead><tr><th>Food</th><th>Serving</th><th class="num">kcal</th><th class="num">Protein</th><th class="num">Fat</th><th class="num">Carbs</th>${foodsTab === 'history' ? '<th class="num">Logged</th>' : ''}<th></th></tr></thead><tbody>
      ${list.map((f) => {
        const ds = defaultServing(f); const s = f.servings[ds.idx]; const g = s.g * ds.qty; const st = S.foodStats[f.id];
        return `<tr><td><div class="row" style="gap:10px">${avatar(f, 'sm')}<div style="min-width:0"><div class="ellipsis" style="max-width:300px;font-weight:500">${S.favorites.includes(f.id) ? '<span style="color:var(--fat)">★</span> ' : ''}${esc(f.name)}</div><div class="row xs" style="gap:6px;margin-top:2px">${sourceChip(f.source)}${foodIssues(f).length ? `<span class="chip warn" title="${esc(foodIssues(f).map((x) => x.text).join(" "))}">Check label</span>` : ""}<span class="muted">${f.recipe ? `${f.recipe.items.length} ingredients · makes ${f.recipe.yield}` : f.source !== 'cnf' ? esc(f.brand || '') : ''}</span></div></div></div></td>
          <td class="muted small">${esc(servingText(f, ds.idx, ds.qty))}</td>
          <td class="num b">${fmt((f.n.kcal * g) / 100)}</td><td class="num">${fmt((f.n.p * g) / 100)} g</td><td class="num">${fmt((f.n.f * g) / 100)} g</td><td class="num">${fmt((f.n.c * g) / 100)} g</td>
          ${foodsTab === 'history' ? `<td class="num muted">${st?.count || 0}×</td>` : ''}
          <td class="num" style="white-space:nowrap"><span class="row-actions">
            ${editable(f) ? `<button class="icon-btn ghost" data-act="edit" data-id="${esc(f.id)}" title="Edit">${icon('edit')}</button><button class="icon-btn ghost danger" data-act="del" data-id="${esc(f.id)}" title="Delete">${icon('trash')}</button>` : `<button class="icon-btn ghost" data-act="customize" data-id="${esc(f.id)}" title="Customize">${icon('copy')}</button>` + (foodsTab === 'favorites' ? `<button class="icon-btn ghost" data-act="unfav" data-id="${esc(f.id)}" title="Remove from favourites">${icon('x')}</button>` : foodsTab === 'history' ? `<button class="icon-btn ghost" data-act="forget" data-id="${esc(f.id)}" title="Remove from history">${icon('x')}</button>` : '')}
            </span><button class="btn btn-sm" data-act="log" data-id="${esc(f.id)}" style="margin-left:6px">Log</button></td></tr>`;
      }).join('')}
    </tbody></table></div>` : `<div class="empty"><h3>${q ? 'No matches' : foodsTab === 'custom' ? 'No custom foods or recipes yet' : foodsTab === 'favorites' ? 'No favourites yet' : 'Nothing logged yet'}</h3><p>${foodsTab === 'custom' ? 'Build a recipe from ingredients, or enter a food straight from its nutrition label.' : foodsTab === 'favorites' ? 'Star a food in the search panel to pin it here and to the top of search.' : 'Foods you log will show up here.'}</p>${foodsTab === 'custom' && !q ? `<div class="row mt"><button class="btn" data-act="new">New Custom Food</button><button class="btn btn-primary" data-act="newRecipe">New Recipe</button></div>` : ''}</div>`);

  const mealTable = () => (meals.length ? `<div style="padding:4px 8px 8px"><table class="table"><thead><tr><th>Meal</th><th>Items</th><th class="num">kcal</th><th class="num">Protein</th><th class="num">Fat</th><th class="num">Carbs</th><th class="num">Logged</th><th></th></tr></thead><tbody>
      ${meals.map((m) => {
        const t = mealTotals(m);
        return `<tr><td><div class="row" style="gap:10px"><span style="color:var(--accent);display:grid">${icon('fork', 'width=18 height=18')}</span><b style="font-weight:500">${esc(m.name)}</b></div></td>
          <td class="muted small ellipsis" style="max-width:280px">${esc(m.items.map((it) => entryName(it)).join(', '))}</td>
          <td class="num b">${fmt(t.kcal)}</td><td class="num">${fmt(t.p)} g</td><td class="num">${fmt(t.f)} g</td><td class="num">${fmt(t.c)} g</td><td class="num muted">${m.used || 0}×</td>
          <td class="num" style="white-space:nowrap"><span class="row-actions"><button class="icon-btn ghost" data-act="renameMeal" data-id="${m.id}" title="Rename">${icon('edit')}</button><button class="icon-btn ghost danger" data-act="delMeal" data-id="${m.id}" title="Delete">${icon('trash')}</button></span><button class="btn btn-sm" data-act="logMeal" data-id="${m.id}" style="margin-left:6px">Log</button></td></tr>`;
      }).join('')}
    </tbody></table></div>` : `<div class="empty"><h3>${q ? 'No matches' : 'No saved meals yet'}</h3><p>In the Food Log, click <b>Select</b>, choose a few entries and then <b>Save as Meal</b>. Saved meals can be logged in one click from search or the + menu.</p></div>`);

  $('#main').innerHTML = `<div class="page">
    ${pageHead('Foods', `${fmt(S.customFoods.length)} custom foods &amp; recipes · ${fmt((S.meals || []).length)} saved meals · ${fmt(S.favorites.length)} favourites`, `<div class="row"><button class="btn" data-act="new">New Custom Food</button><button class="btn btn-primary" data-act="newRecipe">${icon('plus')}New Recipe</button></div>`)}
    <div class="card flush">
      <div class="card-head" style="padding:12px 14px 0">
        <div class="seg" id="ftTabs">${[['custom', `Custom & Recipes · ${S.customFoods.length}`], ['meals', `Meals · ${(S.meals || []).length}`], ['favorites', `Favourites · ${S.favorites.length}`], ['history', 'History']].map(([v, l]) => `<button data-v="${v}" class="${foodsTab === v ? 'active' : ''}">${l}</button>`).join('')}</div>
        <div class="search-box" style="width:240px">${icon('search')}<input class="input" id="ftQ" placeholder="Filter" value="${esc(foodsQ)}"></div>
      </div>
      ${foodsTab === 'meals' ? mealTable() : foodTable()}
    </div>
    ${foodsTab === 'custom' && recipes ? '' : ''}
  </div>`;
  $('#ftTabs').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) { foodsTab = b.dataset.v; render(); } });
  const qi = $('#ftQ');
  qi.addEventListener('input', () => { foodsQ = qi.value; render(); const n = $('#ftQ'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); });
  const mealById = (id) => (S.meals || []).find((m) => m.id === id);
  pageActions = {
    new: () => openCustomFoodModal(null),
    newRecipe: () => openRecipeModal(null),
    customize: (el) => { const f = findFoodById(el.dataset.id); if (f) openCustomFoodModal(null, { base: f, onSave: () => { foodsTab = 'custom'; render(); } }); },
    edit: (el) => { const f = S.customFoods.find((x) => x.id === el.dataset.id); if (!f) return; if (f.recipe) openRecipeModal(f); else openCustomFoodModal(f); },
    del: (el) => {
      const i = S.customFoods.findIndex((f) => f.id === el.dataset.id);
      if (i < 0) return;
      const [f] = S.customFoods.splice(i, 1);
      save(); render();
      toast(`Deleted ${f.name}`, { icon: 'trash', undo: () => { S.customFoods.splice(i, 0, f); save(); render(); } });
    },
    unfav: (el) => { S.favorites = S.favorites.filter((x) => x !== el.dataset.id); save(); render(); },
    forget: (el) => { delete S.foodStats[el.dataset.id]; save(); render(); },
    log: (el) => { const f = findFoodById(el.dataset.id); openFoodSearch({ date: today() }); if (f) fsSelect(f); },
    logMeal: (el) => { const m = mealById(el.dataset.id); if (m) logMeal(m, today()); },
    delMeal: (el) => {
      const i = S.meals.findIndex((m) => m.id === el.dataset.id);
      if (i < 0) return;
      const [m] = S.meals.splice(i, 1);
      save(); render();
      toast(`Deleted “${m.name}”`, { icon: 'trash', undo: () => { S.meals.splice(i, 0, m); save(); render(); } });
    },
    renameMeal: (el) => {
      const meal = mealById(el.dataset.id);
      if (!meal) return;
      const md = openModal(`<div class="modal-head"><h2>Rename Meal</h2></div><div class="modal-body"><input class="input" id="rnName" value="${esc(meal.name)}"></div>
        <div class="modal-foot"><button class="btn" data-close>Cancel</button><button class="btn btn-primary" id="rnGo">Rename</button></div>`, { size: 'small' });
      const inp = $('#rnName', md); inp.focus(); inp.select();
      const go2 = () => { const v = inp.value.trim(); if (!v) return; meal.name = v; save(); closeModal(); render(); };
      $('#rnGo', md).onclick = go2;
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go2(); });
    },
  };
}

/* =========================================================================
   EXPORT & REMINDERS
   ========================================================================= */
const csvCell = (v) => { let s = String(v ?? ''); if (typeof v === 'string' && /^\s*[=+@-]/.test(s)) s = "'" + s; return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const csvRow = (cells) => cells.map(csvCell).join(',');
const round2 = (v) => Math.round(v * 100) / 100;

function foodLogCsv() {
  const head = ['Date', 'Time', 'Food', 'Brand', 'Source', 'Amount', 'Grams', ...NUTRIENTS.map((x) => `${x.label} (${x.unit})`)];
  const rows = [csvRow(head)];
  for (const d of Object.keys(S.log).sort()) {
    for (const e of sortedEntries(d)) {
      const n = entryN(e);
      rows.push(csvRow([d, e.time, entryName(e), e.quick ? '' : e.food.brand || '', e.quick ? 'Quick add' : SOURCE_LABEL[e.food.source] || e.food.source,
        e.quick ? '' : e.servingText, e.quick ? '' : round2(e.grams), ...NKEYS.map((k) => (hasNutrient(e, k) ? round2(n[k]) : ''))]));
    }
  }
  return rows.join('\r\n');
}

function weightCsv() {
  const a = analytics();
  const days = [...new Set([...Object.keys(S.weights), ...Object.keys(S.measures || {})])].sort();
  const head = ['Date', `Scale weight (${wUnit()})`, `Trend weight (${wUnit()})`, ...MEASURES.map((m) => `${m.label} (${measUnit(m.k)})`)];
  const rows = [csvRow(head)];
  for (const d of days) {
    const w = S.weights[d];
    const t = a.trend.get(d);
    const mm = (S.measures || {})[d] || {};
    rows.push(csvRow([d, w != null ? round2(wDisp(w)) : '', t != null ? round2(wDisp(t)) : '', ...MEASURES.map((m) => (mm[m.k] != null ? round2(measDisp(m.k, mm[m.k])) : ''))]));
  }
  return rows.join('\r\n');
}

/** Fires at most once per day per reminder, within 3 hours after the chosen time. */
function checkReminders() {
  if (!S.onboarded || !window.Notification) return;
  const r = S.settings.reminders || {};
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  const td = today();
  const due = (t) => { const [h, m] = (t || '00:00').split(':').map(Number); const at = h * 60 + m; return mins >= at && mins < at + 180; };
  S.remindLog = S.remindLog || {};
  const fire = (key, title, body, onClick) => {
    if (S.remindLog[key]) return;
    S.remindLog[key] = Date.now();
    for (const [k, v] of Object.entries(S.remindLog)) if (Date.now() - v > 8 * 86400000) delete S.remindLog[k];
    save();
    try {
      const n = new Notification(title, { body });
      n.onclick = () => { window.focus(); if (onClick) onClick(); };
    } catch { /* notifications unavailable */ }
  };
  if (r.weigh && r.weigh.on && due(r.weigh.time) && !S.weights[td]) {
    fire(`weigh:${td}`, 'Time to weigh in', 'Step on the scale before breakfast to keep your trend accurate.', () => openWeightModal());
  }
  if (r.log && r.log.on && due(r.log.time) && !(S.log[td] || []).some((e) => (e.time || '') >= '16:00')) {
    fire(`log:${td}`, 'Log your dinner?', 'Nothing logged since 4 PM. A quick entry keeps your expenditure estimate accurate.', () => openFoodSearch({ date: today() }));
  }
}

/* =========================================================================
   PROFILE
   ========================================================================= */
const DIET_PATTERNS = [['omnivore', 'Everything'], ['pescatarian', 'Pescatarian'], ['vegetarian', 'Vegetarian'], ['vegan', 'Vegan']];
const ALLERGENS = [['dairy', 'Dairy'], ['gluten', 'Gluten'], ['eggs', 'Eggs'], ['peanuts', 'Peanuts'], ['treenuts', 'Tree nuts'], ['soy', 'Soy'], ['fish', 'Fish'], ['shellfish', 'Shellfish'], ['sesame', 'Sesame']];
const ALLERGEN_LABEL = Object.fromEntries(ALLERGENS);

function initials(name) {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  return parts.length ? (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() : '';
}
function avatarHtml(size = 40) {
  const p = S.profile;
  if (p.avatar) return `<img class="avatar" src="${p.avatar}" alt="" style="width:${size}px;height:${size}px">`;
  const ini = initials(p.name);
  return `<div class="avatar" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.4)}px">${ini ? esc(ini) : icon('person', `style="width:${Math.round(size * 0.56)}px;height:${Math.round(size * 0.56)}px"`)}</div>`;
}
async function pickAvatar() {
  const url = await api.pickPhoto();
  if (!url) return;
  const img = new Image();
  img.onload = () => {
    const s = 256;
    const c = document.createElement('canvas');
    c.width = c.height = s;
    const m = Math.min(img.width, img.height);
    c.getContext('2d').drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, s, s);
    S.profile.avatar = c.toDataURL('image/jpeg', 0.86);
    save(); render();
    toast('Profile photo updated');
  };
  img.src = url;
}
function longestStreak() {
  const ks = Object.keys(S.log).filter(isLogged).sort();
  let best = 0, run = 0, prev = null;
  for (const k of ks) { run = prev && daysBetween(prev, k) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = k; }
  return best;
}
function daysToBirthday(b) {
  if (!b) return null;
  const d = parseKey(b);
  const now = parseKey(today());
  let next = new Date(now.getFullYear(), d.getMonth(), d.getDate());
  if (next < now) next = new Date(now.getFullYear() + 1, d.getMonth(), d.getDate());
  return daysBetween(today(), dkey(next));
}

let profileDirty = false, profileBlurBound = false;
function renderProfile() {
  const p = S.profile;
  const a = analytics();
  const kg = a.trendNow || latestWeight();
  const bmr = bmrInfo(kg);
  const hM = p.heightCm / 100;
  const bmi = kg ? kg / (hM * hM) : null;
  const bmiCat = bmi == null ? '' : bmi < 18.5 ? 'Below healthy range' : bmi < 25 ? 'Healthy range' : bmi < 30 ? 'Above healthy range' : 'Well above healthy range';
  const bmiPos = bmi ? clamp((bmi - 15) / (40 - 15), 0, 1) * 100 : 0;
  const lean = kg && p.bodyFat ? kg * (1 - p.bodyFat / 100) : null;
  const firstK = [Object.keys(S.weights).sort()[0], Object.keys(S.log).sort()[0]].filter(Boolean).sort()[0];
  const daysLogged = Object.keys(S.log).filter(isLogged).length;
  const foodsLogged = Object.values(S.log).reduce((s, l) => s + l.length, 0);
  const startW = firstWeight();
  const change = kg && startW ? kg - startW : null;
  const ageNow = age();
  const toBday = daysToBirthday(p.birthday);
  const heightTxt = metric() ? `${Math.round(p.heightCm)} cm` : `${Math.floor(p.heightCm / 2.54 / 12)}′ ${Math.round((p.heightCm / 2.54) % 12)}″`;
  const row = (title, desc, body) => `<div class="settings-row"><div class="lbl"><b>${title}</b>${desc ? `<span>${desc}</span>` : ''}</div><div>${body}</div></div>`;
  const group = (title, inner, foot = '') => `<div class="settings-group"><div class="settings-title">${title}</div>${inner}${foot}</div>`;
  const w = 'style="width:220px"';
  const tile = (k, v, sub = '', extra = '') => `<div class="ptile"><div class="k">${k}</div><div class="v">${v}</div>${sub ? `<div class="sub">${sub}</div>` : ''}${extra}</div>`;

  $('#main').innerHTML = `<div class="page narrow profile-page">
    <div class="profile-hero">
      <div class="avatar-wrap">${avatarHtml(96)}<button class="avatar-edit" data-act="photo" title="${p.avatar ? 'Change photo' : 'Add a photo'}">${icon('camera')}</button></div>
      <div class="hero-text">
        <input class="name-input" id="pfName" value="${esc(p.name || '')}" placeholder="Your name" spellcheck="false">
        <div class="hero-sub">${[p.birthday || p.birthYear ? `${ageNow} years old` : '', heightTxt, p.sex === 'female' ? 'Female' : 'Male'].filter(Boolean).join(' · ')}</div>
        <div class="hero-pills">
          ${firstK ? `<span class="hpill">${icon('calendar')}Since ${fmtDateLong(firstK)}</span>` : ''}
          <span class="hpill">${icon('log')}${fmt(daysLogged)} days logged</span>
          ${loggingStreak() >= 2 ? `<span class="hpill">${icon('expenditure')}${loggingStreak()}-day streak</span>` : ''}
          ${p.avatar ? '<button class="hpill link" data-act="photoRemove">Remove photo</button>' : ''}
        </div>
      </div>
    </div>

    ${group('Personal', `<div class="card flush">
      ${row('Birthday', p.birthday ? `${ageNow} years old${toBday === 0 ? ' · happy birthday!' : toBday ? ` · next birthday in ${toBday} day${toBday === 1 ? '' : 's'}` : ''}` : 'Your exact age keeps your metabolism estimate accurate.', `<input class="input" type="date" id="pfBirthday" value="${p.birthday || ''}" max="${today()}" ${w}>`)}
      ${row('Sex', 'Used for metabolism and nutrient targets.', `<div class="seg" id="pfSex">${[['male', 'Male'], ['female', 'Female']].map(([v, l]) => `<button data-v="${v}" class="${p.sex === v ? 'active' : ''}">${l}</button>`).join('')}</div>`)}
      ${row('Height', '', `<div ${w} id="pfHeight">${heightFields(p.heightCm)}</div>`)}
    </div>`)}

    ${group('Body', `<div class="card body-card">
        <div class="ptiles">
          ${tile('Body mass index', bmi ? fmt(bmi, 1) : '—', bmiCat, bmi ? `<div class="bmi-scale"><i style="left:${bmiPos}%"></i></div>` : '')}
          ${tile('Resting metabolism', `${fmt(bmr.v)}<small> kcal</small>`, bmr.formula)}
          ${tile('Lean mass', lean ? `${fmtW(lean)}<small> ${wUnit()}</small>` : '—', lean ? `${fmt(100 - p.bodyFat, 0)}% of body weight` : 'Add body fat % below')}
          ${tile('Expenditure', `${fmt(a.E)}<small> kcal</small>`, 'Adaptive estimate')}
        </div>
      </div>
      <div class="card flush mt">
        ${row('Current weight', 'Trend weight, from your weigh-ins.', `<div class="row"><b class="tnum">${kg ? `${fmtW(kg)} ${wUnit()}` : '—'}</b><button class="btn btn-sm" data-act="weigh">Log Weight</button></div>`)}
        ${row('Body fat', 'Optional. When set, resting metabolism uses your lean mass (Katch-McArdle).', `<div class="input-suffix" ${w}><input class="input num" type="number" step="0.1" min="3" max="60" id="pfBF" value="${p.bodyFat || ''}" placeholder="Not set"><span>%</span></div>`)}
        ${row('Activity level', 'Sets the starting estimate; the adaptive estimate takes over with data.', `<select class="input" id="pfAct" ${w}>${ACTIVITY.map(([v, l]) => `<option value="${v}" ${p.activity === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`)}
        ${row('Starting expenditure', `Currently ${fmt(S.goals.initialTDEE || estimateTDEE())} kcal. Recalculate after changing the details above.`, '<button class="btn" data-act="recalc">Recalculate</button>')}
      </div>`)}

    ${group('Food Preferences', `<div class="card flush">
      ${row('Diet', 'Foods that don’t fit are flagged in search.', `<div class="seg" id="pfDiet">${DIET_PATTERNS.map(([v, l]) => `<button data-v="${v}" class="${(p.diet || 'omnivore') === v ? 'active' : ''}">${l}</button>`).join('')}</div>`)}
      <div class="settings-row allergen-row"><div class="lbl"><b>Allergies &amp; intolerances</b><span>Foods that may contain these are flagged in search and before you log them. Always check the label.</span></div></div>
      <div class="allergens">${ALLERGENS.map(([k, l]) => `<button class="allergen ${(p.allergens || []).includes(k) ? 'on' : ''}" data-al="${k}">${(p.allergens || []).includes(k) ? icon('check') : ''}${l}</button>`).join('')}</div>
    </div>`)}

    ${group('Your Journey', `<div class="card body-card"><div class="ptiles six">
      ${tile('Tracking since', firstK ? fmtDateLong(firstK) : '—', firstK ? `${fmt(daysBetween(firstK, today()) + 1)} days ago` : '')}
      ${tile('Days logged', fmt(daysLogged))}
      ${tile('Foods logged', fmt(foodsLogged))}
      ${tile('Weigh-ins', fmt(Object.keys(S.weights).length))}
      ${tile('Since you started', change != null ? `${signed(wDisp(change), 1)}<small> ${wUnit()}</small>` : '—', startW ? `from ${fmtW(startW)} ${wUnit()}` : '')}
      ${tile('Longest streak', `${fmt(longestStreak())}<small> days</small>`)}
    </div></div>`)}
  </div>`;

  const nm = $('#pfName');
  nm.addEventListener('change', () => { S.profile.name = nm.value.trim(); save(); render(); });
  nm.addEventListener('keydown', (e) => { if (e.key === 'Enter') nm.blur(); });
  // Text-like fields save as you type but only re-render once focus leaves them,
  // so typing a year digit by digit (or tabbing ft → in) never loses the caret.
  const later = () => { profileDirty = true; save(); };
  if (!profileBlurBound) {
    profileBlurBound = true;
    $('#main').addEventListener('focusout', () => setTimeout(() => {
      if (profileDirty && route === 'profile' && !(document.activeElement && document.activeElement.closest('#pfBirthday, #pfHeight, #pfBF'))) { profileDirty = false; render(); }
    }, 0));
  }
  const bd = $('#pfBirthday');
  const commitBirthday = () => {
    const v = bd.value;
    const y = v ? parseKey(v).getFullYear() : 0;
    if (!v) { S.profile.birthday = ''; later(); return; }
    if (y < 1900 || v > today()) return; // still mid-typing the year
    S.profile.birthday = v;
    S.profile.birthYear = y;
    later();
  };
  bd.addEventListener('input', commitBirthday);
  bd.addEventListener('change', commitBirthday);
  bd.addEventListener('keydown', (e) => { if (e.key === 'Enter') bd.blur(); });
  $('#pfHeight').addEventListener('input', () => { const cm = readHeight($('#pfHeight')); if (cm > 90 && cm < 250) { S.profile.heightCm = cm; later(); } });
  $('#pfBF').addEventListener('input', (e) => { const v = parseFloat(e.target.value); S.profile.bodyFat = v > 3 && v < 60 ? v : null; later(); });
  for (const el of $$('#pfHeight input, #pfBF')) el.addEventListener('keydown', (e) => { if (e.key === 'Enter') el.blur(); });
  $('#pfAct').addEventListener('change', (e) => { S.profile.activity = parseFloat(e.target.value); save(); render(); });
  const seg = (id, fn) => $(id).addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) { fn(b.dataset.v); save(); render(); } });
  seg('#pfSex', (v) => { S.profile.sex = v; });
  seg('#pfDiet', (v) => { S.profile.diet = v; });
  $('.allergens').addEventListener('click', (e) => {
    const b = e.target.closest('[data-al]');
    if (!b) return;
    const list = S.profile.allergens || (S.profile.allergens = []);
    const i = list.indexOf(b.dataset.al);
    if (i >= 0) list.splice(i, 1); else list.push(b.dataset.al);
    save(); render();
  });
  pageActions = {
    photo: () => pickAvatar(),
    photoRemove: () => { S.profile.avatar = null; save(); render(); },
    weigh: () => openWeightModal(),
    recalc: () => { S.goals.initialTDEE = estimateTDEE(); save(); render(); toast(`Starting estimate set to ${fmt(S.goals.initialTDEE)} kcal`); },
  };
}

/* ---- allergy & diet flags (name-based, plus Open Food Facts allergen tags) ---- */
const ALLERGEN_RX = {
  dairy: /\b(milk|cheese|cheddar|mozzarella|parmesan|feta|provolone|yogh?urt|butter|cream|whey|casein|latte|ice cream|kraft dinner|mac and cheese|ghee|kefir|creamer|poutine|grilled cheese|double-double|capp)\b/,
  gluten: /\b(wheat|bread|bagel|pasta|spaghetti|noodle|macaroni|flour|croissant|muffin|pancake|waffle|pizza|cookie|brownie|donut|doughnut|timbit|pretzel|cracker|cereal|cheerios|granola|beer|barley|rye|couscous|pita|bun|tortilla|seitan|ramen|lasagna|pop-tart|tart|oreo|oats?|burger|big mac|nugget|sandwich)\b/,
  eggs: /\b(eggs?|mayo|mayonnaise|egg white)\b/,
  peanuts: /\bpeanuts?\b/,
  treenuts: /\b(almonds?|cashews?|walnuts?|pecans?|pistachios?|hazelnuts?|macadamia|brazil nut|nutella|mixed nuts)\b/,
  soy: /\b(soy|soya|tofu|tempeh|edamame|miso)\b/,
  fish: /\b(salmon|tuna|cod|tilapia|sardines?|anchov\w*|trout|halibut|fish|mackerel|california roll|sushi)\b/,
  shellfish: /\b(shrimp|prawns?|crab|lobster|scallops?|clams?|mussels?|oysters?)\b/,
  sesame: /\b(sesame|tahini|hummus)\b/,
};
const NOT_ALLERGEN = {
  dairy: /peanut butter|almond butter|cashew butter|nut butter|cocoa butter|almond milk|oat ?milk|soy ?milk|coconut milk|rice milk|dairy[- ]free|non[- ]dairy|vegan/,
  gluten: /gluten[- ]free|corn tortilla|rice noodle|rice cake/,
};
const MEAT_RX = /\b(chicken|beef|steak|pork|bacon|ham|turkey|sausage|pepperoni|salami|hot dog|lamb|jerky|burger|big mac|nuggets?|wings?|drumstick|peameal|tourti\w*|chili con carne|meat|ribeye|sirloin|veal|duck|bison|venison)\b/;
function containsAllergen(food, k, txt) {
  if (food.allergens && food.allergens.includes(k)) return true;
  return ALLERGEN_RX[k].test(txt) && !(NOT_ALLERGEN[k] && NOT_ALLERGEN[k].test(txt));
}
/** Flags for the user's allergies and diet pattern. */
function foodFlags(food) {
  const al = S.profile.allergens || [];
  const diet = S.profile.diet || 'omnivore';
  if (!food || (!al.length && diet === 'omnivore')) return [];
  const txt = `${food.name} ${food.aliases || ''}`.toLowerCase();
  const out = [];
  for (const k of al) if (containsAllergen(food, k, txt)) out.push({ label: ALLERGEN_LABEL[k], why: 'it’s on your allergy list' });
  if (diet !== 'omnivore') {
    const plant = /veggie|plant[- ]based|meatless|beyond|impossible|vegan|vegetarian/.test(txt);
    const dietName = DIET_PATTERNS.find((d) => d[0] === diet)[1].toLowerCase();
    if (MEAT_RX.test(txt) && !plant) out.push({ label: 'Meat', why: `it isn’t ${dietName}` });
    if ((diet === 'vegetarian' || diet === 'vegan') && (containsAllergen(food, 'fish', txt) || containsAllergen(food, 'shellfish', txt)) && !plant) out.push({ label: 'Fish', why: `it isn’t ${dietName}` });
    if (diet === 'vegan' && !plant) {
      if (containsAllergen(food, 'dairy', txt)) out.push({ label: 'Dairy', why: 'it isn’t vegan' });
      if (containsAllergen(food, 'eggs', txt)) out.push({ label: 'Eggs', why: 'it isn’t vegan' });
      if (/\bhoney\b/.test(txt)) out.push({ label: 'Honey', why: 'it isn’t vegan' });
    }
  }
  const seen = new Set();
  return out.filter((f) => !seen.has(f.label) && seen.add(f.label));
}

/* =========================================================================
   CLOUD SYNC UI
   ========================================================================= */
function ago(ms) {
  if (!ms) return 'never';
  const s = Math.round((Date.now() - ms) / 1000);
  if (s < 45) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} hr ago`;
  return new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
const fmtStamp = (ms) => new Date(ms).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

function setSyncIndicator(state) {
  const el = $('#syncInd');
  if (!el) return;
  const saveFailed = syncState && syncState.error === 'Local save failed';
  if (saveFailed) {
    // Shown even without sync: unsaved changes must never look saved.
    el.classList.remove('hidden');
    el.className = 'tb-btn sync-ind warn';
    el.innerHTML = icon('cloudWarn');
    el.title = 'Couldn’t save your latest changes. MacroTrack keeps retrying; don’t close the app until this clears.';
    return;
  }
  if (!syncState || !syncState.enabled || !S.onboarded) { el.classList.add('hidden'); return; }
  el.classList.remove('hidden');
  const st = state === 'pending' ? 'busy' : syncState.error || syncState.available === false ? 'warn' : 'ok';
  el.className = `tb-btn sync-ind ${st}`;
  el.innerHTML = icon(st === 'warn' ? 'cloudWarn' : st === 'busy' ? 'cloudSync' : 'cloudOk');
  el.title = st === 'warn' ? `${syncState.provider}: ${syncState.error || 'folder unavailable'}` : st === 'busy' ? `Saving to ${syncState.provider}…` : `Synced to ${syncState.provider} · ${ago(syncState.lastSyncAt)}`;
}

function replaceState(data, { recover = false } = {}) {
  clearTimeout(saveTimer); saveTimer = null;
  saveEpoch++;
  localDirty = false;
  needsRecoveryBackup = recover;
  dataLoadFailed = false;
  S = hydrate(data);
  dataVer++;
  memo = { ver: -1 };
  for (const f of COMMON_FOODS) applyEnrichment(f);
  applyTheme();
  render(true);
}

let remoteSheetOpen = false;
async function handleRemoteChange(summary, blocked = false) {
  if (remoteSheetOpen || !summary) return;
  if (!blocked && !saveTimer && !localDirty && !saveInFlight && !syncState.error) {
    const data = await api.sync.pull();
    if (data) { replaceState(data); toast(`Updated with changes from ${summary.device}`, { icon: 'cloudOk' }); }
    return;
  }
  openConflictSheet({ local: { savedAt: Date.now(), device: syncState.device || 'This computer', days: Object.keys(S.log).length, weighIns: Object.keys(S.weights).length }, cloud: summary });
}

function versionCard(kind, v, title, cta) {
  return `<div class="ver-card">
    <div class="ver-ic">${icon(kind === 'cloud' ? 'cloudOk' : 'monitor')}</div>
    <div class="ver-title">${title}</div>
    <div class="muted xs">${esc(v.device)} · saved ${v.savedAt ? fmtStamp(v.savedAt) : 'unknown'}</div>
    <div class="ver-stats"><span><b>${v.days}</b> days logged</span><span><b>${v.weighIns}</b> weigh-ins</span></div>
    <button class="btn ${kind === 'cloud' ? '' : 'btn-primary'}" data-choose="${kind}">${cta}</button>
  </div>`;
}
function openConflictSheet({ local, cloud }) {
  remoteSheetOpen = true;
  const m = openModal(`<div class="modal-body sync-sheet">
      <div class="sheet-ic warn">${icon('cloudWarn')}</div>
      <h2>Two versions of your data</h2>
      <p class="muted">Your data was changed on another computer while this one also had changes. Choose which version to keep — the other is saved as a backup first.</p>
      <div class="ver-grid">${versionCard('local', local, 'This Computer', 'Keep This Version')}${versionCard('cloud', cloud, syncState.provider || 'Cloud', 'Use This Version')}</div>
    </div>`, { size: 'medium', onClose: () => { remoteSheetOpen = false; } });
  m.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-choose]');
    if (!b) return;
    b.disabled = true;
    await api.sync.backupNow().catch(() => {});
    if (b.dataset.choose === 'cloud') {
      await checkpointBeforeReplace();
      const data = await api.sync.pull();
      closeModal();
      if (data) { replaceState(data); toast(`Using the version from ${cloud.device}`, { icon: 'cloudOk' }); }
    } else {
      await api.sync.keepLocal();
      closeModal();
      save();
      toast('Kept this computer’s version', { icon: 'cloudOk' });
    }
  });
}

async function enableSync(dir, provider) {
  const res = await api.sync.enable(dir);
  syncState = res.status;
  if (res.cloudNewer && res.cloud) {
    const m = openModal(`<div class="modal-body sync-sheet">
        <div class="sheet-ic">${icon('cloudOk')}</div>
        <h2>MacroTrack data found in ${esc(provider)}</h2>
        <p class="muted">This folder already has MacroTrack data, which differs from this computer’s. Which should both copies use?</p>
        <div class="ver-grid">${versionCard('cloud', res.cloud, provider, 'Use This Version')}${versionCard('local', res.local || { device: syncState.device, savedAt: 0, days: Object.keys(S.log).length, weighIns: Object.keys(S.weights).length }, 'This Computer', 'Keep This Version')}</div>
      </div>`, { size: 'medium' });
    m.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-choose]');
      if (!b) return;
      await api.sync.backupNow().catch(() => {});
      if (b.dataset.choose === 'cloud') { await checkpointBeforeReplace(); const data = await api.sync.pull(); closeModal(); if (data) replaceState(data); }
      else { await api.sync.keepLocal(); closeModal(); save(); }
      toast(`Sync is on · ${provider}`, { icon: 'cloudOk' });
    });
    return;
  }
  await api.sync.keepLocal();
  save();
  toast(`Sync is on · ${provider}`, { icon: 'cloudOk' });
  render();
}

async function offerCloudSync() {
  let cands = [];
  try { cands = await api.sync.detect(); } catch { return; }
  const g = cands.find((c) => c.provider === 'Google Drive') || cands[0];
  if (!g || modalStack.length) return;
  S.settings.syncOffered = true;
  save();
  const m = openModal(`<div class="modal-body sync-sheet">
      <div class="sheet-ic">${icon('cloudOk')}</div>
      <h2>Keep MacroTrack in ${esc(g.provider)}?</h2>
      <p class="muted">Your log, weigh-ins, recipes and settings will be saved to a <b>MacroTrack</b> folder in ${esc(g.provider)} (${esc(g.path)}). ${esc(g.provider)} for desktop uploads it, so it’s backed up and available on your other computers. No sign-in needed.</p>
      <div class="row" style="justify-content:center;margin-top:6px"><button class="btn" data-close style="min-width:110px">Not Now</button><button class="btn btn-primary" id="syncYes" style="min-width:140px">Turn On Sync</button></div>
      <div class="muted xs mt">You can change this anytime in Settings → Sync &amp; Backup.</div>
    </div>`, { size: 'small' });
  $('#syncYes', m).onclick = async () => { closeModal(); await enableSync(g.path, g.provider); };
}

async function openRestoreSheet() {
  const list = await api.sync.backups();
  const m = openModal(`<div class="modal-head"><h2>Restore from Backup</h2><div class="spacer"></div><button class="icon-btn ghost" data-close>${icon('x')}</button></div>
    <div class="modal-body" style="padding-top:10px">
      ${list.length ? `<div class="entries">${list.slice(0, 40).map((b, i) => `<div class="entry"><div class="fav" style="color:var(--accent)">${icon(b.where === 'Cloud' ? 'cloudOk' : 'monitor', 'width=20 height=20')}</div>
        <div style="min-width:0"><div class="name">${fmtStamp(b.mtime)}</div><div class="meta">${b.where === 'Cloud' ? esc(syncState.provider || 'Cloud') : 'This computer'} · ${fmt(b.size / 1024)} KB</div></div>
        <button class="btn btn-sm" data-restore="${i}">Restore</button></div>`).join('')}</div>` : '<div class="empty"><h3>No backups yet</h3><p>A backup is made automatically each day you use MacroTrack.</p></div>'}
      <div class="muted xs mt">Your current data is backed up before any restore.</div>
    </div>`, { size: 'medium' });
  m.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-restore]');
    if (!b) return;
    const item = list[+b.dataset.restore];
    const data = await api.sync.readBackup(item.file);
    if (!data || !data.log) { toast('That backup couldn’t be read', { icon: 'info' }); return; }
    await checkpointBeforeReplace();
    await api.sync.backupNow().catch(() => {});
    closeModal();
    replaceState({ ...data, onboarded: true }, { recover: true });
    save();
    toast(`Restored backup from ${fmtStamp(item.mtime)}`, { icon: 'refresh' });
  });
}

/* =========================================================================
   SETTINGS
   ========================================================================= */
function heightFields(cm, isMetric = metric()) {
  if (isMetric) return `<div class="input-suffix"><input class="input num" type="number" id="stHcm" value="${Math.round(cm)}"><span>cm</span></div>`;
  const totalIn = cm / 2.54;
  return `<div class="row"><div class="input-suffix" style="flex:1"><input class="input num" type="number" id="stHft" value="${Math.floor(totalIn / 12)}"><span>ft</span></div>
    <div class="input-suffix" style="flex:1"><input class="input num" type="number" id="stHin" value="${Math.round(totalIn % 12)}"><span>in</span></div></div>`;
}
function readHeight(root = document) {
  if ($('#stHcm', root)) return parseFloat($('#stHcm', root).value) || 170;
  return ((parseFloat($('#stHft', root).value) || 0) * 12 + (parseFloat($('#stHin', root).value) || 0)) * 2.54 || 170;
}
const ACTIVITY = [
  [1.25, 'Sedentary', 'Desk job, little exercise'],
  [1.4, 'Lightly active', 'Some walking, 1–3 workouts / week'],
  [1.55, 'Moderately active', 'On your feet often, 3–5 workouts / week'],
  [1.7, 'Very active', 'Physical job or daily hard training'],
];
const REGIONS = [['ca', 'Canada'], ['us', 'United States'], ['other', 'Other']];

function renderSettings() {
  const p = S.profile;
  const row = (title, desc, body) => `<div class="settings-row"><div class="lbl"><b>${title}</b>${desc ? `<span>${desc}</span>` : ''}</div><div>${body}</div></div>`;
  const group = (title, rows, foot = '') => `<div class="settings-group"><div class="settings-title">${title}</div><div class="card flush">${rows.join('')}</div>${foot}</div>`;
  const seg = (id, opts, cur) => `<div class="seg" id="${id}">${opts.map(([v, l]) => `<button data-v="${v}" class="${cur === v ? 'active' : ''}">${l}</button>`).join('')}</div>`;
  const w = 'style="width:200px"';
  const ok = (t) => `<span class="ok-pill">${icon('check')}${t}</span>`;
  $('#main').innerHTML = `<div class="page narrow">
    ${pageHead('Settings', `MacroTrack ${APP_VERSION}${syncState.enabled ? ` · syncing with ${esc(syncState.provider)}` : ''}`)}
    <div class="card flush profile-link" data-act="profile">
      ${avatarHtml(52)}
      <div style="flex:1;min-width:0"><div class="pl-name">${esc(p.name || 'Your Profile')}</div><div class="muted small">Personal details, body, diet &amp; allergies</div></div>
      ${icon('chevR', 'class="pl-chev"')}
    </div>
    ${group('General', [
      row('Appearance', 'Auto follows your Windows light / dark setting.', seg('stTheme', [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']], S.settings.theme)),
      row('Region', 'Canada adds Health Canada data and lists Canadian products first.', seg('stRegion', REGIONS, S.settings.region)),
      row('Weight units', '', seg('stUnits', [['imperial', 'lb'], ['metric', 'kg']], S.settings.units)),
    ])}
    <div id="syncGroup">${group('Sync &amp; Backup', syncState.enabled ? [
      row(`<em class="prov">${icon('cloudOk', 'class="row-ic"')}${esc(syncState.provider)}</em>`, `<em class="path" title="${esc(syncState.folder || syncState.dir || '')}">${esc(syncState.folder || syncState.dir || '')}</em>`, syncState.error || syncState.available === false
        ? `<span class="neg small">${esc(syncState.error || 'Folder unavailable')}</span>`
        : `<span class="ok-pill">${icon('check')}Synced · ${ago(syncState.lastSyncAt)}</span>`),
      row('This computer', esc(syncState.device || ''), '<div class="row"><button class="btn" data-act="syncOpen">Show in Folder</button><button class="btn" data-act="syncStop">Stop Syncing</button></div>'),
    ] : [
      row('Sync with your cloud drive', 'Saves a copy to a MacroTrack folder in Google Drive (or OneDrive) so it’s backed up and available on your other computers. Uses the desktop app — no sign-in needed.',
        `<div class="row">${syncCandidates.slice(0, 2).map((c, i) => `<button class="btn ${i === 0 ? 'btn-primary' : ''}" data-act="syncUse" data-i="${i}">Use ${esc(c.provider)}</button>`).join('')}<button class="btn" data-act="syncChoose">Choose Folder…</button></div>`),
    ].concat([
      row('Backups', `Made automatically each day · 14 days on this computer${syncState.enabled ? `, 30 in ${esc(syncState.provider)}` : ''}.`, '<div class="row"><button class="btn" data-act="backupNow">Back Up Now</button><button class="btn" data-act="restore">Restore…</button></div>'),
    ]))}</div>
    ${group('Food Databases', [
      row('Built-in foods', `${COMMON_FOODS.length} common foods, including Canadian staples. Works offline.`, ok('Ready')),
      ...(canada() ? [row('Health Canada', `Canadian Nutrient File · ${cnfFoods ? fmt(cnfFoods.length) : 'about 5,700'} reference foods.`, cnfFoods ? ok('Loaded') : '<span class="muted small">Loads on first search</span>')] : []),
      row('Open Food Facts', `Branded products and barcodes worldwide${canada() ? ', Canada first' : ''}.`, ok('Online')),
      row('USDA FoodData Central', hasDefaultKey && !S.settings.usdaKey ? 'Using the key supplied to this installation.' : 'Add a USDA API key for reliable search. The public demo key has low limits.', `<input class="input" id="stKey" placeholder="${hasDefaultKey ? 'Installation key' : 'Your USDA API key'}" value="${esc(S.settings.usdaKey)}" ${w}>`),
    ])}
    ${group('Reminders', [
      row('Morning weigh-in', 'A notification if you haven’t weighed in yet.', `<div class="row"><input class="input" type="time" id="remWeighT" value="${S.settings.reminders.weigh.time}" style="width:110px"><button class="toggle ${S.settings.reminders.weigh.on ? 'on' : ''}" data-act="remToggle" data-r="weigh" aria-label="Morning weigh-in reminder"></button></div>`),
      row('Evening logging', 'A nudge if nothing’s been logged since 4 PM.', `<div class="row"><input class="input" type="time" id="remLogT" value="${S.settings.reminders.log.time}" style="width:110px"><button class="toggle ${S.settings.reminders.log.on ? 'on' : ''}" data-act="remToggle" data-r="log" aria-label="Evening logging reminder"></button></div>`),
    ], '<div class="muted xs mt-s" style="padding-left:2px">Reminders appear as Windows notifications while MacroTrack is open (it can be minimized).</div>')}
    ${group('Data', [
      row('Export spreadsheet', 'CSV files that open in Excel, Numbers or Google Sheets.', '<div class="row"><button class="btn" data-act="csvFood">Food Log…</button><button class="btn" data-act="csvWeight">Weights…</button></div>'),
      row('Stored on this computer', `${Object.keys(S.log).length} days logged · ${Object.keys(S.weights).length} weigh-ins · ${S.customFoods.length} custom foods`, '<div class="row"><button class="btn" data-act="export">Export…</button><button class="btn" data-act="import">Import…</button></div>'),
      row('Erase all data', 'Permanently deletes your log, weigh-ins and settings.', '<button class="btn btn-danger" data-act="reset">Erase…</button>'),
    ])}
    <div class="row mt-l" style="justify-content:center;gap:14px"><button class="card-link" data-act="about">About MacroTrack</button><button class="card-link" data-act="shortcuts">Keyboard Shortcuts</button></div>
  </div>`;
  const segBind = (id, fn) => $(id).addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) { fn(b.dataset.v); save(); render(); } });
  segBind('#stUnits', (v) => { S.settings.units = v; });
  segBind('#stTheme', (v) => { S.settings.theme = v; applyTheme(); });
  segBind('#stRegion', (v) => { S.settings.region = v; onlineCache.clear(); if (v === 'ca') loadCnf(); });
  $('#remWeighT').addEventListener('change', (e) => { S.settings.reminders.weigh.time = e.target.value || '08:00'; save(); });
  $('#remLogT').addEventListener('change', (e) => { S.settings.reminders.log.time = e.target.value || '20:00'; save(); });
  $('#stKey').addEventListener('change', (e) => { S.settings.usdaKey = e.target.value.trim(); onlineCache.clear(); save(); toast('USDA key saved'); });
  pageActions = {
    profile: () => go('profile'),
    syncUse: (el) => { const c = syncCandidates[+el.dataset.i]; if (c) enableSync(c.path, c.provider); },
    syncChoose: async () => { const dir = await api.sync.choose(); if (dir) enableSync(dir, /my drive|google ?drive/i.test(dir) ? 'Google Drive' : /onedrive/i.test(dir) ? 'OneDrive' : 'your folder'); },
    syncStop: async () => { syncState = await api.sync.disable(); setSyncIndicator(); render(); toast('Sync turned off · data stays on this computer', { icon: 'info' }); },
    syncOpen: () => api.sync.openFolder(),
    backupNow: async () => { await api.sync.backupNow(); toast('Backup saved'); },
    restore: () => openRestoreSheet(),
    export: async () => { if (await api.exportData(S)) toast('Backup exported'); },
    about: () => openAboutSheet(),
    shortcuts: () => openShortcutsSheet(),
    csvFood: async () => { if (await api.exportText(`macrotrack-food-log-${today()}.csv`, foodLogCsv())) toast('Food log exported'); },
    csvWeight: async () => { if (await api.exportText(`macrotrack-weights-${today()}.csv`, weightCsv())) toast('Weights exported'); },
    remToggle: (el) => { const r = S.settings.reminders[el.dataset.r]; r.on = !r.on; save(); render(); if (r.on && window.Notification && Notification.permission === 'default') Notification.requestPermission(); },
    import: async () => {
      try {
        const d = await api.importData();
        if (!d) return;
        if (!d.log || !d.weights) throw new Error('Not a MacroTrack backup');
        // Show both versions before replacing anything; the current one is backed up either way.
        const sum = (x) => ({ device: x.savedByName || 'Imported file', savedAt: x.savedAt || 0, days: Object.keys(x.log || {}).length, weighIns: Object.keys(x.weights || {}).length });
        const here = { ...sum(S), device: syncState.device || 'This computer', savedAt: S.savedAt || Date.now() };
        const md = openModal(`<div class="modal-body sync-sheet">
            <div class="sheet-ic warn">${icon('info')}</div>
            <h2>Replace your data with this file?</h2>
            <p class="muted">Everything in MacroTrack will be replaced by the file${syncState.enabled ? ', and the change syncs to your other computers' : ''}. Your current data is backed up first and can be restored from Settings → Restore.</p>
            <div class="ver-grid">${versionCard('cloud', sum(d), 'Imported File', 'Replace With File')}${versionCard('local', here, 'Current Data', 'Keep Current')}</div>
          </div>`, { size: 'medium' });
        md.addEventListener('click', async (ev) => {
          const b = ev.target.closest('[data-choose]');
          if (!b) return;
          if (b.dataset.choose === 'local') { closeModal(); return; }
          b.disabled = true;
          try {
            await checkpointBeforeReplace();
            await api.sync.backupNow().catch(() => {});
            closeModal();
            replaceState({ ...d, onboarded: true }, { recover: true }); save(); toast('Backup imported');
          } catch (e) { toast('Import failed: ' + e.message, { icon: 'info' }); }
        });
      } catch (e) { toast('Import failed: ' + e.message, { icon: 'info' }); }
    },
    reset: () => {
      const m = openModal(`<div class="modal-body" style="text-align:center;padding:26px 24px 8px">
          <div style="font-weight:600;font-size:14px;margin-bottom:6px">Erase all MacroTrack data?</div>
          <div class="muted small" style="line-height:1.5">Your food log, weigh-ins, custom foods and settings will be erased${syncState.enabled ? ` from this computer <b>and from ${esc(syncState.provider || 'your sync folder')}</b>, so your other computers lose them too` : ' from this computer'}. A backup is saved first and can be restored from Settings → Restore.</div></div>
        <div class="modal-foot" style="justify-content:center"><button class="btn" data-close style="min-width:110px">Cancel</button><button class="btn btn-danger-solid" id="rsGo" style="min-width:110px">Erase</button></div>`, { size: 'small' });
      $('#rsGo', m).onclick = async () => {
        try { await checkpointBeforeReplace(); } catch (e) { toast(e.message, { icon: 'info' }); return; }
        await api.sync.backupNow().catch(() => {});
        replaceState(DEFAULT_STATE(), { recover: true }); save(); closeModal(); route = 'dashboard'; applyTheme(); render(true);
      };
    },
  };
}

/* =========================================================================
   ONBOARDING
   ========================================================================= */
let ob = null;
function renderOnboarding() {
  ob = ob || { step: 0, name: '', region: 'ca', units: 'imperial', sex: 'male', birthYear: 1995, heightCm: 178, weight: '', activity: 1.4, type: 'lose', rate: 0.5, goalWeight: '', protein: 'moderate', diet: 'balanced' };
  const steps = 5;
  const isM = ob.units === 'metric';
  const wu = isM ? 'kg' : 'lb';
  const seg = (k, opts, block = false) => `<div class="seg ${block ? 'block' : ''}" data-k="${k}">${opts.map(([v, l]) => `<button data-v="${v}" class="${String(ob[k]) === String(v) ? 'active' : ''}">${l}</button>`).join('')}</div>`;
  const frow = (label, ctl) => `<div class="frow"><span class="lbl">${label}</span><div>${ctl}</div></div>`;
  const radios = (k, items) => `<div class="card"><div class="choice-list" data-k="${k}">${items.map(([v, t, s]) => `<div class="choice ${String(ob[k]) === String(v) ? 'active' : ''}" data-v="${v}"><div><b>${t}</b>${s ? `<span>${s}</span>` : ''}</div><span class="radio"></span></div>`).join('')}</div></div>`;
  let title, lead, body;
  if (ob.step === 0) {
    title = 'Welcome to MacroTrack';
    lead = 'MacroTrack estimates your energy expenditure from what you eat and how your weight changes, then adjusts your targets each week.';
    body = `<div class="card">
      ${frow('Name', `<input class="input" id="obName" value="${esc(ob.name)}" placeholder="Optional">`)}
      ${frow('Region', seg('region', REGIONS, true))}
      ${frow('Weight units', seg('units', [['imperial', 'Pounds'], ['metric', 'Kilograms']], true))}
    </div>`;
  } else if (ob.step === 1) {
    title = 'About You';
    lead = 'This is used to calculate your starting energy expenditure.';
    body = `<div class="card">
      ${frow('Sex', seg('sex', [['male', 'Male'], ['female', 'Female']], true))}
      ${frow('Birthday', `<input class="input" type="date" id="obBD" value="${ob.birthday || ''}" max="${today()}">`)}
      ${frow('Weight', `<div class="input-suffix"><input class="input num" type="number" step="0.1" id="obW" value="${ob.weight}" placeholder="${isM ? '80' : '180'}"><span>${wu}</span></div>`)}
      ${frow('Height', heightFields(ob.heightCm, isM))}
    </div>`;
  } else if (ob.step === 2) {
    title = 'Activity Level';
    lead = 'This only sets a starting point. Your expenditure adapts to your real data within a few weeks.';
    body = radios('activity', ACTIVITY.map(([v, l, d]) => [v, l, d]));
  } else if (ob.step === 3) {
    const kg = isM ? +ob.weight : ob.weight * KG_PER_LB;
    title = 'Your Goal';
    lead = 'You can change this at any time in Strategy.';
    body = `<div class="card">${frow('Goal', seg('type', [['lose', 'Lose'], ['maintain', 'Maintain'], ['gain', 'Gain']], true))}
      ${ob.type !== 'maintain' ? frow('Goal weight', `<div class="input-suffix"><input class="input num" type="number" step="0.1" id="obGW" value="${ob.goalWeight}" placeholder="Optional"><span>${wu}</span></div>`) : ''}</div>
      ${ob.type !== 'maintain' ? `<div class="group-label">Rate of change</div>${radios('rate', RATES[ob.type].map((r) => [r, `${r}% of body weight per week`, `About ${fmt(((r / 100) * kg) / (isM ? 1 : KG_PER_LB), 2)} ${wu} per week`]))}` : ''}`;
  } else {
    title = 'Macros';
    lead = 'Choose how much protein to aim for and how to balance fat and carbohydrates.';
    body = `${radios('protein', Object.entries(PROTEIN_LEVELS).map(([v, o]) => [v, o.label, `${o.desc} of body weight`]))}
      <div class="card mt">${frow('Diet', seg('diet', Object.entries(DIETS).map(([v, o]) => [v, o.label]), true))}</div>
      <div class="field-hint mt-s" style="align-self:flex-end">${DIETS[ob.diet].desc}</div>`;
  }
  $('#main').innerHTML = `<div class="setup">
    <div class="setup-top drag"><div class="no-drag">${trafficHtml()}</div></div>
    <div class="setup-body"><div class="setup-inner">
      <img class="setup-icon" src="../assets/icon.png" alt="">
      <h1>${title}</h1>
      <p class="lead">${lead}</p>
      ${body}
    </div></div>
    <div class="setup-foot">
      <div class="steps">${Array.from({ length: steps }, (_, i) => `<i class="${i === ob.step ? 'on' : ''}"></i>`).join('')}</div>
      <div class="spacer"></div>
      ${ob.step > 0 ? '<button class="btn" id="obBack" style="min-width:90px">Back</button>' : ''}
      <button class="btn btn-primary" id="obNext" style="min-width:90px">${ob.step === steps - 1 ? 'Get Started' : 'Continue'}</button>
    </div>
  </div>`;

  const captureInputs = () => {
    if ($('#obName')) ob.name = $('#obName').value.trim();
    if ($('#obBD') && $('#obBD').value) { ob.birthday = $('#obBD').value; ob.birthYear = parseKey(ob.birthday).getFullYear(); }
    if ($('#obW')) ob.weight = $('#obW').value;
    if ($('#stHcm') || $('#stHft')) ob.heightCm = readHeight($('#main'));
    if ($('#obGW')) ob.goalWeight = $('#obGW').value;
  };
  $$('[data-k]').forEach((group) => group.addEventListener('click', (e) => {
    const b = e.target.closest('[data-v]');
    if (!b) return;
    captureInputs();
    const k = group.dataset.k;
    const v = b.dataset.v;
    if (k === 'units' && v !== ob.units) {
      const conv = (x) => (x ? r1(v === 'metric' ? x * KG_PER_LB : x / KG_PER_LB) : x);
      ob.weight = conv(+ob.weight) || '';
      ob.goalWeight = conv(+ob.goalWeight) || '';
    }
    ob[k] = ['activity', 'rate'].includes(k) ? +v : v;
    if (k === 'type') ob.rate = v === 'lose' ? 0.5 : v === 'gain' ? 0.25 : 0;
    renderOnboarding();
  }));
  const back = $('#obBack');
  if (back) back.onclick = () => { captureInputs(); ob.step--; renderOnboarding(); };
  $('#obNext').onclick = () => {
    captureInputs();
    if (ob.step === 1 && !(parseFloat(ob.weight) > 0)) { toast('Enter your current weight', { icon: 'info' }); return; }
    if (ob.step < steps - 1) { ob.step++; renderOnboarding(); return; }
    S.settings.units = ob.units;
    S.settings.region = ob.region;
    S.profile = { ...S.profile, name: ob.name, sex: ob.sex, birthYear: ob.birthYear, birthday: ob.birthday || '', heightCm: ob.heightCm, activity: ob.activity };
    const toKg = (v) => (ob.units === 'metric' ? +v : v * KG_PER_LB);
    const kg = toKg(ob.weight);
    S.weights[today()] = kg;
    S.goals = { ...S.goals, type: ob.type, rate: ob.rate, protein: ob.protein, diet: ob.diet, manual: false, goalWeight: parseFloat(ob.goalWeight) > 0 && ob.type !== 'maintain' ? toKg(ob.goalWeight) : null };
    S.goals.initialTDEE = estimateTDEE(kg);
    S.goals.targets = computeTargets(S.goals.initialTDEE, kg);
    S.goals.lastCheckin = today();
    S.onboarded = true;
    ob = null;
    save();
    route = 'dashboard';
    render(true);
    if (canada()) loadCnf();
    toast(`Your starting target is ${fmt(S.goals.targets.kcal)} kcal`);
  };
}

/* ---------------- boot ---------------- */
(async function boot() {
  let loaded = null;
  try { loaded = await api.load(); } catch (error) { loaded = { data: null, loadError: 'Your data could not be read. Saving is paused until you import or restore a valid backup. ' + error.message }; }
  const isEnvelope = loaded && typeof loaded === 'object' && ('data' in loaded || 'conflict' in loaded);
  try { S = hydrate(isEnvelope ? loaded.data : loaded); } catch { S = DEFAULT_STATE(); }
  try { syncState = await api.sync.status(); } catch { syncState = { enabled: false }; }
  try { syncCandidates = await api.sync.detect(); } catch { syncCandidates = []; }
  if (api.sync && api.sync.onRemote) api.sync.onRemote((s) => handleRemoteChange(s));
  // Food logged from the Chronus panel: a save merges it in (see flushSave) and syncs it.
  if (api.onExternal) api.onExternal(() => { if (!dataLoadFailed && S.onboarded) save(); });
  try { hasDefaultKey = api.hasDefaultUsdaKey ? await api.hasDefaultUsdaKey() : false; } catch { hasDefaultKey = false; }
  dataLoadFailed = !!loaded?.loadError;
  dataVer++;
  for (const food of COMMON_FOODS) applyEnrichment(food);
  applyTheme();
  try { await document.fonts.ready; } catch { /* ignore */ }
  render(true);
  if (dataLoadFailed) { S.onboarded = true; route = 'settings'; render(true); alert(loaded.loadError); }
  if (S.onboarded && canada()) setTimeout(loadCnf, 1500);
  if (S.onboarded) setTimeout(() => runBackfill().catch(() => {}), 4000);
  setSyncIndicator();
  if (isEnvelope && loaded.conflict) setTimeout(() => openConflictSheet(loaded.conflict), 400);
  else if (S.onboarded && !syncState.enabled && !S.settings.syncOffered) setTimeout(offerCloudSync, 1500);
  setInterval(checkReminders, 30000);
  setTimeout(checkReminders, 5000);
  let day = today();
  setInterval(() => { if (today() !== day) { day = today(); if (!modalStack.length) render(); } }, 60000);
})();
