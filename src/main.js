// THE SEALED SCHOOL — main game loop, state, input, saving and chapter routing.
import * as THREE from 'three';
import { World } from './world.js';
import { Player } from './player.js';
import { Sisters } from './sisters.js';
import { Vane } from './vane.js';
import { AudioSys } from './audio.js';
import { SaveSys } from './save.js';
import { ScaresEngine } from './scares.js';
import { Items } from './items.js';
import { UI } from './ui.js';
import { TouchControls } from './touch.js';
import { Prologue } from './chapters/prologue.js';
import { Chapter1 } from './chapters/chapter1.js';
import { Chapter2 } from './chapters/chapter2.js';
import { Chapter3 } from './chapters/chapter3.js';
import { Chapter4 } from './chapters/chapter4.js';
import { Chapter5 } from './chapters/chapter5.js';
import { Finale } from './chapters/finale.js';

const CHAPTERS = { prologue: Prologue, chapter1: Chapter1, chapter2: Chapter2, chapter3: Chapter3, chapter4: Chapter4, chapter5: Chapter5, finale: Finale };
const ZONES = { prologue: 'base', chapter1: 'base', chapter2: 'ch2', chapter3: 'ch3', chapter4: 'ch4', chapter5: 'ch5', finale: 'finale' };
const CHAPTER_LABELS = {
  prologue: 'PROLOGUE — BREAK-IN', chapter1: 'CHAPTER 1 — THE FLOODED HALL', chapter2: 'CHAPTER 2 — THE LIBRARY THAT LISTENS',
  chapter3: 'CHAPTER 3 — LIGHTS OUT', chapter4: 'CHAPTER 4 — THE DINNER BELL', chapter5: 'CHAPTER 5 — THE CELLAR', finale: 'FINALE — THE BELL TOWER'
};
const LITE_LIGHTS = 6; // lamps lit at once in LITE graphics, besides the torch and camera light
const DEFAULT_OBJECTIVE = 'FIND THE 5 BELLS. Ring them in register order in the Bell Tower before 6:00 AM — or the school keeps you for the next class.';

function freshSister(x, z, yaw) {
  return { x, z, yaw: yaw || 0, pitch: 0, mark: 0, cut: 0, bleed: 0, hiddenSpot: null, crouch: false, panic: 0, immunity: 0, cowering: false, cowerX: 0, cowerZ: 0, calloutArmed: true };
}
function defaultState(settings) {
  return {
    chapter: 'prologue', chapterLabel: 'PROLOGUE — BREAK-IN', objective: DEFAULT_OBJECTIVE, controlled: 'mariam', follow: 'follow',
    split: false, splitId: null, panicCap99: false, freeplay: true, pausedByModal: false, timeMin: 21 * 60,
    sisters: { mariam: freshSister(0.8, 8.6, 0), afrah: freshSister(-0.4, 8.6, 0) },
    inventory: { batteries: 0, bandages: 0, tapes: [], keys: [], bells: [] }, docs: [], decoded: [],
    taken: {}, itemHidden: {}, fired: {}, flags: {}, memories: [],
    puz: { prologue: {}, ch1: {}, ch2: {}, ch3: {}, ch4: {}, ch5: {}, finale: {} },
    stats: { batteries: 0, bandages: 0, panics: 0, marks: 0, strikes: 0 }, ending: null, keptBy: null,
    torchOn: false, torchT: 150, cameraOn: false, camBatt: 100, micOn: false, listenT: 0,
    s15: null, carry: {}, doors: null, vane: null,
    settings: Object.assign({ scares: 'FULL', grain: true, subtitles: true, subsize: 'medium', difficulty: 'standard', volume: 80 }, settings || {})
  };
}

class Game {
  constructor(data) {
    this.data = data;
    this.scaresData = data.scares;
    this.itemsData = data.items;
    this.documents = data.documents;
    this.docsData = {};
    for (const d of this.documents) this.docsData[d.id] = d;
    this.map = data.map;
    this.map.rooms = this.map.rooms.concat(this.map.extraRooms.map(r => Object.assign({}, r)));
    this.map.doors = this.map.doors.concat(this.map.extraDoors);
    this.map.hideSpots.forEach(h => {
      h.exitX = h.exitX != null ? h.exitX : h.x;
      h.exitZ = h.exitZ != null ? h.exitZ : h.z + 1.0;
      const r = this.map.rooms.find(rr => h.x >= rr.x1 && h.x <= rr.x2 && h.z >= rr.z1 && h.z <= rr.z2);
      h.room = r ? r.id : '';
      h.yaw = 0;
    });
    this.hideMap = {};
    for (const h of this.map.hideSpots) this.hideMap[h.id] = h;
    this.save = new SaveSys();
    const prefs = this.save.loadPrefs();
    this.state = defaultState(prefs || {});
    this.mode = 'title';
    this.paused = false;
    this.cine = null;
    this.actions = { lockMove: false, lockSwap: false };
    this.input = { keys: {}, move: null }; // move: { f, r } from the touch stick
    this.vent = { active: false };
    this.time = 0; this.simTime = 0;
    this.blackout = null; this.shakeT = 0; this.shakeAmp = 0;
    this.torchWind = 0; this.flashT = 0;
    this.interactBusy = false;
    this.listening = false; this.listenHeld = false;
    this.simWaiters = [];
    this.currentChapter = null;
    this.chapterInstances = {};
    this.chapterProps = {};
  }

  async boot() {
    const canvas = document.getElementById('view');
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.06, 180);
    this.torchLight = new THREE.PointLight(0xffe4b8, 0, 16, 2);
    this.camLight = new THREE.PointLight(0x9fdcb2, 0, 15, 2);
    this.camera.add(this.torchLight); this.camera.add(this.camLight); this.scene.add(this.camera);
    this.audio = new AudioSys();
    this.audio.setReduced(this.state.settings.scares === 'REDUCED');
    this.world = new World(this.scene, this.map, this.itemsData);
    this.ui = new UI(this);
    this.sisters = new Sisters(this, this.scene);
    this.vane = new Vane(this, this.scene, this.data.patrol);
    this.items = new Items(this, this.scene, this.itemsData);
    this.scares = new ScaresEngine(this, this.scaresData);
    this.player = new Player(this, this.camera);
    this.touch = new TouchControls(this);
    this._bindEvents();
    this.applySettings(false);
    this.syncTitleScene();
    this.ui.updateSettingsUI(this.state.settings);
    this.ui.hideLoading();
    this.mode = 'title';
    this.ui.showTitle(this.save.hasSave());
    this.lastT = performance.now();
    requestAnimationFrame(t => this.loop(t));
  }

  syncTitleScene() {
    this.world.applyInitialDoors();
    this.world.setPower(true);
    this.world.setActiveZone('base');
    this.limitLights();
    this.vane.setChapterPatrol('chapter1', { inactive: true });
    this.sisters.meshes.mariam.visible = false; this.sisters.meshes.afrah.visible = false;
    this.state.controlled = 'mariam';
    this.state.sisters.mariam.x = 0.75; this.state.sisters.mariam.z = 9.4; this.state.sisters.mariam.yaw = 0; this.state.sisters.mariam.pitch = 0.03;
    this.player.syncFromState();
  }

  _bindEvents() {
    this.ui.bind({
      newGame: () => this.onNewGame(),
      continueGame: () => this.onContinue(),
      startPrologue: () => this.onStartPrologue(),
      setSetting: (k, v) => this.setSetting(k, v),
      resume: () => this.togglePause(false),
      toTitle: () => this.toTitle(),
      loadSave: () => { this.ui.showScreen('kept', false); this.onContinue(); }
    });
    const canvas = this.renderer.domElement;
    canvas.addEventListener('click', () => {
      if (this.mode === 'playing' && !this.paused && !this.state.pausedByModal && document.pointerLockElement !== canvas) {
        this.requestPointer();
      }
      this.audio.init(); this.audio.resume();
    });
    const ctl = document.getElementById('click-to-look');
    if (ctl) ctl.addEventListener('click', () => this.requestPointer());
    document.addEventListener('pointerlockchange', () => {
      const locked = document.pointerLockElement === canvas;
      if (ctl) ctl.classList.toggle('hidden', locked || this.mode !== 'playing' || this.paused || this.state.pausedByModal || this.ui.timing.active);
    });
    document.addEventListener('mousemove', e => {
      if (document.pointerLockElement === canvas && this.player) this.player.onMouseMove(e.movementX || 0, e.movementY || 0);
    });
    window.addEventListener('resize', () => {
      if (!this.renderer) return;
      this.camera.aspect = window.innerWidth / window.innerHeight; this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
    window.addEventListener('keydown', e => this.onKeyDown(e));
    window.addEventListener('keyup', e => this.onKeyUp(e));
    window.addEventListener('error', ev => {
      const d = document.getElementById('debug-error');
      if (d) { d.classList.remove('hidden'); d.textContent = 'ERROR: ' + (ev.message || 'unknown'); }
    });
    window.addEventListener('unhandledrejection', ev => {
      const d = document.getElementById('debug-error');
      if (d) { d.classList.remove('hidden'); d.textContent = 'ERROR: ' + (ev.reason && ev.reason.message ? ev.reason.message : String(ev.reason)); }
    });
  }

  // ---------- pointer / settings / pause ----------
  requestPointer() {
    if (this.touch.active) return;
    if (this.mode !== 'playing' || this.paused || this.state.pausedByModal) return;
    try { const r = this.renderer.domElement.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) {}
  }
  releasePointer() { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {} }
  applySettings(persist) {
    const s = this.state.settings;
    // The ON / OFF buttons send strings.
    for (const k of ['grain', 'subtitles']) if (typeof s[k] === 'string') s[k] = s[k] !== 'off';
    // No choice made yet: phones and tablets start in LITE.
    this.lite = s.graphics ? s.graphics === 'LITE' : this.touch.primary;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.lite ? 1.25 : 1.5));
    this.limitLights();
    if (this.audio) { this.audio.setVolume((s.volume / 100) * 0.85); this.audio.setReduced(s.scares === 'REDUCED'); }
    if (persist) this.save.savePrefs(s);
    if (this.ui) this.ui.updateSettingsUI(s);
  }
  setSetting(k, v) {
    this.state.settings[k] = v;
    this.applySettings(true);
  }
  togglePause(force) {
    if (this.mode !== 'playing') return;
    const on = force != null ? force : !this.paused;
    if (on === this.paused) return;
    this.paused = on;
    this.state.pausedByModal = on;
    this.ui.showPause(on);
    if (on) this.releasePointer(); else { this.ui.showScreen('settings', false); this.requestPointer(); }
  }
  toTitle() {
    this.paused = false; this.cine = null; this.actions.lockMove = false; this.actions.lockSwap = false;
    this.ui.closeNotebook(); this.ui.cancelTiming(); this.ui.showScreen('pause', false); this.ui.showScreen('kept', false); this.ui.showScreen('end', false);
    this.ui.showScreen('settings', false); this.ui.showScreen('warning', false); this.ui.showScreen('choice', false); this.ui.showScreen('photo', false);
    this.ui.setPrompt(null); this.ui.setTutorial(null); this.ui.setStatusLines([]);
    this.ui.el.subtitles.innerHTML = ''; this.subT = 0;
    this.ui.subT = 0;
    this.ui.el.camera.classList.add('hidden');
    this.state.doors = this.state.doors || null;
    this.mode = 'title';
    this.vane.setChapterPatrol('chapter1', { inactive: true });
    this.sisters._clearTrail('mariam'); this.sisters._clearTrail('afrah');
    this.state.freeplay = true;
    this.syncTitleScene();
    this.ui.showTitle(this.save.hasSave());
    this.releasePointer();
  }

  // ---------- new game / continue ----------
  onNewGame() {
    this.audio.init(); this.audio.resume();
    this.ui.showScreen('title', false); this.ui.showScreen('end', false); this.ui.showScreen('kept', false);
    this.ui.showScreen('settings', false); this.ui.showScreen('warning', true);
  }
  onStartPrologue() {
    this.touch.goFullscreen();
    this.audio.init(); this.audio.resume();
    this.ui.showScreen('warning', false);
    this.startFresh();
  }
  resetRuntimeForNew() {
    this.world.resetDoors();
    this.world.setPower(false);
    document.getElementById('phone-hud').classList.add('hidden');
    this.world.showChains(false); this.world.showFootprints(false); this.world.showFuseFingers(false);
    this.world.showFaceS06(false); this.world.showGirlStairs(false); this.world.showGirlUnderDesk(false);
    this.world.setFuseState('closed'); this.world.setKeyCabinet(false); this.world.setWaterLevelVisible(false);
    this.world.unlockDoor('flood_hall'); this.world.setDoorOpen('flood_hall', false);
    this.world.openAllLibBooks(false); this.world.setCageChain(true); this.world.moveTrolley(84, -26);
    this.world.labWater.visible = false; this.world.wakeBellMesh.visible = true; this.world.dinnerBellMesh.visible = true; this.world.labBellMesh.visible = true;
    this.world.ropeGroup.visible = true; this.world.extraChair.visible = true;
    if (this.world.finaleHooks) for (const h of this.world.finaleHooks) { if (h.bell) { this.scene.remove(h.bell); h.bell = null; } }
    this.world.coalPile.visible = true; this.world.cellarScratches.visible = false;
    if (this.world.beds) for (const b of this.world.beds) b.girl.visible = false;
    this.world.trolley.visible = true;
    this.sisters._clearTrail('mariam'); this.sisters._clearTrail('afrah');
    this.scares.s15PanicGiven = false;
    this.paused = false; this.cine = null; this.actions.lockMove = false; this.actions.lockSwap = false; this.interactBusy = false;
    this.listening = false; this.listenHeld = false; this.simWaiters.length = 0;
    this.blackout = null; this.shakeT = 0; this.torchWind = 0;
    document.getElementById('fx-dark').style.opacity = '0';
    document.getElementById('fx-fade').style.opacity = '0';
    document.getElementById('fx-camera').classList.add('hidden');
    this.chapterInstances = {};
  }
  startFresh() {
    const settings = this.state.settings;
    this.state = defaultState(settings);
    this.resetRuntimeForNew();
    this.time = 0;
    this.ui.updateSettingsUI(this.state.settings);
    this.ui.showScreen('hud', true);
    this.loadChapter('prologue', {});
  }
  onContinue() {
    const snap = this.save.load();
    if (!snap) { this.ui.toast('No save found.'); return; }
    this.touch.goFullscreen();
    this.audio.init(); this.audio.resume();
    this.ui.showScreen('title', false); this.ui.showScreen('kept', false); this.ui.showScreen('end', false); this.ui.showScreen('loading', false);
    this.ui.showScreen('hud', true);
    this.resetRuntimeForNew();
    const prefs = this.save.loadPrefs();
    const base = defaultState(prefs || snap.settings || {});
    // Keep the saved settings but honour the current saved preferences for accessibility options.
    const st = Object.assign(base, snap);
    st.settings = Object.assign({}, base.settings, snap.settings || {}, prefs || {});
    st.sisters = Object.assign({ mariam: freshSister(0, 0, 0), afrah: freshSister(0, 0, 0) }, snap.sisters || {});
    st.sisters.mariam = Object.assign(freshSister(0, 0, 0), snap.sisters && snap.sisters.mariam || {});
    st.sisters.afrah = Object.assign(freshSister(0, 0, 0), snap.sisters && snap.sisters.afrah || {});
    st.inventory = Object.assign({ batteries: 0, bandages: 0, tapes: [], keys: [], bells: [] }, snap.inventory || {});
    st.puz = Object.assign({ prologue: {}, ch1: {}, ch2: {}, ch3: {}, ch4: {}, ch5: {}, finale: {} }, snap.puz || {});
    st.stats = Object.assign({ batteries: 0, bandages: 0, panics: 0, marks: 0, strikes: 0 }, snap.stats || {});
    st.flags = Object.assign({}, snap.flags || {}); st.taken = Object.assign({}, snap.taken || {}); st.itemHidden = Object.assign({}, snap.itemHidden || {});
    st.fired = Object.assign({}, snap.fired || {}); st.docs = (snap.docs || []).slice(); st.decoded = (snap.decoded || []).slice();
    st.memories = (snap.memories || []).slice();
    this.state = st;
    this.scares.s15PanicGiven = false;
    this.world.applyDoorState(snap.doors);
    if (snap.doors && snap.doors.__gate) { this.world.gateOpen = true; this.world.gateGroup.visible = false; }
    this.ui.updateSettingsUI(this.state.settings); this.applySettings(false);
    this.ui.updateHUD();
    this.loadChapter(st.chapter || 'chapter1', { loaded: true });
  }

  // ---------- chapter routing ----------
  puzKey(chapter) {
    const c = chapter || this.state.chapter;
    if (c === 'prologue') return 'prologue';
    if (c === 'finale') return 'finale';
    return 'ch' + c.slice(-1);
  }
  setClock(h, m) { this.state.timeMin = h * 60 + (m || 0); this.ui.updateHUD(); }
  advanceClock(mins) { this.state.timeMin += mins; this.ui.updateHUD(); }
  setObjective(text) { this.state.objective = text; this.ui.updateHUD(); }
  card(data) { return this.ui.card(data); }
  setChapterLabel(text) { this.state.chapterLabel = text; this.ui.updateHUD(); }
  async loadChapter(id, opts = {}) {
    this.state.chapter = id;
    this.state.chapterLabel = CHAPTER_LABELS[id] || '';
    this.world.setActiveZone(ZONES[id] || 'base');
    document.getElementById('phone-hud').classList.add('hidden'); // the prologue's timer stops with it
    const Cls = CHAPTERS[id];
    if (!Cls) { console.error('Unknown chapter', id); return; }
    let ch = this.chapterInstances[id];
    if (!ch || opts.loaded) { ch = new Cls(this); this.chapterInstances[id] = ch; }
    if (ch._ensureProps && !ch.propsBuilt) {
      // A new run or a loaded save builds the props again: clear the last set, and keep these inside the zone.
      const zone = this.world.zoneGroups[ZONES[id]], old = new Set(this.scene.children);
      for (const o of this.chapterProps[id] || []) zone.remove(o);
      ch._ensureProps();
      this.chapterProps[id] = this.scene.children.filter(o => !old.has(o));
      for (const o of this.chapterProps[id]) zone.add(o);
    }
    this.limitLights();
    this.currentChapter = ch;
    this.actions.lockMove = false; this.actions.lockSwap = false;
    this.ui.setPrompt(null); this.ui.setTutorial(null); this.ui.cancelTiming();
    this.ui.updateHUD();
    if (opts.loaded) {
      await ch.start({ loaded: true });
    } else {
      await ch.start(opts);
    }
  }

  // ---------- input ----------
  onKeyDown(e) {
    const code = e.code;
    if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) e.preventDefault();
    if (e.repeat) return;
    this.audio.init(); this.audio.resume();
    const st = this.state, ui = this.ui;
    if (ui.notebookOpen) {
      if (code === 'KeyJ' || code === 'Escape') { ui.pauseDecipher(); ui.closeNotebook(); this.requestPointer(); return; }
      if (code === 'KeyW' || code === 'ArrowUp') { ui.notebookMove(-1); return; }
      if (code === 'KeyS' || code === 'ArrowDown') { ui.notebookMove(1); return; }
      if (code === 'KeyE') this.input.keys.KeyE = true; // held: the loop deciphers
      return;
    }
    if (ui.timing.active) {
      if (code === 'KeyE') ui.timingKey(true);
      return;
    }
    if (this.mode === 'title' || this.mode === 'end' || this.mode === 'keptback') return;
    if (code === 'Escape') {
      if (this.mode === 'playing' && !ui.choiceActive && !ui.photoActive) this.togglePause();
      return;
    }
    if (this.mode !== 'playing' || this.paused || st.pausedByModal || ui.choiceActive || ui.photoActive) return;
    this.input.keys[code] = true;
    if (code === 'Tab') { this.swapSister(); return; }
    if (code === 'KeyB') {
      if (st.inventory.bandages > 0 && (st.sisters.mariam.cut > 0 || st.sisters.afrah.cut > 0)) this.sisters.useBandage();
      else ui.toast('No bandage needed.', 1.6);
      return;
    }
    if (code === 'KeyJ') { if (st.flags.notebook) { ui.openNotebook(); if (this.currentChapter && this.currentChapter.onNotebookOpen) this.currentChapter.onNotebookOpen(); } else ui.toast('The notebook is not yours until you find it.'); return; }
    if (code === 'KeyG') { if (st.split) return; st.follow = st.follow === 'follow' ? 'stay' : 'follow'; ui.toast('Afrah will ' + (st.follow === 'follow' ? 'follow you.' : 'stay here.')); ui.updateHUD(); return; }
    if (code === 'KeyF') {
      if (st.controlled === 'afrah') {
        if (!st.flags.camera) { ui.toast('The camera is not ready.'); return; }
        st.cameraOn = !st.cameraOn;
        if (this.audio) this.audio.event('camera');
        ui.toast(st.cameraOn ? 'Camera on.' : 'Camera off.', 1.6);
      }
      return;
    }
    if (code === 'KeyR') {
      if (!st.flags.mic) { ui.toast('No microphone yet.'); return; }
      st.micOn = !st.micOn;
      if (this.audio) this.audio.event('mic');
      ui.toast(st.micOn ? 'Microphone on — listen for what does not belong.' : 'Microphone off.', 2.0);
      return;
    }
    if (code === 'KeyQ') {
      if (st.controlled === 'mariam' && this.canListen()) {
        st.flags.listening = true; st.listenT = 0; st.flags.listenBlocked = false; this.listening = true;
        if (this.currentChapter && this.currentChapter.onListenStart) this.currentChapter.onListenStart();
      }
      return;
    }
    if (code === 'KeyE') { this.doInteract(); return; }
  }

  onKeyUp(e) {
    const code = e.code;
    this.input.keys[code] = false;
    const st = this.state, ui = this.ui;
    if (ui.notebookOpen) { if (code === 'KeyE') ui.pauseDecipher(); return; }
    if (ui.timing.active && code === 'KeyE') { ui.timingKey(false); return; }
    if (code === 'KeyQ') {
      if (this.listening) {
        this.listening = false; st.flags.listening = false;
        if (this.currentChapter && this.currentChapter.onListenEnd) this.currentChapter.onListenEnd(false, st.listenT);
      }
    }
  }

  canListen() {
    const st = this.state;
    return !!(st.flags.listenUnlocked && st.controlled === 'mariam' && this.mode === 'playing' && !this.cine && !this.sisters.isControlledHidden() && !st.flags.listenBlocked);
  }

  async doInteract() {
    const st = this.state, ui = this.ui;
    if (this.mode !== 'playing' || this.cine || st.pausedByModal || ui.timing.active) return;
    if (ui.notebookOpen) return;
    if (this.interactBusy) return;
    if (this.sisters.isControlledHidden()) { this.exitHide(); return; }
    const calmBlocked = this.currentChapter && this.currentChapter.calmBlocked && this.currentChapter.calmBlocked();
    if (!calmBlocked && st.controlled === 'mariam' && this.sisters.canCalmNow()) { this.startCalm(); return; }
    if (calmBlocked && st.controlled === 'mariam' && this.sisters.canCalmNow()) { ui.toast('Not yet. Keep moving — you will need to calm her soon.'); return; }
    this.interactBusy = true;
    try {
      if (this.currentChapter && this.currentChapter.interact) {
        const handled = await this.currentChapter.interact();
        if (handled) return;
      }
      const it = this.items.nearest(this.player.x, this.player.z);
      if (it) { this.items.take(it.id); return; }
    } catch (err) { console.error(err); }
    finally { this.interactBusy = false; }
  }

  startCalm() {
    const ui = this.ui, d = this.state.settings.difficulty;
    const width = d === 'relaxed' ? 0.24 : d === 'brutal' ? 0.09 : 0.15;
    ui.startTiming({
      label: 'CALM AFRAH', hint: 'Hold E. Let go when the marker is in the gold zone.', zoneStart: 0.5 - width / 2, zoneWidth: width, speed: 0.85, autoHold: true,
      onDone: ok => { if (ok) this.sisters.calmSuccess(); else this.sisters.calmMiss(); }
    });
  }

  swapSister() {
    const st = this.state;
    if (st.split) { this.ui.toast('You are separated.'); return; }
    if (st.controlled === 'afrah' && st.sisters.afrah.cowering) { this.ui.toast('Afrah is panicking. Mariam must calm her.'); return; }
    if (this.actions.lockSwap) return;
    if (st.sisters.mariam.hiddenSpot || st.sisters.afrah.hiddenSpot) { this.ui.toast('Leave the hiding place first.'); return; }
    if (this.cine) return;
    this.player.writeToState();
    const cur = st.sisters[st.controlled];
    st.controlled = st.controlled === 'mariam' ? 'afrah' : 'mariam';
    const nu = st.sisters[st.controlled];
    nu.yaw = cur.yaw; nu.pitch = cur.pitch || 0;
    this.player.syncFromState();
    if (this.audio) this.audio.event('swap');
    this.ui.updateHUD();
  }

  hideSpot(id) { return this.hideMap[id] || null; }
  nearestHide(x, z, maxR = 2.1) {
    let best = null, bd = maxR;
    for (const h of this.map.hideSpots) {
      const d = Math.hypot(h.x - x, h.z - z);
      if (d < bd) { bd = d; best = h; }
    }
    return best;
  }
  hideNearby(maxR = 2.1) {
    const st = this.state;
    if (this.sisters.isControlledHidden()) return true;
    const h = this.nearestHide(this.player.x, this.player.z, maxR);
    if (!h) return false;
    this.sisters.enterHide(h.id);
    if (this.audio) this.audio.event(h.kind === 'locker' ? 'locker' : 'door');
    this.ui.toast('Hidden. Hold still. Press E to leave.', 2.2);
    return true;
  }
  exitHide() {
    if (!this.sisters.isControlledHidden()) return;
    this.sisters.exitHide();
    this.player.syncFromState();
    if (this.audio) this.audio.event('door');
  }

  // ---------- items / docs / helpers ----------
  itemAllowed(it) { return this.currentChapter && this.currentChapter.itemAllowed ? this.currentChapter.itemAllowed(it) : true; }
  onItemTaken(it, opts) {
    if (this.currentChapter && this.currentChapter.onItemTaken) this.currentChapter.onItemTaken(it, opts);
  }
  onScareFired(id, opts) {
    if (this.currentChapter && this.currentChapter.onScare) this.currentChapter.onScare(id, opts);
  }
  onMariamWinded() { this.ui.toast('Mariam is winded. She needs a breath.', 2.0); }
  async pickupNearest() { const it = this.items.nearest(this.player.x, this.player.z); if (it) { this.items.take(it.id); return true; } return false; }
  giveDoc(id) {
    const st = this.state, d = this.docsData[id];
    if (!d) return false;
    if (st.docs.indexOf(id) < 0) {
      st.docs.push(id);
      if (this.audio) this.audio.event('pickup');
      this.ui.toast('Document added to notebook: ' + (d.name || id), 2.8);
      this.ui.updateHUD();
      return true;
    }
    return false;
  }
  hasKey(k) { return this.state.inventory.keys.indexOf(k) >= 0; }
  hasBell(n) { return this.state.inventory.bells.indexOf(n) >= 0; }
  noiseRange(base) { return base; }
  roomAt(x, z) { return this.world ? this.world.roomAt(x, z) : null; }

  // ---------- flow helpers ----------
  sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
  wait(ms) { return this.sleep(ms); }
  waitSim(seconds) {
    return new Promise(resolve => { this.simWaiters.push({ t: seconds, resolve }); });
  }
  async fadeTo(opacity, ms = 400) {
    const f = document.getElementById('fx-fade');
    f.style.transition = 'opacity ' + ms + 'ms ease';
    f.style.opacity = String(opacity);
    await this.sleep(ms + 30);
  }
  fadeInstant(opacity) {
    const f = document.getElementById('fx-fade');
    f.style.transition = 'none'; f.style.opacity = String(opacity);
  }
  flash(color, ms = 160) {
    const f = document.getElementById('fx-flash');
    f.style.transition = 'none'; f.style.background = color || '#f4f2e4'; f.style.opacity = '0.95';
    void f.offsetWidth;
    f.style.transition = 'opacity ' + ms + 'ms ease'; f.style.opacity = '0';
  }
  startBlackout(dur = 1.0) { this.blackout = { dur, t: dur }; }
  shake(amp = 0.6, dur = 0.3) {
    if (this.state.settings.scares === 'REDUCED') return;
    this.shakeAmp = Math.max(this.shakeAmp, amp); this.shakeT = Math.max(this.shakeT, dur);
  }
  cutscene(on) {
    if (on) { this.mode = 'cutscene'; this.state.freeplay = false; this.releasePointer(); this.ui.setPrompt(null); this.input.keys = {}; }
    else { this.mode = 'playing'; this.state.freeplay = true; this.requestPointer(); }
  }
  trySavePhone(name) {
    if (this.mode !== 'playing' && this.mode !== 'cutscene') return;
    if (this.scares.isSaveBlocked()) { this.ui.toast('You cannot stop now — not here.', 2.2); if (this.audio) this.audio.event('fail'); return; }
    this.player.writeToState();
    const snap = JSON.parse(JSON.stringify(this.state));
    snap.doors = this.world.doorState();
    snap.vane = this.vane.getSave();
    snap.settings = Object.assign({}, this.state.settings);
    this.state.doors = JSON.parse(JSON.stringify(snap.doors));
    this.state.vane = JSON.parse(JSON.stringify(snap.vane));
    const ok = this.save.save(snap);
    if (ok) { this.ui.toast('Progress saved at the ' + name + '.', 2.8); if (this.audio) this.audio.event('save'); }
    else this.ui.toast('The telephone line is dead. Save failed.');
  }
  keepBack(id) {
    const st = this.state;
    if (this.mode === 'keptback' || st.ending === 'keptback') return;
    st.ending = 'keptback'; st.keptBy = id;
    this.mode = 'keptback'; this.state.freeplay = false;
    this.releasePointer();
    this.ui.setPrompt(null); this.ui.setTutorial(null); this.ui.cancelTiming();
    const name = id === 'mariam' ? 'Mariam Rahimi' : 'Afrah Siddiqui';
    this.ui.showKeptBack(name, { text: 'KEPT BACK. ' + name + ' will repeat the year.', registerTitle: 'REGISTER OF THE SEALED CLASS · 1998' });
  }

  // ---------- update ----------
  loop(t) {
    const realDt = Math.min(0.05, Math.max(0, (t - this.lastT) / 1000));
    this.lastT = t;
    this.time += realDt;
    this.ui.update(realDt);
    const ui = this.ui, st = this.state;
    if (ui.notebookOpen && this.input.keys.KeyE) ui.tickDecipher(realDt);
    st.pausedByModal = !!(ui.notebookOpen || ui.choiceActive || ui.photoActive || this.paused || !document.getElementById('screen-settings').classList.contains('hidden'));
    const simActive = this.mode === 'playing' && !st.pausedByModal && !this.cine && st.freeplay;
    const simDt = simActive ? realDt : 0;
    if (simDt > 0) {
      this.simTime += simDt;
      for (let i = this.simWaiters.length - 1; i >= 0; i--) {
        const w = this.simWaiters[i]; w.t -= simDt;
        if (w.t <= 0) { this.simWaiters.splice(i, 1); w.resolve(); }
      }
      if (this.currentChapter && this.currentChapter.update) {
        try { this.currentChapter.update(realDt, simDt); } catch (e) { console.error(e); }
      }
    } else if (this.currentChapter && this.currentChapter.updateVisual) {
      this.currentChapter.updateVisual(realDt);
    }
    // bookkeeping timers that must run even in cutscenes (torch, camera, clockless effects)
    if (st.torchOn) {
      st.torchT -= realDt;
      if (st.torchT <= 0) {
        if (st.inventory.batteries > 0) { st.inventory.batteries -= 1; st.torchT = 150; ui.toast('Torch battery replaced. ' + st.inventory.batteries + ' spare left.'); ui.updateHUD(); }
        else { st.torchT = 0; st.torchOn = false; ui.toast('The torch dies.', 2.0); }
      }
    }
    if (st.cameraOn) {
      st.camBatt = Math.max(0, st.camBatt - realDt * 0.35);
      if (st.camBatt <= 0) { st.cameraOn = false; ui.toast('Camera battery dead.', 2.0); }
    }
    // Mariam's 2 s torch wind (hold F)
    if (this.mode === 'playing' && !st.pausedByModal && !this.cine && st.controlled === 'mariam' && st.flags.torch) {
      if (this.input.keys.KeyF) {
        this.torchWind += realDt;
        if (this.torchWind >= 2.0) { this.torchWind = 0; this.toggleTorch(); }
      } else if (this.torchWind > 0) this.torchWind = Math.max(0, this.torchWind - realDt * 1.5);
    } else this.torchWind = 0;
    // Mariam's hold-to-listen (max 6 s)
    if (this.listening) {
      if (this.mode !== 'playing' || !this.input.keys.KeyQ || st.controlled !== 'mariam' || !st.flags.listenUnlocked) {
        this.listening = false; st.flags.listening = false; st.flags.listenBlocked = !this.input.keys.KeyQ ? false : true;
        if (this.currentChapter && this.currentChapter.onListenEnd) this.currentChapter.onListenEnd(false, st.listenT);
      } else {
        st.listenT += simDt;
        if (this.currentChapter && this.currentChapter.onListen) this.currentChapter.onListen(simDt, st.listenT);
        if (st.listenT >= 6.0) {
          st.listenT = 6.0; this.listening = false; st.flags.listening = false; st.flags.listenBlocked = true;
          if (this.currentChapter && this.currentChapter.onListenEnd) this.currentChapter.onListenEnd(true, st.listenT);
        }
      }
    }
    // player input / camera
    if (this.player) this.player.update(realDt);
    if (simDt > 0) {
      if (this.vane) this.vane.update(simDt);
      if (this.sisters) this.sisters.update(realDt, simDt);
      if (this.scares) this.scares.update(simDt);
      if (this.world) this.world.update(simDt);
      if (this.items) this.items.update(realDt);
    } else if (this.world && this.mode === 'title') {
      this.world.update(realDt);
    }
    // camera overlays and status
    ui.setCameraOverlay(!!st.cameraOn && this.mode === 'playing', 'AF-01', st.camBatt);
    if (this.torchLight) { this.torchLight.intensity = st.torchOn ? 11 : 0; this.camLight.intensity = st.cameraOn ? 4 : 0; }
    if (this.mode === 'playing') this.updatePromptAndStatus();
    else if (this.mode === 'title' || this.mode === 'end' || this.mode === 'keptback') { ui.setPrompt(null); if (this.mode !== 'playing') ui.setStatusLines([]); }
    // screen effects
    this.applyScreenFx(realDt);
    this.touch.update();
    if (this.lite) this.limitLights();
    this.renderer.render(this.scene, this.camera);
    requestAnimationFrame(tt => this.loop(tt));
  }

  // LITE graphics: every visible lamp costs shader time on every pixel, even at zero intensity, and some phones
  // cannot compile a shader with all of them. Keep only the nearest few. The count stays fixed so shaders are not rebuilt.
  limitLights() {
    const lamps = [];
    const walk = o => {
      if (o.isPointLight && o !== this.torchLight && o !== this.camLight) { lamps.push(o); return; }
      if (o.visible) for (const c of o.children) walk(c);
    };
    walk(this.scene);
    if (this.lite) {
      const eye = this.camera.position, p = this._lampPos || (this._lampPos = new THREE.Vector3());
      for (const l of lamps) l._rank = l.intensity > 0 ? l.getWorldPosition(p).distanceTo(eye) - l.distance : Infinity;
      lamps.sort((a, b) => (a._rank === b._rank ? 0 : a._rank - b._rank));
    }
    lamps.forEach((l, i) => { l.visible = !this.lite || i < LITE_LIGHTS; });
  }

  toggleTorch() {
    const st = this.state;
    if (!st.torchOn && st.torchT <= 0) {
      if (st.inventory.batteries > 0) { st.inventory.batteries -= 1; st.torchT = 150; this.ui.updateHUD(); }
      else { this.ui.toast('The torch is dead. Find spare batteries.'); return; }
    }
    st.torchOn = !st.torchOn;
    if (this.audio) this.audio.event('torch');
    this.ui.toast(st.torchOn ? 'Torch on.' : 'Torch off.', 1.4);
  }

  updatePromptAndStatus() {
    const st = this.state, ui = this.ui, p = this.player, ch = this.currentChapter;
    const lines = [];
    if (this.listening) lines.push('LISTENING ' + Math.max(0, 6 - st.listenT).toFixed(1) + ' s');
    else if (st.flags.listenUnlocked && st.controlled === 'mariam') lines.push('Q hold: listen');
    if (st.flags.mic) lines.push('MIC ' + (st.micOn ? 'ON' : 'OFF') + ' (R)');
    if (st.flags.camera) lines.push('CAMERA ' + (st.cameraOn ? 'ON' : 'OFF') + ' ' + Math.round(st.camBatt) + '% (F)');
    if (st.flags.torch) lines.push('TORCH ' + (st.torchOn ? 'ON ' + Math.ceil(st.torchT) + 's' : 'OFF') + (st.controlled === 'mariam' ? ' (hold F)' : ''));
    if (st.carry && st.carry.chair) lines.push('Carrying a chair (no sprint)');
    if (st.carry && st.carry.ladder) lines.push('Carrying the ladder (no sprint)');
    if (st.flags.stairwellKeyUsed) lines.push('Stairwell gate unlocked');
    if (ch && ch.statusLines) { const extra = ch.statusLines(); if (extra) for (const l of extra) lines.push(l); }
    ui.setStatusLines(lines);
    if (this.paused || this.state.pausedByModal || ui.timing.active || ui.choiceActive || ui.photoActive) { ui.setPrompt(null); return; }
    if (this.vent && this.vent.active) { ui.setPrompt(null); return; }
    if (this.sisters.isControlledHidden()) { ui.setPrompt('Leave hiding place', 'E'); return; }
    const calmBlocked = ch && ch.calmBlocked && ch.calmBlocked();
    if (!calmBlocked && st.controlled === 'mariam' && this.sisters.canCalmNow()) { ui.setPrompt('Hold E to calm Afrah', 'E'); return; }
    if (calmBlocked && st.controlled === 'mariam' && this.sisters.canCalmNow()) { ui.setPrompt(null); return; }
    if (st.controlled !== 'mariam' && this.sisters.canCalmNow()) { ui.setPrompt('Swap to Mariam (Tab) to calm Afrah', 'Tab'); return; }
    let prompt = null;
    if (ch && ch.getPrompt) prompt = ch.getPrompt();
    if (!prompt) { const it = this.items.nearest(p.x, p.z); if (it) prompt = this.items.label(it); }
    ui.setPrompt(prompt || null, 'E');
  }

  applyScreenFx(dt) {
    const dark = document.getElementById('fx-dark');
    if (this.blackout) {
      this.blackout.t -= dt;
      const b = this.blackout;
      const elapsed = b.dur - b.t;
      let op = 1;
      if (b.t <= 0) { this.blackout = null; dark.style.opacity = '0'; }
      else {
        if (elapsed < 0.12) op = elapsed / 0.12;
        else if (b.t < 0.28) op = b.t / 0.28;
        dark.style.opacity = String(op);
      }
    } else dark.style.opacity = '0';
    if (this.shakeT > 0) {
      this.shakeT -= dt;
      const k = this.shakeAmp * Math.max(0, Math.min(1, this.shakeT * 4));
      this.camera.position.x += Math.sin(this.time * 67.3) * 0.035 * k;
      this.camera.position.y += Math.sin(this.time * 83.1) * 0.03 * k;
      this.camera.rotation.z += Math.sin(this.time * 51.7) * 0.014 * k;
      if (this.shakeT <= 0) this.shakeAmp = 0;
    }
    const grainOff = !this.state.settings.grain;
    const cam = document.getElementById('fx-camera');
    const vhs = document.getElementById('fx-vhs'); const grain = document.getElementById('fx-grain'); const scan = document.getElementById('fx-scan');
    if (vhs) vhs.style.display = grainOff ? 'none' : '';
    if (grain) grain.style.display = grainOff ? 'none' : '';
    if (scan) scan.style.display = grainOff ? 'none' : '';
  }
}

// ---------- bootstrap ----------
async function loadJSON(url) { const r = await fetch(url); if (!r.ok) throw new Error('Failed to load ' + url); return r.json(); }

window.addEventListener('DOMContentLoaded', async () => {
  try {
    const [scares, items, documents, map, patrol] = await Promise.all([
      loadJSON('data/scares.json'), loadJSON('data/items.json'), loadJSON('data/documents.json'), loadJSON('data/map.json'), loadJSON('data/patrol.json')
    ]);
    const game = new Game({ scares, items, documents, map, patrol });
    window.__game = game;
    await game.boot();
  } catch (e) {
    const d = document.getElementById('debug-error');
    const l = document.getElementById('loading-text');
    if (l) l.textContent = 'Failed to load: ' + (e && e.message ? e.message : e);
    if (d) { d.classList.remove('hidden'); d.textContent = 'ERROR: ' + (e && e.message ? e.message : e); }
    console.error(e);
  }
});
