// Chapter 2 — The Library That Listens: microphone search, trolley order, the Drag, vent crawl, office save, Mariam solo, midnight register.
import * as THREE from 'three';
import { ChapterBase } from './base.js';

const BOOKS = {
  370: { x: 72, z: -34, title: 'Register of Girls' },
  780: { x: 66, z: -22, title: "Bellfounder's Manual" },
  900: { x: 86, z: -10, title: 'A History of Ashford Hall' }
};

export class Chapter2 extends ChapterBase {
  constructor(game) {
    super(game);
    this.ch = 'chapter2'; this.zid = 'ch2';
    this.propsBuilt = false;
  }

  _ensureProps() {
    if (this.propsBuilt) return;
    const g = this.g, w = g.world, sc = g.scene;
    this.girlM03 = w._makeGirlFigure({ scale: 0.97 }); this.girlM03.visible = false; sc.add(this.girlM03);
    this.cageGirl = w._makeGirlFigure({ scale: 0.96 }); this.cageGirl.visible = false; sc.add(this.cageGirl);
    // rolling library ladder (M-08)
    const ladder = new THREE.Group();
    for (const sx of [-0.3, 0.3]) w._box(ladder, 0.07, 2.9, 0.07, w.mat.wood, sx, 1.45, 0);
    for (let i = 0; i < 8; i++) w._box(ladder, 0.62, 0.06, 0.06, w.mat.woodDark, 0, 0.25 + i * 0.34, 0);
    w._box(ladder, 0.78, 0.12, 0.28, w.mat.metal, 0, 0.06, 0);
    ladder.position.set(80, 0, -11.4); ladder.visible = true; sc.add(ladder); this.ladder = ladder;
    // M-06 eyes / face below the third vent grille
    const eyes = new THREE.Group();
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), new THREE.MeshStandardMaterial({ color: 0x9ea694, roughness: 0.8 }));
    face.scale.set(0.86, 1.05, 0.82); eyes.add(face);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xdce8cf });
    for (const sz of [-0.06, 0.06]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), eyeMat); e.position.set(0.02, 0.035, sz); eyes.add(e); }
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshStandardMaterial({ color: 0x1a1f1b, roughness: 0.9 }));
    hair.position.set(-0.03, 0.06, 0); hair.scale.set(0.9, 0.9, 1.0); eyes.add(hair);
    eyes.position.set(100.25, 1.25, -8.3); eyes.visible = false; sc.add(eyes); this.eyes = eyes;
    this.propsBuilt = true;
  }

  async start(opts = {}) {
    const g = this.g, st = this.st, p = this.puz;
    this._ensureProps();
    if (opts.loaded) { this.resume(); return; }
    g.fadeInstant(1);
    Object.assign(p, {
      enteredLib: false, found: {}, books: {}, carrying: null, shelved: [], drag: false, slotUsed: false, catalogueDone: false,
      m03T: 0, breatheT: 0, ladderT: 1, tape4Taken: false, ventActive: false, inOffice: false, mariamSolo: false, mariamSoloDone: false,
      cageOpen: false, studyTaken: false, atLanding: false, dormUnlocked: false, toCh3: false, tutorialKey: ''
    });
    st.flags.notebook = true; st.flags.torch = true; st.flags.camera = true; st.flags.mic = true; st.flags.listenUnlocked = true;
    st.cameraOn = false; st.torchOn = false; st.micOn = false; st.flags.listening = false;
    st.itemHidden['bell-study'] = true; st.itemHidden['key-dormitory'] = true; st.itemHidden['tape-3'] = true; st.itemHidden['tape-4'] = true;
    g.world.setActiveZone('ch2');
    g.world.setPower(true);
    g.world.openAllLibBooks(false); g.world.setCageChain(true); g.world.moveTrolley(84, -26); g.world.setDoorOpen('library-office', false);
    g.world.doors['dorm-wing'].unlocked = false; g.world.setDoorOpen('dorm-wing', false);
    for (const num of [370, 780, 900]) { const m = g.world.libBookMeshes['book-' + num]; if (m) m.visible = true; }
    g.world.breathingBook.scale.set(1, 1, 1); g.world.lecternBook.rotation.x = -0.28;
    this.girlM03.visible = false; this.cageGirl.visible = false; this.eyes.visible = false;
    this.ladder.position.x = 80; this.ladder.visible = true;
    g.vent.active = false;
    g.vane.setChapterPatrol('chapter2', { spawnRouteIndex: 0, sightCd: 1.5 });
    g.setClock(23, 0);
    this.place({ x: 76.2, z: -2.2, yaw: 0, pitch: 0 }, { x: 75.0, z: -1.4, yaw: 0, pitch: 0 }, 'mariam');
    this.setObj('Enter the Library. Find the three humming books and return them to the trolley in call-number order. Keep out of Vane’s way.');
    this.refreshTutorial(true);
    await this.cut();
    await g.sleep(500);
    this.uncut();
    await g.fadeTo(0, 700);
    g.ui.updateHUD();
  }

  resume() {
    const g = this.g, st = this.st, p = this.puz;
    this._ensureProps();
    g.vent.active = false; p.ventActive = false; st.cameraOn = false; st.micOn = false; st.flags.listening = false;
    g.world.openAllLibBooks(this.fired('M-10'));
    g.world.setCageChain(!p.cageOpen); g.world.moveTrolley(84, -26);
    g.world.breathingBook.scale.set(1, 1, 1);
    for (const num of [370, 780, 900]) { const m = g.world.libBookMeshes['book-' + num]; if (m) m.visible = !(p.books[num] === 'carried' || p.books[num] === 'shelved' || p.books[num] === 'gone'); }
    this.girlM03.visible = false; this.cageGirl.visible = false; this.eyes.visible = false;
    this.ladder.position.x = this.fired('M-08') ? 85.4 : 80;
    g.vane.setChapterPatrol('chapter2', { inactive: true });
    if (st.vane && st.vane.active) g.vane.applySave(st.vane);
    if (p.atLanding) { g.vane.setChapterPatrol('chapter2', { inactive: true }); }
    st.freeplay = true; st.pausedByModal = false; g.mode = 'playing';
    g.player.syncFromState();
    this.refreshTutorial(true);
    g.ui.updateHUD();
  }

  itemChapter() { return false; }
  itemAllowed(it) {
    const p = this.puz;
    if (it.id === 'bell-study' || it.id === 'key-dormitory' || it.id === 'tape-3') return false; // handed out at the cage
    if (it.id === 'tape-4') return false; // picked up in the vent
    if (it.id === 'battery-5' || it.id === 'bandage-3' || it.id === 'tape-5') return !!p.inOffice || !!p.mariamSoloDone;
    if (it.id === 'battery-7') return !p.atLanding || true;
    return true;
  }
  room() { return this.g.world.roomAt(this.px, this.pz); }

  statusLines() {
    const g = this.g, p = this.puz;
    if (g.vent.active) return ['VENT CRAWL · W/S move'];
    const arr = [];
    if (p.carrying) arr.push('Carrying book ' + p.carrying);
    if (this.st.flags.listening) {
      const b = this._nearBook(4.2);
      arr.push(b ? 'A faint hum… book ' + b : 'Only the building settling.');
    }
    if (p.tutorialKey === 'solo') arr.push('Mariam alone');
    return arr;
  }

  _nearBook(maxR) {
    let best = null, bd = maxR;
    for (const num of [370, 780, 900]) {
      const b = BOOKS[num];
      const d = Math.hypot(this.px - b.x, this.pz - b.z);
      if (d < bd) { bd = d; best = Number(num); }
    }
    return best;
  }

  refreshTutorial(force) {
    const g = this.g, p = this.puz, ui = g.ui;
    let key = '', title = '', body = '';
    if (g.vent.active) { key = 'vent'; title = 'VENT CRAWL'; body = 'Use <kbd>W</kbd> / <kbd>S</kbd> to crawl along the duct. Follow it into the Library Office.'; }
    else if (p.atLanding) { key = 'landing'; title = 'DORMITORY WING'; body = p.dormUnlocked ? 'Step through the open Dormitory Wing door on the east side of the landing.' : 'Use the Dormitory Key on the Dormitory Wing door at the east side of the landing.'; }
    else if (p.mariamSolo) {
      if (!this.fired('M-08')) { key = 'solo'; title = 'MARIAM ALONE'; body = 'Find the third humming book at the History shelves by the window. Hold <kbd>Q</kbd> to listen. Afrah waits hidden in the office.'; }
      else if (p.carrying === 900) { key = 'solo-carry'; title = 'MARIAM ALONE'; body = 'Carry the third book to the Returns Cage on the south wall and open it.'; }
      else { key = 'solo-done'; title = ''; body = ''; }
    } else if (p.inOffice) { key = 'office'; title = 'LIBRARY OFFICE'; body = 'Take Tape 5 from the desk. The telephone saves progress. Open the door when you are ready to go back.'; }
    else if (!p.enteredLib) { key = 'mic'; title = 'MICROPHONE'; body = 'Press <kbd>R</kbd> to switch on the microphone. Hold <kbd>Q</kbd> as Mariam to listen. Find the books that hum in the Library.'; }
    else if (!this.fired('M-03')) { key = 'cam'; title = 'CAMERA ON YOURSELF'; body = 'Swap to Afrah (<kbd>Tab</kbd>), step among the stacks, and press <kbd>F</kbd>. See what her night-vision sees behind her.'; }
    else if (p.shelved.length < 2) { key = 'books'; title = 'HUMMING BOOKS'; body = 'Hold <kbd>Q</kbd> near the stacks to find a humming book. Take it to the return trolley. Shelve in call-number order: <b>370 → 780 → 900</b>.'; }
    else { key = 'none'; title = ''; body = ''; }
    // Always refresh after key transitions; during mic step show hint update if mic toggled
    if (!force && key === p.tutorialKey) return;
    p.tutorialKey = key;
    ui.setTutorial(title || null, body || '');
  }

  update(dt, simDt) {
    const g = this.g, st = this.st, p = this.puz, w = g.world;
    if (g.mode !== 'playing' || !st.freeplay) return;
    if (g.vent.active) { this.updateVent(simDt); return; }
    if (p.atLanding) {
      if (p.dormUnlocked && this.px >= 80.4 && this.pz >= -3.5 && this.pz <= -0.5 && !p.toCh3) { p.toCh3 = true; this.toCh3(); }
      return;
    }
    const room = this.room();
    // M-01 entering the Library
    if (!p.enteredLib && room === 'library-main') {
      p.enteredLib = true; p.startLib = true;
      w.lecternBook.rotation.x = -1.0;
      this.scare('M-01', { text: '[A book falls open on the lectern. The page shows a photograph of Afrah, taken from behind — in this library, tonight.]' });
      if (g.audio) g.audio.event('knock');
      this.setObj('Find the three humming books. Hold Q (Mariam) to listen; use the microphone (R) to sweep the stacks.');
      this.refreshTutorial(true);
    }
    // M-02 Reference shelves breathing book
    if (!this.fired('M-02') && room === 'library-main' && this.pz <= -32.3 && this.px >= 62 && this.px <= 84) {
      p.breatheT = 5.0;
      this.scare('M-02', { text: '[One book on the Reference shelves is breathing. Its cover rises and falls, slowly.]' });
    }
    if (p.breatheT > 0) {
      p.breatheT -= simDt;
      const k = 1 + Math.sin((5.0 - p.breatheT) * 2.2) * 0.09;
      w.breathingBook.scale.set(1, Math.max(0.7, k), 1 + (k - 1) * 0.8);
      if (p.breatheT <= 0) w.breathingBook.scale.set(1, 1, 1);
    }
    // M-03 first time Afrah turns the camera on herself in the stacks
    if (!this.fired('M-03') && p.enteredLib && st.controlled === 'afrah' && st.cameraOn && room === 'library-main' && this.pz < -7) {
      this.scare('M-03', { text: '[In Afrah’s night-vision, a girl stands close behind her, reading over her shoulder. When the camera drops, no one is there.]' });
      p.m03T = 2.8; this.girlM03.visible = true;
      this.refreshTutorial(true);
    }
    if (p.m03T > 0) {
      p.m03T -= simDt;
      const ctrl = st.sisters[st.controlled];
      if (!st.cameraOn || st.controlled !== 'afrah') { p.m03T = 0; this.girlM03.visible = false; }
      else {
        const yaw = ctrl.yaw || 0;
        const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
        const rx = Math.cos(yaw), rz = -Math.sin(yaw);
        this.girlM03.position.set(ctrl.x + fx * 1.12 + rx * 0.55, 0, ctrl.z + fz * 1.12 + rz * 0.55);
        this.girlM03.rotation.y = yaw + Math.PI;
        if (p.m03T <= 0) { this.girlM03.visible = false; st.cameraOn = false; this.toast('The camera has a dead girl in it. Afrah switches it off.', 2.4); }
      }
    }
    // listening to locate a humming book (Mariam only; main handles Q hold)
    // (progress handled in onListen below)
    // shelf ladder rolling (M-08)
    if (p.ladderT < 1) {
      p.ladderT = Math.min(1, p.ladderT + simDt * 0.6);
      const e = p.ladderT * p.ladderT * (3 - 2 * p.ladderT);
      this.ladder.position.x = 80 + 5.4 * e;
    }
    // Mariam solo triggers
    if (p.mariamSolo && !p.mariamSoloDone) {
      const dHist = Math.hypot(this.px - 86, this.pz + 10);
      if (!this.fired('M-07') && dHist <= 5.2) {
        this.scare('M-07', { noPanic: true, text: '[A whisper runs through the stacks and resolves into Mariam’s own voice: “Run.” At the end of the row, Vane’s candle appears.]' });
        if (g.audio) g.audio.event('whisper');
      }
      if (this.fired('M-07') && !this.fired('M-08') && dHist <= 2.6) {
        p.found[900] = true; p.ladderT = 0;
        this.scare('M-08', { noPanic: true, text: '[A shelf ladder rolls along the stacks by itself and stops at exactly the book Mariam needs.]' });
        if (g.audio) g.audio.event('scrape');
        this.setObj('Take A History of Ashford Hall (900) to the Returns Cage on the south wall.');
        this.refreshTutorial(true);
      }
    }
    this.refreshTutorial(false);
    // safety: clicking E on ch2 uses prompt; hints
  }

  onListenStart() {
    const p = this.puz;
    if (this.g.vent.active) return;
    p.listenProg = p.listenProg || {};
  }
  onListen(dt, t) {
    const g = this.g, st = this.st, p = this.puz;
    if (g.vent.active) return;
    const room = this.room();
    if (room !== 'library-main') return;
    const b = this._nearBook(4.4);
    if (!b || p.found[b]) return;
    p.listenProg = p.listenProg || {};
    p.listenProg[b] = (p.listenProg[b] || 0) + dt;
    if (p.listenProg[b] >= 1.1) {
      p.found[b] = true;
      if (g.audio) g.audio.event('mic');
      this.toast('A hum resolves into ' + BOOKS[b].title + ' (' + b + '). Press E at its shelf.', 3.0);
      this.refreshTutorial(true);
    }
  }
  onListenEnd(maxed, t) {
    const p = this.puz;
    if (maxed) this.toast('Six seconds is the limit — the hum fades.', 2.0);
    this.refreshTutorial(false);
  }

  _buildCustomDone() {}

  updateVent(simDt) {
    const g = this.g, st = this.st, p = this.puz, vs = this.vs;
    if (!vs) return;
    const keys = g.input.keys;
    let fwd = 0;
    if (keys.KeyW || keys.ArrowUp || keys.KeyD) fwd += 1;
    if (keys.KeyS || keys.ArrowDown || keys.KeyA) fwd -= 1;
    if (g.input.move) fwd += g.input.move.f;
    const cam = g.camera;
    if (vs.dip > 0) {
      vs.dip -= simDt;
      cam.position.set(99.05, 2.92, -8.3);
      cam.rotation.set(-0.94, -Math.PI / 2, 0, 'YXZ');
      if (vs.dip <= 0) this.eyes.visible = false;
      return;
    }
    if (vs.leg === 1) {
      vs.x += fwd * 1.55 * simDt;
      vs.x = Math.max(68.0, Math.min(100.25, vs.x));
      st.sisters.afrah.x = vs.x; st.sisters.afrah.z = -8.3;
      cam.position.set(vs.x, 3.36, -8.3); cam.rotation.set(-0.05, -Math.PI / 2, 0, 'YXZ');
      if (!p.tape4Taken && vs.x >= 82) {
        p.tape4Taken = true; g.items.take('tape-4', { silent: true });
        this.toast('Tape 4 collected from the duct.', 2.4);
      }
      if (!vs.knock && vs.x >= 84) {
        vs.knock = true;
        if (g.audio) g.audio.event('knock');
        this.sub('Afrah', '“There’s knocking. In the wall.”', 2.2);
      }
      if (!this.fired('M-06') && vs.x >= 96.4) {
        this.scare('M-06', { text: '[Eyes at the grille below Afrah. A girl is on the library floor, looking up into the vent.]' });
        vs.dip = 1.4; this.eyes.visible = true;
        if (g.audio) g.audio.event('scrape');
      }
      if (vs.x >= 100.2) {
        vs.leg = 2; vs.x = 100.6; vs.z = -9.5;
        this.toast('The duct turns north. Crawl on toward the office.', 2.4);
      }
    } else {
      vs.z -= fwd * 1.55 * simDt;
      vs.z = Math.max(-20.35, Math.min(-9.3, vs.z));
      st.sisters.afrah.x = 100.6; st.sisters.afrah.z = vs.z;
      cam.position.set(100.6, 3.36, vs.z); cam.rotation.set(-0.05, 0, 0, 'YXZ');
      if (vs.z <= -20.3) this.exitVent();
    }
  }

  startVent() {
    const g = this.g, st = this.st, p = this.puz;
    p.ventActive = true; g.vent.active = true; st.cameraOn = true;
    st.sisters.afrah.hiddenSpot = null; st.sisters.afrah.x = 68.0; st.sisters.afrah.z = -8.3; st.sisters.afrah.yaw = -Math.PI / 2;
    st.sisters.mariam.x = 84.5; st.sisters.mariam.z = -26.4;
    this.vs = { leg: 1, x: 68.0, z: -8.3, knock: false, dip: 0 };
    this.eyes.visible = false;
    g.player.syncFromState();
    g.vent.active = true;
    this.setObj('Crawl through the ceiling vent as Afrah. W / S to move.');
    this.refreshTutorial(true);
  }

  exitVent() {
    const g = this.g, st = this.st, p = this.puz;
    g.vent.active = false; p.ventActive = false; st.cameraOn = false;
    this.eyes.visible = false;
    p.inOffice = true;
    st.sisters.afrah.x = 100.9; st.sisters.afrah.z = -20.3; st.sisters.afrah.yaw = 0.35; st.sisters.afrah.pitch = 0;
    g.player.syncFromState();
    this.setObj('Search the Library Office. Take Tape 5. The telephone saves progress. The door leads back to the Library.');
    if (g.audio) g.audio.event('crawl');
    this.refreshTutorial(true);
    g.ui.updateHUD();
  }

  // ---------- books / trolley ----------
  _nearBookAt(num, r) { const b = BOOKS[num]; return Math.hypot(this.px - b.x, this.pz - b.z) <= r; }

  takeBook(num) {
    const g = this.g, p = this.puz;
    if (p.carrying) { this.toast('Hands full — shelve the book on the trolley first.', 2.2); return; }
    if (!p.found[num]) { this.toast('The shelf is quiet. Hold Q as Mariam nearby to listen.', 2.4); return; }
    p.carrying = num; p.books[num] = 'carried';
    const m = g.world.libBookMeshes['book-' + num]; if (m) m.visible = false;
    this.doc('marginalia-' + num);
    if (g.audio) g.audio.event('pickup');
    // The third book goes through the Returns Cage, not the trolley.
    this.toast('Carrying: ' + BOOKS[num].title + ' (' + num + '). ' + (p.mariamSolo ? 'Take it to the Returns Cage.' : 'Return it to the trolley.'), 2.8);
    this.setObj(p.mariamSolo ? 'Take the third book to the Returns Cage on the south wall and open it.' : 'Return the three books to the trolley in call-number order: 370 → 780 → 900.');
    this.refreshTutorial(true);
  }

  shelfAtTrolley() {
    const g = this.g, p = this.puz;
    if (!p.carrying) { this.toast('The return trolley. Its shelves are numbered 370, 780, 900.', 2.4); return; }
    if (p.mariamSolo) { this.toast('The trolley is jammed. Take the third book to the Returns Cage on the south wall.', 2.8); return; }
    const expected = [370, 780, 900][p.shelved.length];
    if (p.carrying !== expected) {
      g.sisters.addPanic(10, { panicRoom: 'library-main' });
      if (g.audio) g.audio.event('dent');
      this.sub('Afrah', '“Wrong order— the cart’s shaking—”', 2.0);
      this.toast('Out of order. Check the call numbers: 370 → 780 → 900.', 2.6);
      return;
    }
    const num = p.carrying;
    p.shelved.push(num); p.books[num] = 'shelved'; p.carrying = null;
    if (g.audio) g.audio.event('pickup');
    const n = p.shelved.length;
    this.toast('Shelved ' + num + ' (' + n + ' / 3).', 2.4);
    if (n < 2) { this.setObj('One book returned. Find the next humming book (hold Q near the stacks).'); this.refreshTutorial(true); return; }
    if (n === 2 && !p.drag) { this.triggerDrag(); return; }
  }

  async triggerDrag() {
    const g = this.g, st = this.st, p = this.puz;
    if (p.drag) return;
    p.drag = true;
    await this.cut();
    st.split = true; st.splitId = 'afrah';
    const a = st.sisters.afrah;
    a.cowering = false; a.panic = Math.min(99, a.panic);
    let sx = a.x, sz = a.z;
    if (Math.hypot(sx - 84, sz + 26) > 8 || Math.abs(sx - 84) > 14) { sx = 83.2; sz = -25.2; }
    st.controlled = 'afrah';
    a.x = sx; a.z = sz; a.yaw = Math.PI / 2; a.hiddenSpot = null;
    g.player.clearHiddenView(); g.player.syncFromState();
    st.sisters.mariam.x = 84.8; st.sisters.mariam.z = -26.6; st.sisters.mariam.yaw = 0;
    this.scare('M-05', { text: '[Something seizes Afrah’s ankle and drags her between the stacks — up, through a ceiling grille, into the dark.]' });
    if (g.audio) g.audio.event('drag');
    g.shake(0.9, 0.5);
    const tx = 68.4, tz = -8.4, t0 = performance.now();
    while (true) {
      const k = Math.min(1, (performance.now() - t0) / 1800);
      const e = k * k * (3 - 2 * k);
      g.player.setPose(sx + (tx - sx) * e, sz + (tz - sz) * e, Math.PI / 2 + e * 2.2, 0.16 * Math.sin(k * Math.PI));
      a.yaw = g.player.yaw;
      if (k >= 1) break;
      await g.sleep(16);
    }
    this.startVent();
    await g.sleep(250);
    this.uncut();
    this.refreshTutorial(true);
    g.ui.updateHUD();
  }

  useReturnsSlot() {
    const g = this.g, p = this.puz;
    if (p.slotUsed) return;
    p.slotUsed = true;
    this.scare('M-04', { text: '[A hand pushes a book back OUT through the returns slot, from inside the locked cage.]' });
    if (g.audio) { g.audio.event('drawer'); g.audio.event('knock'); }
  }

  async openCageWithBook() {
    const g = this.g, p = this.puz;
    await this.cut();
    p.carrying = null; p.books[900] = 'gone';
    this.cageGirl.visible = true;
    this.cageGirl.position.set(91.3, 0, -31.7); this.cageGirl.rotation.y = Math.PI;
    this.scare('M-09', { text: '[A girl is shelving books inside the Returns Cage. She takes the book from Mariam’s hands, shelves it, and is gone.]' });
    await g.sleep(800);
    await g.sleep(2200);
    this.cageGirl.visible = false;
    p.shelved.push(900); p.cageOpen = true;
    g.world.setCageChain(false);
    if (g.audio) g.audio.event('chain');
    this.toast('The third book is shelved. The Returns Cage is unlocked.', 2.8);
    this.setObj('Take the Study Bell from the open Returns Cage.');
    this.uncut(); this.refreshTutorial(true);
  }

  async takeStudyBell() {
    const g = this.g, st = this.st, p = this.puz;
    p.studyTaken = true;
    g.items.take('bell-study', { silent: true });
    g.items.take('key-dormitory', { silent: true });
    g.items.take('tape-3', { silent: true });
    this.toast('Study Bell collected (2 / 5). Dormitory Key and Tape 3 collected.', 3.0);
    g.ui.updateHUD();
    await this.cut();
    g.setClock(0, 0);
    this.scare('M-10', { text: '[The register on the desk reads a fourteenth name — Layla Haddad — and every book in the Library opens at once.]', textDur: 3.8 });
    g.world.openAllLibBooks(true);
    if (g.audio) g.audio.event('choir');
    await g.sleep(900);
    await g.card({ kicker: 'MIDNIGHT', main: 'THE FOURTEENTH NAME', small: 'Layla Haddad · 1998', duration: 2300 });
    st.sisters.afrah.hiddenSpot = null; st.sisters.afrah.cowering = false;
    p.atLanding = true; p.mariamSoloDone = true; p.inOffice = false;
    g.vane.setChapterPatrol('chapter2', { inactive: true });
    this.place({ x: 76.0, z: -2.4, yaw: -Math.PI / 2, pitch: 0 }, { x: 75.1, z: -2.7, yaw: -Math.PI / 2, pitch: 0 }, 'mariam');
    g.setClock(0, 0);
    this.setObj('Unlock the Dormitory Wing door on the First-Floor Landing with the Dormitory Key.');
    await this.say('Mariam', '“The register has her name. It has ours too, now. Come on — the dormitory wing is through that door.”', 3000);
    this.uncut(); this.refreshTutorial(true); g.ui.updateHUD();
  }

  async beginMariamSolo() {
    const g = this.g, st = this.st, p = this.puz;
    p.inOffice = false; p.mariamSolo = true;
    await this.cut();
    g.world.setDoorOpen('library-office', false);
    const a = st.sisters.afrah;
    a.x = 101.4; a.z = -21.6; a.yaw = Math.PI / 2; a.hiddenSpot = 'lib-office-desk'; a.cowering = false;
    st.split = true; st.splitId = 'mariam';
    g.vane.setChapterPatrol('chapter2', { spawnRouteIndex: 0, sightCd: 1.6 });
    const m = st.sisters.mariam;
    m.x = 92.0; m.z = -15.0; m.yaw = 2.35; m.pitch = 0; m.hiddenSpot = null;
    st.controlled = 'mariam';
    g.player.clearHiddenView(); g.player.syncFromState();
    this.setObj('Mariam alone: find the third book at the History shelves by the window, then take it to the Returns Cage.');
    await this.say('Afrah', '“I’ll stay here. Mariam — the third book. Please.”', 2500);
    this.uncut(); this.refreshTutorial(true); g.ui.updateHUD();
  }

  async toCh3() {
    const g = this.g;
    await this.cut();
    await g.card({ kicker: '12:00 AM — MIDNIGHT', main: 'CHAPTER 3', small: 'LIGHTS OUT', duration: 2800 });
    g.setClock(0, 0);
    await g.fadeTo(1, 350);
    await g.loadChapter('chapter3', {});
  }

  // ---------- prompts / interaction ----------
  doorPromptText() {
    const g = this.g, d = this.nearDoor();
    if (!d || d.open) return null;
    const id = d.def.id;
    if (id === 'dorm-wing') return d.unlocked ? 'Open door' : (g.hasKey('dormitory') ? 'Unlock Dormitory Wing door' : 'Locked — Dormitory Wing');
    if (id === 'library-office') return d.unlocked ? 'Open door' : 'Locked — Library Office';
    return d.unlocked ? 'Open door' : null;
  }

  getPrompt() {
    const g = this.g, p = this.puz;
    if (g.mode !== 'playing' || g.vent.active) return null;
    const dp = this.doorPromptText(); if (dp) return dp;
    const room = this.room();
    if (room === 'library-main') {
      if (!p.catalogueDone && this.near(78, -10, 2.1)) return 'Search the card catalogue';
      for (const num of [370, 780, 900]) {
        if (!this._nearBookAt(num, 1.95)) continue;
        const state = p.books[num];
        if (state === 'shelved' || state === 'gone') continue;
        if (state === 'carried' && p.carrying === num) return 'Put back the book (' + num + ')';
        if (state === 'carried') continue;
        if (p.mariamSolo && num === 900) {
          if (!this.fired('M-08')) return null;
          return p.carrying ? 'Hands full — shelve the book first' : 'Take ' + BOOKS[900].title + ' (900)';
        }
        if (!p.found[num]) return 'Listen for the hum (hold Q nearby)';
        return p.carrying ? 'Hands full — shelve the book first' : 'Take the humming book (' + num + ')';
      }
      if (p.carrying && !p.mariamSolo && this.near(84, -26, 2.4)) return 'Shelve the book on the return trolley';
      if (!p.cageOpen && this.near(91, -28.8, 2.6)) {
        if (p.mariamSolo && p.carrying === 900) return 'Open the Returns Cage';
        if (!p.slotUsed) return 'Use the returns slot';
      }
      if (p.cageOpen && !p.studyTaken && this.near(91, -28.8, 2.7)) return 'Take the Study Bell, Dormitory Key and Tape 3';
    }
    return this.nearbyPrompt();
  }

  async interact() {
    const g = this.g, p = this.puz, w = g.world;
    if (g.vent.active) return false;
    // doors first
    const d = this.nearDoor();
    if (d && !d.open) {
      const id = d.def.id;
      if (!d.unlocked) {
        if (id === 'dorm-wing' && g.hasKey('dormitory')) {
          w.unlockDoor('dorm-wing'); w.setDoorOpen('dorm-wing', true); p.dormUnlocked = true;
          if (g.audio) g.audio.event('door');
          this.toast('Dormitory Wing unlocked.', 2.2);
          this.refreshTutorial(true);
          return true;
        }
        this.toast(id === 'dorm-wing' ? 'Locked. The Dormitory Key is needed.' : 'Locked.', 2.2);
        return true;
      }
      if (id === 'library-office' && p.inOffice && !p.mariamSolo && !p.mariamSoloDone) {
        w.setDoorOpen('library-office', true);
        if (g.audio) g.audio.event('door');
        await this.beginMariamSolo();
        return true;
      }
      w.setDoorOpen(id, true);
      if (g.audio) g.audio.event('door');
      return true;
    }
    const room = this.room();
    if (room === 'library-main') {
      if (!p.catalogueDone && this.near(78, -10, 2.1)) {
        p.catalogueDone = true; this.doc('catalogue');
        if (g.audio) g.audio.event('drawer');
        return true;
      }
      for (const num of [370, 780, 900]) {
        if (!this._nearBookAt(num, 1.95)) continue;
        const state = p.books[num];
        if (state === 'shelved' || state === 'gone') continue;
        if (state === 'carried') {
          if (p.carrying === num) {
            p.carrying = null; p.books[num] = 'shelf';
            const m = w.libBookMeshes['book-' + num]; if (m) m.visible = true;
            if (g.audio) g.audio.event('pickup');
            this.toast('Book ' + num + ' returned to its shelf.', 2.2);
            this.refreshTutorial(true);
            return true;
          }
          continue;
        }
        if (p.mariamSolo && num === 900) {
          if (!this.fired('M-08')) { this.toast('Nothing here yet. Move closer to the History shelves and listen.', 2.2); return true; }
          this.takeBook(900); return true;
        }
        this.takeBook(num); return true;
      }
      if (this.near(84, -26, 2.4) && (p.carrying || true)) { this.shelfAtTrolley(); return true; }
      if (!p.cageOpen && this.near(91, -28.8, 2.6)) {
        if (p.mariamSolo && p.carrying === 900) { await this.openCageWithBook(); return true; }
        if (!p.slotUsed) { this.useReturnsSlot(); return true; }
        if (p.mariamSolo && !p.carrying) { this.toast('The cage is locked. Use the returns slot, or bring the third book.', 2.4); return true; }
      }
      if (p.cageOpen && !p.studyTaken && this.near(91, -28.8, 2.7)) { await this.takeStudyBell(); return true; }
    }
    if (await g.pickupNearest()) return true;
    if (this.tryPhone()) return true;
    if (this.hide()) return true;
    return false;
  }
}
