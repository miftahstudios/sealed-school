// UI — HUD, notebook + 8 s decipher, subtitles, photos, choices, timing bars, cards, pause/settings, endings.
// The Class of '98: exactly 13 girls (3B class list, data/documents.json incl. 13th = Winnifred Lowe).
import { touchText, touchStatus } from './touch.js';

export const REGISTER_NAMES = [
  'Ruth Calder', 'Mabel Ainsworth', 'Ivy Bramwell', 'Nora Caldwell', 'Florence Dunn', 'Hattie Ellery', 'Clara Fenwick',
  'Dora Goodwin', 'Enid Hollis', 'Beatrice Ives', 'Constance Jardine', 'Edith Kerr', 'Winnifred Lowe'
];
export const SURVIVOR_NAME = 'Layla Haddad';
const KEY_LABELS = { brass: 'Brass', key3c: 'Room 3C', spare3b: 'Room 3B', stairwell: 'Stairwell', dormitory: 'Dormitory', dining: 'Dining', science: 'Science', tower: 'Tower' };

function sleep(ms) { return new Promise(res => setTimeout(res, ms)); }
function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

export class UI {
  constructor(game) {
    this.game = game;
    this.$ = id => document.getElementById(id);
    this.subT = 0; this.subDur = 0; this.toastT = 0;
    this.choiceActive = false; this.photoActive = false;
    this.notebookOpen = false; this.selectedDoc = 0; this.decipher = 0; this.decipherActive = false;
    this.timing = { active: false, phase: 0, dir: 1, holding: false, opts: null };
    this.handlers = {};
    this._cache();
  }

  get touchOn() { return !!(this.game.touch && this.game.touch.active); }
  tt(s) { return this.touchOn ? touchText(s) : s; }
  // Re-words what is on screen when switching between keyboard and touch.
  refreshText() {
    this.updateHUD();
    if (this._tut) this.setTutorial(this._tut[0], this._tut[1]);
    this.el.tutorial.style.top = '';
    if (this.game.touch) this.game.touch._tutTop = null;
    if (this.notebookOpen) this._renderNotebook();
  }

  _cache() {
    this.el = {
      hud: this.$('hud'), title: this.$('screen-title'), warning: this.$('screen-warning'), photo: this.$('screen-photo'),
      choice: this.$('screen-choice'), notebook: this.$('screen-notebook'), pause: this.$('screen-pause'),
      settings: this.$('screen-settings'), card: this.$('screen-card'), end: this.$('screen-end'), kept: this.$('screen-kept'),
      loading: this.$('screen-loading'), fade: this.$('fx-fade'), dark: this.$('fx-dark'), flash: this.$('fx-flash'),
      camera: this.$('fx-camera'), subtitles: this.$('subtitles'), toast: this.$('toast'), prompt: this.$('prompt'),
      timing: this.$('timing'), tutorial: this.$('tutorial'), status: this.$('hud-status'), nose: this.$('fx-nose')
    };
    this.tl = this.$('timing-label'); this.th = this.$('timing-hint'); this.tz = this.$('timing-zone'); this.tm = this.$('timing-marker');
  }

  bind(h) {
    this.handlers = h;
    const on = (id, fn) => { const e = this.$(id); if (e) e.addEventListener('click', ev => { ev.preventDefault(); fn(ev); }); };
    on('btn-new', () => this.handlers.newGame && this.handlers.newGame());
    on('btn-continue', () => this.handlers.continueGame && this.handlers.continueGame());
    on('btn-title-settings', () => this.showSettings('title'));
    on('btn-warning-ok', () => this.handlers.startPrologue && this.handlers.startPrologue());
    on('btn-warning-back', () => { this.showScreen('warning', false); this.showScreen('title', true); });
    on('btn-photo-close', () => { if (this._photoResolve) { const r = this._photoResolve; this._photoResolve = null; r(); } });
    on('btn-choice-back', () => { if (this._choiceResolve) { const r = this._choiceResolve; this._choiceResolve = null; this.choiceActive = false; this.showScreen('choice', false); r(-1); } });
    on('btn-resume', () => this.handlers.resume && this.handlers.resume());
    on('btn-pause-settings', () => this.showSettings('pause'));
    on('btn-pause-title', () => this.handlers.toTitle && this.handlers.toTitle());
    on('btn-settings-close', () => this.hideSettings());
    on('btn-kept-load', () => this.handlers.loadSave && this.handlers.loadSave());
    on('btn-kept-title', () => this.handlers.toTitle && this.handlers.toTitle());
    on('btn-end-restart', () => this.handlers.newGame && this.handlers.newGame());
    on('btn-end-title', () => this.handlers.toTitle && this.handlers.toTitle());
    // settings segmented buttons
    for (const [gid, key] of [['set-scares', 'scares'], ['set-grain', 'grain'], ['set-subtitles', 'subtitles'], ['set-subsize', 'subsize'], ['set-difficulty', 'difficulty'], ['set-graphics', 'graphics']]) {
      const wrap = this.$(gid);
      if (!wrap) continue;
      wrap.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
        this.handlers.setSetting && this.handlers.setSetting(key, btn.dataset.v);
      }));
    }
    const vol = this.$('set-volume');
    if (vol) vol.addEventListener('input', () => { this.handlers.setSetting && this.handlers.setSetting('volume', Number(vol.value)); });
  }

  updateSettingsUI(s) {
    const mark = (gid, val) => { const w = this.$(gid); if (!w) return; w.querySelectorAll('button').forEach(b => b.classList.toggle('active', String(b.dataset.v) === String(val))); };
    mark('set-scares', s.scares); mark('set-grain', s.grain ? 'on' : 'off'); mark('set-subtitles', s.subtitles ? 'on' : 'off'); mark('set-subsize', s.subsize); mark('set-difficulty', s.difficulty); mark('set-graphics', this.game.lite ? 'LITE' : 'FULL');
    const vol = this.$('set-volume'); if (vol) vol.value = s.volume;
    const note = this.$('setting-note');
    if (note) note.textContent = 'REDUCED: no screen shake, sting volume capped at 50%, PEEK scares held 0.5 s longer, and a fade replaces the S-05 strobe. Timing difficulty: ' + String(s.difficulty || 'standard').toUpperCase() + '.';
    this.el.subtitles.className = 'sub-' + (s.subsize || 'medium');
  }

  showScreen(which, on) {
    const e = this.el[which];
    if (e) e.classList.toggle('hidden', !on);
  }

  showTitle(hasSave) {
    this.showScreen('title', true);
    this.showScreen('hud', false);
    this.showScreen('end', false); this.showScreen('kept', false);
    const c = this.$('btn-continue'); if (c) { c.disabled = !hasSave; c.style.opacity = hasSave ? '1' : '0.45'; }
    this.hideCard();
    this.updateSettingsUI(this.game.state.settings);
  }

  showWarning() { this.showScreen('title', false); this.showScreen('warning', true); }

  hideLoading() { this.showScreen('loading', false); }

  fmtClock(mins) {
    const m = ((mins % 1440) + 1440) % 1440;
    let h = Math.floor(m / 60), mm = Math.floor(m % 60);
    const ampm = h >= 12 ? 'PM' : 'AM';
    let hh = h % 12; if (hh === 0) hh = 12;
    return hh + ':' + String(mm).padStart(2, '0') + ' ' + ampm;
  }

  updateHUD() {
    const g = this.game, st = g.state;
    const ch = this.$('hud-chapter'); if (ch) ch.textContent = st.chapterLabel || 'THE SEALED SCHOOL';
    const obj = document.querySelector('.hud-objective-text'); if (obj && st.objective) obj.textContent = this.tt(st.objective);
    const nbObj = document.querySelector('.nb-objective'); if (nbObj && st.objective) nbObj.textContent = this.tt(st.objective);
    const wt = this.$('watch-time'); if (wt) wt.textContent = this.fmtClock(st.timeMin);
    const ht = this.$('hud-tapes'); if (ht) ht.textContent = 'TAPES ' + st.inventory.tapes.length + ' / 13';
    const hb = this.$('hud-bells'); if (hb) hb.textContent = 'BELLS ' + st.inventory.bells.length + ' / 5';
    for (const id of ['mariam', 'afrah']) {
      const s = st.sisters[id];
      const host = this.$('marks-' + id);
      if (host) {
        let html = '';
        for (let i = 0; i < 3; i++) html += '<span class="mark-print' + (i < s.mark ? ' filled' : '') + '"></span>';
        host.innerHTML = html;
      }
      const port = this.$('portrait-' + id);
      if (port) port.classList.toggle('active', st.controlled === id);
      const role = port ? port.querySelector('.portrait-role') : null;
      if (role) {
        const ctrl = id === 'mariam' ? 'researcher' : 'sound recordist';
        let r = ctrl + ' · ' + (st.controlled === id ? 'controlled' : (st.split ? 'separate' : (st.follow === 'stay' ? 'staying' : 'following')));
        if (s.cut > 0) r += ' · cut ' + Math.ceil(s.bleed) + 's';
        role.textContent = r;
      }
    }
    const pf = this.$('panic-fill'); if (pf) pf.style.width = Math.max(0, Math.min(100, st.sisters.afrah.panic)) + '%';
    const pv = this.$('panic-val'); if (pv) pv.textContent = String(Math.round(st.sisters.afrah.panic));
    const imm = this.$('immunity-label');
    if (imm) {
      const t = st.sisters.afrah.immunity;
      imm.classList.toggle('hidden', !(t > 0));
      const iv = this.$('immunity-val'); if (iv) iv.textContent = String(Math.ceil(t));
    }
    if (hb) {
      const p = st.puz.finale;
      hb.textContent = 'BELLS ' + st.inventory.bells.length + ' / 5' + ((st.chapter === 'finale' || (p && p.ringStarted)) ? ' · STRIKES ' + ((p && p.strikes) || 0) + ' / 3' : '');
    }
    const inv = this.$('hud-inventory');
    if (inv) {
      const i = st.inventory;
      let html = '<span class="inv-chip">Batteries ' + i.batteries + '</span><span class="inv-chip">Bandages ' + i.bandages + '</span>';
      for (const k of i.keys) html += '<span class="inv-chip key">' + esc(KEY_LABELS[k] || k) + ' key</span>';
      inv.innerHTML = html;
    }
  }

  setStatusLines(lines) {
    if (!this.el.status) return;
    if (lines && this.touchOn) lines = lines.map(touchStatus).filter(Boolean);
    if (!lines || !lines.length) { this.el.status.innerHTML = ''; return; }
    this.el.status.innerHTML = lines.map(l => '<span class="status-chip">' + esc(l) + '</span>').join('');
  }

  setPrompt(text, key) {
    if (!text) { this.el.prompt.classList.add('hidden'); return; }
    this.el.prompt.classList.remove('hidden');
    const pk = this.el.prompt.querySelector('.prompt-key'); if (pk) pk.textContent = this.touchOn ? (key === 'Tab' ? 'SWAP' : 'USE') : key || 'E';
    const pt = this.$('prompt-text'); if (pt) pt.textContent = this.tt(text);
  }

  setTutorial(title, html) {
    this._tut = [title, html];
    if (!title && !html) { this.el.tutorial.classList.add('hidden'); return; }
    this.el.tutorial.classList.remove('hidden');
    const t = this.$('tutorial-title'); if (t) t.textContent = title || '';
    const b = this.$('tutorial-body'); if (b) b.innerHTML = this.tt(html) || '';
  }

  subtitle(speaker, text, opts = {}) {
    if (!this.game.state.settings.subtitles) return;
    const dur = opts.duration || 3.2;
    this.currentSub = text;
    const sp = speaker ? '<span class="sub-speaker">' + esc(speaker) + '</span> ' : '';
    this.el.subtitles.innerHTML = sp + '<span class="sub-text">' + esc(text) + '</span>';
    this.el.subtitles.classList.remove('hidden');
    this.subT = dur; this.subDur = dur;
  }

  async say(speaker, text, ms = 2400) {
    this.subtitle(speaker, text, { duration: ms / 1000 });
    await sleep(ms);
  }

  toast(text, dur = 3.0) {
    this.el.toast.textContent = this.tt(text);
    this.el.toast.classList.remove('hidden');
    this.toastT = dur;
  }

  update(dt) {
    if (this.subT > 0) {
      this.subT -= dt;
      if (this.subT <= 0) { this.el.subtitles.innerHTML = ''; }
    }
    if (this.toastT > 0) {
      this.toastT -= dt;
      if (this.toastT <= 0) this.el.toast.classList.add('hidden');
    }
    const tm = this.timing;
    if (tm.active && tm.holding && tm.opts) {
      tm.phase += tm.dir * tm.opts.speed * dt;
      if (tm.phase >= 1) { tm.phase = 1; tm.dir = -1; }
      if (tm.phase <= 0) { tm.phase = 0; tm.dir = 1; }
      this.tm.style.left = (tm.phase * 100) + '%';
    }
  }

  // ---------- timing bars (calm, lockpick, bells) ----------
  startTiming(opts) {
    const o = Object.assign({ label: '', hint: 'Hold E. Let go when the marker is in the gold zone.', zoneStart: 0.42, zoneWidth: 0.16, speed: 0.9, autoHold: true }, opts);
    this.timing = { active: true, phase: 0, dir: 1, holding: !!o.autoHold, opts: o };
    this.tl.textContent = o.label; this.th.textContent = this.tt(o.hint);
    this.tz.style.left = (o.zoneStart * 100) + '%';
    this.tz.style.width = (o.zoneWidth * 100) + '%';
    this.tm.style.left = '0%';
    this.el.timing.classList.remove('hidden');
    if (this.el.hud) this.el.hud.classList.add('timing-on');
  }

  timingKey(down) {
    const tm = this.timing;
    if (!tm.active) return;
    if (down) { tm.holding = true; return; }
    if (tm.holding) this._finishTiming();
  }

  _finishTiming() {
    const tm = this.timing;
    if (!tm.active) return;
    const o = tm.opts;
    const inside = tm.phase >= o.zoneStart && tm.phase <= o.zoneStart + o.zoneWidth;
    tm.active = false; tm.holding = false;
    this.el.timing.classList.add('hidden');
    if (this.el.hud) this.el.hud.classList.remove('timing-on');
    if (o.onDone) o.onDone(inside, tm.phase);
  }

  cancelTiming() {
    const tm = this.timing;
    tm.active = false; tm.holding = false; this.el.timing.classList.add('hidden');
    if (this.el.hud) this.el.hud.classList.remove('timing-on');
  }

  runTiming(opts) {
    return new Promise(resolve => {
      const base = opts.onDone;
      this.startTiming(Object.assign({}, opts, { onDone: (ok, phase) => { if (base) base(ok, phase); resolve(ok); } }));
    });
  }

  // ---------- choice modal ----------
  choice(data) {
    return new Promise(resolve => {
      this._choiceResolve = resolve; this.choiceActive = true;
      const k = this.$('choice-title'), s = this.$('choice-sub');
      const kick = this.el.choice.querySelector('.panel-kicker');
      if (kick) kick.textContent = data.kicker || 'CHOICE';
      if (k) k.textContent = data.title || '';
      if (s) s.textContent = data.sub || '';
      const host = this.$('choice-options'); host.innerHTML = '';
      const fb = this.$('choice-feedback'); fb.textContent = ''; fb.style.display = 'none';
      (data.options || []).forEach((label, i) => {
        const b = document.createElement('button');
        b.className = 'btn choice-btn'; b.textContent = label;
        b.addEventListener('click', () => {
          if (!this._choiceResolve) return;
          this._choiceResolve = null; this.choiceActive = false;
          this.showScreen('choice', false);
          resolve(i);
        });
        host.appendChild(b);
      });
      const back = this.$('btn-choice-back');
      if (back) { back.style.display = data.canBack === false ? 'none' : ''; back.textContent = data.backLabel || 'Step back'; }
      this.showScreen('choice', true);
      if (this.game.releasePointer) this.game.releasePointer();
    });
  }

  // ---------- photo review (canvas, no external images) ----------
  drawGroupPhoto() {
    const c = this.$('group-photo'); if (!c) return;
    const g = c.getContext('2d'); const W = c.width, H = c.height;
    const grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, '#1d211d'); grd.addColorStop(0.55, '#33362f'); grd.addColorStop(1, '#141613');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    // school front and steps
    g.fillStyle = '#242822'; g.fillRect(40, 40, W - 80, 230);
    g.fillStyle = '#151914';
    for (let i = 0; i < 7; i++) g.fillRect(90 + i * 105, 80, 44, 120);
    g.fillStyle = '#2c2f29'; g.beginPath(); g.moveTo(0, 330); g.lineTo(W, 330); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(160,164,148,0.35)'; g.lineWidth = 2;
    for (let i = 0; i < 5; i++) { const y = 290 + i * 44; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    // thirteen girls in uniform holding hands, behind the sisters
    const xs = [95, 155, 215, 278, 340, 402, 464, 526, 588, 650, 710, 768, 822];
    const ys = [310, 286, 300, 278, 296, 282, 300, 280, 298, 284, 302, 288, 306];
    for (let i = 0; i < xs.length; i++) {
      const x = xs[i], y = ys[i];
      g.strokeStyle = '#101410'; g.lineWidth = 9; g.beginPath(); g.moveTo(x - 15, y + 82); g.lineTo(x + 15, y + 82); g.stroke();
      g.fillStyle = '#1b201c'; g.beginPath(); g.moveTo(x - 22, y + 22); g.lineTo(x + 22, y + 22); g.lineTo(x + 16, y + 88); g.lineTo(x - 16, y + 88); g.closePath(); g.fill();
      g.fillStyle = '#b7b7a4'; g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#8e9083'; g.beginPath(); g.arc(x, y - 4, 16, Math.PI, 0); g.fill();
      g.fillStyle = 'rgba(20,20,18,0.82)'; g.beginPath(); g.arc(x - 5, y + 1, 2.2, 0, Math.PI * 2); g.arc(x + 5, y + 1, 2.2, 0, Math.PI * 2); g.fill();
      // holding hands
      if (i < xs.length - 1) {
        g.strokeStyle = '#a9aa98'; g.lineWidth = 5; g.beginPath(); g.moveTo(x + 17, y + 46); g.lineTo(xs[i + 1] - 17, ys[i + 1] + 46); g.stroke();
      }
    }
    // foreground: the two sisters from behind, one holding up a phone
    g.fillStyle = '#0c0f0d';
    g.beginPath(); g.ellipse(300, 520, 125, 150, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(610, 510, 115, 155, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#090b09'; g.beginPath(); g.ellipse(300, 400, 52, 56, 0, 0, Math.PI * 2); g.ellipse(610, 396, 46, 52, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#191d1b'; g.fillRect(560, 360, 42, 72); g.strokeStyle = '#89928a'; g.lineWidth = 2; g.strokeRect(560, 360, 42, 72);
    // phone flashlight glare
    const lg = g.createRadialGradient(720, 470, 5, 720, 470, 220); lg.addColorStop(0, 'rgba(240,235,205,0.25)'); lg.addColorStop(1, 'rgba(240,235,205,0)');
    g.fillStyle = lg; g.fillRect(480, 240, 420, 320);
    // timestamp + grain
    g.fillStyle = 'rgba(233,228,202,0.78)'; g.font = '22px "Courier New", monospace'; g.fillText('21:07   ASHFORD HALL', 24, H - 22);
    for (let i = 0; i < 2600; i++) { const x = (i * 3797) % W, y = (i * 2113) % H; g.fillStyle = i % 2 ? 'rgba(255,255,240,0.035)' : 'rgba(0,0,0,0.05)'; g.fillRect(x, y, 2, 2); }
  }

  showPhoto() {
    this.drawGroupPhoto();
    this.photoActive = true;
    const btn = this.$('btn-photo-close'); if (btn) btn.focus();
    this.showScreen('photo', true);
    if (this.game.releasePointer) this.game.releasePointer();
    return new Promise(resolve => {
      this._photoResolve = () => { this.photoActive = false; this.showScreen('photo', false); resolve(); };
    });
  }

  closePhoto() { if (this._photoResolve) this._photoResolve(); }

  // ---------- notebook ----------
  openNotebook() {
    this.notebookOpen = true; this.decipher = 0; this.decipherActive = false;
    this._renderNotebook();
    this.showScreen('notebook', true);
    if (this.game.releasePointer) this.game.releasePointer();
  }
  closeNotebook() {
    this.notebookOpen = false; this.decipherActive = false;
    this.showScreen('notebook', false);
  }
  notebookMove(d) {
    const docs = this.game.state.docs;
    if (!docs.length) return;
    this.selectedDoc = (this.selectedDoc + d + docs.length) % docs.length;
    this.decipher = 0; this._renderNotebook();
  }
  notebookSelect(i) { this.selectedDoc = i; this.decipher = 0; this._renderNotebook(); }
  _escapeDoc(body) { return esc(body).replace(/\n/g, '<br>'); }
  _renderNotebook() {
    const g = this.game, st = g.state;
    // Honest run status: tapes X/13, bells, Marks per sister, and (in the Finale) strikes.
    const nbinv = this.$('nb-inventory');
    if (nbinv) {
      const p = st.puz.finale || {};
      const marks = 'MARKS — Mariam ' + (st.sisters.mariam.mark || 0) + '/3 · Afrah ' + (st.sisters.afrah.mark || 0) + '/3';
      let html = '<span class="inv-chip">TAPES ' + st.inventory.tapes.length + ' / 13</span><span class="inv-chip">BELLS ' + st.inventory.bells.length + ' / 5</span><span class="inv-chip">' + esc(marks) + '</span>';
      if (st.chapter === 'finale' || p.strikes != null) html += '<span class="inv-chip">STRIKES ' + ((p && p.strikes) || 0) + ' / 3</span>';
      if (st.chapter === 'finale') html += '<span class="inv-chip key">REGISTER ORDER: 1 Lesson · 2 Study · 3 Wake · 4 Dinner · 5 Lab</span>';
      nbinv.innerHTML = html;
    }
    const list = this.$('nb-doc-list');
    const docs = st.docs;
    if (this.selectedDoc >= docs.length) this.selectedDoc = Math.max(0, docs.length - 1);
    if (list) {
      if (!docs.length) list.innerHTML = '<div class="nb-empty">No documents collected yet.</div>';
      else list.innerHTML = docs.map((id, i) => {
        const d = g.docsData[id]; if (!d) return '';
        const dec = st.decoded.indexOf(id) >= 0;
        return '<button class="nb-doc-item' + (i === this.selectedDoc ? ' selected' : '') + '" data-i="' + i + '"><span class="nb-doc-name">' + esc(d.name || id) + '</span><span class="nb-doc-state">' + (dec ? 'read' : (d.shorthand ? '▙▚' : 'read')) + '</span></button>';
      }).join('');
      list.querySelectorAll('.nb-doc-item').forEach(b => b.addEventListener('click', () => this.notebookSelect(Number(b.dataset.i))));
    }
    const title = this.$('nb-doc-title'), body = this.$('nb-doc-body'), wrap = this.$('nb-decipher-wrap'), fill = this.$('nb-decipher-fill'), lab = this.$('nb-decipher-label'), status = this.$('nb-status');
    const id = docs[this.selectedDoc]; const d = id ? g.docsData[id] : null;
    if (!d) {
      if (title) title.textContent = 'Select a document';
      if (body) body.textContent = this.tt('Documents found during the investigation appear here. Hold E for 8 seconds as Mariam to decipher a shorthand or damaged page.');
      if (wrap) wrap.classList.add('hidden'); if (status) status.textContent = '';
      return;
    }
    const decoded = st.decoded.indexOf(id) >= 0;
    const needs = !!d.shorthand && !decoded;
    if (title) title.textContent = (d.name || id) + (decoded ? ' · deciphered' : '');
    let text;
    if (needs) text = (d.shorthand || '') + '\n\n[Shorthand. ' + (st.controlled === 'mariam' ? 'Hold E to decipher (8 seconds).' : 'Mariam must read this. Swap to Mariam (Tab).') + ']';
    else text = (d.body || '') + (decoded ? '\n\n[Deciphered by Mariam.]' : '');
    if (body) body.innerHTML = this._escapeDoc(needs ? this.tt(text) : text);
    if (wrap) wrap.classList.toggle('hidden', !needs);
    if (needs) {
      const p = Math.min(8, this.decipher);
      if (fill) fill.style.width = (p / 8 * 100) + '%';
      if (lab) lab.textContent = this.decipherActive ? ('Deciphering… ' + Math.max(0, 8 - p).toFixed(1) + ' s') : this.tt('Hold E to decipher · ' + (8 - p).toFixed(1) + ' s remaining');
    }
    if (status) status.textContent = decoded ? 'Transcription saved to the notebook.' : (needs && st.controlled !== 'mariam' ? 'Only Mariam can decipher this.' : '');
  }
  tickDecipher(dt) {
    const g = this.game, st = g.state;
    const id = st.docs[this.selectedDoc]; const d = id ? g.docsData[id] : null;
    if (!d || !d.shorthand || st.decoded.indexOf(id) >= 0 || st.controlled !== 'mariam') return;
    this.decipherActive = true;
    this.decipher += dt;
    if (this.decipher >= 8.0) {
      this.decipher = 8.0; this.decipherActive = false;
      st.decoded.push(id);
      if (g.audio) g.audio.event('pickup');
      this.toast('Page deciphered: ' + d.name);
    }
    this._renderNotebook();
  }
  pauseDecipher() {
    if (!this.decipherActive) return;
    this.decipherActive = false;
    const lab = this.$('nb-decipher-label'); if (lab) lab.textContent = this.tt('Paused · hold E to continue (' + Math.max(0, 8 - this.decipher).toFixed(1) + ' s remaining)');
  }

  // ---------- cards / cutscene text ----------
  async card(data) {
    this.showCard(data);
    const dur = data.duration != null ? data.duration : 2600;
    if (dur > 0) { await sleep(dur); this.hideCard(); }
  }
  showCard(data) {
    const k = this.$('card-kicker'), m = this.$('card-main'), s = this.$('card-small');
    if (k) k.textContent = data.kicker || '';
    if (m) m.innerHTML = data.main || '';
    if (s) s.innerHTML = data.small || '';
    this.el.card.classList.remove('hidden');
    this.el.card.classList.toggle('card-dim', !!data.dim);
    this.el.card.classList.toggle('card-blood', !!data.blood);
  }
  hideCard() { if (this.el.card) this.el.card.classList.add('hidden'); }

  // ---------- pause / settings ----------
  showPause(on) { this.showScreen('pause', on); }
  showSettings(from) {
    this._settingsFrom = from;
    this.showScreen('settings', true);
    if (from === 'pause') this.showScreen('pause', false);
    if (from === 'title') this.showScreen('title', false);
  }
  hideSettings() {
    this.showScreen('settings', false);
    if (this._settingsFrom === 'pause') this.showScreen('pause', true);
    else this.showScreen('title', true);
  }

  setCameraOverlay(on, code, batt) {
    this.el.camera.classList.toggle('hidden', !on);
    const cc = this.$('cam-code'); if (cc) cc.textContent = code || 'AF-01';
    const cb = this.$('cam-batt'); if (cb) cb.textContent = 'BATT ' + Math.max(0, Math.round(batt)) + '%';
    const ct = this.$('cam-time'); if (ct) ct.textContent = this.fmtClock(this.game.state.timeMin).replace(' AM', '').replace(' PM', '') + ':00';
  }

  // ---------- endings ----------
  showEnding(d) {
    this.showScreen('hud', false); this.showCard && this.hideCard();
    for (const k of ['title', 'warning', 'photo', 'choice', 'notebook', 'pause', 'settings', 'kept', 'card']) this.showScreen(k, false);
    const inner = this.el.end.querySelector('.end-inner');
    if (inner) {
      let regHtml = '';
      if (d.register && d.register.names) {
        regHtml = '<div class="register-page"><div class="register-head">ASHFORD HALL ACADEMY FOR GIRLS<br><span>' + esc(d.register.title || 'REGISTER OF THE SEALED CLASS · 1998') + '</span></div><div class="register-lines">' +
          d.register.names.map(n => '<div class="reg-line' + (d.register.extraName === n ? ' reg-extra' : '') + '">' + esc(n) + '</div>').join('') + '</div></div>';
      }
      inner.innerHTML = '<div class="panel-kicker">' + esc(d.kicker || 'ASHFORD HALL ACADEMY · TANNOY') + '</div>' + regHtml +
        '<div class="end-tannoy">' + (d.tannoy || []).map(t => '<div>' + esc(t) + '</div>').join('') + '</div>' +
        '<h2>' + esc(d.title || '') + '</h2>' +
        '<div class="end-epilogue">' + (d.paragraphs || []).map(p => '<p>' + esc(p) + '</p>').join('') + '</div>' +
        '<div id="end-stats">' + esc(d.stats || '') + '</div>' +
        '<div class="row center"><button id="btn-end-restart" class="btn primary">RESTART</button><button id="btn-end-title" class="btn">TITLE</button></div>';
      const b1 = inner.querySelector('#btn-end-restart'), b2 = inner.querySelector('#btn-end-title');
      if (b1) b1.addEventListener('click', () => this.handlers.newGame && this.handlers.newGame());
      if (b2) b2.addEventListener('click', () => this.handlers.toTitle && this.handlers.toTitle());
    }
    this.showScreen('end', true);
    // clear leftover message below the static header (old markup replaced above)
  }

  showKeptBack(name, opts = {}) {
    this.showScreen('hud', false);
    this.el.kept.classList.remove('hidden');
    const lines = this.el.kept.querySelector('.register-lines');
    if (lines) {
      lines.innerHTML = REGISTER_NAMES.map(n => '<div class="reg-line">' + esc(n) + '</div>').join('') +
        (name ? '<div class="reg-line reg-extra">' + esc(name) + '</div>' : '');
    }
    const kn = this.$('kept-name'); if (kn) kn.textContent = name ? '“' + name + '”' : '';
    const kt = this.$('kept-text');
    if (kt) kt.textContent = opts.text || 'KEPT BACK.';
    const sub = this.el.kept.querySelector('.register-head');
    if (sub) sub.innerHTML = 'ASHFORD HALL ACADEMY FOR GIRLS<br><span>' + esc(opts.registerTitle || 'REGISTER OF THE SEALED CLASS · 1998') + '</span>';
    const load = this.$('btn-kept-load'); if (load) load.disabled = !this.game.save.hasSave();
  }
}

export { sleep };
