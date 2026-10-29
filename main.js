const { app, BrowserWindow, ipcMain, dialog, shell, session } = require('electron');
const path = require('path');
const fs = require('fs');

const DATA_FILE = () => path.join(app.getPath('userData'), 'macrotrack-data.json');
const UA = 'MacroTrack-Desktop/1.0 (personal nutrition tracker)';
// Owner-supplied USDA FoodData Central key; a key saved in Settings takes precedence.
const DEFAULT_USDA_KEY = 'nfq6YX8qkwYetpEWCrLPIfP17QxhLq9nPuIgVINa';

const BG = { dark: '#1e1e1e', light: '#f5f5f7' };

function createWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1080,
    minHeight: 700,
    show: false,
    frame: false, // macOS-style chrome: the renderer draws its own traffic lights
    backgroundColor: BG.dark,
    title: 'MacroTrack',
    icon: path.join(__dirname, 'assets', process.platform === 'win32' ? 'icon.ico' : 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.once('ready-to-show', () => win.show());
  const sendState = () => {
    if (!win.isDestroyed()) win.webContents.send('win:state', { focused: win.isFocused(), maximized: win.isMaximized() });
  };
  for (const ev of ['focus', 'blur', 'maximize', 'unmaximize']) win.on(ev, sendState);
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

// Must match build.appId so the taskbar pin, Start menu shortcut and running window share one icon.
if (process.platform === 'win32') app.setAppUserModelId('com.macrotrack.desktop');

app.whenReady().then(() => {
  // Camera (barcode scanning) and notifications (reminders) are the only permissions the app uses.
  const allowed = new Set(['media', 'notifications']);
  session.defaultSession.setPermissionRequestHandler((_wc, permission, cb) => cb(allowed.has(permission)));
  session.defaultSession.setPermissionCheckHandler((_wc, permission) => allowed.has(permission));
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('ui:theme', (e, theme) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  if (win) win.setBackgroundColor(theme === 'light' ? BG.light : BG.dark);
});
ipcMain.on('win:ctl', (e, action) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  if (!win) return;
  if (action === 'close') win.close();
  else if (action === 'min') win.minimize();
  else if (action === 'max') (win.isMaximized() ? win.unmaximize() : win.maximize());
});
ipcMain.handle('usda:hasDefaultKey', () => Boolean(DEFAULT_USDA_KEY));

/* ---------------- persistence & cloud sync ----------------
   The working copy always lives in userData. When a sync folder is chosen (e.g. Google Drive for
   desktop's "My Drive"), every save is mirrored to <folder>/MacroTrack/, where Drive uploads it.
   Each save is stamped with savedAt + the device that wrote it, so edits made on another computer
   are detected instead of silently overwritten. Daily backups are kept locally and in the cloud. */
const os = require('os');
const CONFIG_FILE = () => path.join(app.getPath('userData'), 'macrotrack-config.json');
const LOCAL_BACKUPS = () => path.join(app.getPath('userData'), 'backups');
let cfg = null;
function config() {
  if (!cfg) {
    try { cfg = JSON.parse(fs.readFileSync(CONFIG_FILE(), 'utf8')); } catch { cfg = {}; }
    if (!cfg.deviceId) { cfg.deviceId = Math.random().toString(36).slice(2, 12); saveConfig(); }
  }
  return cfg;
}
function saveConfig() { writeAtomic(CONFIG_FILE(), JSON.stringify(cfg)); }
function writeAtomic(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, text);
  fs.renameSync(tmp, file);
}
const readJSON = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } };
const cloudDir = () => (config().syncDir ? path.join(config().syncDir, 'MacroTrack') : null);
const cloudFile = () => (cloudDir() ? path.join(cloudDir(), 'macrotrack-data.json') : null);
const providerOf = (dir) => (/my drive|google ?drive/i.test(dir) ? 'Google Drive' : /onedrive/i.test(dir) ? 'OneDrive' : /dropbox/i.test(dir) ? 'Dropbox' : 'Folder');
const summarize = (d) => (d ? { savedAt: d.savedAt || 0, device: d.savedByName || 'Unknown device', days: Object.keys(d.log || {}).length, weighIns: Object.keys(d.weights || {}).length } : null);

function syncStatus() {
  const c = config();
  if (!c.syncDir) return { enabled: false, device: os.hostname() };
  return { enabled: true, dir: c.syncDir, folder: cloudDir(), provider: providerOf(c.syncDir), available: fs.existsSync(c.syncDir), lastSyncAt: c.lastSyncAt || null, error: c.lastError || null, device: os.hostname() };
}

function backupInto(dir, text, keep, stamp = new Date().toISOString().slice(0, 10)) {
  const file = path.join(dir, `macrotrack-${stamp}.json`);
  if (!fs.existsSync(file)) {
    writeAtomic(file, text);
    const all = fs.readdirSync(dir).filter((f) => /^macrotrack-.*\.json$/.test(f)).sort();
    for (const f of all.slice(0, Math.max(0, all.length - keep))) fs.rmSync(path.join(dir, f), { force: true });
  }
}

/** Keep this computer's copy before a cloud copy replaces it, so nothing is ever lost silently. */
function backupBeforeReplace(local) {
  if (!local) return;
  const d = new Date();
  const p2 = (n) => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}-before-sync`;
  try { backupInto(LOCAL_BACKUPS(), JSON.stringify(local), 30, stamp); } catch { /* best-effort */ }
}

let mainWin = null;
app.on('browser-window-created', (_e, w) => { mainWin = w; });
let watching = null;
function watchCloud() {
  if (watching) { fs.unwatchFile(watching); watching = null; }
  const file = cloudFile();
  if (!file) return;
  watching = file;
  fs.watchFile(file, { interval: 4000 }, (cur) => {
    const c = config();
    if (!cur.mtimeMs || cur.mtimeMs === c.lastWriteMtime) return; // our own write
    const remote = readJSON(file);
    if (!remote || remote.savedBy === c.deviceId || (remote.savedAt || 0) <= (c.lastSyncedVersion || 0)) return;
    if (mainWin && !mainWin.isDestroyed()) mainWin.webContents.send('sync:remote', summarize(remote));
  });
}
app.whenReady().then(() => { if (config().syncDir) watchCloud(); });

ipcMain.handle('data:load', () => {
  const c = config();
  const local = readJSON(DATA_FILE());
  const cloud = cloudFile() ? readJSON(cloudFile()) : null;
  if (!cloud || !local) return { data: local || cloud, source: local ? 'local' : cloud ? 'cloud' : 'none' };
  const lt = local.savedAt || 0, ct = cloud.savedAt || 0, last = c.lastSyncedVersion || 0;
  if (ct <= lt) return { data: local, source: 'local' };
  if (lt > last && ct > last && cloud.savedBy !== c.deviceId) return { data: local, conflict: { local: summarize(local), cloud: summarize(cloud) } };
  backupBeforeReplace(local);
  c.lastSyncedVersion = ct; saveConfig();
  return { data: cloud, source: 'cloud' };
});

ipcMain.handle('data:save', (_e, data) => {
  const c = config();
  data.savedAt = Date.now();
  data.savedBy = c.deviceId;
  data.savedByName = os.hostname();
  const text = JSON.stringify(data);
  writeAtomic(DATA_FILE(), text);
  try { backupInto(LOCAL_BACKUPS(), text, 30); } catch { /* backups are best-effort */ }
  const file = cloudFile();
  if (file) {
    try {
      if (!fs.existsSync(c.syncDir)) throw new Error('Sync folder is unavailable');
      // Don't overwrite changes another computer made since we last synced.
      if (fs.existsSync(file) && fs.statSync(file).mtimeMs !== c.lastWriteMtime) {
        const remote = readJSON(file);
        if (remote && remote.savedBy !== c.deviceId && (remote.savedAt || 0) > (c.lastSyncedVersion || 0)) {
          c.lastError = 'Changes from another computer are waiting';
          saveConfig();
          return { ...syncStatus(), savedAt: data.savedAt, remote: summarize(remote) };
        }
      }
      writeAtomic(file, text);
      c.lastWriteMtime = fs.statSync(file).mtimeMs;
      backupInto(path.join(cloudDir(), 'Backups'), text, 30);
      c.lastSyncAt = Date.now();
      c.lastSyncedVersion = data.savedAt;
      c.lastError = null;
    } catch (err) {
      c.lastError = err.message;
    }
    saveConfig();
  }
  return { ...syncStatus(), savedAt: data.savedAt };
});

ipcMain.handle('sync:status', () => syncStatus());
ipcMain.handle('sync:detect', () => {
  const out = [];
  for (const letter of 'CDEFGHIJKLMNOPQRSTUVWXYZ') {
    const p = `${letter}:\\My Drive`;
    try { if (fs.existsSync(p)) out.push({ provider: 'Google Drive', path: p }); } catch { /* drive not ready */ }
  }
  const home = os.homedir();
  for (const [prov, p] of [['Google Drive', path.join(home, 'Google Drive')], ['Google Drive', path.join(home, 'My Drive')], ['OneDrive', process.env.OneDrive], ['Dropbox', path.join(home, 'Dropbox')]]) {
    if (p && fs.existsSync(p) && !out.some((x) => x.path === p)) out.push({ provider: prov, path: p });
  }
  return out;
});
ipcMain.handle('sync:choose', async () => {
  const r = await dialog.showOpenDialog({ title: 'Choose a sync folder', properties: ['openDirectory', 'createDirectory'] });
  return r.canceled || !r.filePaths.length ? null : r.filePaths[0];
});
/** Turn on sync. Returns cloud data summary if a newer copy already exists there. */
ipcMain.handle('sync:enable', (_e, dir) => {
  const c = config();
  c.syncDir = dir;
  c.lastSyncedVersion = 0;
  c.lastWriteMtime = 0;
  c.lastError = null;
  fs.mkdirSync(path.join(dir, 'MacroTrack'), { recursive: true });
  saveConfig();
  watchCloud();
  const cloud = readJSON(cloudFile());
  const local = readJSON(DATA_FILE());
  return { status: syncStatus(), cloud: summarize(cloud), local: summarize(local), cloudNewer: !!cloud && (cloud.savedAt || 0) > ((local && local.savedAt) || 0) };
});
ipcMain.handle('sync:disable', () => {
  const c = config();
  if (watching) { fs.unwatchFile(watching); watching = null; }
  c.syncDir = null;
  saveConfig();
  return syncStatus();
});
/** Take the cloud copy (another computer's changes). */
ipcMain.handle('sync:pull', () => {
  const c = config();
  const cloud = cloudFile() && readJSON(cloudFile());
  if (!cloud) return null;
  backupBeforeReplace(readJSON(DATA_FILE()));
  c.lastSyncedVersion = cloud.savedAt || Date.now();
  c.lastWriteMtime = fs.statSync(cloudFile()).mtimeMs;
  c.lastError = null;
  saveConfig();
  writeAtomic(DATA_FILE(), JSON.stringify(cloud));
  return cloud;
});
/** Keep this computer's copy: next save overwrites the cloud one. */
ipcMain.handle('sync:keepLocal', () => {
  const c = config();
  const cloud = cloudFile() && readJSON(cloudFile());
  c.lastSyncedVersion = Math.max(c.lastSyncedVersion || 0, (cloud && cloud.savedAt) || 0);
  c.lastWriteMtime = cloudFile() && fs.existsSync(cloudFile()) ? fs.statSync(cloudFile()).mtimeMs : 0;
  c.lastError = null;
  saveConfig();
  return true;
});
ipcMain.handle('sync:backups', () => {
  const list = [];
  for (const [where, dir] of [['This computer', LOCAL_BACKUPS()], ['Cloud', cloudDir() && path.join(cloudDir(), 'Backups')]]) {
    if (!dir || !fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir).filter((x) => /^macrotrack-.*\.json$/.test(x))) {
      const st = fs.statSync(path.join(dir, f));
      list.push({ where, file: path.join(dir, f), name: f, size: st.size, mtime: st.mtimeMs });
    }
  }
  return list.sort((a, b) => b.mtime - a.mtime);
});
ipcMain.handle('sync:readBackup', (_e, file) => {
  const ok = [LOCAL_BACKUPS(), cloudDir() && path.join(cloudDir(), 'Backups')].filter(Boolean).some((d) => path.resolve(file).startsWith(path.resolve(d)));
  return ok ? readJSON(file) : null;
});
ipcMain.handle('sync:backupNow', () => {
  const text = fs.readFileSync(DATA_FILE(), 'utf8');
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  backupInto(LOCAL_BACKUPS(), text, 40, stamp);
  if (cloudDir() && fs.existsSync(config().syncDir)) backupInto(path.join(cloudDir(), 'Backups'), text, 60, stamp);
  return true;
});
ipcMain.handle('sync:openFolder', () => shell.openPath(cloudDir() && fs.existsSync(cloudDir()) ? cloudDir() : LOCAL_BACKUPS()));

/* profile photo: pick an image file and return it as a data URL (renderer resizes it) */
ipcMain.handle('profile:pickPhoto', async () => {
  const r = await dialog.showOpenDialog({ title: 'Choose a profile photo', properties: ['openFile'], filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif'] }] });
  if (r.canceled || !r.filePaths.length) return null;
  const file = r.filePaths[0];
  const ext = path.extname(file).slice(1).toLowerCase().replace('jpg', 'jpeg');
  return `data:image/${ext};base64,${fs.readFileSync(file).toString('base64')}`;
});

ipcMain.handle('data:export', async (_e, data) => {
  const { canceled, filePath } = await dialog.showSaveDialog({
    title: 'Export MacroTrack data',
    defaultPath: `macrotrack-backup-${new Date().toISOString().slice(0, 10)}.json`,
    filters: [{ name: 'JSON', extensions: ['json'] }],
  });
  if (canceled || !filePath) return false;
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  return true;
});

ipcMain.handle('data:exportText', async (_e, defaultName, text) => {
  const { canceled, filePath } = await dialog.showSaveDialog({
    title: 'Export',
    defaultPath: defaultName,
    filters: [{ name: 'CSV spreadsheet', extensions: ['csv'] }],
  });
  if (canceled || !filePath) return false;
  fs.writeFileSync(filePath, '﻿' + text); // BOM so Excel opens UTF-8 (µg, accents) correctly
  return true;
});

ipcMain.handle('data:import', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog({
    title: 'Import MacroTrack data',
    filters: [{ name: 'JSON', extensions: ['json'] }],
    properties: ['openFile'],
  });
  if (canceled || !filePaths.length) return null;
  return JSON.parse(fs.readFileSync(filePaths[0], 'utf8'));
});

/* ---------------- networking ---------------- */
async function getJSON(url, timeoutMs = 9000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: ctrl.signal });
    if (!res.ok) {
      if (res.status === 429 || /OVER_RATE_LIMIT/.test(await res.text().catch(() => ''))) throw new Error('HTTP 429 rate limit reached');
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

const num = (v) => {
  const n = typeof v === 'string' ? parseFloat(v) : v;
  return Number.isFinite(n) ? n : 0;
};
const round1 = (n) => Math.round(n * 10) / 10;

/* ---- Open Food Facts ---- */
const OFF_FIELDS = 'code,product_name,product_name_en,product_name_fr,generic_name,brands,nutriments,serving_size,serving_quantity,quantity,countries_tags,allergens_tags';
const OFF_ALLERGENS = {
  dairy: ['en:milk'], gluten: ['en:gluten'], eggs: ['en:eggs'], peanuts: ['en:peanuts'], treenuts: ['en:nuts'],
  soy: ['en:soybeans'], fish: ['en:fish'], shellfish: ['en:crustaceans', 'en:molluscs'], sesame: ['en:sesame-seeds'],
};

// Open Food Facts stores mass nutrients per 100 g in grams; convert to our units. Only reported fields are kept.
const OFF_MAP = {
  fib: ['fiber', 1], sug: ['sugars', 1], asug: ['added-sugars', 1], sat: ['saturated-fat', 1], trans: ['trans-fat', 1],
  chol: ['cholesterol', 1000], sod: ['sodium', 1000], pot: ['potassium', 1000], calc: ['calcium', 1000], iron: ['iron', 1000],
  mag: ['magnesium', 1000], zinc: ['zinc', 1000], vitA: ['vitamin-a', 1e6], vitC: ['vitamin-c', 1000], vitD: ['vitamin-d', 1e6],
  vitE: ['vitamin-e', 1000], vitK: ['vitamin-k', 1e6], b12: ['vitamin-b12', 1e6], fol: ['vitamin-b9', 1e6], om3: ['omega-3-fat', 1],
  caff: ['caffeine', 1000],
};
function offNutrients(raw, kcal) {
  const out = { kcal, p: num(raw.proteins_100g), c: num(raw.carbohydrates_100g), f: num(raw.fat_100g) };
  for (const [k, [name, factor]] of Object.entries(OFF_MAP)) {
    let v = raw[`${name}_100g`];
    if (v == null && k === 'fol') v = raw['folates_100g'];
    if (v == null || v === '' || !Number.isFinite(num(v))) continue;
    out[k] = num(v) * factor;
  }
  // Products often report salt but not sodium (salt = sodium × 2.5).
  if (out.sod == null && raw.salt_100g != null && raw.salt_100g !== '') out.sod = (num(raw.salt_100g) / 2.5) * 1000;
  for (const k of Object.keys(out)) out[k] = roundN(k, out[k]);
  return out;
}

function normalizeOFF(p) {
  if (!p) return null;
  const n = p.nutriments || {};
  let kcal = num(n['energy-kcal_100g']);
  if (!kcal && n['energy_100g']) kcal = num(n['energy_100g']) / 4.184;
  const name = (p.product_name_en || p.product_name || p.product_name_fr || p.generic_name || '').trim();
  if (!name) return null;
  const brand = Array.isArray(p.brands) ? p.brands[0] : (p.brands || '').split(',')[0].trim();
  const servings = [];
  let sq = num(p.serving_quantity);
  if (!(sq > 0)) {
    // The search index omits serving fields; derive serving mass from per-serving vs per-100g nutrients.
    for (const k of ['energy-kcal', 'proteins', 'carbohydrates', 'fat']) {
      const per100 = num(n[`${k}_100g`]), perServ = num(n[`${k}_serving`]);
      if (per100 > 0 && perServ > 0) { sq = Math.round((perServ / per100) * 1000) / 10; break; }
    }
  }
  if (sq > 0) servings.push({ label: p.serving_size ? `serving (${p.serving_size})` : `serving (${sq} g)`, g: sq });
  servings.push({ label: 'g', g: 1 });
  servings.push({ label: 'oz', g: 28.3495 });
  const food = {
    id: 'off:' + p.code,
    source: 'off',
    name,
    brand: brand || '',
    barcode: p.code || '',
    n: offNutrients(n, kcal),
    servings,
    ca: Array.isArray(p.countries_tags) && p.countries_tags.includes('en:canada'),
  };
  if (!food.n.kcal && !food.n.p && !food.n.c && !food.n.f) return null;
  const tags = Array.isArray(p.allergens_tags) ? p.allergens_tags : [];
  if (tags.length) {
    const al = Object.entries(OFF_ALLERGENS).filter(([, ts]) => ts.some((t) => tags.includes(t))).map(([k]) => k);
    if (al.length) food.allergens = al;
  }
  return food;
}

ipcMain.handle('off:barcode', async (_e, code) => {
  const clean = String(code).replace(/\D/g, '');
  const data = await getJSON(`https://world.openfoodfacts.org/api/v2/product/${clean}.json?fields=${OFF_FIELDS}`);
  if (data.status !== 1 || !data.product) return null;
  return normalizeOFF({ ...data.product, code: data.product.code || clean });
});

async function offSearchOnce(q, canadaOnly) {
  const query = canadaOnly ? `${q} countries_tags:"en:canada"` : q;
  const data = await getJSON(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(query)}&page_size=30&langs=en,fr&fields=${OFF_FIELDS}`, 8000);
  return (data.hits || []).map(normalizeOFF).filter(Boolean);
}

ipcMain.handle('off:search', async (_e, q, region) => {
  if (region === 'ca') {
    // Canadian products first, then the rest of the world (deduped).
    const [ca, world] = await Promise.allSettled([offSearchOnce(q, true), offSearchOnce(q, false)]);
    const out = [], seen = new Set();
    for (const f of [...(ca.value || []).map((x) => ({ ...x, ca: true })), ...(world.value || [])]) {
      if (!seen.has(f.id)) { seen.add(f.id); out.push(f); }
    }
    if (out.length || (ca.status === 'fulfilled' && world.status === 'fulfilled')) return out;
  } else {
    try {
      const hits = await offSearchOnce(q, false);
      if (hits.length) return hits;
    } catch { /* fall through to legacy */ }
  }
  const data = await getJSON(
    `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=30&fields=${OFF_FIELDS}`,
    10000
  );
  return (data.products || []).map(normalizeOFF).filter(Boolean);
});

/* ---- nutrient mapping (all values per 100 g) ----
   Keys: kcal p c f | fib sug asug sat trans chol sod | pot calc iron mag zinc |
         vitA(µg RAE) vitC(mg) vitD(µg) vitE(mg) vitK(µg) b12(µg) fol(µg DFE) | om3(g) caff(mg) alc(g)
   A key is only present when the source reports it, so "unknown" stays distinguishable from 0. */
const NUTRIENT_KEYS = ['kcal', 'p', 'c', 'f', 'fib', 'sug', 'asug', 'sat', 'trans', 'chol', 'sod', 'pot', 'calc', 'iron', 'mag', 'zinc', 'vitA', 'vitC', 'vitD', 'vitE', 'vitK', 'b12', 'fol', 'om3', 'caff', 'alc'];
const ROUND = { sod: 0, pot: 0, calc: 0, chol: 0, mag: 0, caff: 0, fol: 0, vitA: 0 };
const roundN = (k, v) => (ROUND[k] === 0 ? Math.round(v) : Math.round(v * 100) / 100);

// FoodData Central nutrient ids (search results)
const FDC = {
  kcal: [1008, 2047, 2048], p: [1003], c: [1005], f: [1004], fib: [1079], sug: [2000, 1063], asug: [1235],
  sat: [1258], trans: [1257], chol: [1253], sod: [1093], pot: [1092], calc: [1087], iron: [1089], mag: [1090], zinc: [1095],
  vitA: [1106], vitC: [1162], vitD: [1114], vitE: [1109], vitK: [1185], b12: [1178], fol: [1190, 1177], caff: [1057], alc: [1018],
};
// Legacy "nutrient numbers" (FDC abridged responses)
const SRNUM = {
  kcal: [208], p: [203], c: [205], f: [204], fib: [291], sug: [269], asug: [539], sat: [606], trans: [605], chol: [601], sod: [307],
  pot: [306], calc: [301], iron: [303], mag: [304], zinc: [309], vitA: [320], vitC: [401], vitD: [328], vitE: [323], vitK: [430],
  b12: [418], fol: [435, 417], caff: [262], alc: [221],
};
// Health Canada CNF nutrient_name_id
const CNFNUM = {
  kcal: [208], p: [203], c: [205], f: [204], fib: [291], sug: [269], sat: [606], trans: [605], chol: [601], sod: [307],
  pot: [306], calc: [301], iron: [303], mag: [304], zinc: [309], vitA: [814], vitC: [401], vitD: [339], vitE: [323], vitK: [430],
  b12: [418], fol: [815], om3: [868], caff: [262], alc: [221],
};

/** Build our nutrient object from an id→value map. extra(map) can fill gaps (unit conversions, sums). */
function mapNutrients(byId, spec, extra) {
  const n = {};
  for (const [k, ids] of Object.entries(spec)) {
    for (const id of ids) if (byId[id] != null && Number.isFinite(byId[id])) { n[k] = byId[id]; break; }
  }
  if (extra) extra(byId, n);
  for (const k of ['kcal', 'p', 'c', 'f']) if (n[k] == null) n[k] = 0;
  for (const k of Object.keys(n)) n[k] = roundN(k, n[k]);
  return n;
}
const sumIds = (byId, ids) => { let s = 0, any = false; for (const id of ids) if (byId[id] != null) { s += byId[id]; any = true; } return any ? s : null; };

function fdcExtras(byId, n) {
  if (n.kcal == null && byId[1062]) n.kcal = byId[1062] / 4.184;
  if (n.vitD == null && byId[1110] != null) n.vitD = byId[1110] / 40;          // IU → µg
  if (n.vitA == null && byId[1104] != null) n.vitA = byId[1104] * 0.3;          // IU → µg RAE (retinol)
  const om3 = sumIds(byId, [byId[1404] != null ? 1404 : 1270, 1278, 1272, 1280]);
  if (om3 != null) n.om3 = om3;
}
function srExtras(byId, n) {
  if (n.kcal == null && byId[268]) n.kcal = byId[268] / 4.184;
  if (n.vitD == null && byId[324] != null) n.vitD = byId[324] / 40;
  if (n.vitA == null && byId[318] != null) n.vitA = byId[318] * 0.3;
  const om3 = sumIds(byId, [851, 629, 621, 631]);
  if (om3 != null) n.om3 = om3;
}

/* ---- USDA FoodData Central ---- */
function usdaServings(f) {
  const servings = [];
  if (f.servingSize && /^(g|grm|ml|mlt)$/i.test(f.servingSizeUnit || '')) {
    const label = f.householdServingFullText ? `serving (${f.householdServingFullText})` : `serving (${f.servingSize}${f.servingSizeUnit.toLowerCase().startsWith('m') ? 'ml' : 'g'})`;
    servings.push({ label, g: num(f.servingSize) });
  }
  for (const m of f.foodMeasures || []) {
    if (m.gramWeight > 0 && m.disseminationText && !/quantity not specified/i.test(m.disseminationText)) servings.push({ label: m.disseminationText, g: num(m.gramWeight) });
  }
  for (const m of f.foodPortions || []) {
    const label = m.portionDescription || [m.amount, m.modifier].filter(Boolean).join(' ');
    if (m.gramWeight > 0 && label && !/quantity not specified/i.test(label)) servings.push({ label, g: num(m.gramWeight) });
  }
  servings.push({ label: 'g', g: 1 }, { label: 'oz', g: 28.3495 });
  return servings;
}

function normalizeUSDA(f) {
  // Search results can list the same nutrient more than once; the first occurrence is the per-100 g value.
  const byId = {};
  for (const fn of f.foodNutrients || []) {
    const id = fn.nutrientId ?? fn.nutrient?.id;
    const val = fn.value ?? fn.amount;
    if (id != null && val != null && byId[id] == null) byId[id] = num(val);
  }
  const cleanName = (f.description || '').replace(/\s+/g, ' ').trim();
  return {
    id: 'usda:' + f.fdcId,
    source: 'usda',
    dataType: f.dataType,
    name: f.dataType === 'Branded' ? cleanName.toLowerCase().replace(/\b\w/g, (ch) => ch.toUpperCase()) : cleanName,
    brand: f.brandName || f.brandOwner || '',
    barcode: f.gtinUpc || '',
    n: mapNutrients(byId, FDC, fdcExtras),
    servings: usdaServings(f),
  };
}

// Abridged single-food responses identify nutrients by legacy number instead of id.
function normalizeUSDAAbridged(d) {
  const byNum = {};
  for (const fn of d.foodNutrients || []) {
    const k = parseInt(fn.number, 10);
    if (Number.isFinite(k) && fn.amount != null && byNum[k] == null) byNum[k] = num(fn.amount);
  }
  return { n: mapNutrients(byNum, SRNUM, srExtras), name: d.description, dataType: d.dataType };
}

function usdaUrl(key, q, dataTypes, size = 30) {
  // USDA's nginx rejects bare parentheses, which encodeURIComponent leaves alone
  const enc = (s) => encodeURIComponent(s).replace(/\(/g, '%28').replace(/\)/g, '%29');
  const dt = dataTypes.map(enc).join(',');
  return `https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${encodeURIComponent(key || DEFAULT_USDA_KEY || 'DEMO_KEY')}&query=${encodeURIComponent(q)}&pageSize=${size}&dataType=${dt}`;
}

ipcMain.handle('usda:search', async (_e, q, key) => {
  // Query generic and branded separately so brand listings don't crowd out plain foods.
  // (USDA returns 400 when Survey is combined with other generic types, so it gets its own request.)
  const parts = await Promise.allSettled([
    getJSON(usdaUrl(key, q, ['Foundation', 'SR Legacy'], 12)),
    getJSON(usdaUrl(key, q, ['Survey (FNDDS)'], 10)),
    getJSON(usdaUrl(key, q, ['Branded'], 30)),
  ]);
  if (parts.every((p) => p.status === 'rejected')) throw parts[0].reason;
  const foods = parts.flatMap((p) => p.value?.foods || []);
  return foods.map(normalizeUSDA).filter((f) => f.n.kcal || f.n.p || f.n.c || f.n.f);
});

// Full nutrient profile for one food (used to fill in older log entries).
ipcMain.handle('usda:food', async (_e, fdcId, key) => {
  const d = await getJSON(`https://api.nal.usda.gov/fdc/v1/food/${encodeURIComponent(fdcId)}?format=abridged&api_key=${encodeURIComponent(key || DEFAULT_USDA_KEY || 'DEMO_KEY')}`, 12000);
  return normalizeUSDAAbridged(d);
});

// Generic (non-branded) matches, used to attach micronutrients to built-in foods.
ipcMain.handle('usda:generic', async (_e, q, key) => {
  const parts = await Promise.allSettled([
    getJSON(usdaUrl(key, q, ['Foundation', 'SR Legacy'], 8)),
    getJSON(usdaUrl(key, q, ['Survey (FNDDS)'], 5)),
  ]);
  if (parts.every((p) => p.status === 'rejected')) throw parts[0].reason;
  return parts.flatMap((p) => p.value?.foods || []).map(normalizeUSDA);
});

ipcMain.handle('usda:barcode', async (_e, code, key) => {
  const clean = String(code).replace(/\D/g, '');
  const data = await getJSON(usdaUrl(key, clean, ['Branded'], 10));
  const strip = (s) => String(s || '').replace(/^0+/, '');
  const hit = (data.foods || []).find((f) => strip(f.gtinUpc) === strip(clean));
  return hit ? normalizeUSDA(hit) : null;
});

/* ---- Health Canada: Canadian Nutrient File ---- */
const CNF = 'https://food-nutrition.canada.ca/api/canadian-nutrient-file';
const CNF_CACHE = () => path.join(app.getPath('userData'), 'cnf-foods.json');
let cnfList = null;

ipcMain.handle('cnf:list', async () => {
  if (cnfList) return cnfList;
  let cached = null;
  try { cached = JSON.parse(fs.readFileSync(CNF_CACHE(), 'utf8')); } catch { /* none yet */ }
  const fresh = cached && Date.now() - cached.t < 30 * 86400000;
  if (!fresh) {
    try {
      const data = await getJSON(`${CNF}/food/?lang=en&type=json`, 20000);
      const foods = data.map((f) => [f.food_code, f.food_description]);
      fs.mkdirSync(path.dirname(CNF_CACHE()), { recursive: true });
      fs.writeFileSync(CNF_CACHE(), JSON.stringify({ t: Date.now(), foods }));
      cached = { t: Date.now(), foods };
    } catch (e) {
      if (!cached) throw e; // offline and never cached
    }
  }
  cnfList = cached.foods;
  return cnfList;
});

ipcMain.handle('cnf:food', async (_e, id, name) => {
  const [nutr, serv] = await Promise.all([
    getJSON(`${CNF}/nutrientamount/?id=${id}&type=json&lang=en`, 15000),
    getJSON(`${CNF}/servingsize/?id=${id}&type=json&lang=en`, 15000).catch(() => []),
  ]);
  const byId = {};
  for (const x of nutr || []) if (byId[x.nutrient_name_id] == null) byId[x.nutrient_name_id] = num(x.nutrient_value);
  const n = mapNutrients(byId, CNFNUM, (m, out) => {
    if (out.vitD == null && m[324] != null) out.vitD = m[324] / 40;
    if (out.om3 == null) { const s = sumIds(m, [851, 629, 621, 631]); if (s != null) out.om3 = s; }
  });
  const servings = (serv || [])
    .filter((s) => num(s.conversion_factor_value) > 0 && !/no serving/i.test(s.measure_name))
    .map((s) => ({ label: s.measure_name.replace(/\s*=\s*\d+(\.\d+)?\s*g$/i, ''), g: Math.round(num(s.conversion_factor_value) * 1000) / 10 }));
  servings.push({ label: 'g', g: 1 }, { label: 'oz', g: 28.3495 });
  return { id: 'cnf:' + id, source: 'cnf', name: name || (nutr[0] && nutr[0].food_description) || 'CNF food', brand: 'Health Canada', barcode: '', n, servings };
});
