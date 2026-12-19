// SaveSys — one manual save slot (the staff-room telephone).
const KEY = 'sealedSchool.save.v1';
const PREF_KEY = 'sealedSchool.prefs.v1';
const META_KEY = 'sealedSchool.meta.v1';

export class SaveSys {
  constructor() {
    this.available = this._testStorage();
  }

  _testStorage() {
    try { localStorage.setItem('__ss_test', '1'); localStorage.removeItem('__ss_test'); return true; }
    catch (e) { return false; }
  }

  hasSave() {
    if (!this.available) return false;
    try { return !!localStorage.getItem(KEY); } catch (e) { return false; }
  }

  save(snapshot) {
    if (!this.available) return false;
    try {
      localStorage.setItem(KEY, JSON.stringify({ version: 1, savedAt: Date.now(), state: snapshot }));
      return true;
    } catch (e) { return false; }
  }

  load() {
    if (!this.available) return null;
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      const obj = JSON.parse(raw);
      if (!obj || obj.version !== 1 || !obj.state) return null;
      return obj.state;
    } catch (e) { return null; }
  }

  clear() { try { localStorage.removeItem(KEY); } catch (e) {} }

  loadPrefs() {
    try { return JSON.parse(localStorage.getItem(PREF_KEY) || 'null'); } catch (e) { return null; }
  }

  savePrefs(p) { try { localStorage.setItem(PREF_KEY, JSON.stringify(p)); } catch (e) {} }

  getMeta() {
    try { return JSON.parse(localStorage.getItem(META_KEY) || '{}'); } catch (e) { return {}; }
  }

  setMeta(m) { try { localStorage.setItem(META_KEY, JSON.stringify(m)); } catch (e) {} }
}
