// Touch controls — floating stick, drag-to-look and buttons. Buttons send the same key codes as the keyboard,
// so every rule in main.js (locks, cutscenes, timing bars) applies to both. Add ?touch=1 to the URL to force them on.

const KEY_NAMES = { E: 'USE', R: 'MIC', Q: 'LISTEN', J: 'NOTES', C: 'CROUCH', TAB: 'SWAP', ENTER: 'SKIP' };
const STICK_RADIUS = 46;      // px of travel from centre to rim
const STICK_DEADZONE = 0.22;
const LOOK_SCALE = 2.3;       // touch pixels → mouse pixels

// Rewrites keyboard wording ("Press E", "<kbd>F</kbd>") to name the on-screen buttons.
export function touchText(s) {
  if (!s) return s;
  return String(s)
    .replace(/Move with .*?capture it\)\./, 'Drag on the left side of the screen to move. Drag on the right side to look.')
    .replace(/Use <kbd>W<\/kbd> \/ <kbd>S<\/kbd> to crawl/, 'Push the stick up or down to crawl')
    .replace(/ \(<kbd>W<\/kbd>\)/g, '')
    .replace('camera F for', 'CAMERA for').replace('ENTER skips', 'SKIP skips')
    .replace(/W ?\/ ?S (?:to )?move/, 'Use the stick to move')
    .replace(/then close it with <kbd>J<\/kbd>/, 'then tap CLOSE')
    .replace(/([Hh])old E for 8 seconds as Mariam to decipher/, '$1old DECIPHER for 8 seconds as Mariam to read')
    .replace(/([Hh])old E to (decipher|continue)/g, (m, h, w) => h + 'old DECIPHER' + (w === 'continue' ? ' to continue' : ''))
    .replace(/([Hh]old )(<kbd>)?F\b/g, '$1$2TORCH')
    .replace(/(<kbd>|[Pp]ress |\()F(?=<\/kbd>|\)|\b)/g, '$1CAMERA')
    .replace(/<kbd>(E|R|Q|J|C|Tab|ENTER)<\/kbd>/g, (m, k) => '<kbd>' + KEY_NAMES[k.toUpperCase()] + '</kbd>')
    .replace(/\b([Pp]ress|[Hh]old) (E|R|Q|J|C|Tab)\b/g, (m, v, k) => v + ' ' + KEY_NAMES[k.toUpperCase()])
    .replace(/\((E|R|Q|J|C|Tab)\)/g, (m, k) => '(' + KEY_NAMES[k.toUpperCase()] + ')');
}

// Status chips sit next to the buttons, so they only need the state, not the key.
export function touchStatus(line) {
  if (/^Q hold/.test(line)) return null;
  return touchText(line).replace(/ \((MIC|CAMERA|hold TORCH)\)$/, '');
}

export class TouchControls {
  constructor(game) {
    this.game = game;
    this.primary = /[?&]touch=1\b/.test(location.search) || window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    this.active = false;
    this.shown = false;
    this.stick = null;        // { id, x, y }
    this.look = null;         // { id, x, y }
    this.held = new Map();    // pointerId → { code, el }
    this.buttons = [];
    this._build();
    this._bind();
    this.setActive(this.primary);
  }

  _build() {
    const root = document.createElement('div');
    root.id = 'touch-ui';
    root.innerHTML =
      '<div id="touch-look"></div><div id="touch-move"><div id="touch-stick"><div id="touch-knob"></div></div></div>' +
      '<div id="touch-top"></div><div id="touch-pad"><div class="touch-row" id="touch-extra"></div><div class="touch-row" id="touch-main"></div></div>';
    document.getElementById('app').appendChild(root);
    this.root = root;
    this.stickEl = root.querySelector('#touch-stick');
    this.knobEl = root.querySelector('#touch-knob');
    const g = this.game, st = () => g.state, f = () => g.state.flags;
    const add = (host, label, code, opts = {}) => {
      const el = document.createElement('button');
      el.type = 'button'; el.className = 'touch-btn ' + (opts.cls || ''); el.textContent = label;
      root.querySelector(host).appendChild(el);
      const b = Object.assign({ el, code, label }, opts);
      this.buttons.push(b);
      el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this._press(b, e.pointerId); });
      return b;
    };
    add('#touch-top', 'PAUSE', 'Escape');
    add('#touch-top', 'NOTES', 'KeyJ', { when: () => f().notebook });
    add('#touch-top', 'SWAP', 'Tab', { when: () => !st().split });
    add('#touch-top', 'STAY', 'KeyG', { when: () => !st().split, text: () => (st().follow === 'follow' ? 'STAY' : 'FOLLOW') });
    add('#touch-extra', 'SKIP', 'Enter', { when: () => { const c = g.currentChapter; return !!(c && c.ch === 'prologue' && c.puz.step === 5 && c.puz.replayIntro); } });
    add('#touch-extra', 'BANDAGE', 'KeyB', { when: () => st().inventory.bandages > 0 && (st().sisters.mariam.cut > 0 || st().sisters.afrah.cut > 0) });
    add('#touch-extra', 'MIC', 'KeyR', { when: () => f().mic, on: () => st().micOn });
    add('#touch-extra', 'LISTEN', 'KeyQ', { when: () => f().listenUnlocked && st().controlled === 'mariam', on: () => g.listening });
    add('#touch-extra', 'TORCH', 'KeyF', { cls: 'wind', when: () => f().torch && st().controlled === 'mariam', on: () => st().torchOn, fill: () => g.torchWind / 2 });
    add('#touch-extra', 'CAMERA', 'KeyF', { when: () => f().camera && st().controlled === 'afrah', on: () => st().cameraOn });
    add('#touch-main', 'CROUCH', 'KeyC', { toggle: true, on: () => g.input.keys.KeyC });
    add('#touch-main', 'RUN', 'ShiftLeft', { toggle: true, on: () => g.input.keys.ShiftLeft });
    add('#touch-main', 'USE', 'KeyE', { cls: 'use', on: () => g.ui.timing.active || !g.ui.el.prompt.classList.contains('hidden') });
    // The notebook covers the pad, so it has its own two buttons (index.html).
    this.nbDecipher = document.getElementById('btn-nb-decipher');
    const nbClose = document.getElementById('btn-nb-close');
    this.nbDecipher.addEventListener('pointerdown', e => { e.preventDefault(); this._press({ el: this.nbDecipher, code: 'KeyE' }, e.pointerId); });
    nbClose.addEventListener('click', () => this._key('KeyJ', true));
  }

  _bind() {
    const start = (zone, slot) => this.root.querySelector(zone).addEventListener('pointerdown', e => {
      e.preventDefault();
      if (this[slot]) return;
      this[slot] = { id: e.pointerId, x: e.clientX, y: e.clientY };
      if (slot === 'stick') { this._placeStick(e.clientX, e.clientY); this._moveStick(e.clientX, e.clientY); }
    });
    start('#touch-move', 'stick'); start('#touch-look', 'look');
    window.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') this.setActive(true); }, true);
    window.addEventListener('pointermove', e => {
      if (this.stick && e.pointerId === this.stick.id) this._moveStick(e.clientX, e.clientY);
      else if (this.look && e.pointerId === this.look.id) {
        this.game.player.onMouseMove((e.clientX - this.look.x) * LOOK_SCALE, (e.clientY - this.look.y) * LOOK_SCALE);
        this.look.x = e.clientX; this.look.y = e.clientY;
      }
    });
    const end = e => this._release(e.pointerId);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    window.addEventListener('blur', () => this.releaseAll());
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden || !this.active) return;
      this.releaseAll();
      const g = this.game;
      if (g.mode === 'playing' && !g.state.pausedByModal) g.togglePause(true);
    });
    // A long press must not open the browser's menu over the game.
    window.addEventListener('contextmenu', e => { if (this.active) e.preventDefault(); });
    // A real keyboard (tablet with a keyboard, touch laptop) takes over until the next touch.
    window.addEventListener('keydown', e => { if (/^(Key|Arrow|Shift|Tab)/.test(e.code)) this.setActive(false); }, true);
  }

  setActive(on) {
    if (on === this.active) return;
    this.active = on;
    document.body.classList.toggle('touch', on);
    if (on) this.game.releasePointer(); else { this.releaseAll(); this._show(false); }
    this.game.ui.refreshText();
  }

  // Called from a tap on BEGIN / CONTINUE: browsers only allow fullscreen from a tap. iPhones do not support it.
  goFullscreen() {
    const el = document.documentElement;
    if (!this.active || !el.requestFullscreen || document.fullscreenElement) return;
    el.requestFullscreen({ navigationUI: 'hide' })
      .then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'))
      .catch(() => {});
  }

  _key(code, down) {
    const e = { code, repeat: false, preventDefault() {} };
    if (down) this.game.onKeyDown(e); else this.game.onKeyUp(e);
  }

  _press(b, id) {
    const keys = this.game.input.keys;
    if (b.toggle) {
      const on = !keys[b.code];
      keys.KeyC = false; keys.ShiftLeft = false;   // crouch and run cancel each other
      keys[b.code] = on;
      return;
    }
    if ([...this.held.values()].some(h => h.code === b.code)) return;
    this.held.set(id, { code: b.code, el: b.el });
    b.el.classList.add('down');
    this._key(b.code, true);
  }

  _release(id) {
    if (this.stick && this.stick.id === id) this._dropStick();
    if (this.look && this.look.id === id) this.look = null;
    const h = this.held.get(id);
    if (h) { this.held.delete(id); h.el.classList.remove('down'); this._key(h.code, false); }
    if (this.active) this.game.audio.resume();
  }

  releaseAll() {
    for (const id of [...this.held.keys()]) this._release(id);
    this.look = null;
    this._dropStick();
  }

  _placeStick(x, y) {
    this.stickEl.classList.add('live');
    this.stickEl.style.left = x + 'px'; this.stickEl.style.top = y + 'px'; this.stickEl.style.bottom = 'auto';
  }

  _moveStick(x, y) {
    let dx = (x - this.stick.x) / STICK_RADIUS, dy = (y - this.stick.y) / STICK_RADIUS;
    const len = Math.hypot(dx, dy);
    if (len > 1) { dx /= len; dy /= len; }
    this.knobEl.style.transform = 'translate(' + dx * STICK_RADIUS + 'px,' + dy * STICK_RADIUS + 'px)';
    this.game.input.move = len > STICK_DEADZONE ? { f: -dy, r: dx } : null;
  }

  _dropStick() {
    this.stick = null;
    this.game.input.move = null;
    this.game.input.keys.ShiftLeft = false;        // running ends when the thumb lifts
    this.stickEl.classList.remove('live');
    this.stickEl.removeAttribute('style'); this.knobEl.style.transform = '';
  }

  _show(on) {
    if (on === this.shown) return;
    this.shown = on;
    this.root.classList.toggle('on', on);
  }

  update() {
    if (!this.active) return;
    const g = this.game;
    const on = g.mode === 'playing' && !g.state.pausedByModal;
    // Anything held when a menu or cutscene opens is let go, except DECIPHER, which lives in the notebook.
    if (!on && this.shown) this.releaseAll();
    this._show(on);
    if (g.ui.notebookOpen) {
      const canRead = g.state.controlled === 'mariam' && !document.getElementById('nb-decipher-wrap').classList.contains('hidden');
      this.nbDecipher.classList.toggle('hidden', !canRead);
    }
    if (!on) return;
    for (const b of this.buttons) {
      const vis = !b.when || !!b.when();
      if (vis !== b.vis) { b.vis = vis; b.el.classList.toggle('hidden', !vis); }
      if (!vis) continue;
      const lit = !!(b.on && b.on());
      if (lit !== b.lit) { b.lit = lit; b.el.classList.toggle('lit', lit); }
      if (b.text) { const t = b.text(); if (t !== b.label) { b.label = t; b.el.textContent = t; } }
      if (b.fill) b.el.style.setProperty('--fill', Math.round(Math.min(1, b.fill()) * 100) + '%');
    }
    // The tutorial box sits under the objective, whose height depends on its text.
    const obj = document.getElementById('hud-objective');
    const top = obj.offsetTop + obj.offsetHeight + 6;
    if (top !== this._tutTop) { this._tutTop = top; g.ui.el.tutorial.style.top = top + 'px'; }
  }
}
