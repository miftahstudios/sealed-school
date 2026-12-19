// Chapter 3 — Lights Out: 26 beds, the four clocks, bathroom, Matron's Flat, the night line, bed check and Wake Bell.
import * as THREE from 'three';
import { ChapterBase } from './base.js';

const CLOCK_ORDER = ['bathroom', 'landing', 'dorm', 'flat'];
const CLOCK_INFO = {
  bathroom: { label: 'Bathroom clock', time: '4:30', h: 4, m: 30 },
  landing: { label: 'Landing clock', time: '4:45', h: 4, m: 45 },
  dorm: { label: 'Dormitory clock', time: '5:00', h: 5, m: 0 },
  flat: { label: "Matron's Flat door clock", time: '5:15', h: 5, m: 15 }
};
const CLOCK_POINTS = {
  bathroom: { x: 115.0, z: -32.7 }, landing: { x: 144.4, z: 1.3 }, dorm: { x: 158.0, z: -6.0 }, flat: { x: 162.6, z: -31.0 }
};

export class Chapter3 extends ChapterBase {
  constructor(game) {
    super(game);
    this.ch = 'chapter3'; this.zid = 'ch3';
    this.propsBuilt = false;
    this.clocks = {};
  }

  _ensureProps() {
    if (this.propsBuilt) return;
    const g = this.g, w = g.world, sc = g.scene;
    // Clock faces with movable hands.
    const defs = [
      ['bathroom', 115.0, 2.3, -33.82, 0],
      ['landing', 144.0, 2.18, 1.82, Math.PI],
      ['dorm', 158.0, 2.3, -5.18, Math.PI],
      ['flat', 163.84, 2.28, -31.0, -Math.PI / 2]
    ];
    for (const [id, x, y, z, ry] of defs) {
      const grp = new THREE.Group();
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 24), w.mat.woodDark); grp.add(rim);
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.23, 24), new THREE.MeshStandardMaterial({ color: 0xc8c5b0, roughness: 0.85, side: THREE.DoubleSide })); face.position.z = 0.01; grp.add(face);
      const hg = new THREE.BoxGeometry(0.03, 0.13, 0.015); hg.translate(0, 0.065, 0);
      const mg = new THREE.BoxGeometry(0.022, 0.2, 0.012); mg.translate(0, 0.1, 0);
      const hour = new THREE.Mesh(hg, new THREE.MeshBasicMaterial({ color: 0x1c1d18 })); hour.position.z = 0.025; grp.add(hour);
      const minute = new THREE.Mesh(mg, new THREE.MeshBasicMaterial({ color: 0x1c1d18 })); minute.position.z = 0.035; grp.add(minute);
      const cap = new THREE.Mesh(new THREE.CircleGeometry(0.025, 10), new THREE.MeshBasicMaterial({ color: 0x1c1d18 })); cap.position.z = 0.045; grp.add(cap);
      const cvs = document.createElement('canvas'); cvs.width = 256; cvs.height = 80;
      const ctx = cvs.getContext('2d'); const tex = new THREE.CanvasTexture(cvs); tex.colorSpace = THREE.SRGBColorSpace;
      const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.2), new THREE.MeshBasicMaterial({ map: tex, transparent: true })); lab.position.set(0, -0.46, 0.05); grp.add(lab);
      const draw = text => { ctx.clearRect(0, 0, 256, 80); ctx.fillStyle = 'rgba(10,12,10,0.65)'; ctx.fillRect(0, 0, 256, 80); ctx.fillStyle = '#e7e2cc'; ctx.font = 'bold 46px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 128, 42); tex.needsUpdate = true; };
      draw('12:00');
      grp.position.set(x, y, z); grp.rotation.y = ry; sc.add(grp);
      this.clocks[id] = { group: grp, hour, minute, draw, set: false };
    }
    // Nightdress line (D-07)
    this.nightGirls = []; const lineGroup = new THREE.Group(); sc.add(lineGroup);
    for (let i = 0; i < 7; i++) {
      const girl = w._makeGirlFigure({ scale: 0.95 });
      girl.position.set(0, 0, (i - 3) * 0.68);
      girl.traverse(o => { if (o.isMesh && o.material && o.material.color && o.material.color.getHex() === 0x1e2420) o.material = o.material.clone(); });
      const light = new THREE.MeshStandardMaterial({ color: 0xbfc2b2, roughness: 0.95 });
      if (girl.children && girl.children.length > 2) { for (const c of girl.children) { if (c.isMesh && c.geometry && c.geometry.type === 'CylinderGeometry' && c.geometry.parameters && c.geometry.parameters.height > 0.9) c.material = light; } }
      lineGroup.add(girl); this.nightGirls.push({ mesh: girl, pauseT: 0 });
    }
    this.nightLine = lineGroup; lineGroup.visible = false; lineGroup.position.set(131, 0, -20);
    // D-10: girl standing on Afrah's bed (bed 14)
    this.afrahBedGirl = w._makeGirlFigure({ scale: 0.9 }); this.afrahBedGirl.visible = false; sc.add(this.afrahBedGirl);
    // D-01: the 13th bed's occupant (on second look)
    this.d01Girl = w._makeSeatedGirl(); this.d01Girl.visible = false; sc.add(this.d01Girl);
    // D-03: face at the dormitory window (outside, third-floor drop)
    const face = new THREE.Group();
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), new THREE.MeshStandardMaterial({ color: 0xa6a897, roughness: 0.82 })); head.scale.set(0.88, 1.08, 0.86); face.add(head);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.175, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), new THREE.MeshStandardMaterial({ color: 0x161b17, roughness: 0.9 })); hair.position.y = 0.03; face.add(hair);
    for (const sx of [-0.055, 0.055]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), new THREE.MeshBasicMaterial({ color: 0x0b0e0c })); eye.position.set(sx, 0.02, 0.145); face.add(eye); }
    for (const sx of [-0.085, 0.085]) { const hand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), new THREE.MeshStandardMaterial({ color: 0x9ea18f, roughness: 0.85 })); hand.position.set(sx, -0.26, 0.12); face.add(hand); }
    face.visible = false; sc.add(face); this.windowGirl = face;
    // D-04: red running taps + reflection girl at the mirror
    const redMat = new THREE.MeshBasicMaterial({ color: 0x7e1414, transparent: true, opacity: 0.85 });
    const streamA = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.26, 0.025), redMat); streamA.position.set(114.0, 0.93, -33.55); sc.add(streamA);
    const streamB = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.26, 0.025), redMat); streamB.position.set(116.0, 0.93, -33.55); sc.add(streamB);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), new THREE.MeshBasicMaterial({ color: 0x581010, transparent: true, opacity: 0.7 })); pool.rotation.x = -Math.PI / 2; pool.position.set(115.0, 0.905, -33.4); sc.add(pool);
    this.redWater = [streamA, streamB, pool]; for (const m of this.redWater) m.visible = false;
    this.mirrorGirl = w._makeGirlFigure({ scale: 0.86 }); this.mirrorGirl.position.set(109.2, 0, -28.6); this.mirrorGirl.rotation.y = Math.PI / 2; this.mirrorGirl.visible = false; sc.add(this.mirrorGirl);
    this.propsBuilt = true;
  }

  _drawClock(id, text) {
    const c = this.clocks[id]; if (!c) return; c.draw(text);
  }
  _refreshClocks() {
    const p = this.puz;
    for (const id of CLOCK_ORDER) {
      const c = this.clocks[id]; if (!c) continue;
      const set = !!(p.clocks && p.clocks[id]);
      const info = CLOCK_INFO[id];
      if (set) {
        const hAng = -((info.h % 12) + info.m / 60) / 12 * Math.PI * 2;
        const mAng = -(info.m / 60) * Math.PI * 2;
        c.hour.rotation.z = hAng; c.minute.rotation.z = mAng; c.draw(info.time); c.set = true;
      } else {
        c.hour.rotation.z = 0; c.minute.rotation.z = 0; c.draw('12:00'); c.set = false;
      }
    }
    if (this.clocks.flat) this.clocks.flat.group.visible = !p.matronUnlocked;
  }

  async start(opts = {}) {
    const g = this.g, st = this.st, p = this.puz;
    this._ensureProps();
    if (opts.loaded) { this.resume(); return; }
    g.fadeInstant(1);
    Object.assign(p, {
      enteredDorm: false, d01Pending: true, d01T: 0.9, d01Shown: false, chartRead: false, clocks: { bathroom: false, landing: false, dorm: false, flat: false }, clockCount: 0,
      enteredBath: false, mirrorT: 0, peekT: 0, situpT: 0, handT: 0, enteredFlat: false, chairStopped: false, hasLadder: false, matronUnlocked: false,
      lightsOutStarted: false, lightsOut: false, lightsOutDone: false, d07Done: false, d07Active: false, d07T: 0, d07Moved: false, d07PX: 0, d07PZ: 0,
      d08T: { 4: 0, 11: 0, 19: 0 }, wakeActive: { 4: false, 11: false, 19: false }, bedCheckStarted: false, bedCheck: false, bedCheckDone: false, bcZ: -6.0, bcWait: 0, fingersDone: false, bedCheckCaught: false,
      ladderPlaced: false, bellTaken: false, d10T: 0, toCh4: false, tutorialKey: ''
    });
    st.flags.notebook = true; st.flags.torch = true; st.flags.camera = true; st.flags.mic = true; st.flags.listenUnlocked = true;
    st.cameraOn = false; st.torchOn = false; st.micOn = false; st.carry = { ladder: false };
    st.itemHidden['bell-wake'] = true; st.itemHidden['key-dining'] = true; st.itemHidden['tape-7'] = true;
    g.world.setActiveZone('ch3'); g.world.setPower(true);
    g.world.doors['matron'].unlocked = false; g.world.setDoorOpen('matron', false);
    g.world.wakeBellMesh.visible = true; g.world.wakeBellMesh.rotation.set(0, 0, 0);
    g.world.ladderProp.visible = true; g.world.ladderProp.position.set(169, 0, -33.2); g.world.ladderProp.rotation.set(0, 0, 0.16);
    for (const b of g.world.beds) b.girl.visible = false;
    this.d01Girl.visible = false; this.afrahBedGirl.visible = false; this.windowGirl.visible = false; this.mirrorGirl.visible = false;
    for (const m of this.redWater) m.visible = false;
    this.nightLine.visible = false;
    g.world.rockingChair.rotation.x = 0;
    g.vent.active = false;
    g.vane.setChapterPatrol('chapter3', { spawnRouteIndex: 4, sightCd: 1.8 });
    g.setClock(0, 0);
    this.place({ x: 144.0, z: 0.4, yaw: 0, pitch: 0 }, { x: 142.8, z: 0.8, yaw: 0, pitch: 0 }, 'mariam');
    this._refreshClocks();
    this.setObj('Search the dormitory wing. Find out how the night routine is kept.');
    this.refreshTutorial(true);
    await this.cut();
    await g.sleep(500);
    this.uncut();
    await g.fadeTo(0, 650);
    this.sub('Mariam', '“Twenty-six beds. The register says thirteen. Count them twice.”', 3.2);
    g.ui.updateHUD();
  }

  resume() {
    const g = this.g, st = this.st, p = this.puz;
    this._ensureProps();
    g.vent.active = false; st.cameraOn = false; st.micOn = false; st.flags.listening = false;
    g.world.setPower(!p.lightsOutStarted);
    g.world.wakeBellMesh.visible = !p.bellTaken;
    g.world.ladderProp.visible = !p.hasLadder || p.ladderPlaced;
    if (p.ladderPlaced) { g.world.ladderProp.position.set(144, 0, -6.45); g.world.ladderProp.rotation.set(0, 0, 0.05); }
    for (const b of g.world.beds) b.girl.visible = false;
    this.d01Girl.visible = false; this.afrahBedGirl.visible = false; this.windowGirl.visible = false; this.mirrorGirl.visible = false;
    for (const m of this.redWater) m.visible = !!this.fired('D-04') && !p.lightsOutStarted;
    this.nightLine.visible = false;
    g.world.rockingChair.rotation.x = 0;
    p.bedCheck = false; p.d07Active = false; const vs = { bedCheckStarted: p.bedCheckStarted, bedCheckDone: p.bedCheckDone, lightsOut: p.lightsOut };
    st.carry = st.carry || {}; st.carry.ladder = !!p.hasLadder && !p.ladderPlaced;
    g.vane.setChapterPatrol('chapter3', { inactive: true });
    if (!p.lightsOutStarted && st.vane && st.vane.active) g.vane.applySave(st.vane);
    if (p.situpT > 0) p.situpT = 0;
    this._refreshClocks();
    st.freeplay = true; st.pausedByModal = false; g.mode = 'playing';
    g.player.syncFromState();
    this.refreshTutorial(true);
    g.ui.updateHUD();
  }

  itemChapter() { return false; }
  itemAllowed(it) {
    const p = this.puz;
    if (it.id === 'tape-7' || it.id === 'bell-wake' || it.id === 'key-dining') return false;
    return true;
  }
  room() { return this.g.world.roomAt(this.px, this.pz); }

  refreshTutorial(force) {
    const p = this.puz, ui = this.g.ui;
    let key = '', title = '', body = '';
    if (p.lightsOut && !p.bedCheckDone) {
      if (p.bedCheck) { key = 'bedcheck'; title = 'BED CHECK'; body = 'Vane is coming down the aisle with her candle. <b>Hide under a bed now</b> — walk to a bed and press <kbd>E</kbd>.'; }
      else if (p.d07Active) { key = 'd07'; title = 'LIGHTS OUT'; body = 'A line of girls in nightdresses is crossing the dormitory. <b>Stand still inside the line</b> as it passes. Moving makes them stop and turn.'; }
      else { key = 'lo'; title = 'LIGHTS OUT'; body = 'Swap to Afrah (<kbd>Tab</kbd>) and switch on her camera (<kbd>F</kbd>). In the dark, cross the dormitory centre. Stand still if a line of girls passes through you — then hide under a bed before Vane’s bed check.'; }
    } else if (p.ladderPlaced && !p.bellTaken) { key = 'bell'; title = 'WAKE BELL'; body = 'The ladder is under the Wake Bell. Press <kbd>E</kbd> to take the Wake Bell.'; }
    else if (p.lightsOut && p.bedCheckDone && !p.ladderPlaced) { key = 'ladderplace'; title = 'WAKE BELL'; body = 'Carry the ladder to the dormitory door and press <kbd>E</kbd> to set it under the Wake Bell above the door.'; }
    else if (p.hasLadder) { key = 'ladder'; title = 'THE LADDER'; body = 'Carry the ladder back into the Dormitory. You cannot sprint while carrying it.'; }
    else if (this.fired('D-06')) { key = 'flat'; title = 'MATRON’S FLAT'; body = 'Take Tape 6, the telephone saves progress, and find the ladder.'; }
    else { key = 'explore'; title = 'NIGHT ROUTINE'; body = 'Read the night-routine chart on the landing. Set the four clocks in the chart’s order: <b>Bathroom → Landing → Dormitory → Flat door</b>.'; }
    if (!force && key === p.tutorialKey) return;
    p.tutorialKey = key; ui.setTutorial(title || null, body || '');
  }

  statusLines() {
    const p = this.puz;
    if (p.bedCheck) return ['BED CHECK · hide under a bed'];
    if (p.clocks && p.clockCount > 0 && p.clockCount < 4 && !this.fired('D-06')) {
      return ['Clocks set ' + p.clockCount + ' / 4 · next: ' + CLOCK_INFO[CLOCK_ORDER[p.clockCount]].label];
    }
    return [];
  }

  // ---------- main loop ----------
  update(dt, simDt) {
    const g = this.g, st = this.st, p = this.puz, w = g.world;
    if (g.mode !== 'playing' || !st.freeplay) return;
    const room = this.room();
    // D-01 entering the dormitory
    if (!p.enteredDorm && room === 'dorm-main') {
      p.enteredDorm = true;
      this.scare('D-01', { text: '[The dormitory is empty. Then, on a second look, the thirteenth bed — empty a moment ago — has a girl sitting on it.]' });
      p.d01Pending = true; p.d01T = 0.9;
      this.setObj('Search the Dormitory, the Bathroom and Matron’s Flat. Read the night-routine chart on the landing.');
    }
    if (p.d01Pending) {
      p.d01Pending = false;
      this.d01Timer = 0.9;
    }
    if (this.d01Timer > 0 && !p.lightsOutStarted) {
      this.d01Timer -= simDt;
      if (this.d01Timer <= 0) {
        this.d01Timer = 0;
        const b = w.beds[12]; // bed 13
        this.d01Girl.position.set(b.x, 0.15, b.z + 0.2); this.d01Girl.rotation.y = 0; this.d01Girl.visible = true; p.d01Shown = true;
      }
    }
    // D-02 sit-up timer
    if (p.situpT > 0) {
      p.situpT -= simDt;
      if (p.situpT <= 0) { for (const b of w.beds) if (b.i <= 13) b.girl.visible = false; if (this.d01Girl) this.d01Girl.visible = false; p.d01Shown = false; }
    }
    // D-03 window face
    if (p.peekT > 0) {
      p.peekT -= simDt;
      if (p.peekT <= 0) this.windowGirl.visible = false;
    }
    if (room === 'dorm-main' && !this.fired('D-03') && this.pz <= -33.0) {
      const wx = Math.abs(this.px - 136) < 3.0 ? 136 : (Math.abs(this.px - 153) < 3.0 ? 153 : null);
      if (wx) {
        this.windowGirl.position.set(wx, 1.82, -34.72); this.windowGirl.visible = true;
        p.peekT = st.settings.scares === 'REDUCED' ? 1.8 : 1.3;
        this.scare('D-03', { text: '[A face at the dormitory window — from outside, on the third floor, where nothing can stand.]' });
      }
    }
    // D-04 entering the bathroom
    if (!p.enteredBath && room === 'bathroom') {
      p.enteredBath = true;
      for (const m of this.redWater) m.visible = !p.lightsOutStarted;
      this.mirrorGirl.visible = true; p.mirrorT = 7.0;
      if (g.audio) g.audio.event('tap');
      this.scare('D-04', { text: '[Both taps are running red. In the mirror, a girl brushes her hair — in the mirror you are not standing in front of.]' });
      this.setObj('Search the Bathroom. Check the cubicle gap with Afrah’s camera (Tab, then F).');
    }
    if (room !== 'bathroom' && this.mirrorGirl.visible) { this.mirrorGirl.visible = false; for (const m of this.redWater) m.visible = false; }
    if (p.mirrorT > 0) { p.mirrorT -= simDt; if (p.mirrorT <= 0 && room !== 'bathroom') this.mirrorGirl.visible = false; }
    // D-05 cubicle gap, filmed with Afrah's camera
    if (room === 'bathroom' && this.fired('D-04') && !this.fired('D-05') && !p.d05Busy && st.controlled === 'afrah' && st.cameraOn && this.near(119.7, -31.5, 2.1)) {
      this.playD05();
    }
    if (p.handT > 0) {
      p.handT -= simDt;
      w.cubicleDoor.rotation.y = Math.sin((1.6 - p.handT) * 4.0) * 0.05;
      if (p.handT <= 0) w.cubicleDoor.rotation.y = 0;
    }
    // D-06 Matron's Flat and rocking chair
    if (!p.enteredFlat && room === 'matron-flat') {
      p.enteredFlat = true; p.chairStopped = false;
      if (g.audio) g.audio.event('creak');
      this.scare('D-06', { text: '[The matron’s chair is rocking, facing the door. When you look straight at it, it stops.]' });
      this.setObj('Search Matron’s Flat. Take Tape 6, use the telephone to save, and find the ladder.');
    }
    if (this.fired('D-06') && room === 'matron-flat' && !p.chairStopped) {
      const yaw = g.player.yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
      const dx = 170 - this.px, dz = -29 - this.pz, d = Math.hypot(dx, dz) || 1;
      const dot = (dx * fx + dz * fz) / d;
      if (dot > 0.9 && d < 6.5) { p.chairStopped = true; w.rockingChair.rotation.x = 0; this.sub('', '[The chair stops.]', 2.0); }
      else w.rockingChair.rotation.x = Math.sin(g.time * 3.1) * 0.085;
    }
    // Leaving the flat with the ladder starts Lights Out
    if (p.hasLadder && p.enteredFlat && !p.lightsOutStarted && room === 'dorm-main') {
      this.beginLightsOut();
    }
    if (!p.lightsOut) { this.refreshTutorial(false); return; }
    // D-09 midpoint sleep-talk
    const inBand = this.pz >= -22.4 && this.pz <= -17.6 && room === 'dorm-main';
    if (!this.fired('D-09') && inBand) {
      this.scare('D-09', { text: '“She’s in the room with us.” — every occupied bed, in unison.' });
      if (g.audio) g.audio.event('whisper');
    }
    // D-07 the line crossing the centre
    if (!p.d07Active && !p.d07Done && inBand && Math.abs(this.pz + 20) <= 1.65) this.startD07();
    if (p.d07Active) this.updateD07(simDt);
    // D-08 wakes beds 4, 11, 19
    if (p.lightsOut && st.controlled === 'afrah' && st.cameraOn) {
      for (const [id, idx, bx, bz] of [[4, 3, 130.5, -13.85], [11, 10, 130.5, -27.5], [19, 18, 159.5, -17.75]]) {
        const d = Math.hypot(this.px - bx, this.pz - bz);
        if (d <= 2.9) {
          p.d08T[id] += simDt;
          if (p.d08T[id] >= 2.0 && !p.wakeActive[id]) {
            p.wakeActive[id] = true;
            const b = w.beds[idx]; b.girl.visible = true;
            if (!this.fired('D-08')) this.scare('D-08', { text: '[Bed ' + id + ' wakes. She sits up and stares into the camera. She does not stop until the light leaves her.]' });
          }
        }
        if (p.wakeActive[id] && (d > 3.6 || st.controlled !== 'afrah' || !st.cameraOn || !p.lightsOut)) {
          p.wakeActive[id] = false; p.d08T[id] = 0; w.beds[idx].girl.visible = false;
        }
      }
    } else if (p.lightsOut) {
      for (const [id, idx] of [[4, 3], [11, 10], [19, 18]]) {
        if (p.wakeActive[id]) { p.wakeActive[id] = false; p.d08T[id] = 0; w.beds[idx].girl.visible = false; }
      }
    }
    // D-10 Afrah reaches the far beds: a girl on her own bed (bed 14)
    if (!this.fired('D-10') && p.lightsOut && st.controlled === 'afrah' && st.cameraOn && this.px >= 150 && this.pz >= -12.5 && room === 'dorm-main') {
      this.afrahBedGirl.position.set(159.5, 0.55, -8.15); this.afrahBedGirl.rotation.y = -Math.PI / 2; this.afrahBedGirl.visible = true; p.d10T = 2.6;
      this.scare('D-10', { text: '[Afrah’s camera finds a girl standing on Afrah’s own bed — bed 14 — behind where she stands.]' });
    }
    if (p.d10T > 0) { p.d10T -= simDt; if (p.d10T <= 0) this.afrahBedGirl.visible = false; }
    // D-12 bed check
    if (p.bedCheck) this.updateBedCheck(simDt);
    this.refreshTutorial(false);
  }

  // ---------- clocks ----------
  setClockAttempt(id) {
    const g = this.g, p = this.puz, w = g.world;
    if (p.clocks[id]) { this.toast(CLOCK_INFO[id].label + ' is already set.', 1.8); return; }
    const expected = CLOCK_ORDER[p.clockCount];
    if (id !== expected) {
      p.clocks = { bathroom: false, landing: false, dorm: false, flat: false }; p.clockCount = 0;
      this._refreshClocks();
      if (g.audio) g.audio.event('dent');
      this.toast('The hands spring back to twelve. Follow the chart: Bathroom → Landing → Dormitory → Flat door.', 3.4);
      return;
    }
    p.clocks[id] = true; p.clockCount++;
    this._refreshClocks();
    if (g.audio) g.audio.event('bell', { freq: 340 + p.clockCount * 32 });
    this.toast(CLOCK_INFO[id].label + ' set to ' + CLOCK_INFO[id].time + '.', 2.4);
    if (p.clockCount === 2 && !this.fired('D-02')) {
      p.situpT = 2.0; if (this.d01Girl) this.d01Girl.visible = false;
      for (const b of w.beds) if (b.i <= 13) b.girl.visible = true;
      this.scare('D-02', { text: '[At the chime, every girl in the made beds sits up at once. Two seconds. Then they lie back.]' });
    }
    if (p.clockCount === 4 && id === 'flat') {
      p.matronUnlocked = true;
      w.unlockDoor('matron'); w.setDoorOpen('matron', true);
      if (g.audio) g.audio.event('door');
      if (this.clocks.flat) this.clocks.flat.group.visible = false;
      this.toast('The Matron’s Flat door unlocks and swings open.', 2.8);
      this.setObj('Enter Matron’s Flat and find the ladder.');
      this.refreshTutorial(true);
    }
  }

  // ---------- bathroom cubicle ----------
  async playD05() {
    const g = this.g, p = this.puz;
    if (p.d05Busy || this.fired('D-05')) return;
    p.d05Busy = true;
    this.scare('D-05', { text: '[Through the cubicle gap: a folded uniform, and a cassette tape. Inside, a hand moves once, slowly, out of frame.]' });
    p.handT = 1.6;
    g.items.take('tape-7', { silent: true });
    this.toast('Tape 7 collected from the cubicle gap.', 2.6);
    await g.sleep(500);
    p.d05Busy = false;
  }

  // ---------- Lights Out ----------
  async beginLightsOut() {
    const g = this.g, st = this.st, p = this.puz;
    if (p.lightsOutStarted) return;
    p.lightsOutStarted = true; p.lightsOut = true;
    g.world.setPower(false);
    g.vane.setChapterPatrol('chapter3', { inactive: true });
    for (const b of g.world.beds) b.girl.visible = false;
    if (this.d01Girl) this.d01Girl.visible = false;
    this.mirrorGirl.visible = false; for (const m of this.redWater) m.visible = false;
    await this.cut();
    if (g.audio) g.audio.event('door');
    this.sub('Mariam', '“The lights— the whole wing’s gone dark.”', 2.6);
    await g.sleep(700);
    this.setObj('Lights out. Cross the dormitory centre. Stand still if the line passes through you. Then hide under a bed.');
    this.uncut();
    this.refreshTutorial(true);
    g.ui.updateHUD();
  }

  startD07() {
    const g = this.g, p = this.puz;
    p.d07Active = true; p.d07T = 0; p.d07Moved = false; p.d07PX = this.px; p.d07PZ = this.pz;
    this.nightLine.visible = true; this.nightLine.position.set(131, 0, -20);
    for (const n of this.nightGirls) n.pauseT = 0;
    this.scare('D-07', { text: '[A line of girls in nightdresses crosses the dormitory in the dark, silently, at walking pace. Stand still inside the line as it passes.]' });
    if (g.audio) g.audio.event('choir');
    this.refreshTutorial(true);
  }

  updateD07(simDt) {
    const g = this.g, st = this.st, p = this.puz;
    p.d07T += simDt;
    const x = 131 + 28 * Math.min(1, p.d07T / 8.8);
    this.nightLine.position.x = x;
    for (const n of this.nightGirls) {
      if (n.pauseT > 0) { n.pauseT -= simDt; n.mesh.rotation.y = Math.PI / 2; }
      else n.mesh.rotation.y = -Math.PI / 2;
    }
    const moved = Math.hypot(this.px - p.d07PX, this.pz - p.d07PZ);
    if (!p.d07Moved && moved > 0.5 && Math.abs(x - this.px) < 4.2) {
      p.d07Moved = true;
      let nearest = null, nd = 1e9;
      for (const n of this.nightGirls) {
        const gz = -20 + n.mesh.position.z;
        const d = Math.hypot(n.mesh.position.x + x - this.px, gz - this.pz);
        if (d < nd) { nd = d; nearest = n; }
      }
      if (nearest) { nearest.pauseT = 1.6; nearest.mesh.rotation.y = Math.PI / 2; }
      this.sub('', '[You moved. The nearest girl stops. Her head turns toward you. Then the line goes on.]', 2.8);
      if (!p.bedCheckStarted) this.startBedCheck();
    }
    if (p.d07T >= 8.8) {
      p.d07Active = false; p.d07Done = true; this.nightLine.visible = false;
      if (!p.bedCheckStarted) this.startBedCheck();
    }
  }

  startBedCheck() {
    const g = this.g, p = this.puz;
    if (p.bedCheckStarted) return;
    p.bedCheckStarted = true; p.bedCheck = true; p.bcZ = -6.1; p.bcWait = 0; p.fingersDone = false;
    g.vane.setChapterPatrol('chapter3', { inactive: true });
    g.vane.holdAt(144, p.bcZ, 0, true);
    this.scare('D-12', { text: '[Vane comes in with her candle. She checks each bed down the aisle, working her way toward you. Hide under a bed.]' });
    if (g.audio) g.audio.event('knock');
    this.setObj('Hide under a bed. Vane is checking every bed.');
    this.refreshTutorial(true);
  }

  updateBedCheck(simDt) {
    const g = this.g, st = this.st, p = this.puz, v = g.vane, w = g.world;
    if (p.bcZ > -31.4) p.bcZ -= 1.7 * simDt;
    else p.bcWait += simDt;
    v.state = 'scripted'; v.active = true; v.mesh.visible = true;
    v.x = 144; v.z = p.bcZ; v.yaw = 0; v._syncMesh(0.016);
    const ctrl = st.sisters[st.controlled];
    const hidden = !!ctrl.hiddenSpot;
    const room = this.room();
    if (!hidden && room === 'dorm-main' && this.pz < -6.2 && Math.abs(p.bcZ - this.pz) <= 2.5) {
      // Found.
      p.bedCheck = false; p.bedCheckDone = true; p.bedCheckCaught = true;
      g.sisters.applyMark(st.controlled, 'vane');
      g.startBlackout(1.0);
      v.active = false; v.mesh.visible = false;
      this.sub('', '[The candle is at your face. Cold fingers close around your wrist.]', 2.4);
      this.setObj('Place the ladder under the Wake Bell above the dormitory door.');
      this.refreshTutorial(true);
      return;
    }
    if (hidden && room === 'dorm-main' && !p.fingersDone && Math.abs(p.bcZ - this.pz) <= 3.0) {
      p.fingersDone = true;
      if (g.audio) g.audio.event('knock');
      this.sub('', '[Fingers curl around the bedframe above you. They test the rail, slowly, then slide away.]', 3.0);
    }
    if (p.bcZ <= -31.4 && p.bcWait >= 0.8) {
      p.bedCheck = false; p.bedCheckDone = true;
      v.active = false; v.mesh.visible = false;
      if (g.audio) g.audio.event('door');
      this.setObj('Set the ladder under the Wake Bell above the dormitory door.');
      this.sub('', '[The candle withdraws. The dormitory door clicks shut.]', 2.6);
      this.refreshTutorial(true);
    }
  }

  // ---------- ladder & Wake Bell ----------
  takeLadder() {
    const g = this.g, p = this.puz, st = this.st;
    if (p.hasLadder) return;
    p.hasLadder = true; st.carry.ladder = true;
    g.world.ladderProp.visible = false;
    if (g.audio) g.audio.event('scrape');
    this.toast('Ladder taken. You cannot sprint while carrying it.', 2.6);
    this.setObj('Carry the ladder back into the dormitory.');
    this.refreshTutorial(true);
  }

  placeLadder() {
    const g = this.g, st = this.st, p = this.puz;
    if (p.ladderPlaced) return;
    p.ladderPlaced = true; p.hasLadder = false; st.carry.ladder = false;
    const w = g.world;
    w.ladderProp.position.set(144, 0, -6.42); w.ladderProp.rotation.set(0, 0, 0.05); w.ladderProp.visible = true;
    if (g.audio) g.audio.event('scrape');
    p.lightsOutDone = true;
    this.toast('Ladder set under the Wake Bell. Lights Out is complete.', 2.8);
    this.setObj('Take the Wake Bell.');
    this.refreshTutorial(true);
  }

  async takeWakeBell() {
    const g = this.g, p = this.puz;
    if (p.bellTaken || !p.ladderPlaced || g.mode === 'cutscene') return;
    p.bellTaken = true;
    await this.cut();
    g.setClock(2, 22);
    this.scare('D-11', { text: '[The Wake Bell rings itself once. Mariam’s broken watch reads 2:22 AM.]', textDur: 3.4 });
    if (g.audio) g.audio.event('bell', { freq: 466 });
    g.world.wakeBellMesh.visible = true;
    const t0 = performance.now();
    while (true) {
      const el = performance.now() - t0;
      if (el >= 5000) break;
      const k = el / 5000;
      g.world.wakeBellMesh.rotation.z = Math.sin(el * 0.021) * 0.38 * (1 - k * 0.35);
      await g.sleep(26);
    }
    g.world.wakeBellMesh.rotation.z = 0;
    g.setClock(0, 0);
    g.world.wakeBellMesh.visible = false;
    g.items.take('bell-wake', { silent: true });
    g.items.take('key-dining', { silent: true });
    this.toast('Wake Bell collected (3 / 5). Dining Key collected.', 2.8);
    g.ui.updateHUD();
    await g.sleep(500);
    await g.card({ kicker: '3:00 AM', main: 'CHAPTER 4', small: 'THE DINNER BELL', duration: 2800 });
    g.setClock(3, 0);
    await g.fadeTo(1, 350);
    await g.loadChapter('chapter4', {});
  }

  // ---------- prompts / interaction ----------
  _nearClock() {
    let best = null, bd = 2.25;
    for (const id of CLOCK_ORDER) {
      if (id === 'flat' && this.puz.matronUnlocked) continue;
      const c = CLOCK_POINTS[id];
      const d = Math.hypot(this.px - c.x, this.pz - c.z);
      if (d <= bd) { bd = d; best = id; }
    }
    // Something to pick up that is closer than the clock comes first.
    const it = best && this.g.items.nearest(this.px, this.pz);
    if (it && Math.hypot(this.px - it.position[0], this.pz - it.position[2]) < bd) return null;
    return best;
  }

  getPrompt() {
    const g = this.g, p = this.puz;
    if (g.mode !== 'playing' || g.vent.active) return null;
    const room = this.room();
    if (room === 'landing3' && !p.chartRead && this.near(142.0, 1.7, 1.7)) return 'Read the night-routine chart';
    const ck = this._nearClock();
    if (ck) return p.clocks[ck] ? CLOCK_INFO[ck].label + ' — already set' : 'Set the ' + CLOCK_INFO[ck].label;
    if (room === 'matron-flat' && !p.hasLadder && !p.ladderPlaced && this.near(168.8, -33.0, 1.45)) return 'Take the ladder';
    if (room === 'bathroom') {
      if (this.fired('D-04') && !this.fired('D-05') && this.near(119.7, -31.5, 2.0)) {
        if (this.st.controlled === 'afrah' && this.st.cameraOn && !p.d05Busy) return null;
        return 'Film the cubicle gap with Afrah’s camera (Tab, F)';
      }
    }
    if (room === 'dorm-main' && this.near(144, -6.7, 2.25)) {
      if (p.ladderPlaced && !p.bellTaken) return 'Take the Wake Bell';
      if (p.hasLadder && p.bedCheckDone && !p.ladderPlaced) return 'Place the ladder under the Wake Bell';
    }
    const dp = this.doorPromptText(); if (dp) return dp;
    return this.nearbyPrompt();
  }

  doorPromptText() {
    const d = this.nearDoor(); if (!d || d.open) return null;
    const id = d.def.id;
    if (id === 'matron') return d.unlocked ? 'Open door' : 'Locked — Matron’s Flat (set the Flat door clock)';
    return d.unlocked ? 'Open door' : null;
  }

  async interact() {
    const g = this.g, p = this.puz, w = g.world, room = this.room();
    if (room === 'landing3' && !p.chartRead && this.near(142.0, 1.7, 1.7)) {
      p.chartRead = true; this.doc('clock-chart');
      if (g.audio) g.audio.event('pickup');
      return true;
    }
    const ck = this._nearClock();
    if (ck) { this.setClockAttempt(ck); return true; }
    if (room === 'matron-flat' && !p.hasLadder && !p.ladderPlaced && this.near(168.8, -33.0, 1.45)) { this.takeLadder(); return true; }
    if (room === 'bathroom' && this.fired('D-04') && !this.fired('D-05') && this.near(119.7, -31.5, 2.0)) {
      if (this.st.controlled === 'afrah' && this.st.cameraOn) { if (!p.d05Busy) this.playD05(); }
      else this.toast('Swap to Afrah (Tab) and switch on her camera (F) to film the cubicle gap.', 2.8);
      return true;
    }
    if (room === 'dorm-main' && this.near(144, -6.7, 2.25)) {
      if (p.ladderPlaced && !p.bellTaken) { await this.takeWakeBell(); return true; }
      if (p.hasLadder && p.bedCheckDone && !p.ladderPlaced) { this.placeLadder(); return true; }
      if (p.hasLadder && p.lightsOut && !p.bedCheckDone) { this.toast('Not yet — hide under a bed. Vane is checking the beds.', 2.4); return true; }
    }
    const d = this.nearDoor();
    if (d && !d.open) {
      const id = d.def.id;
      if (!d.unlocked) { this.toast(id === 'matron' ? 'Locked. The Flat door clock still reads twelve.' : 'Locked.', 2.2); return true; }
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
