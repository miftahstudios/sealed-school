// Chapter 4 — The Dinner Bell: five table fixes, grace, the Pantry Chase, dumbwaiter, Kitchen Office, Vane at the head.
import * as THREE from 'three';
import { ChapterBase } from './base.js';

const FIX_KEYS = ['guest', 'chair7', 'cards', 'plate', 'glass'];

export class Chapter4 extends ChapterBase {
  constructor(game) {
    super(game);
    this.ch = 'chapter4'; this.zid = 'ch4';
    this.propsBuilt = false;
  }

  _ensureProps() {
    if (this.propsBuilt) return;
    const g = this.g, w = g.world, sc = g.scene, M = w.mat;
    // chair for setting 7 (brought from the Scullery)
    const c7 = new THREE.Group();
    w._box(c7, 0.58, 0.08, 0.58, M.woodDark, 0, 0.48, 0);
    w._box(c7, 0.58, 0.8, 0.08, M.woodDark, 0, 0.9, -0.27);
    for (const [cx, cz] of [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]]) w._box(c7, 0.06, 0.46, 0.06, M.woodDark, cx, 0.23, cz);
    c7.position.set(-81.4, 0, -35.0); c7.visible = false; sc.add(c7); this.chair7 = c7;
    // guest card face-up label
    this.guestLabel = w._label('MARIAM', 0.34, 0.15, '#25251f', '#d4d1bc');
    this.guestLabel.rotation.x = -Math.PI / 2; this.guestLabel.position.set(-101.6, 0.92, -35.53); this.guestLabel.visible = false; sc.add(this.guestLabel);
    // Science Key on the head setting
    const key = new THREE.Group();
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.013, 6, 12), M.brass); r.rotation.x = Math.PI / 2; r.position.x = -0.06; key.add(r);
    w._box(key, 0.14, 0.018, 0.022, M.brass, 0.05, 0, 0);
    w._box(key, 0.025, 0.018, 0.055, M.brass, 0.1, 0, 0.025);
    key.position.set(-104.1, 0.96, -33.2); sc.add(key); this.keyMesh = key;
    // Dumbwaiter / hatch girl
    this.hatchGirl = w._makeGirlFigure({ scale: 0.72 }); this.hatchGirl.rotation.z = Math.PI / 2; this.hatchGirl.position.set(-72.2, 1.32, -33); this.hatchGirl.visible = false; sc.add(this.hatchGirl);
    // Empty sleeve + small bell at the head (N-11)
    const sleeve = new THREE.Group();
    w._box(sleeve, 0.2, 0.62, 0.18, new THREE.MeshStandardMaterial({ color: 0x181c1a, roughness: 0.95 }), 0, 0.3, 0);
    w._box(sleeve, 0.15, 0.1, 0.16, new THREE.MeshStandardMaterial({ color: 0xa6a898, roughness: 0.85 }), 0, 0.66, 0);
    const bell = new THREE.Group();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), M.brass); dome.position.y = 0.07; bell.add(dome);
    w._cyl(bell, 0.07, 0.09, 0.05, 10, M.brass, 0, 0.045, 0);
    bell.position.set(0.02, 0.76, 0.08); sleeve.add(bell);
    sleeve.position.set(-104.4, 0.85, -34.15); sleeve.visible = false; sc.add(sleeve); this.emptySleeve = sleeve;
    // flour footprints (N-10)
    this.flourPrints = [];
    const fpMat = new THREE.MeshBasicMaterial({ color: 0x2e312c, transparent: true, opacity: 0.55 });
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(new THREE.CircleGeometry(0.085, 8), fpMat);
      m.rotation.x = -Math.PI / 2; m.scale.set(0.75, 1.5, 1);
      m.position.set(-34.4 + i * 0.55, 0.022, -52.4 + i * 0.7); m.visible = false; sc.add(m); this.flourPrints.push(m);
    }
    // red plate material swap (N-02)
    const s2 = w.diningSettings.find(s => s.i === 2);
    this.plate2 = s2 ? s2.plate : null;
    this.plate2Mat = this.plate2 ? this.plate2.material : null;
    this.bloodMat = new THREE.MeshStandardMaterial({ color: 0x7c1111, roughness: 0.5 });
    // Science Wing door on the west wall
    w._box(sc, 0.14, 2.7, 2.4, M.woodDark, -107.86, 1.35, -33);
    w._box(sc, 0.08, 0.16, 0.16, M.brass, -107.74, 1.2, -32.2);
    const sign = w._label('SCIENCE WING', 1.5, 0.3, '#e7e2cf', '#22302a'); sign.rotation.y = Math.PI / 2; sign.position.set(-107.74, 2.55, -33); sc.add(sign);
    // Oven: warm glow and the tape recorder revealed when the oven room door opens (N-08).
    this.ovenGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 0.95), new THREE.MeshBasicMaterial({ color: 0xb86226, transparent: true, opacity: 0.55 }));
    this.ovenGlow.position.set(-68, 0.78, -50.62); this.ovenGlow.visible = false; sc.add(this.ovenGlow);
    const rec = new THREE.Group();
    w._box(rec, 0.52, 0.28, 0.34, M.woodDark, 0, 0, 0);
    w._box(rec, 0.4, 0.16, 0.02, M.paper, 0, 0.03, 0.18);
    for (const sx of [-0.13, 0.13]) { const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.025, 10), M.metal); reel.rotation.x = Math.PI / 2; reel.position.set(sx, 0.06, 0.195); rec.add(reel); }
    rec.position.set(-68, 0.72, -50.64); rec.visible = false; sc.add(rec); this.ovenRecorder = rec;
    // Dumbwaiter hatches: top in the Pantry, bottom in the Kitchen Office.
    w._box(sc, 0.12, 1.45, 1.15, M.woodDark, -45.85, 1.05, -50.8);
    this.dumbwaiterTop = w._box(sc, 0.07, 1.1, 0.86, M.metal, -45.75, 1.0, -50.8);
    w._box(sc, 0.12, 1.45, 1.15, M.woodDark, -71.85, 1.05, -56.5);
    this.dumbwaiterBottom = w._box(sc, 0.07, 1.1, 0.86, M.metal, -71.75, 1.0, -56.5);
    const dl = w._label('DUMBWAITER', 1.12, 0.2, '#e7e2cf', '#22302a'); dl.rotation.y = Math.PI / 2; dl.position.set(-71.58, 1.92, -56.5); sc.add(dl);
    this.propsBuilt = true;
  }

  async start(opts = {}) {
    const g = this.g, st = this.st, p = this.puz, w = g.world;
    this._ensureProps();
    if (opts.loaded) { this.resume(); return; }
    g.fadeInstant(1);
    Object.assign(p, {
      planRead: false, fixes: { guest: false, chair7: false, cards: false, plate: false, glass: false }, fixCount: 0, carryingChair: false, carryingPlate: false, carryingGlass: false,
      bloodPlateT: 0, n03T: 0, n03Snd: 0, grace: false, hatchOpen: false, bellDinner: false, dinnerN07: false, hatchGirlT: 0, ovenKnockT: 0, ovenTriggered: false,
      coldBreathT: 0, flourT: 0, chase: false, chaseVaneIdx: 1, chaseTouchCd: 0, knifeT: 0, knifeDrop: false, n06Done: false, n06Busy: false, dumbwaiterDescending: false, officeDoorShut: false, reunion: false, reunionBusy: false,
      n09: false, vaneSeated: false, vaneSpoke: false, keyTaken: false, n11Done: false, toCh5: false, tutorialKey: ''
    });
    st.flags.notebook = true; st.flags.torch = true; st.flags.camera = true; st.flags.mic = true; st.flags.listenUnlocked = true; st.flags.chase = false;
    st.cameraOn = false; st.torchOn = false; st.micOn = false; st.carry = { chair: false, plate: false, glass: false };
    st.itemHidden['bell-dinner'] = true; st.itemHidden['key-science'] = true;
    g.world.setActiveZone('ch4'); g.world.setPower(true);
    g.world.openAllLibBooks(false);
    w.unlockDoor('kitchen-door'); w.setDoorOpen('kitchen-door', false);
    w.doors['serving-hatch'].unlocked = false; w.setDoorOpen('serving-hatch', false);
    w.doors['kitchen-office'].unlocked = false; w.setDoorOpen('kitchen-office', false);
    w.extraChair.visible = true; w.extraChair.position.set(-40, 0, -23.2);
    this.chair7.visible = false; this.guestLabel.visible = false; this.keyMesh.visible = true;
    w.headFood.visible = true; w.dinnerBellMesh.visible = true;
    const s13 = w.diningSettings.find(s => s.i === 13); if (s13) { s13.glass.visible = true; if (s13.glass !== s13.glassBlood) s13.glass.material = s13.glassBlood ? s13.glassBlood.material : s13.glass.material; }
    this.hatchGirl.visible = false; this.emptySleeve.visible = false;
    for (const fp of this.flourPrints) fp.visible = false;
    if (w.ovenDoorMesh) w.ovenDoorMesh.visible = true;
    if (this.ovenRecorder) this.ovenRecorder.visible = false;
    if (this.ovenGlow) this.ovenGlow.visible = false;
    if (this.dumbwaiterTop) this.dumbwaiterTop.visible = true;
    if (this.dumbwaiterBottom) this.dumbwaiterBottom.visible = true;
    w.coldWrong.scale.set(1.35, 1.55, 1.25);
    this._resetKnives();
    g.vane.setChapterPatrol('chapter4', { inactive: true });
    this.place({ x: -86.0, z: -25.5, yaw: 2.2, pitch: -0.05 }, { x: -84.6, z: -25.2, yaw: 2.2, pitch: -0.05 }, 'mariam');
    g.setClock(3, 0);
    this.setObj('Set the table for fifteen. Find the seating plan and correct the five errors.');
    await this.cut();
    // Vane rings the Dinner Bell.
    if (w.dinnerBellMesh) w.dinnerBellMesh.visible = true;
    g.vane.setChapterPatrol('chapter4', { scripted: true, pos: { x: -100.5, z: -33.5 }, yaw: -Math.PI / 2 });
    this.face(-100.5, 1.7, -33.5);
    await this.say('Vane', '“The table is laid for fifteen. Sit. All of you.”', 3000);
    g.audio.event('bell', { freq: 392 });
    const bellMesh = w.dinnerBellMesh;
    for (let i = 0; i < 22; i++) { bellMesh.rotation.z = Math.sin(i * 0.9) * 0.35 * (1 - i / 30); await g.sleep(28); }
    bellMesh.rotation.z = 0;
    await this.say('Vane', '“Dinner is served at three. Do not be late.”', 2400);
    await this.moveVane(-74.0, -26.0, 0, 1700, true);
    g.vane.setChapterPatrol('chapter4', { spawnRouteIndex: 4, sightCd: 1.8 });
    this.uncut();
    this.face(-95, 1.3, -33);
    g.player.writeToState();
    this.refreshTutorial(true);
    await g.fadeTo(0, 650);
    g.ui.updateHUD();
  }

  _resetKnives() {
    const w = this.g.world;
    for (let i = 0; i < w.knives.length; i++) {
      const k = w.knives[i];
      k.position.set(k.userData.hangX != null ? k.userData.hangX : -64 + i * 0.35, k.userData.hangY != null ? k.userData.hangY : 1.55, k.userData.hangZ != null ? k.userData.hangZ : -21.1);
      k.rotation.x = 1.25;
    }
  }

  restoreVisuals() {
    const g = this.g, p = this.puz, w = g.world;
    this._resetKnives();
    w.extraChair.visible = !(p.carryingChair || p.fixes.chair7);
    this.chair7.visible = !!p.fixes.chair7;
    this.guestLabel.visible = !!p.fixes.guest;
    const s13 = w.diningSettings.find(s => s.i === 13); if (s13) s13.glass.visible = !p.fixes.glass && !p.carryingGlass;
    const hs = w.diningSettings.find(s => s.i === 15); if (hs && hs.plate) hs.plate.visible = !p.fixes.plate && !p.carryingPlate;
    w.headFood.visible = !p.fixes.plate && !p.carryingPlate;
    this.keyMesh.visible = !p.keyTaken;
    w.dinnerBellMesh.visible = !p.bellDinner;
    if (p.hatchOpen) { w.unlockDoor('serving-hatch'); w.setDoorOpen('serving-hatch', true); }
    this.hatchGirl.visible = false; this.emptySleeve.visible = false;
    for (const fp of this.flourPrints) fp.visible = p.flourT > 0;
    if (p.fixes.glass || p.fixes.plate || p.fixes.chair7 || p.fixes.cards || p.fixes.guest) {
      // ensure the plate material is normal
      if (this.plate2 && this.plate2Mat) this.plate2.material = this.plate2Mat;
    }
    if (p.ovenTriggered) {
      if (g.world.ovenDoorMesh) g.world.ovenDoorMesh.visible = false;
      if (this.ovenRecorder) this.ovenRecorder.visible = true;
      if (this.ovenGlow) this.ovenGlow.visible = true;
    } else {
      if (g.world.ovenDoorMesh) g.world.ovenDoorMesh.visible = true;
      if (this.ovenRecorder) this.ovenRecorder.visible = false;
      if (this.ovenGlow) this.ovenGlow.visible = false;
    }
    if (this.dumbwaiterTop) this.dumbwaiterTop.visible = true;
    if (this.dumbwaiterBottom) this.dumbwaiterBottom.visible = !p.reunion;
    w.coldWrong.scale.set(1.35, 1.55, 1.25);
    this.st.carry = { chair: !!p.carryingChair, plate: !!p.carryingPlate, glass: !!p.carryingGlass };
  }

  resume() {
    const g = this.g, st = this.st, p = this.puz;
    this._ensureProps();
    g.fadeInstant(0);
    st.flags.chase = false; st.cameraOn = false; st.micOn = false; st.flags.listening = false;
    this.restoreVisuals();
    g.vane.setChapterPatrol('chapter4', { inactive: true });
    g.vane.mesh.scale.set(1, 1, 1);
    p.n06Busy = false; p.reunionBusy = false; p.speakingVane = false; p.dumbwaiterDescending = false; p.officeDoorShut = false; p.chaseTouchCd = 0; p.n03T = 0;
    for (const fp of this.flourPrints) fp.visible = false; p.flourT = 0;
    if (p.vaneSeated && !p.keyTaken) {
      g.vane.setChapterPatrol('chapter4', { scripted: true, pos: { x: -104.4, z: -33.0 }, yaw: -Math.PI / 2 });
      g.vane.mesh.scale.set(1, 0.74, 1);
    } else if (p.reunion && !p.keyTaken) {
      // After the chase Vane resumes her Ch.4 patrol.
      g.vane.setChapterPatrol('chapter4', { spawnRouteIndex: 4, sightCd: 2.0 });
    } else if (!p.chase && !p.bellDinner) {
      g.vane.setChapterPatrol('chapter4', { spawnRouteIndex: 4, sightCd: 1.8 });
    }
    st.freeplay = true; st.pausedByModal = false; g.mode = 'playing';
    g.player.syncFromState();
    this.refreshTutorial(true);
    g.ui.updateHUD();
  }

  itemChapter() { return false; }
  itemAllowed(it) {
    if (it.id === 'bell-dinner' || it.id === 'key-science') return false;
    return true;
  }
  room() { return this.g.world.roomAt(this.px, this.pz); }
  _setting(i) { return this.g.world.diningSettings.find(s => s.i === i); }

  refreshTutorial(force) {
    const p = this.puz, ui = this.g.ui;
    let key = '', title = '', body = '';
    if (p.keyTaken) { key = 'science'; title = 'SCIENCE WING'; body = 'Unlock the Science Wing door on the west wall of the Dining Hall with the Science Key.'; }
    else if (p.vaneSpoke) { key = 'key'; title = 'THE HEAD OF THE TABLE'; body = 'Take the Science Key from the head setting.'; }
    else if (p.vaneSeated) { key = 'vane'; title = 'VANE'; body = 'Vane is seated at the head of the table. Approach her.'; }
    else if (p.reunion) { key = 'office2'; title = 'KITCHEN OFFICE'; body = 'Take Tape 10 and the spare battery. The telephone saves your progress. Return to the Dining Hall when you are ready.'; }
    else if (p.n06Done && p.chase) { key = 'split'; title = 'SEPARATED'; body = 'You are Mariam. Run to the Kitchen Office, shut the door, and open the dumbwaiter from below.'; }
    else if (p.chase) { key = 'chase'; title = 'RUN'; body = 'Vane is coming through the Kitchens and service doors. Run through the Kitchens to the Cold Store (Tape 9 is there), then to the Pantry!'; }
    else if (p.bellDinner) { key = 'chase0'; title = ''; body = ''; }
    else if (p.hatchOpen) { key = 'bell'; title = 'THE DINNER BELL'; body = 'The serving hatch is open. Take the Dinner Bell from above it.'; }
    else {
      key = 'table'; title = 'DINNER FOR FIFTEEN';
      body = 'Read the seating plan on the menu stand, then fix the five errors: guest card (14), missing chair (7), swapped cards (4 & 9), head plate (15), and the glass at 13. Corrections: ' + p.fixCount + ' / 5.';
    }
    if (!force && key === p.tutorialKey) return;
    p.tutorialKey = key; ui.setTutorial(title || null, body || '');
  }

  statusLines() {
    const p = this.puz, arr = [];
    if (p.chase) arr.push('CHASE — Vane is behind you');
    if (p.carryingChair) arr.push('Carrying the spare chair (no sprint)');
    if (p.carryingPlate) arr.push('Carrying the head plate');
    if (p.carryingGlass) arr.push('Carrying the glass');
    if (p.bloodPlateT > 0) arr.push('Something is wrong at the table');
    return arr;
  }

  // ---------- loop ----------
  update(dt, simDt) {
    const g = this.g, st = this.st, p = this.puz, w = g.world;
    if (g.mode !== 'playing' || !st.freeplay) return;
    const room = this.room();
    // N-08: the real Cold Store knock answers one second after the oven recorder is revealed.
    if (p.ovenKnockT > 0) {
      p.ovenKnockT -= simDt;
      if (p.ovenKnockT <= 0) { p.ovenKnockT = 0; if (g.audio) g.audio.event('knock'); this.sub('', '[One second later, a real knock answers from the Cold Store.]', 2.8); }
    }
    // N-03 chairs scrape in a closing circle (10 s)
    if (p.fixCount >= 3 && !this.fired('N-03') && !p.reunion && room === 'dining-hall') {
      p.n03T = 10.0; p.n03Snd = 0;
      this.scare('N-03', { text: '[Chairs scrape in the dark, in a circle that closes on you. It stops one chair short.]', textDur: 3.8 });
    }
    if (p.n03T > 0) {
      p.n03T -= simDt;
      p.n03Snd -= simDt;
      if (p.n03Snd <= 0) {
        p.n03Snd = 1.7;
        if (g.audio) g.audio.event('scrape');
        g.shake(0.22, 0.2);
        if (p.n03T < 1.2) this.sub('', '[The scraping stops. One chair short.]', 2.2);
      }
    }
    // N-02 blood plate visual timer
    if (p.bloodPlateT > 0) {
      p.bloodPlateT -= simDt;
      if (this.plate2) this.plate2.material = this.bloodMat;
      if (p.bloodPlateT <= 0 && this.plate2 && this.plate2Mat) this.plate2.material = this.plate2Mat;
    }
    // N-04 cold store breathing shape
    if (room === 'cold-store' && !p.reunion && !this.fired('N-04')) {
      p.coldBreathT = 4.0;
      this.scare('N-04', { text: '[Among the hanging meat, one shape is the wrong size. It is breathing.]' });
    }
    if (p.coldBreathT > 0) {
      p.coldBreathT -= simDt;
      const k = 1 + Math.sin(g.time * 2.1) * 0.06;
      w.coldWrong.scale.set(1.35 * k, 1.55 * (2 - k), 1.25 * k);
    }
    // N-10 flour footprints
    if (room === 'flour-store' && !this.fired('N-10')) {
      p.flourT = 2.4; for (const fp of this.flourPrints) fp.visible = false;
      this.scare('N-10', { text: '[Footprints appear in the flour, one by one, walking toward you. They stop one metre away.]' });
    }
    if (p.flourT > 0) {
      p.flourT -= simDt;
      const shown = Math.min(6, Math.floor((2.4 - p.flourT) / 0.32) + 1);
      for (let i = 0; i < 6; i++) this.flourPrints[i].visible = i < shown && p.flourT > -2.2;
      if (p.flourT <= -2.2) { for (const fp of this.flourPrints) fp.visible = false; p.flourT = 0; }
    }
    // Knives lifting and dropping (N-05)
    if (p.knifeT > 0) {
      p.knifeT -= simDt;
      const el = 1.6 - p.knifeT;
      for (let i = 0; i < w.knives.length; i++) {
        const k = w.knives[i];
        const hy = k.userData.hangY != null ? k.userData.hangY : 1.55;
        if (el < 1.0) { k.position.y = hy + 0.22 * Math.min(1, el / 0.25) + Math.sin(el * 9 + i) * 0.015; k.rotation.x = 0.4; }
        else { k.position.y = Math.max(0.12, hy - (el - 1.0) * 2.2); k.rotation.x = 1.25 + (el - 1.0) * 1.1; }
      }
      if (el >= 1.15 && !p.knifeDrop) { p.knifeDrop = true; if (g.audio) g.audio.event('crash'); g.shake(0.6, 0.3); }
      if (p.knifeT <= 0) { this._resetKnives(); }
    }
    // Hatch girl (N-07) after the chase
    if (p.hatchGirlT > 0) { p.hatchGirlT -= simDt; if (p.hatchGirlT <= 0) this.hatchGirl.visible = false; }
    // Dumbwaiter separation (N-06) when entering the Pantry during the chase
    if (p.chase && !p.n06Done && !p.n06Busy && !p.dumbwaiterDescending && room === 'pantry') { p.n06Busy = true; this.dumbwaiterSplit(); }
    // The Kitchen Office door shuts behind Mariam; she opens the dumbwaiter from below.
    if (p.chase && p.n06Done && !p.reunion && !p.reunionBusy && room === 'kitchen-office' && this.pz < -52.6) { // clear of the doorway, or it shuts on her
      const od = w.doors['kitchen-office'];
      if (od && od.open) { w.setDoorOpen('kitchen-office', false); if (g.audio) g.audio.event('door'); }
      p.officeDoorShut = true;
    }
    // Vane pursues on the authored service-door shortcut route (Kitchens → Cold Store → Scullery → Pantry).
    if (p.chase && !p.reunion) this._updateChase(simDt);
    // N-07 first passing the hatch after the chase
    if (p.reunion && !p.hatchGirlT && !this.fired('N-07') && this.near(-73.3, -33, 2.9) && room === 'dining-hall') {
      this.hatchGirl.visible = true; p.hatchGirlT = 2.5;
      this.scare('N-07', { text: '[A girl is in the serving hatch, laid out on a tray. The tray lid lifts by itself. By the time you look back, she is gone.]' });
    }
    // N-09 return to the Dining Hall: Vane is seated at the head
    if (p.reunion && !p.n09 && room === 'dining-hall') {
      p.n09 = true; p.vaneSeated = true; p.vaneSpoke = false;
      g.vane.setChapterPatrol('chapter4', { scripted: true, pos: { x: -104.4, z: -33.0 }, yaw: -Math.PI / 2 });
      g.vane.mesh.scale.set(1, 0.74, 1);
      this.scare('N-09', { text: '[Blink-cut: Vane is seated at the head of the table, hands folded, watching the door.]' });
      this.setObj('Approach Vane at the head of the table.');
      this.refreshTutorial(true);
    }
    if (p.vaneSeated && !p.vaneSpoke && !p.keyTaken && this.near(-104.6, -33, 2.9) && !p.speakingVane) {
      p.speakingVane = true; this.speakVane();
    }
    this.refreshTutorial(false);
  }

  _chaseRoute() {
    const cfg = this.g.vane.chaptersData && this.g.vane.chaptersData.chapter4;
    return (cfg && cfg.chaseRoute) || [];
  }
  _chaseLoopIndex() {
    const cfg = this.g.vane.chaptersData && this.g.vane.chaptersData.chapter4;
    return cfg && cfg.chaseLoopIndex != null ? cfg.chaseLoopIndex : 4;
  }
  _nearDumbwaiter() { return this.room() === 'kitchen-office' && this.near(-70.8, -56.4, 2.2); }

  triggerOvenScare() {
    const g = this.g, p = this.puz;
    if (p.ovenTriggered) return;
    p.ovenTriggered = true; p.ovenKnockT = 1.0;
    if (g.world.ovenDoorMesh) g.world.ovenDoorMesh.visible = false;
    if (this.ovenRecorder) this.ovenRecorder.visible = true;
    if (this.ovenGlow) this.ovenGlow.visible = true;
    if (g.audio) { g.audio.event('oven'); g.audio.event('knock'); }
    this.scare('N-08', { text: '[One oven is on. Something knocks from inside it. The oven door opens: a tape recorder, playing knocking. Then the recorder stops.]' });
  }

  // ---------- table fixes ----------
  wrongAttempt(roomName) {
    const g = this.g, p = this.puz;
    p.bloodPlateT = 2.0;
    if (this.plate2) this.plate2.material = this.bloodMat;
    g.sisters.addPanic(10, { panicRoom: 'dining-hall' });
    if (g.audio) g.audio.event('dent');
    if (!this.fired('N-02')) {
      this.scare('N-02', { panic: 0, text: '[That setting was already correct. A plate elsewhere on the table fills with blood.]' });
    } else {
      this.sub('', '[A plate elsewhere on the table fills with blood again.]', 2.2);
    }
  }

  applyFix(key, silent) {
    const g = this.g, p = this.puz;
    if (p.fixes[key]) return;
    p.fixes[key] = true; p.fixCount = FIX_KEYS.filter(k => p.fixes[k]).length;
    if (g.audio) g.audio.event('pickup');
    if (!silent) {
      const label = { guest: 'The guest card now reads MARIAM.', chair7: 'The spare chair is in place at setting 7.', cards: 'Settings 4 and 9 now read Ruth Calder and Mabel Ainsworth.', plate: 'The head plate is left at the serving hatch.', glass: 'The glass is emptied at the sink; it is only water.' }[key];
      this.toast(label + ' (' + p.fixCount + ' / 5)', 2.8);
    }
    if (p.fixCount === 5 && !p.grace) this.completeTable();
    this.refreshTutorial(true);
  }

  completeTable() {
    const g = this.g, p = this.puz, w = g.world;
    p.grace = true; p.hatchOpen = true;
    this.scare('N-01', { text: '[Thirteen voices say grace in the empty hall. The serving hatch unlocks and swings open.]', textDur: 3.8 });
    if (g.audio) { g.audio.event('grace'); g.audio.event('door'); }
    w.unlockDoor('serving-hatch'); w.setDoorOpen('serving-hatch', true);
    this.setObj('The serving hatch is open. Take the Dinner Bell from above it.');
    this.refreshTutorial(true);
  }

  // ---------- Pantry Chase ----------
  _updateChase(simDt) {
    const g = this.g, st = this.st, p = this.puz, v = g.vane;
    if (g.mode !== 'playing' || !st.freeplay) return; // hold Vane during cutscenes
    const route = this._chaseRoute();
    if (!route.length) return;
    if (!v.active) { v.active = true; v.mesh.visible = true; v.mesh.scale.set(1, 1, 1); }
    v.state = 'scripted';
    if (p.chaseTouchCd == null) p.chaseTouchCd = 0;
    p.chaseTouchCd = Math.max(0, p.chaseTouchCd - simDt);
    const loopIdx = this._chaseLoopIndex();
    if (p.chaseVaneIdx == null || p.chaseVaneIdx >= route.length) p.chaseVaneIdx = loopIdx;
    const tgt = route[p.chaseVaneIdx];
    const arrived = v._moveToward(tgt.x, tgt.z, simDt, v.speed);
    if (arrived) {
      p.chaseVaneIdx += 1;
      if (p.chaseVaneIdx >= route.length) p.chaseVaneIdx = loopIdx;
    }
    // Marks apply normally during the chase; a touch resets Vane to the kitchen end of her shortcut loop.
    if (p.chaseTouchCd <= 0 && g.mode === 'playing' && !p.dumbwaiterDescending) {
      const ids = st.split ? [st.controlled] : ['mariam', 'afrah'];
      for (const id of ids) {
        const s = st.sisters[id];
        if (!s || s.hiddenSpot || s.cowering) continue;
        if (Math.hypot(s.x - v.x, s.z - v.z) <= 0.95) {
          g.sisters.applyMark(id, 'vane');
          g.startBlackout(1.0);
          p.chaseTouchCd = 2.5;
          if (g.mode === 'playing') {
            const r = route[loopIdx] || route[0];
            p.chaseVaneIdx = loopIdx;
            v.x = r.x; v.z = r.z; v.path = []; v.pathIdx = 0; v.moving = false;
            if (v.mesh) v.mesh.visible = true;
            v._syncMesh(0);
          }
          break;
        }
      }
    }
  }

  startChase() {
    const g = this.g, st = this.st, p = this.puz, w = g.world;
    p.bellDinner = true; p.chase = true; p.chaseTouchCd = 1.2;
    p.n06Done = false; p.n06Busy = false; p.dumbwaiterDescending = false; p.officeDoorShut = false;
    // Vane bursts through the kitchen door from the Dining Hall.
    w.unlockDoor('kitchen-door'); w.setDoorOpen('kitchen-door', true);
    g.items.take('bell-dinner', { silent: true });
    w.dinnerBellMesh.visible = false;
    st.flags.chase = true;
    p.knifeT = 1.6; p.knifeDrop = false;
    this.scare('N-05', { text: '[Every knife lifts off its magnet strip at once. They hover for one second — then drop.]', textDur: 3.0 });
    if (g.audio) g.audio.event('scrape');
    const route = this._chaseRoute();
    const start = route[0] || { x: -84, z: -33 };
    const next = route[1] || start;
    g.vane.setChapterPatrol('chapter4', { scripted: true, pos: { x: start.x, z: start.z }, yaw: Math.atan2(-(next.x - start.x), -(next.z - start.z)) });
    p.chaseVaneIdx = Math.min(1, route.length - 1);
    this.setObj('Run! Vane is coming through the Kitchens. Go through the Cold Store to the Pantry.');
    this.toast('Run! Take Tape 9 in the Cold Store if you can. Reach the Pantry.', 3.2);
    this.refreshTutorial(true);
    g.ui.updateHUD();
    // first chase instruction after one second
    setTimeout(() => { if (p.chase && !p.n06Done && g.mode === 'playing') this.sub('Afrah', '“She’s coming— Mariam, run!”', 2.4); }, 900);
  }

  async dumbwaiterSplit() {
    const g = this.g, st = this.st, p = this.puz, w = g.world;
    await this.cut();
    p.dumbwaiterDescending = true;
    // Afrah is forced into the dumbwaiter: dark, camera only.
    st.controlled = 'afrah'; st.cameraOn = true; st.camBatt = Math.max(st.camBatt || 0, 6);
    st.sisters.afrah.cowering = false; st.sisters.afrah.hiddenSpot = null;
    st.sisters.afrah.panic = Math.min(99, st.sisters.afrah.panic);
    st.sisters.afrah.x = -43.4; st.sisters.afrah.z = -50.4; st.sisters.afrah.yaw = Math.PI / 2; st.sisters.afrah.pitch = 0;
    g.player.clearHiddenView(); g.player.syncFromState();
    this.scare('N-06', { text: '[The dumbwaiter drops. In the dark, knuckles rap the shaft: at Afrah’s floor… then the floor below her… then hers again.]', textDur: 2.6 });
    if (g.audio) g.audio.event('knock');
    await g.sleep(750);
    if (g.audio) g.audio.event('knock');
    this.sub('', '[Another knock — lower down.]', 1.8);
    await g.sleep(850);
    if (g.audio) g.audio.event('knock');
    this.sub('', '[Another knock — at her floor again. The dumbwaiter door dents inward once. It does not open.]', 2.8);
    await g.sleep(700);
    if (g.audio) g.audio.event('dent');
    g.shake(0.7, 0.35);
    await g.sleep(500);
    p.n06Done = true;
    w.unlockDoor('kitchen-office'); w.setDoorOpen('kitchen-office', false);
    // Cut to Mariam in the Pantry: Afrah is at the bottom of the shaft in the Kitchen Office.
    st.split = true; st.splitId = 'mariam'; st.controlled = 'mariam'; st.cameraOn = false;
    st.sisters.afrah.x = -70.9; st.sisters.afrah.z = -56.4; st.sisters.afrah.yaw = Math.PI / 2; st.sisters.afrah.pitch = 0;
    st.sisters.mariam.x = -42.0; st.sisters.mariam.z = -47.2; st.sisters.mariam.yaw = Math.PI / 2; st.sisters.mariam.pitch = 0;
    st.sisters.mariam.hiddenSpot = null; st.sisters.afrah.hiddenSpot = null;
    g.player.clearHiddenView(); g.player.syncFromState();
    // Vane keeps chasing on the authored service-door shortcut route.
    const route = this._chaseRoute(); const r = route[this._chaseLoopIndex()] || { x: -58, z: -33 };
    p.chaseVaneIdx = this._chaseLoopIndex(); p.chaseTouchCd = 1.6;
    const v = g.vane; v.active = true; v.state = 'scripted'; v.mesh.visible = true; v.mesh.scale.set(1, 1, 1);
    v.x = r.x; v.z = r.z; v.yaw = 0; v.moving = false; v.path = []; v.pathIdx = 0; v._syncMesh(0);
    this.setObj('Reach the Kitchen Office. Shut the door and open the dumbwaiter from below.');
    this.toast('The dumbwaiter has separated you. As Mariam, reach the Kitchen Office and open it from below.', 3.4);
    this.refreshTutorial(true);
    p.dumbwaiterDescending = false; p.n06Busy = false;
    this.uncut();
    g.ui.updateHUD();
  }

  async reuniteOffice() {
    const g = this.g, st = this.st, p = this.puz, w = g.world;
    if (p.reunion || p.reunionBusy) return;
    p.reunionBusy = true; p.reunion = true; p.chase = false; st.flags.chase = false; st.cameraOn = false;
    await this.cut();
    w.unlockDoor('kitchen-office'); w.setDoorOpen('kitchen-office', false);
    if (this.dumbwaiterBottom) this.dumbwaiterBottom.visible = false;
    if (g.audio) { g.audio.event('door'); g.audio.event('locker'); }
    st.split = false; st.splitId = null;
    st.carry = { chair: false, plate: false, glass: false };
    st.sisters.afrah.cowering = false; st.sisters.afrah.hiddenSpot = null;
    // Vane resumes her Ch.4 patrol once both sisters are in the Kitchen Office with the door shut.
    g.vane.setChapterPatrol('chapter4', { spawnRouteIndex: 4, sightCd: 2.0 });
    this.place({ x: -68.6, z: -56.8, yaw: Math.PI, pitch: 0 }, { x: -67.0, z: -56.3, yaw: Math.PI, pitch: 0 }, 'mariam');
    this.setObj('Search the Kitchen Office. Take Tape 10 and the battery. Use the telephone to save. Then return to the Dining Hall.');
    await this.say('Mariam', '“In here— quick. The door’s shut. Hold still — I’ve got the dumbwaiter.”', 2700);
    this.sub('Afrah', '“She was right behind me. She didn’t even try the handle.”', 2.6);
    p.reunionBusy = false; p.officeDoorShut = true;
    this.refreshTutorial(true);
    this.uncut();
    g.ui.updateHUD();
  }

  async speakVane() {
    const g = this.g, p = this.puz;
    await this.cut();
    this.face(-104.4, 1.5, -33.0);
    await g.sleep(300);
    await this.say('Vane', '“You have her eyes. Sit — no. No, it is finished. Take the key.”', 4200);
    p.vaneSpoke = true; p.speakingVane = false;
    this.setObj('Take the Science Key from the head setting.');
    this.refreshTutorial(true);
    this.uncut();
  }

  async takeScienceKey() {
    const g = this.g, p = this.puz, w = g.world;
    if (p.keyTaken) return;
    p.keyTaken = true; p.n11Done = true;
    await this.cut();
    this.face(-104.4, 1.4, -33.6);
    g.items.take('key-science', { silent: true });
    this.keyMesh.visible = false;
    // Vane is no longer seated; the empty sleeve rises and rings a small bell once.
    g.vane.active = false; g.vane.mesh.visible = false; g.vane.mesh.scale.set(1, 1, 1);
    p.vaneSeated = false;
    this.emptySleeve.visible = true; this.emptySleeve.position.y = 0.85;
    if (g.audio) g.audio.event('bell', { freq: 523 });
    for (let i = 0; i < 20; i++) { this.emptySleeve.position.y = 0.85 + 0.6 * (i / 20); await g.sleep(28); }
    await g.sleep(250);
    if (g.audio) g.audio.event('bell', { freq: 494 });
    this.scare('N-11', { text: '[As the Science Key lifts, an empty sleeve at the head setting rises and rings a small handbell once — the Dinner Bell’s echo. Vane is no longer seated.]' });
    await g.sleep(700);
    this.emptySleeve.visible = false;
    this.setObj('Unlock the Science Wing door on the west wall of the Dining Hall.');
    this.toast('Science Key collected.', 2.4);
    this.refreshTutorial(true);
    this.uncut();
    g.ui.updateHUD();
  }

  async toCh5() {
    const g = this.g;
    await this.cut();
    await g.card({ kicker: '4:00 AM', main: 'CHAPTER 5', small: 'THE CELLAR', duration: 2800 });
    g.setClock(4, 0);
    await g.fadeTo(1, 350);
    await g.loadChapter('chapter5', {});
  }

  // ---------- prompts / interaction ----------
  _nearSetting(maxR) {
    let best = null, bd = maxR;
    for (const s of this.g.world.diningSettings) {
      const d = Math.hypot(this.px - s.x, this.pz - s.z);
      if (d <= bd) { bd = d; best = s; }
    }
    return best;
  }

  _sinkNear() { return this.room() === 'kitchens' && this.near(-58, -21.4, 2.1); }

  getPrompt() {
    const g = this.g, p = this.puz;
    if (g.mode !== 'playing') return null;
    const room = this.room();
    if (room === 'kitchen-office' && p.reunion) return this.nearbyPrompt() || this.doorPromptText();
    if (p.chase && !p.reunion) {
      // During the chase only pickups, doors and hiding are offered; no table prompts.
      if (p.dumbwaiterDescending) return null;
      if (p.n06Done && this._nearDumbwaiter()) return 'Open the dumbwaiter from below';
      const itp = this._itemLabel(); if (itp) return itp;
      const dp = this.doorPromptText(); if (dp) return dp;
      return this.hidePrompt() || null;
    }
    if (room === 'dining-hall') {
      if (!p.planRead && this.near(-99.2, -30.2, 2.3)) return 'Read the seating plan';
      if (p.vaneSpoke && !p.keyTaken && this.near(-104.4, -33.2, 2.6)) return 'Take the Science Key';
      if (p.keyTaken && p.n11Done && this.near(-105.8, -33, 2.7)) return 'Unlock the Science Wing door';
      if (p.carryingPlate && !p.fixes.plate && this.near(-73.2, -33, 3.0)) return 'Leave the head plate at the serving hatch';
      if (p.hatchOpen && !p.bellDinner && this.near(-73.6, -33, 2.7)) return 'Take the Dinner Bell';
      const s = this._nearSetting(2.0);
      if (s) {
        if (s.i === 14) return p.fixes.guest ? 'Setting 14 is already correct' : (p.guestCardRead ? 'Write MARIAM on the guest card' : 'Inspect the guest setting (14)');
        if (s.i === 7) {
          if (p.fixes.chair7) return 'Setting 7 is already correct';
          return p.carryingChair ? 'Place the spare chair at setting 7' : 'Setting 7 has no chair';
        }
        if (s.i === 4 || s.i === 9) return p.fixes.cards ? 'Settings 4 and 9 are already correct' : 'Swap the place cards at settings 4 and 9';
        if (s.i === 15) return p.fixes.plate ? 'Setting 15 is already correct' : 'Take the head plate';
        if (s.i === 13) return p.fixes.glass ? 'Setting 13 is already correct' : (p.carryingGlass ? 'Setting 13 — the glass has been taken' : 'Take the glass from setting 13');
        return 'Inspect setting ' + s.i;
      }
    }
    if (p.carryingChair && this._setting(7) && this.near(this._setting(7).x, this._setting(7).z, 2.0)) return 'Place the spare chair at setting 7';
    if (p.carryingGlass && this._sinkNear()) return 'Empty the glass at the sink';
    if (p.carryingPlate && !p.fixes.plate && this.near(-73.2, -33, 3.0)) return 'Leave the head plate at the serving hatch';
    if (room === 'scullery' && !p.fixes.chair7 && !p.carryingChair && this.near(-40, -23.2, 2.2)) return 'Take the spare chair';
    if (room === 'kitchens' && !p.ovenTriggered && this.near(-67.6, -49.5, 2.4)) return 'Open the oven room door';
    const dp = this.doorPromptText(); if (dp) return dp;
    return this.nearbyPrompt();
  }
  nearSettingBlock(i) { const s = this._setting(i); return s ? this.near(s.x, s.z, 1.9) : false; }
  _itemLabel() { const it = this.g.items.nearest(this.px, this.pz); return it ? this.g.items.label(it) : null; }

  doorPromptText() {
    const d = this.nearDoor(); if (!d || d.open) return null;
    const id = d.def.id;
    if (id === 'serving-hatch') return d.unlocked ? 'Open door' : 'Locked — the serving hatch';
    if (id === 'kitchen-office') return d.unlocked ? 'Open door' : 'Locked — Kitchen Office';
    if (id === 'kitchen-door') return 'Open door';
    return d.unlocked ? 'Open door' : null;
  }

  async interact() {
    const g = this.g, p = this.puz, w = g.world;
    const room = this.room();
    if (p.chase && !p.reunion) {
      if (p.dumbwaiterDescending) return true;
      if (p.n06Done && this._nearDumbwaiter()) { await this.reuniteOffice(); return true; }
      if (await g.pickupNearest()) return true;
      const d = this.nearDoor();
      if (d && !d.open) {
        if (!d.unlocked) { this.toast(d.def.id === 'kitchen-office' ? 'The Kitchen Office door is locked from the inside.' : 'Locked.', 2.2); return true; }
        w.setDoorOpen(d.def.id, true);
        if (g.audio) g.audio.event('door');
        return true;
      }
      if (this.hide()) return true;
      return false;
    }
    if (room === 'kitchen-office' && p.reunion) {
      // The office phone and pickups take priority over the office door.
      if (await g.pickupNearest()) return true;
      if (this.tryPhone()) return true;
      if (this.hide()) return true;
    }
    if (p.vaneSpoke && !p.keyTaken && this.near(-104.4, -33.2, 2.6)) { await this.takeScienceKey(); return true; }
    if (p.keyTaken && p.n11Done && this.near(-105.8, -33, 2.7)) { await this.toCh5(); return true; }
    if (room === 'dining-hall') {
      if (!p.planRead && this.near(-99.2, -30.2, 2.3)) { p.planRead = true; this.doc('seating-plan'); if (g.audio) g.audio.event('pickup'); return true; }
      if (p.carryingPlate && !p.fixes.plate && this.near(-73.2, -33, 3.0)) {
        p.carryingPlate = false; this.st.carry.plate = false;
        if (g.audio) g.audio.event('pickup');
        this.applyFix('plate', false);
        return true;
      }
      if (p.hatchOpen && !p.bellDinner && this.near(-73.6, -33, 2.7)) { this.startChase(); return true; }
      const s = this._nearSetting(2.0);
      if (s) {
        if (s.i === 14) {
          if (!p.fixes.guest) {
            if (!p.guestCardRead) { p.guestCardRead = true; this.doc('guest-card'); }
            this.guestLabel.visible = true; this.applyFix('guest', false);
          } else this.wrongAttempt();
          return true;
        }
        if (s.i === 7) {
          if (!p.fixes.chair7) {
            if (p.carryingChair) {
              p.carryingChair = false; this.st.carry.chair = false; this.chair7.visible = true;
              if (g.audio) g.audio.event('scrape');
              this.applyFix('chair7', false);
            } else { this.toast('Setting 7 has no chair. There is a spare in the Scullery.', 2.6); }
          } else this.wrongAttempt();
          return true;
        }
        if (s.i === 4 || s.i === 9) {
          if (!p.fixes.cards) { this.applyFix('cards', false); if (g.audio) g.audio.event('pickup'); }
          else this.wrongAttempt();
          return true;
        }
        if (s.i === 15) {
          if (!p.fixes.plate) {
            if (!p.carryingPlate) {
              p.carryingPlate = true; this.st.carry.plate = true; w.headFood.visible = false;
              const hs = this._setting(15); if (hs && hs.plate) hs.plate.visible = false;
              this.toast('Head plate taken. Carry it to the serving hatch.', 2.6);
            } else this.toast('Take the head plate to the serving hatch in the Kitchens.', 2.2);
          } else this.wrongAttempt();
          return true;
        }
        if (s.i === 13) {
          if (!p.fixes.glass) {
            if (!p.carryingGlass) {
              p.carryingGlass = true; this.st.carry.glass = true;
              const gs = this._setting(13); if (gs && gs.glass) gs.glass.visible = false;
              this.toast('Glass taken from setting 13. Empty it at the kitchen sink.', 2.6);
            } else this.toast('Empty the glass at the kitchen sink.', 2.2);
          } else this.wrongAttempt();
          return true;
        }
        // inspect other settings (not an error by itself)
        this.sub('', '[Setting ' + s.i + '. Nothing here is out of place.]', 2.0);
        return true;
      }
    }
    if (p.carryingChair && this._setting(7) && this.near(this._setting(7).x, this._setting(7).z, 2.0)) {
      p.carryingChair = false; this.st.carry.chair = false; this.chair7.visible = true;
      if (g.audio) g.audio.event('scrape');
      this.applyFix('chair7', false);
      return true;
    }
    if (p.carryingGlass && this._sinkNear()) {
      p.carryingGlass = false; this.st.carry.glass = false;
      if (g.audio) g.audio.event('tap');
      this.applyFix('glass', false);
      return true;
    }

    if (room === 'scullery' && !p.fixes.chair7 && !p.carryingChair && this.near(-40, -23.2, 2.2)) {
      p.carryingChair = true; this.st.carry.chair = true; w.extraChair.visible = false;
      if (g.audio) g.audio.event('scrape');
      this.toast('Spare chair taken. Carry it to setting 7 in the Dining Hall. You cannot sprint.', 3.0);
      this.refreshTutorial(true);
      return true;
    }
    if (room === 'kitchens' && !p.ovenTriggered && this.near(-67.6, -49.5, 2.4)) { this.triggerOvenScare(); return true; }
    const d = this.nearDoor();
    if (d && !d.open) {
      const id = d.def.id;
      if (!d.unlocked) {
        if (id === 'serving-hatch') this.toast('The serving hatch is locked. Finish the table first.', 2.4);
        else if (id === 'kitchen-office') this.toast('The Kitchen Office door is locked from the inside.', 2.4);
        else this.toast('Locked.', 2.0);
        return true;
      }
      w.setDoorOpen(id, true);
      if (g.audio) g.audio.event('door');
      return true;
    }
    if (await g.pickupNearest()) return true;
    if (this.tryPhone()) return true;
    if (this.hide()) return true;
    return false;
  }
}
