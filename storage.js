'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { validateState } = require('./state-validation');
const { merge } = require('./state-merge');

function writeAtomic(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${crypto.randomUUID()}.tmp`;
  let fd;
  try {
    fd = fs.openSync(tmp, 'wx', 0o600);
    fs.writeFileSync(fd, text, 'utf8');
    fs.fsyncSync(fd);
    fs.closeSync(fd); fd = undefined;
    fs.renameSync(tmp, file);
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
    fs.rmSync(tmp, { force: true });
  }
}

const fingerprint = (data) => {
  const stable = (v) => Array.isArray(v) ? v.map(stable) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, stable(v[k])])) : v;
  return crypto.createHash('sha256').update(JSON.stringify(stable(data))).digest('hex');
};
const summarize = (d) => d ? { savedAt: d.savedAt || 0, device: d.savedByName || 'Unknown device', days: Object.keys(d.log).length, weighIns: Object.keys(d.weights).length } : null;
const providerOf = (dir) => /my drive|google ?drive/i.test(dir) ? 'Google Drive' : /onedrive/i.test(dir) ? 'OneDrive' : /dropbox/i.test(dir) ? 'Dropbox' : 'Folder';

function createStore({ userDir, hostname, namespace = 'MacroTrack Revised', now = Date.now }) {
  const dataFile = path.join(userDir, 'macrotrack-data.json');
  const configFile = path.join(userDir, 'macrotrack-config.json');
  const backupDir = path.join(userDir, 'backups');
  let cfg;
  let loadBlocked = false;
  // The copy of the data file this app last read or wrote. If the file differs from it, another app
  // (the Chronus panel) changed it, and our next save merges instead of overwriting.
  let base = null, baseFp = null;
  const setBase = (d) => { base = d ? JSON.parse(JSON.stringify(d)) : null; baseFp = d ? fingerprint(d) : null; };
  function config() {
    if (!cfg) {
      if (fs.existsSync(configFile)) {
        cfg = JSON.parse(fs.readFileSync(configFile, 'utf8'));
        if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg)) throw new Error('Settings file is damaged');
      } else cfg = {};
      if (!cfg.deviceId) { cfg.deviceId = crypto.randomUUID(); saveConfig(); }
    }
    return cfg;
  }
  function saveConfig() { writeAtomic(configFile, JSON.stringify(cfg)); }
  const cloudDir = () => config().syncDir ? path.join(config().syncDir, namespace) : null;
  const cloudFile = () => cloudDir() ? path.join(cloudDir(), 'macrotrack-data.json') : null;
  function read(file) {
    if (!file || !fs.existsSync(file)) return null;
    return validateState(JSON.parse(fs.readFileSync(file, 'utf8')));
  }
  function status() {
    const c = config();
    return c.syncDir ? { enabled: true, dir: c.syncDir, folder: cloudDir(), provider: providerOf(c.syncDir), available: fs.existsSync(c.syncDir), lastSyncAt: c.lastSyncAt || null, error: c.lastError || null, device: hostname } : { enabled: false, device: hostname };
  }
  function backup(data, reason = 'before-replace', dir = backupDir) {
    if (!data) return;
    // Unique names retain both versions even when several replacements happen in one second.
    const stamp = `${new Date(now()).toISOString().replace(/[:.]/g, '-')}-${crypto.randomUUID().slice(0, 8)}-${reason}`;
    writeAtomic(path.join(dir, `macrotrack-${stamp}.json`), JSON.stringify(data));
  }
  function daily(data, dir = backupDir) {
    const d = new Date(now());
    const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const file = path.join(dir, `macrotrack-${day}.json`);
    if (!fs.existsSync(file)) writeAtomic(file, JSON.stringify(data));
    // Retention applies only to daily copies; recovery/conflict/manual snapshots are retained.
    const all = fs.readdirSync(dir).filter((f) => /^macrotrack-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
    for (const f of all.slice(0, -30)) fs.rmSync(path.join(dir, f));
  }
  function ack(data) { const c = config(); c.lastSyncedHash = fingerprint(data); c.lastSyncedVersion = data.savedAt || 0; c.lastError = null; saveConfig(); }
  function load() {
    let local;
    try { local = read(dataFile); }
    catch (e) {
      loadBlocked = true;
      return { data: null, source: 'error', loadError: `Your local data could not be read. It has been left untouched. Restore a backup or import a valid file. ${e.message}` };
    }
    let remote;
    try { remote = read(cloudFile()); }
    catch (e) { const c = config(); c.lastError = `Cloud copy could not be read: ${e.message}`; saveConfig(); setBase(local); return { data: local, source: local ? 'local' : 'none' }; }
    setBase(local);
    if (!remote) return { data: local, source: local ? 'local' : 'none' };
    if (!local) { writeAtomic(dataFile, JSON.stringify(remote)); ack(remote); setBase(remote); return { data: remote, source: 'cloud' }; }
    const c = config(), lh = fingerprint(local), rh = fingerprint(remote);
    if (lh === rh) { ack(remote); return { data: local, source: 'local' }; }
    if (rh === c.lastSyncedHash) return { data: local, source: 'local' };
    if (lh === c.lastSyncedHash) {
      backup(local, 'before-sync');
      writeAtomic(dataFile, JSON.stringify(remote)); ack(remote); setBase(remote);
      return { data: remote, source: 'cloud' };
    }
    return { data: local, conflict: { local: summarize(local), cloud: summarize(remote) } };
  }
  function save(data, { replace = false } = {}) {
    validateState(data);
    if (loadBlocked && !replace) throw new Error('Saving is blocked to protect unreadable data. Import or restore a valid backup first.');
    if (replace && fs.existsSync(dataFile)) {
      // Preserve even unreadable bytes before an explicit recovery/import/reset.
      const bytes = fs.readFileSync(dataFile);
      writeAtomic(path.join(backupDir, `macrotrack-${now()}-${crypto.randomUUID().slice(0, 8)}-before-replace.json`), bytes);
    }
    const c = config();
    data = JSON.parse(JSON.stringify(data));
    data.savedAt = Math.max(now(), (data.savedAt || 0) + 1);
    data.savedBy = c.deviceId; data.savedByName = hostname;
    // Preserve yesterday's last working state before today's first mutation.
    const previous = !loadBlocked ? read(dataFile) : null;
    if (previous) daily(previous);
    // Another app changed the file since we last read it: keep its changes.
    let merged = false;
    if (!replace && previous && base && fingerprint(previous) !== baseFp) {
      const savedAt = data.savedAt;
      data = merge(base, previous, data);
      data.savedAt = Math.max(savedAt, (previous.savedAt || 0) + 1);
      validateState(data);
      merged = true;
    }
    writeAtomic(dataFile, JSON.stringify(data));
    setBase(data);
    loadBlocked = false;
    daily(data);
    const result = { savedAt: data.savedAt, localSaved: true, ...(merged ? { merged: data } : {}) };
    const file = cloudFile();
    if (file) {
      try {
        if (!fs.existsSync(c.syncDir)) throw new Error('Sync folder is unavailable');
        const remote = read(file);
        if (remote && fingerprint(remote) !== c.lastSyncedHash) {
          c.lastError = 'Changes from another computer are waiting'; saveConfig();
          return { ...status(), ...result, remote: summarize(remote) };
        }
        writeAtomic(file, JSON.stringify(data));
        ack(data); c.lastSyncAt = now();
        try { daily(data, path.join(cloudDir(), 'Backups')); } catch (e) { c.lastError = `Saved, but cloud backup failed: ${e.message}`; }
      } catch (e) { c.lastError = e.message; }
      saveConfig();
    }
    return { ...status(), ...result };
  }
  function enable(dir) {
    if (typeof dir !== 'string' || !path.isAbsolute(dir) || !fs.statSync(dir).isDirectory()) throw new Error('Choose an existing absolute folder path');
    fs.mkdirSync(path.join(dir, namespace), { recursive: true });
    const c = config(); c.syncDir = dir; c.lastSyncedHash = null; c.lastError = null; saveConfig();
    const remote = read(cloudFile()), local = read(dataFile);
    // Any differing existing copy deserves a choice, regardless of its clock.
    return { status: status(), cloud: summarize(remote), local: summarize(local), cloudNewer: !!remote && (!local || fingerprint(remote) !== fingerprint(local)) };
  }
  function disable() { const c = config(); c.syncDir = null; c.lastSyncedHash = null; saveConfig(); return status(); }
  function pull() {
    const remote = read(cloudFile()); if (!remote) return null;
    backup(read(dataFile), 'before-sync');
    writeAtomic(dataFile, JSON.stringify(remote)); ack(remote); setBase(remote); loadBlocked = false;
    return remote;
  }
  function keepLocal() {
    const remote = read(cloudFile());
    // The discarded cloud version gets its own local recovery copy BEFORE acknowledgement.
    backup(remote, 'discarded-cloud');
    if (remote) ack(remote); else { config().lastSyncedHash = null; saveConfig(); }
    return true;
  }
  function backups() {
    const list = [];
    for (const [where, dir] of [['This computer', backupDir], ['Cloud', cloudDir() && path.join(cloudDir(), 'Backups')]]) {
      if (!dir) continue;
      try {
        for (const name of fs.readdirSync(dir).filter((f) => /^macrotrack-.*\.json$/.test(f))) {
          const file = path.join(dir, name), st = fs.statSync(file);
          if (st.isFile()) list.push({ where, file, name, size: st.size, mtime: st.mtimeMs });
        }
      } catch (e) { if (e.code !== 'ENOENT' && where === 'This computer') throw e; }
    }
    return list.sort((a, b) => b.mtime - a.mtime);
  }
  function readBackup(file) {
    if (typeof file !== 'string' || !/^macrotrack-.*\.json$/.test(path.basename(file))) return null;
    // Resolve symlinks and require an exact parent; prefix checks accept backups-evil/.
    try {
      const real = fs.realpathSync(file);
      const dirs = [backupDir, cloudDir() && path.join(cloudDir(), 'Backups')].filter(Boolean);
      if (!dirs.some((d) => fs.existsSync(d) && path.dirname(real) === fs.realpathSync(d))) return null;
      return read(real);
    } catch { return null; }
  }
  function backupNow() { const local = read(dataFile); if (local) backup(local, 'manual'); return !!local; }
  /** The data file changed and it wasn't us: return the new contents (validated), else null. */
  function localChange() {
    if (loadBlocked || !baseFp) return null;
    try { const d = read(dataFile); return d && fingerprint(d) !== baseFp ? d : null; } catch { return null; }
  }
  function remoteChange() {
    try { const d = read(cloudFile()); return d && fingerprint(d) !== config().lastSyncedHash ? summarize(d) : null; }
    catch { return null; }
  }
  return { dataFile, backupDir, config, saveConfig, cloudDir, cloudFile, status, load, save, enable, disable, pull, keepLocal, backups, readBackup, backupNow, remoteChange, localChange };
}

module.exports = { createStore, writeAtomic, fingerprint, summarize };
