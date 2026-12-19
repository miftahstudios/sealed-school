// Chapter 5 — The Cellar: specimens, lab, valve holds, fire-door release, cellar stairs, coal room, Lab Bell and register.
import * as THREE from 'three';
import { ChapterBase } from './base.js';

export class Chapter5 extends ChapterBase {
  constructor(game) {
    super(game);
    this.ch = 'chapter5'; this.zid = 'ch5';
    this.propsBuilt = false;
  }

  _ensureProps() {
    if (this.propsBuilt) return;
    const g = this.g, w = g.world, sc = g.scene, M = w.mat;
    // GAS valve wheel in the Lab
    this.gasWheel = new THREE.Group();
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.055, 8, 20), M.metal); this.gasWheel.add(wheel);
    for (let i = 0; i < 4; i++) { const sp = w._box(this.gasWheel, 0.78, 0.05, 0.05, M.metal, 0, 0, 0); sp.rotation.z = i * Math.PI / 4; }
    this.gasWheel.position.set(224, 1.3, -57.45); sc.add(this.gasWheel);
    // L-05 third set of hands on the water wheel (night-vision only)
    const hands = new THREE.Group();
    const pale = new THREE.MeshStandardMaterial({ color: 0xb9c0b1, roughness: 0.8 });
    for (const sx of [-0.26, 0.26]) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), pale); h.scale.set(1.2, 0.7, 0.9); h.position.set(sx, 0, 0); hands.add(h); const f = w._box(hands, 0.05, 0.16, 0.05, pale, sx * 1.4, -0.1, 0.02); f.rotation.z = sx * 0.5; }
    hands.position.set(236.0, 1.35, -57.0); hands.visible = false; sc.add(hands); this.thirdHands = hands;
    // L-02 fingerprint on the inside of the cracked jar
    const fp = new THREE.Group();
    const ringG = new THREE.TorusGeometry(0.035, 0.008, 5, 10); const ring = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: 0x3b3d35 })); fp.add(ring);
    const core = new THREE.Mesh(new THREE.CircleGeometry(0.026, 8), new THREE.MeshBasicMaterial({ color: 0x4a4c43 })); core.position.z = 0.002; fp.add(core);
    fp.position.set(196.235, 1.18, -51.98); fp.rotation.y = Math.PI / 2; fp.visible = false; sc.add(fp); this.fingerprint = fp;
    // L-07 one small shoe delivered by the coal chute
    this.shoe = new THREE.Group();
    w._box(this.shoe, 0.11, 0.07, 0.24, M.woodDark, 0, 0.035, 0);
    w._box(this.shoe, 0.1, 0.06, 0.12, new THREE.MeshStandardMaterial({ color: 0x232824, roughness: 0.9 }), 0, 0.09, -0.04);
    this.shoe.position.set(263.6, 0.02, -40.9); this.shoe.rotation.y = 0.7; this.shoe.visible = false; sc.add(this.shoe);
    // L-09 pointing girl
    const pg = new THREE.Group();
    pg.add(w._makeGirlFigure({ scale: 0.96 }));
    const arm = w._box(pg, 0.075, 0.075, 0.62, new THREE.MeshStandardMaterial({ color: 0x6f7368, roughness: 0.95 }), 0, 1.16, 0.42);
    arm.rotation.x = 0.12;
    pg.position.set(271.6, 0, -62.6); pg.rotation.y = Math.atan2(-(270 - 271.6), -(-63.5 + 62.6));
    pg.visible = false; sc.add(pg); this.pointingGirl = pg;
    // wet page / tonight's date on the register
    this.wetPage = w._label('TONIGHT', 0.85, 0.22, '#16110f', '#d7d2bd'); this.wetPage.rotation.x = -Math.PI / 2; this.wetPage.position.set(274, 1.055, -59.95); this.wetPage.visible = false; sc.add(this.wetPage);
    // Dressing: a tarpaulin folded under the coal pile and the bell.
    this.tarpaulin = w._box(sc, 3.0, 0.045, 2.4, new THREE.MeshStandardMaterial({ color: 0x2a2f2b, roughness: 0.98 }), 270, 0.07, -64.5);
    this.propsBuilt = true;
  }

  async start(opts = {}) {
    const g = this.g, st = this.st, p = this.puz, w = g.world;
    this._ensureProps();
    if (opts.loaded) { this.resume(); return; }
    g.fadeInstant(1);
    Object.assign(p, {
      openedSpec: false, jarT: 0, l02Done: false, tieT: 0, openedLab: false, gasT: 0,
      valve1: false, valve2: false, valve3: false, valveDone: false, holding: null, thirdHands: false, cellarOpen: false, cellarEntering: false, inCellar: false, gasVoice: false,
      l06Done: false, l07Done: false, shoeShown: false, l08Done: false, inCoal: false, pointingT: 0, bellTaken: false, truthBeatsDone: false, truthDone: false, truthBusy: false, exitWarnCd: 0, toFinale: false, tutorialKey: ''
    });
    st.flags.notebook = true; st.flags.torch = true; st.flags.camera = true; st.flags.mic = true; st.flags.listenUnlocked = true; st.flags.chase = false; st.panicCap99 = false;
    st.cameraOn = false; st.torchOn = false; st.micOn = false; st.carry = {};
    st.itemHidden['bell-lab'] = true;
    delete st.itemHidden['key-tower']; // the Tower Key hangs on the lectern from the start
    st.itemHidden['tape-13'] = true; // Tape 13 is revealed under the register book by L-11
    g.world.setActiveZone('ch5'); g.world.setPower(true);
    w.visible = true;
    w.setDoorOpen('specimens', false); w.setDoorOpen('lab', false); w.setDoorOpen('valve', false); w.setDoorOpen('prep', false);
    w.doors['cellar-fire'].unlocked = false; w.setDoorOpen('cellar-fire', false);
    w.doors['cellar-inner'].unlocked = true; w.setDoorOpen('cellar-inner', true);
    w.labWater.visible = false; w.skeletonTie.visible = true; w.cellarScratches.visible = false;
    w.wakeBellMesh.visible = false; w.dinnerBellMesh.visible = false;
    w.labBellMesh.visible = true; w.waterWheel.rotation.z = 0;
    w.coalPile.visible = true; w.registerBook.visible = true; this.tarpaulin.visible = true;
    this.gasWheel.visible = true; this.thirdHands.visible = false; this.fingerprint.visible = false; this.shoe.visible = false; this.pointingGirl.visible = false; this.wetPage.visible = false;
    for (let i = 0; i < w.jarContents.length; i++) { w.jarContents[i].rotation.y = 0; w.jarContents[i].visible = i !== 0; }
    g.vane.setChapterPatrol('chapter5', { spawnRouteIndex: 2, sightCd: 1.8 });
    g.setClock(4, 0);
    this.place({ x: 214.0, z: -9.0, yaw: 0, pitch: 0 }, { x: 212.8, z: -8.6, yaw: 0, pitch: 0 }, 'mariam');
    this.setObj('Search the Science Wing: the Specimens Room, the Lab, the Valve Room and the Prep Room.');
    this.refreshTutorial(true);
    await this.cut();
    await g.sleep(450);
    this.uncut();
    await g.fadeTo(0, 700);
    this.sub('Mariam', '“The Science Wing. Whatever the school sealed, it kept it behind these doors.”', 3.2);
    g.ui.updateHUD();
  }

  resume() {
    const g = this.g, st = this.st, p = this.puz, w = g.world;
    this._ensureProps();
    g.fadeInstant(0);
    st.cameraOn = false; st.micOn = false; st.flags.listening = false; st.panicCap99 = false; st.carry = {};
    p.holding = null; p.cellarEntering = false; p.truthBusy = false; p.exitWarnCd = 0;
    w.labWater.visible = !!(p.valve1 && !p.valve3);
    w.skeletonTie.visible = !this.fired('L-03');
    w.cellarScratches.visible = !!this.fired('L-08');
    w.labBellMesh.visible = !p.bellTaken;
    w.coalPile.visible = true; this.tarpaulin.visible = true;
    this.thirdHands.visible = false;
    this.fingerprint.visible = !!this.fired('L-02');
    this.shoe.visible = !!p.shoeShown;
    this.pointingGirl.visible = false; this.wetPage.visible = false; this.gasWheel.visible = true;
    for (let i = 0; i < w.jarContents.length; i++) w.jarContents[i].visible = i !== 0;
    if (this.fired('L-01')) for (const c of w.jarContents) if (c.visible) c.rotation.y = 0.5;
    g.vane.setChapterPatrol('chapter5', { inactive: true });
    if (st.vane && st.vane.active) g.vane.applySave(st.vane);
    if (p.valve1 && !p.valve3) { w.waterWheel.rotation.z = 0.5; g.vane.setChapterPatrol('chapter5', { inactive: true }); }
    st.split = false; st.panicCap99 = false;
    st.freeplay = true; st.pausedByModal = false; g.mode = 'playing';
    g.player.syncFromState();
    this.refreshTutorial(true);
    g.ui.updateHUD();
  }

  itemChapter() { return false; }
  itemAllowed(it) {
    if (it.id === 'bell-lab') return false;
    if (it.id === 'tape-13') return this.fired('L-11'); // visible as a separate pickup only after the register is read
    return true;
  }
  room() { return this.g.world.roomAt(this.px, this.pz); }

  refreshTutorial(force) {
    const p = this.puz, ui = this.g.ui;
    let key = '', title = '', body = '';
    if (p.inCellar) { key = 'cellar'; title = 'THE CELLAR'; body = 'Go down the stairs with Afrah. Examine the cellar door, then take the Lab Bell under the coal. After the bell, read the register book, take Tape 13 and the Tower Key as separate pickups, then climb the stairs.'; }
    else if (p.valveDone) { key = 'celldoor'; title = 'THE FIRE DOOR'; body = 'The fire door is open. Go through the gap at the south end of the Prep Room and down into the Cellar.'; }
    else if (p.valve3) { key = 'release'; title = 'FIRE-DOOR RELEASE'; body = 'Both of you are in the Prep Room. Pull the fire-door release together (hold <kbd>E</kbd>).'; }
    else if (p.valve2) { key = 'main'; title = 'WATER MAIN'; body = 'Mariam holds the GAS valve. As Afrah, switch on the camera (<kbd>F</kbd>) and look at the wheel — then close the WATER main with <kbd>E</kbd>.'; }
    else if (p.valve1) { key = 'gas'; title = 'GAS VALVE'; body = 'Afrah is holding the WATER valve. As Mariam, go into the Lab and hold the GAS valve wheel beside the skeleton.'; }
    else { key = 'explore'; title = 'SCIENCE WING'; body = 'Search the Specimens Room, the Lab, the Valve Room and the Prep Room. The valve wheels control the water and the gas.'; }
    if (!force && key === p.tutorialKey) return;
    p.tutorialKey = key; ui.setTutorial(title || null, body || '');
  }

  statusLines() {
    const p = this.puz, arr = [];
    if (p.holding === 'afrah-water') arr.push('Afrah holds the WATER valve');
    if (p.holding === 'mariam-gas') arr.push('Mariam holds the GAS valve');
    if (p.holding === 'both') arr.push('Fire-door release');
    if (p.gasT > 0) arr.push('GAS ' + p.gasT.toFixed(1) + ' s');
    return arr;
  }

  // ---------- loop ----------
  update(dt, simDt) {
    const g = this.g, st = this.st, p = this.puz, w = g.world;
    if (g.mode !== 'playing' || !st.freeplay) return;
    const room = this.room();
    if (p.jarT > 0) {
      p.jarT -= simDt;
      const el = 2.6 - p.jarT;
      for (let i = 0; i < w.jarContents.length; i++) {
        if (!w.jarContents[i].visible) continue;
        const jx = w.jars[i].position.x, jz = w.jars[i].position.z;
        const ang = Math.atan2(this.px - jx, this.pz - jz);
        if (el > i * 0.1) w.jarContents[i].rotation.y += (ang - w.jarContents[i].rotation.y) * Math.min(1, simDt * 6);
      }
    }
    if (p.tieT > 0) { p.tieT -= simDt; if (p.tieT <= 0) w.skeletonTie.visible = false; }
    if (p.gasT > 0) {
      p.gasT = Math.max(0, p.gasT - simDt);
      if (p.gasT <= 0 && !p.gasVoice) {
        p.gasVoice = true;
        this.sub('', '[The gas hiss resolves into a voice counting: “…eleven, twelve, thirteen.”]', 4.0);
        if (g.audio) g.audio.event('whisper');
      }
    }
    if (p.valve1 && !p.valve3) w.waterWheel.rotation.z += simDt * (p.valve2 ? 0.25 : 1.1);
    if (this.thirdHands.visible && !(p.valve2 && !p.valve3 && st.controlled === 'afrah' && st.cameraOn)) this.thirdHands.visible = false;
    if (p.valve2 && !p.valve3 && st.controlled === 'afrah' && st.cameraOn) this.thirdHands.visible = true;
    if (p.exitWarnCd > 0) p.exitWarnCd = Math.max(0, p.exitWarnCd - simDt);
    if (p.truthDone && !p.toFinale && room === 'cellar-stairs' && this.pz <= -14.2) {
      if (!g.hasKey('tower')) {
        if (p.exitWarnCd <= 0) { p.exitWarnCd = 2.5; this.toast('The tower door is locked. Take the Tower Key from the lectern.', 2.8); this.setObj('Take the Tower Key from the lectern, then leave the cellar with the Lab Bell.'); }
      } else {
        p.toFinale = true; this.exitCellar();
      }
    }
    // L-01: first passing the Specimens Room jars.
    if (!this.fired('L-01') && room === 'specimens' && this.pz <= -43) {
      p.jarT = 2.6; p.openedSpec = true;
      this.scare('L-01', { text: '[One by one, the contents of the jars turn to face you as you pass.]' });
      if (g.audio) g.audio.event('tap');
    }
    if (!this.fired('L-03') && room === 'lab') {
      p.tieT = 2.2; w.skeletonTie.visible = true;
      this.scare('L-03', { text: '[The teaching skeleton in the corner is wearing a school tie. When you look again, it is not.]' });
    }
    // Fire door: step through the south gap of the Prep Room into the cellar (the threshold is at z = 8)
    if (p.cellarOpen && !p.inCellar && !p.cellarEntering && this.px >= 213.8 && this.px <= 216.2 && this.pz >= 7.85 && this.pz <= 9.6) {
      p.cellarEntering = true; this.enterCellar();
    }
    if (p.inCellar) {
      if (!this.fired('L-06') && room === 'cellar-stairs' && this.pz >= -17.5) {
        this.scare('L-06', { text: '[The temperature drops. Your breath shows in the dark — and a second breath shows beside yours.]' });
        if (g.audio) g.audio.event('breathLoud');
      }
      if (!this.fired('L-07') && room === 'cellar-stairs' && this.pz >= -27.0) {
        p.shoeShown = true; this.shoe.visible = true;
        this.scare('L-07', { text: '[The coal chute coughs once. A single small shoe slides out onto the cellar floor.]' });
        if (g.audio) { g.audio.event('dent'); g.audio.event('scrape'); }
      }
      if (!p.inCoal && room === 'coal-cellar') {
        p.inCoal = true;
        this.pointingGirl.visible = true; p.pointingT = 10.0;
        this.scare('L-09', { text: '[A girl stands in the coal, pointing at a bell half-buried beneath it. She does not move. Ten full seconds pass.]', textDur: 4.0 });
        if (g.audio) g.audio.event('whisper');
      }
      if (p.pointingT > 0) {
        p.pointingT -= simDt;
        if (p.pointingT <= 0) { this.pointingGirl.visible = false; this.sub('', '[She is gone. Ten seconds. Longer than any of them has ever stayed.]', 2.8); }
      }
    }
    this.refreshTutorial(false);
  }

  // ---------- valve holds ----------
  async _holdBar(label, hint) {
    const g = this.g;
    g.actions.lockMove = true;
    const ok = await g.ui.runTiming({ label, hint: hint || 'Hold E. Release when the marker is in the gold zone.', zoneStart: 0.425, zoneWidth: 0.15, speed: 0.82, autoHold: true });
    g.actions.lockMove = false;
    return ok;
  }

  async startValveStep1() {
    const g = this.g, st = this.st, p = this.puz, w = g.world;
    p.valve1 = true; p.holding = 'afrah-water'; st.panicCap99 = true; p.gasT = 5.0;
    g.vane.setChapterPatrol('chapter5', { inactive: true });
    await this.cut();
    st.split = true; st.splitId = 'afrah';
    st.sisters.afrah.x = 236.0; st.sisters.afrah.z = -56.6; st.sisters.afrah.yaw = 0; st.sisters.afrah.pitch = 0; st.sisters.afrah.hiddenSpot = null;
    st.sisters.mariam.x = 222.4; st.sisters.mariam.z = -54.4; st.sisters.mariam.yaw = -0.45; st.sisters.mariam.pitch = 0;
    st.controlled = 'mariam';
    g.player.clearHiddenView(); g.player.syncFromState();
    w.labWater.visible = true;
    w.waterWheel.rotation.z = 0.5;
    if (g.audio) { g.audio.event('waterStep'); g.audio.event('door'); }
    // L-04: panic + ledger entry fire now; the text resolves after the 5 s hiss.
    this.scare('L-04', { silentText: true });
    this.sub('', '[The water roars into the Lab. Under it, a gas hiss starts to count.]', 2.8);
    this.setObj('Afrah holds the WATER valve. As Mariam, hold the GAS valve wheel in the Lab.');
    this.refreshTutorial(true);
    this.uncut();
    g.ui.updateHUD();
  }

  async startValveStep2() {
    const g = this.g, st = this.st, p = this.puz, w = g.world;
    p.valve2 = true; p.holding = 'mariam-gas';
    await this.cut();
    st.controlled = 'afrah';
    // Afrah crosses back with the camera: force night-vision on so the third hands are seen.
    st.cameraOn = true; st.camBatt = Math.max(st.camBatt || 0, 6);
    g.player.syncFromState();
    this.thirdHands.visible = true;
    this.scare('L-05', { text: '[In the camera’s night-vision, a third set of hands rests on the water wheel beside Afrah’s. In normal light, they are gone.]', textDur: 4.0 });
    if (g.audio) g.audio.event('whisper');
    this.setObj('Mariam holds the GAS valve. As Afrah, close the WATER main at the wheel.');
    this.refreshTutorial(true);
    this.uncut();
    g.ui.updateHUD();
  }

  async startValveStep3() {
    const g = this.g, st = this.st, p = this.puz, w = g.world;
    p.valve3 = true; p.holding = 'both';
    await this.cut();
    w.labWater.visible = false; w.waterWheel.rotation.z = 0; this.thirdHands.visible = false;
    st.split = false; st.splitId = null;
    this.place({ x: 217.3, z: 5.9, yaw: 2.0, pitch: 0 }, { x: 216.1, z: 6.2, yaw: 2.0, pitch: 0 }, 'mariam');
    if (g.audio) g.audio.event('door');
    this.sub('Mariam', '“The lab’s draining. The gas is holding. The fire-door release — together.”', 3.0);
    this.setObj('Both of you: pull the fire-door release in the Prep Room together.');
    this.refreshTutorial(true);
    this.uncut();
    g.ui.updateHUD();
  }

  async finishFireDoor() {
    const g = this.g, st = this.st, p = this.puz, w = g.world;
    p.valveDone = true; p.holding = null; st.panicCap99 = false; p.cellarOpen = true;
    await this.cut();
    w.unlockDoor('cellar-fire'); w.setDoorOpen('cellar-fire', true);
    if (g.audio) { g.audio.event('gate'); g.audio.event('door'); }
    g.shake(0.5, 0.3);
    await this.say('Mariam', '“It’s open. The cellar. Stay behind me — and keep the torch ready.”', 2800);
    this.setObj('Go through the fire door at the south end of the Prep Room and down into the Cellar.');
    this.toast('The fire door is open. The cellar stairs are beyond it.', 2.8);
    this.refreshTutorial(true);
    this.uncut();
    g.ui.updateHUD();
  }

  async enterCellar() {
    const g = this.g, st = this.st, p = this.puz, w = g.world;
    await this.cut();
    st.split = false; st.splitId = null;
    this.place({ x: 264.0, z: -13.2, yaw: Math.PI, pitch: 0 }, { x: 263.1, z: -12.4, yaw: Math.PI, pitch: 0 }, 'mariam');
    p.inCellar = true; p.cellarEntering = false;
    w.setPower(true);
    w.unlockDoor('cellar-fire');
    g.vane.setChapterPatrol('chapter5', { inactive: true });
    await this.say('Mariam', '“Mind the steps. Something’s different down here.”', 2500);
    this.setObj('Go down into the cellar. Find what is buried under the coal.');
    this.refreshTutorial(true);
    this.uncut();
    g.ui.updateHUD();
  }

  // ---------- cellar: Lab Bell and register ----------
  async takeLabBell() {
    const g = this.g, p = this.puz, w = g.world;
    if (p.bellTaken || p.truthBusy) return;
    p.bellTaken = true;
    g.items.take('bell-lab', { silent: true });
    w.labBellMesh.visible = false;
    this.toast('Lab Bell collected (5 / 5).', 2.6);
    await this.cut();
    this.face(264, 1.6, -42.2);
    // Vane appears at the cellar door and backs away from it, afraid.
    const v = g.vane;
    v.active = true; v.state = 'scripted'; v.mesh.visible = true; v.mesh.scale.set(1, 1, 1);
    v.x = 264.0; v.z = -41.1; v.yaw = Math.PI; v.moving = false; v._syncMesh(0);
    this.scare('L-10', { text: '[Vane appears at the cellar door. She sees the bell in your hands, backs away from the threshold, and is gone. She does not follow you down here.]', textDur: 4.0 });
    if (g.audio) g.audio.event('candle');
    const z0 = -41.1, t0 = performance.now();
    while (true) {
      const k = Math.min(1, (performance.now() - t0) / 2300);
      v.z = z0 - 9.5 * (k * k * (3 - 2 * k)); v.yaw = Math.PI; v._syncMesh(0.016);
      if (k >= 1) break;
      await g.sleep(24);
    }
    v.active = false; v.mesh.visible = false;
    // Truth beats play now, as the Lab Bell is uncovered in her hands — in full regardless of tape count.
    await this._playTruthBeats();
    p.truthBeatsDone = true;
    this.setObj('Read the register book on the lectern. The Tower Key hangs there; Tape 13 lies under the book.');
    this.refreshTutorial(true);
    this.uncut();
    g.ui.updateHUD();
  }

  async _playTruthBeats() {
    const g = this.g;
    await this.sub('', '[tannoy — fragments, under the hiss] “The fire began in the east dormitory heater. It was electrical.”', 3.2);
    await g.sleep(3100);
    await this.sub('', '[tannoy] “The heater had been reported. The funds to replace it had been refused.”', 3.0);
    await g.sleep(2900);
    await this.sub('', '[tannoy] “Miss Vane locked the class in the cellar as a punishment. She rang the evacuation bell. It did not carry to the cellar.”', 3.8);
    await g.sleep(3700);
    await this.sub('', '[tannoy] “She went back in for them. The door had swelled shut with the heat. Her count to the fire brigade was wrong.”', 3.8);
    await g.sleep(3700);
    await this.say('Mariam', '“The board sealed the school. And then they sealed the story.”', 2900);
    await this.say('Afrah', '“They’ve been trying to get someone to ring the bells in order. To complete the register properly.”', 3400);
    await this.say('Mariam', '“Because until it is, the night never ends. Not for them. Not for Vane — who has taken the register every night since.”', 3600);
    await this.say('Afrah', '“And Layla — Mum — was in the dormitory bathroom that night. She got out. She never spoke of it.”', 3300);
    await this.say('Mariam', '“She sent the anonymous tip that started After the Bell. She sent us.”', 3000);
    await this.say('Afrah', '“Then let’s finish the register.”', 2300);
  }

  async registerTruth() {
    const g = this.g, p = this.puz;
    if (p.truthDone || p.truthBusy) return;
    p.truthBusy = true; p.truthDone = true;
    await this.cut();
    this.face(274, 1.2, -60);
    this.wetPage.visible = true;
    this.scare('L-11', { text: '[The register book is open. Tonight’s date is already written at the top of a fresh page, in wet ink. Two blank lines follow the thirteen names.]', textDur: 4.0 });
    if (g.audio) g.audio.event('register');
    await g.sleep(600);
    // Tape 13 lies under the register book; the Tower Key hangs on the lectern. Both are separate pickups.
    delete this.st.itemHidden['tape-13'];
    if (g.items && g.items.update) g.items.update(0);
    this.toast('Tape 13 lies under the register book. The Tower Key hangs on the lectern.', 3.2);
    this.setObj('Take Tape 13 from under the register book and the Tower Key from the lectern. Then climb the cellar stairs with the Lab Bell.');
    p.truthBusy = false;
    this.refreshTutorial(true);
    this.uncut();
    g.ui.updateHUD();
  }

  async exitCellar() {
    const g = this.g, p = this.puz;
    await this.cut();
    if (g.audio) g.audio.event('door');
    await g.fadeTo(1, 550);
    await g.card({ kicker: '5:00 AM', main: 'FINALE', small: 'THE BELL TOWER', duration: 2600 });
    g.setClock(5, 0);
    await g.loadChapter('finale', {});
  }

  // ---------- prompts / interaction ----------
  _nearGas() { return this.room() === 'lab' && this.near(224, -56.3, 2.4); }
  _nearWater() { return this.room() === 'valve-room' && this.near(236, -56.3, 2.5); }
  _nearLever() { return this.room() === 'prep-room' && this.near(219.5, 6.8, 2.2); }

  getPrompt() {
    const g = this.g, p = this.puz, room = this.room();
    if (g.mode !== 'playing') return null;
    if (p.inCellar) {
      if (room === 'coal-cellar' && this.near(264, -43.0, 2.3) && !this.fired('L-08')) return 'Examine the cellar door from inside';
      if (room === 'coal-cellar' && !p.bellTaken && this.near(270, -63.3, 2.7)) return 'Take the Lab Bell from under the coal';
      if (room === 'coal-cellar' && p.bellTaken && !this.fired('L-11') && this.near(274, -60, 2.5)) return 'Read the register book';
      return this.hidePrompt() || this._itemLabel();
    }
    if (p.valveDone && room === 'prep-room') return this.phonePrompt() || this.doorPromptText() || this._itemLabel() || this.hidePrompt();
    if (this._nearGas()) {
      if (p.valve1 && !p.valve2) return this.st.controlled === 'mariam' ? 'Hold the GAS valve (Mariam)' : 'Return to Mariam';
    }
    if (this._nearWater()) {
      if (!p.valve1) return this.st.controlled === 'afrah' ? 'Hold the WATER valve (Afrah)' : 'Swap to Afrah (Tab) to hold the WATER valve';
      if (p.valve2 && !p.valve3) return this.st.controlled === 'afrah' ? 'Close the WATER main (Afrah)' : 'Afrah must close the WATER main';
    }
    if (this._nearLever() && p.valve3 && !p.valveDone) return 'Pull the fire-door release together';
    if (room === 'specimens' && !this.fired('L-02') && this.near(196, -52, 2.2)) return 'Examine the empty jar';
    const dp = this.doorPromptText(); if (dp) return dp;
    return this.hidePrompt() || this.phonePrompt() || this._itemLabel();
  }
  _itemLabel() { const it = this.g.items.nearest(this.px, this.pz); return it ? this.g.items.label(it) : null; }
  doorPromptText() {
    const d = this.nearDoor(); if (!d || d.open) return null;
    const id = d.def.id;
    if (id === 'cellar-fire') return d.unlocked ? 'Open door' : 'Locked — fire door (use the release in the Prep Room)';
    return d.unlocked ? 'Open door' : null;
  }

  async interact() {
    const g = this.g, p = this.puz, w = g.world, st = this.st, room = this.room();
    if (p.inCellar) {
      if (room === 'coal-cellar' && this.near(264, -43.0, 2.3) && !this.fired('L-08')) {
        w.cellarScratches.visible = true;
        this.scare('L-08', { text: '[Scratch marks cover the cellar door — twenty-seven years of them, in layers. The topmost layer is fresh, and still wet.]', textDur: 4.0 });
        if (g.audio) g.audio.event('scrape');
        p.l08Done = true;
        return true;
      }
      if (room === 'coal-cellar' && !p.bellTaken && this.near(270, -63.3, 2.7)) { await this.takeLabBell(); return true; }
      if (room === 'coal-cellar' && p.bellTaken && !this.fired('L-11') && this.near(274, -60, 2.5)) { await this.registerTruth(); return true; }
      if (await g.pickupNearest()) return true;
      if (this.hide()) return true;
      return false;
    }
    // Wrong-order valve interactions: refused with notebook lines, no penalties.
    if (this._nearGas() && !p.valve1) { this.toast('Notebook: the GAS vent is pressure-locked behind the WATER valve. Afrah must hold the WATER valve first.', 3.0); return true; }
    if (this._nearGas() && p.valve2 && !p.valve3) { this.toast('Notebook: Mariam is holding the GAS vent. Afrah must close the WATER main.', 2.8); return true; }
    if (this._nearWater() && p.valve1 && !p.valve2) { this.toast('Notebook: Afrah already holds the WATER valve. Mariam must open the GAS vent in the Lab first.', 3.0); return true; }
    if (this._nearLever() && !p.valveDone && !p.valve3) { this.toast('Notebook: the fire door is pressure-sealed. The sequence is WATER valve (Afrah), GAS vent (Mariam), WATER main (Afrah), then the release together.', 3.6); return true; }
    // Valve sequence
    if (this._nearWater() && !p.valve1) {
      if (st.controlled !== 'afrah') { this.toast('Afrah knows valve wheels. Swap to Afrah (Tab).', 2.4); return true; }
      const ok = await this._holdBar('HOLD THE WATER VALVE — AFRAH', 'Hold E. Release when the marker is in the gold zone.');
      if (!ok) { this.toast('The wheel slips. Keep holding until the marker crosses the gold zone.', 2.6); return true; }
      await this.startValveStep1(); return true;
    }
    if (this._nearGas() && p.valve1 && !p.valve2) {
      if (st.controlled !== 'mariam') { this.toast('Mariam must hold the GAS valve.', 2.2); return true; }
      const ok = await this._holdBar('HOLD THE GAS VALVE — MARIAM', 'Hold E. Release when the marker is in the gold zone.');
      if (!ok) { this.toast('The valve hisses and slips. Try again.', 2.4); return true; }
      await this.startValveStep2(); return true;
    }
    if (this._nearWater() && p.valve2 && !p.valve3) {
      if (st.controlled !== 'afrah') { this.toast('Afrah must close the WATER main.', 2.2); return true; }
      const ok = await this._holdBar('CLOSE THE WATER MAIN — AFRAH', 'Hold E. Release when the marker is in the gold zone.');
      if (!ok) { this.toast('The wheel resists. Try again.', 2.4); return true; }
      await this.startValveStep3(); return true;
    }
    if (this._nearLever() && p.valve3 && !p.valveDone) {
      const ok = await this._holdBar('PULL THE FIRE-DOOR RELEASE — BOTH', 'Hold E together. Release when the marker is in the gold zone.');
      if (!ok) { this.toast('The release snaps back. Pull together.', 2.4); return true; }
      await this.finishFireDoor(); return true;
    }
    if (room === 'specimens' && !this.fired('L-02') && this.near(196, -52, 2.2)) {
      this.fingerprint.visible = true; p.l02Done = true;
      this.scare('L-02', { text: '[From inside the empty jar — “L. HADDAD — DO NOT RELEASE” — a single fingerprint appears on the inner glass, at the crack.]', textDur: 4.0 });
      if (g.audio) g.audio.event('tap');
      return true;
    }
    // Cellar fire door locked feedback
    const d = this.nearDoor();
    if (d && !d.open) {
      const id = d.def.id;
      if (!d.unlocked) {
        this.toast(id === 'cellar-fire' ? 'Locked. Use the fire-door release in the Prep Room.' : 'Locked.', 2.4);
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
