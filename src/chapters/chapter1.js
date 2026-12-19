// Chapter 1 — The Flooded Hall: Afrah's solo wade, fuse box, Staff Room, Room 3C, Vane and Room 3B.
import { ChapterBase } from './base.js';

export class Chapter1 extends ChapterBase {
  constructor(game) {
    super(game);
    this.ch = 'chapter1'; this.zid = 'ch1';
  }

  async start(opts = {}) {
    const g = this.g, st = this.st, p = this.puz;
    if (opts.loaded) { this.resume(); return; }
    g.fadeInstant(1);
    st.flags.notebook = true; st.flags.torch = true; st.flags.camera = true; st.flags.mic = false; st.flags.listenUnlocked = false;
    st.cameraOn = false; st.torchOn = false; st.micOn = false;
    Object.assign(p, {
      phase: 'explore', boxOpened: false, fuseFitted: false, lightsOutT: 0, farReached: false, reunited: false,
      enteredStaff: false, drawerOpen: false, gotKey3c: false, entered3c: false, gotKey3b: false, door3cUnlocked: false, door3bUnlocked: false,
      entered3b: false, s15Sent: false, s15Passed: false, registerDone: false, s12: false, girlT: 0, faceT: 0, bellTaken: false, gotPlan3a: false, desksSeq: false, beamHint: false
    });
    st.itemHidden['bell-lesson'] = true;
    g.world.setActiveZone('base');
    g.world.resetDoors();
    g.world.setPower(true);
    g.world.unlockDoor('flood_hall'); g.world.setDoorOpen('flood_hall', false);
    g.world.setFuseState('closed'); g.world.setKeyCabinet(false);
    g.world.showFaceS06(false); g.world.showGirlUnderDesk(false); g.world.showFootprints(false);
    g.world.bell.visible = true; g.world.bellLight.intensity = 1.6;
    g.world.setChalkName('');
    g.vane.setChapterPatrol('chapter1', { inactive: true });
    g.setClock(22, 0);
    g.ui.updateHUD();
    await this.cut();
    await g.card({ kicker: '10:00 PM', main: 'CHAPTER 1', small: 'THE FLOODED HALL', duration: 2800 });
    g.fadeInstant(0);
    // Pre-split exploration: both sisters in the Entrance Hall; the Flooded Corridor door stays shut.
    st.follow = 'follow'; st.panicCap99 = false;
    this.place({ x: 5.2, z: -24.0, yaw: -Math.PI / 2, pitch: 0 }, { x: 4.3, z: -24.0, yaw: -Math.PI / 2, pitch: 0 }, 'mariam');
    st.split = false; st.splitId = null;
    this.setObj('Explore the classroom wing. The Staff Room and Room 3B are locked.');
    this.uncut();
    g.ui.updateHUD();
  }

  resume() {
    const g = this.g, st = this.st, p = this.puz;
    g.world.showFaceS06(false); g.world.showGirlUnderDesk(false); g.world.showFootprints(false);
    g.world.bell.visible = !p.bellTaken; g.world.bellLight.intensity = p.bellTaken ? 0 : 1.6;
    g.world.setFuseState(p.fuseFitted ? 'fitted' : (p.boxOpened ? 'open' : 'closed'));
    g.world.setKeyCabinet(!!p.boxOpened);
    g.world.setPower(!(p.lightsOutT > 0));
    g.world.unlockDoor('flood_hall');
    if (p.phase === 'explore') g.world.setDoorOpen('flood_hall', false);
    if (p.reunited) { g.world.openGate(); }
    if (p.gotKey3b) { const name = st.controlled === 'afrah' ? 'Afrah' : 'Mariam'; g.world.setChalkName(name); }
    g.vane.setChapterPatrol('chapter1', { inactive: true });
    if (st.vane && st.vane.active) g.vane.applySave(st.vane);
    st.split = false; st.splitId = null; st.panicCap99 = false; st.freeplay = true; st.pausedByModal = false;
    g.mode = 'playing';
    g.player.syncFromState();
    g.ui.updateHUD();
  }

  itemChapter() { return false; }

  itemAllowed(it) {
    const p = this.puz;
    if (it.id === 'key-brass') return false; // granted by the fuse box beat
    if (it.id === 'key-3c') return !!p.enteredStaff && !p.gotKey3c;
    if (it.id === 'key-3b') return !!p.entered3c && !p.gotKey3b;
    if (it.id === 'key-stairwell') return false; // found under the Lesson Bell
    if (it.id === 'bell-lesson') return false; // handled via world bell interaction
    if (it.id === 'tape-2' || it.id === 'battery-2' || it.id === 'bandage-1') return !!p.enteredStaff;
    if (it.id === 'battery-3') return this.room() === 'classroom-3a';
    if (it.id === 'bandage-2') return !!p.entered3b;
    if (it.id === 'battery-4') return this.room() === 'locker-alcove';
    if (it.id === 'battery-1') return this.room() === 'under-stairs-cupboard';
    return true;
  }

  room() { return this.g.world.roomAt(this.px, this.pz); }

  statusLines() {
    const p = this.puz;
    if (p.lightsOutT > 0) return ['LIGHTS OUT ' + p.lightsOutT.toFixed(1) + ' s — camera F for night-vision'];
    if (p.phase === 'split') return ['SEPARATED · wade west'];
    if (this.st.s15 && this.st.s15.phase === 'wait') return ['A CANDLE AT THE DOOR ' + Math.max(0, this.st.s15.t).toFixed(1) + ' s'];
    return [];
  }

  // ---------- main loop hooks ----------
  update(dt, simDt) {
    const g = this.g, st = this.st, p = this.puz, w = g.world;
    if (g.mode !== 'playing' || !st.freeplay) return;
    // Crouch hint before the fallen beam in the Flooded Corridor.
    if (p.phase === 'split' && !p.beamHint && this.px < -21.6 && this.px > -23.5) {
      p.beamHint = true;
      this.toast('Crouch (C) to crawl under the fallen beam.', 3.0);
    }
    // S-07: hand in the water mid-wade
    if (p.phase === 'split' && !this.fired('S-07') && this.px <= -16.2) {
      this.scare('S-07', { text: '[A hand breaks the water and closes around Afrah’s ankle. She tears it free — the corridor is only water again.]' });
      if (g.audio) g.audio.event('waterStep');
      g.shake(0.9, 0.4);
    }
    // Lights out for 10 seconds; wet footprints only in Afrah's night-vision camera
    if (p.lightsOutT > 0) {
      p.lightsOutT -= simDt;
      const nv = st.controlled === 'afrah' && st.cameraOn;
      w.showFootprints(nv);
      if (p.lightsOutT <= 0) {
        p.lightsOutT = 0; w.showFootprints(false); w.setPower(true);
        w.unlockDoor('flood_far'); w.setDoorOpen('flood_far', true);
        p.farReached = p.farReached || false;
        if (g.audio) g.audio.event('door');
        this.toast('The lights return. The far door is open.', 2.8);
        this.setObj('Go through the far door at the west end into the West Corridor.');
      }
      return;
    }
    // Face at 3B's glass (S-06)
    if (p.faceT > 0) {
      p.faceT -= simDt;
      if (p.faceT <= 0) w.showFaceS06(false);
    }
    if (p.girlT > 0) {
      p.girlT -= simDt;
      if (p.girlT <= 0) w.showGirlUnderDesk(false);
    }
    // Reach West Corridor through the far door
    if (p.phase === 'split' && p.fuseFitted && !p.farReached && (this.room() === 'west-corridor' || this.room() === 'flood-connector')) {
      p.farReached = true;
      this.setObj('Unbar the sealed gate at the east end of the West Corridor.');
    }
    if (p.phase === 'split' && p.farReached && w.gateOpen) {
      // safety: gate already opened
    }
    // S-06: first time the player comes within 1 m of Room 3B's door, whenever that is.
    const d3b = w.doors['3b'];
    if (!this.fired('S-06') && d3b && Math.hypot(this.px - d3b.def.x, this.pz - d3b.def.z) <= 1.0) {
      const dur = st.settings.scares === 'REDUCED' ? 1.5 : 1.0;
      w.showFaceS06(true); p.faceT = dur; p.s06Done = true;
      this.scare('S-06', { text: '[A girl’s face presses to the glass of Room 3B from inside — one second. The room behind her is empty.]' });
    }
    // First entering East Corridor after the split: S-10
    if (p.reunited && !this.fired('S-10') && this.room() === 'east-corridor' && this.px >= 9.4) {
      this.triggerS10();
    }
    // Passing the Locker Alcove: S-09
    if (p.reunited && !this.fired('S-09') && this.px > 20 && this.px < 26.2 && this.pz < -23.4 && this.room() === 'east-corridor') {
      this.scare('S-09', { text: '“Name?” — a girl’s voice, from inside the shut locker.' });
      if (g.audio) { g.audio.event('locker'); g.audio.event('knock'); }
      g.shake(0.35, 0.22);
    }
    // Staff Room entry
    if (!p.enteredStaff && this.room() === 'staff-room') {
      p.enteredStaff = true;
      this.setObj('Search the Staff Room. Use the telephone to save your progress.');
      this.sub('Mariam', '“The staff room. The plan drawer should be here.”', 3.0);
    }
    // 3C entry
    if (p.gotKey3c && !p.entered3c && this.room() === 'classroom-3c') {
      p.entered3c = true;
      this.setObj('Search Room 3C. Find the spare key to Room 3B.');
      this.sub('Mariam', '“3C. The register card names a girl in 3A. There must be a key for 3B here.”', 3.2);
    }
    // 3B entry: S-15 starts Vane's approach
    if (!p.entered3b && this.room() === 'classroom-3b') {
      p.entered3b = true; p.phase = '3b';
      this.setObj('Search Room 3B. Find the Lesson Bell. A candle is coming — hide or open the door before it reaches you.');
      if (!g.vane.active) g.vane.activate('mariam');
      g.vane.sendTo3B();
      p.s15Sent = true;
      if (g.audio) g.audio.event('candle');
      this.sub('Mariam', '“Footsteps. Hide — under a desk — before she gets to the door.”', 3.0);
      g.ui.updateHUD();
    }
    // If Vane is waiting and the 3B door stands open, she leaves without a Mark.
    if (st.s15 && st.s15.phase === 'wait' && w.doors['3b'] && w.doors['3b'].open) {
      p.s15Passed = true;
      g.scares.resolveS15('passed');
      if (g.vane.active) { g.vane._resumePatrolNearest(); g.vane._applyResumePoint(); }
    }
    // S-14 crossing the midpoint toward the teacher's desk
    if (p.entered3b && !this.fired('S-14') && this.pz <= -18.85) {
      w.showGirlUnderDesk(true); p.girlT = 2.6;
      this.scare('S-14', { text: '[A girl is already under the next desk, facing you. When you look away and back, the desk is empty.]' });
    }
    // 3B first-aid + room prompt availability
    // S-12 open doors and Vane reroute (handled in choice)
  }

  triggerS10() {
    const g = this.g, w = g.world;
    this.scare('S-10', { text: '[Inside Room 3A, desk lids slam shut one after another — the last blow lands on the 3A door as you pass it.]' });
    if (w.desks3A) {
      w.desks3A.forEach((d, i) => {
        d.target = 1;
        setTimeout(() => { if (g.audio) g.audio.event('dent'); d.target = 0; if (i === w.desks3A.length - 1) { g.shake(0.5, 0.25); if (g.audio) g.audio.event('knock'); } }, 220 + i * 85);
      });
    }
  }

  onS15Resolved(result) {
    const p = this.puz;
    if (result === 'passed') {
      p.s15Passed = true;
      this.setObj('The candle is gone. Search Room 3B and take the Lesson Bell.');
      this.toast('Vane leaves the door. Take the Lesson Bell.', 2.8);
    } else if (result === 'marked') {
      p.s15Passed = false;
    }
  }

  async openFuseBox() {
    const g = this.g, p = this.puz;
    p.boxOpened = true;
    g.world.setFuseState('open'); g.world.setKeyCabinet(true);
    this.scare('S-08', { text: '[The spare fuse is held by fingers from inside the box. They let go as Afrah takes it.]' });
    if (g.audio) g.audio.event('door');
    // The brass key sits in the cabinet beside the fuse box.
    g.items.take('key-brass', { silent: true });
    this.toast('Spare fuse taken. Brass key taken from the cabinet.', 2.8);
    this.setObj('Fit the spare fuse in the fuse box.');
    await g.sleep(250);
  }

  fitFuse() {
    const g = this.g, p = this.puz;
    p.fuseFitted = true;
    g.world.setFuseState('fitted');
    g.world.setPower(false);
    p.lightsOutT = 10.0;
    this.scare('S-11', { text: '[The wing’s lights die. Above Afrah, wet footprints cross the ceiling — visible only in the camera’s night-vision.]' });
    this.setObj('Lights out. Hold the camera up (F) and wait ten seconds.');
    this.toast('Switch on the camera with F to see in the dark.', 3.0);
  }

  // Flooded Corridor split: both sisters must be present at the door.
  bothAtFloodDoor() {
    const g = this.g, st = this.st, s = st.sisters;
    const door = g.world.doors['flood_hall'];
    if (!door || st.split) return false;
    // The follower keeps up to 3 m behind a player who can use the door from 2.7 m away.
    const atDoor = p => !!p && !p.hiddenSpot && !p.cowering && Math.hypot(p.x - door.def.x, p.z - door.def.z) <= 6.2;
    const together = Math.hypot(s.mariam.x - s.afrah.x, s.mariam.z - s.afrah.z) <= 3.6;
    return atDoor(s.mariam) && atDoor(s.afrah) && together;
  }

  async startSplit() {
    const g = this.g, st = this.st, p = this.puz;
    await this.cut();
    p.phase = 'split';
    // Afrah steps through; the door swings shut behind her and Mariam holds it from the hall side.
    st.follow = 'follow'; st.panicCap99 = false;
    this.place({ x: -8.15, z: -28.1, yaw: -Math.PI / 2, pitch: 0 }, { x: -10.7, z: -28.1, yaw: Math.PI / 2, pitch: 0 }, 'afrah');
    // place() resets split; re-apply the mandatory Flooded Corridor separation after placing.
    st.split = true; st.splitId = 'afrah';
    st.sisters.mariam.yaw = -Math.PI / 2;
    g.world.setDoorOpen('flood_hall', false);
    g.world.showFaceS06(false);
    this.face(-38, 1.3, -28.1);
    this.setObj('Wade west as Afrah. Crouch (C) under the fallen beam and find the fuse box at the far end. Press F for the camera light.');
    g.ui.toast('The door swings shut behind you. Mariam holds it. Crouch (C) under the beam and go, Afrah.', 3.6);
    await g.sleep(350);
    await this.say('Mariam', '“I have the door. Find the fuse box — I’ll keep it open from here.”', 2600);
    this.uncut();
    g.ui.updateHUD();
  }

  async unbarGate() {
    const g = this.g, st = this.st, p = this.puz;
    await this.cut();
    g.world.openGate();
    if (g.audio) { g.audio.event('gate'); g.audio.event('door'); }
    st.split = false; st.splitId = null; p.reunited = true; p.phase = 'reunited';
    this.place({ x: -9.7, z: -24.1, yaw: -Math.PI / 2, pitch: 0 }, { x: -11.1, z: -24.5, yaw: Math.PI / 2, pitch: 0 }, 'mariam');
    this.setObj('Unlock the Staff Room with the brass key. Use the telephone to save.');
    await this.say('Mariam', '“You’re through. I’ve got you. Come on — the staff room is at the end of this corridor.”', 2600);
    if (st.sisters.afrah.panic >= 70) this.toast('Afrah is close to breaking. Hold E near her as Mariam to calm her.', 3.2);
    this.uncut();
    g.ui.updateHUD();
  }

  async onKey3bTaken() {
    const g = this.g, st = this.st, p = this.puz;
    p.gotKey3b = true;
    await this.cut();
    const name = st.controlled === 'afrah' ? 'Afrah' : 'Mariam';
    this.face(-18.5, 1.75, -15.6);
    for (let i = 1; i <= 24; i++) {
      g.world.setChalkName(name, i / 24);
      if (g.audio && i % 4 === 0) g.audio.event('scrape');
      await g.sleep(70);
    }
    await g.sleep(350);
    this.scare('S-13', { text: '[Chalk writes itself across 3C’s blackboard: ' + name + '. In the register’s own handwriting.]' });
    if (g.audio) g.audio.event('candle');
    g.vane.activate('key');
    p.phase = 'vane';
    await g.sleep(650);
    this.setObj('Unlock Room 3B with the 3B key. Keep out of Vane’s candlelight.');
    this.sub('Mariam', '“A candle. At the end of the corridor. Don’t let her see you.”', 3.2);
    this.uncut();
    g.ui.updateHUD();
  }

  onItemTaken(it) {
    const p = this.puz;
    if (it.id === 'key-3c') { p.gotKey3c = true; this.setObj('Unlock Classroom 3C with the 3C key.'); }
    if (it.id === 'key-3b') { this.onKey3bTaken(); }
    if (it.id === 'key-brass') p.gotBrass = true;
  }

  async readRegisterCard() {
    const g = this.g, p = this.puz, st = this.st, w = g.world;
    const decoded = id => st.decoded.indexOf(id) >= 0;
    // Frozen gate: without the deciphered 3B class list the interaction is blocked, no penalty.
    if (!decoded('class-list-3b')) {
      g.player.writeToState();
      const have = st.docs.indexOf('class-list-3b') >= 0;
      this.toast(have ? 'Open the notebook (J), choose the 3B class list and hold E to decipher it.' : 'The 3B class list is in the Staff Room plan drawer.', 4.5);
      await this.say('Mariam', have ? '“We need to decipher the 3B class list first.”' : '“We need the 3B class list first. The staff room must have one.”', 2400);
      return;
    }
    g.player.writeToState();
    const opts = [];
    if (decoded('plan-3a')) opts.push({ label: 'Amara Ellis', key: 'amara' });
    if (decoded('plan-3c')) opts.push({ label: 'June Okafor', key: 'june' });
    opts.push({ label: 'Ruth Calder', key: 'ruth' });
    opts.push({ label: '“Mariam”', key: 'mariam' });
    const ans = await g.ui.choice({
      kicker: 'REGISTER CARD · ROOM 3B DOOR',
      title: '“Name?”',
      sub: 'At the door of Room 3B: a girl’s voice from inside. A line waits to be filled on the register card beside the door. The corridor is listening.',
      options: opts.map(o => o.label),
      canBack: true, backLabel: 'Say nothing'
    });
    if (ans == null || ans < 0 || ans >= opts.length) { g.requestPointer(); return; }
    const key = opts[ans].key;
    if (key === 'ruth') {
      // Correct name: the door unlocks normally.
      p.registerDone = true; p.door3bUnlocked = true;
      w.unlockDoor('3b'); w.setDoorOpen('3b', true);
      if (g.audio) g.audio.event('door');
      this.sub('', '[The card accepts the name. The lock turns. The door opens.]', 2.8);
      this.setObj('Enter Room 3B.');
    } else if (key === 'mariam') {
      // S-12: every door in the wing opens slowly, Vane re-routes here — and Room 3B still opens.
      p.registerDone = true; p.s12 = true; p.door3bUnlocked = true;
      this.scare('S-12', { text: '[At the name “Mariam”, every door in the wing begins to swing open — slowly.]' });
      w.unlockDoor('3b');
      w.openAllWingDoorsSlow();
      if (g.audio) g.audio.event('door');
      await g.sleep(300);
      if (g.vane.active) {
        const room = this.room() || 'east-corridor';
        g.vane._startInvestigate(this.px, this.pz, room, null, false);
      }
      this.toast('Room 3B is open. Every door is opening. Vane is coming.', 3.0);
      this.setObj('Enter Room 3B.');
    } else {
      // Wrong non-"Mariam" name: the voice repeats "Name?", Afrah +10 panic; unlimited retries.
      g.sisters.addPanic(10, { panicRoom: this.room() || 'east-corridor' });
      this.sub('', '“Name?” — the voice repeats. The card stays blank.', 2.6);
      if (g.audio) g.audio.event('fail');
    }
    g.requestPointer();
  }

  async takeLessonBell() {
    const g = this.g, p = this.puz;
    if (p.bellTaken) return;
    p.bellTaken = true;
    g.items.take('bell-lesson', { silent: true });
    g.items.take('key-stairwell', { silent: true });
    g.world.bell.visible = false; g.world.bellLight.intensity = 0;
    this.toast('Lesson Bell collected (1 / 5). Stairwell Key collected.', 2.8);
    g.ui.updateHUD();
    await this.cut();
    g.world.unlockDoor('3b'); g.world.setDoorOpen('3b', true);
    this.face(26, 1.7, -23.2);
    const v = g.vane;
    v.active = true; v.mesh.visible = true; v.state = 'scripted'; v.x = 33.0; v.z = -24.0; v.moving = false; v._syncMesh(0);
    await g.sleep(350);
    await this.moveVane(26, -23.5, 0, 2300, true);
    await g.sleep(200);
    this.sub('Vane', '“Lights out.”', 3.0);
    if (g.audio) g.audio.event('knocker');
    await g.sleep(950);
    this.scare('S-16', { panic: 0, text: '[Every light in the wing dies at once.]' });
    g.world.setPower(false, true);
    if (g.audio) g.audio.event('door');
    await g.sleep(900);
    await g.card({ kicker: '11:00 PM', main: 'CHAPTER 2', small: 'THE LIBRARY THAT LISTENS', duration: 2800 });
    g.setClock(23, 0);
    await g.fadeTo(1, 350);
    await g.loadChapter('chapter2', {});
  }

  // ---------- prompts and interaction ----------
  doorInfo() {
    const d = this.nearDoor();
    if (!d || d.open) return null;
    const id = d.def.id;
    return { d, id };
  }

  getPrompt() {
    const g = this.g, p = this.puz;
    if (g.mode !== 'playing') return null;
    if (p.phase === 'split') {
      if (!p.lightsOutT || p.lightsOutT <= 0) {
        if (p.boxOpened && !p.fuseFitted && this.near(-37.7, -28.5, 2.4)) return 'Fit the spare fuse';
        if (!p.boxOpened && this.near(-37.7, -28.5, 2.4)) return 'Open the fuse box';
      }
      if (p.farReached && !p.reunited && this.near(-10.2, -24, 2.5) && !g.world.gateOpen) return 'Unbar the gate';
      return null;
    }
    if (!p.reunited && p.farReached && this.near(-10.2, -24, 2.5) && !g.world.gateOpen) return 'Unbar the gate';
    if (this.room() === 'classroom-3b' && this.near(26, -16.6, 2.35) && !p.bellTaken) return 'Take the Lesson Bell';
    if (p.enteredStaff && !p.drawerOpen && this.near(-26.2, -21.4, 2.0)) return 'Open the plan drawer';
    if (p.entered3c && !p.gotKey3b && this.near(-18.5, -16.6, 2.2)) return 'Search the teacher’s desk';
    if (this.room() === 'classroom-3a' && !p.gotPlan3a && this.near(15.5, -16.6, 2.2)) return 'Search the teacher’s desk';
    const di = this.doorInfo();
    if (di) {
      const id = di.id, unlocked = di.d.unlocked;
      if (id === '3c') return unlocked ? 'Open door' : (g.hasKey('key3c') ? 'Unlock Classroom 3C' : 'Locked — Classroom 3C');
      if (id === '3b') return unlocked ? 'Open door' : (g.hasKey('spare3b') ? 'Unlock Room 3B' : 'Locked — Room 3B (needs the 3B key)');
      if (id === 'cupboard') return unlocked ? 'Open door' : 'Lockpick under-stairs cupboard (Mariam)';
      if (id === 'staff') return unlocked ? 'Open door' : (g.hasKey('brass') ? 'Unlock the Staff Room' : 'Locked — Staff Room (brass key)');
      if (id === '3a') return unlocked ? 'Open door' : 'Locked — Classroom 3A';
      if (id === 'flood_hall') return p.phase === 'explore' ? 'Enter the Flooded Corridor' : (unlocked ? 'Open door' : null);
      if (id === 'flood_far') return unlocked ? 'Open door' : 'Locked — far door (restore the power)';
      return unlocked ? 'Open door' : null;
    }
    return this.nearbyPrompt();
  }

  async interact() {
    const g = this.g, p = this.puz;
    // Split-phase fuse box
    if (p.phase === 'split') {
      if (p.farReached && !p.reunited && this.near(-10.2, -24, 2.5) && !g.world.gateOpen) { await this.unbarGate(); return true; }
      if (!(p.lightsOutT > 0)) {
        if (!p.boxOpened && this.near(-37.7, -28.5, 2.4)) { await this.openFuseBox(); return true; }
        if (p.boxOpened && !p.fuseFitted && this.near(-37.7, -28.5, 2.4)) { this.fitFuse(); return true; }
      }
      const sdi = this.doorInfo();
      if (sdi && sdi.id === 'flood_hall') { this.toast('The door is shut. Mariam holds it from the other side.', 2.4); return true; }
      return false;
    }
    if (p.farReached && !p.reunited && !g.world.gateOpen && this.near(-10.2, -24, 2.5)) { await this.unbarGate(); return true; }
    // 3B teacher desk: Lesson Bell only (the register card is at the door).
    if (this.room() === 'classroom-3b' && this.near(26, -16.6, 2.35) && !p.bellTaken) { await this.takeLessonBell(); return true; }
    if (p.enteredStaff && !p.drawerOpen && this.near(-26.2, -21.4, 2.0)) {
      p.drawerOpen = true;
      this.doc('class-list-3b'); this.doc('fragment-1'); this.doc('fragment-2');
      if (g.audio) g.audio.event('drawer');
      this.toast('The plan drawer holds the staff papers.', 2.4);
      return true;
    }
    if (p.entered3c && !p.gotKey3b && this.near(-18.5, -16.6, 2.2)) {
      this.doc('plan-3c'); this.doc('key-label');
      return true;
    }
    if (this.room() === 'classroom-3a' && !p.gotPlan3a && this.near(15.5, -16.6, 2.2)) {
      p.gotPlan3a = true; this.doc('plan-3a');
      return true;
    }
    // Doors
    const di = this.doorInfo();
    if (di) {
      const d = di.d, id = di.id, w = g.world;
      const openDoor = () => {
        w.setDoorOpen(id, true);
        if (g.audio) g.audio.event('door');
        if (id === '3b') this.leave3BDoor();
      };
      if (id === '3c') {
        if (!d.unlocked) {
          if (g.hasKey('key3c')) { w.unlockDoor('3c'); p.door3cUnlocked = true; openDoor(); this.toast('Classroom 3C unlocked.', 2.0); return true; }
          this.toast('Locked. A key tag on the door reads 3C.', 2.2); return true;
        }
        openDoor(); return true;
      }
      if (id === '3b') {
        if (!d.unlocked) {
          if (g.hasKey('spare3b')) { await this.readRegisterCard(); return true; }
          this.toast('Locked. The 3B key must be nearby — try Room 3C.', 2.4); return true;
        }
        openDoor(); return true;
      }
      if (id === 'flood_hall') {
        if (p.phase === 'explore') {
          if (!this.bothAtFloodDoor()) {
            g.player.writeToState();
            await this.say('Mariam', '“Together.”', 2200);
            return true;
          }
          await this.startSplit();
          return true;
        }
        openDoor(); return true;
      }
      if (id === 'cupboard') {
        if (!d.unlocked) {
          if (this.st.controlled !== 'mariam') { this.toast('Mariam can pick this lock. Swap to Mariam (Tab).', 2.4); return true; }
          g.actions.lockMove = true;
          const ok = await g.ui.runTiming({ label: 'LOCKPICK — UNDER-STAIRS CUPBOARD', hint: 'Hold E. Release when the marker is in the gold zone. A miss clicks loudly.', zoneStart: 0.42, zoneWidth: 0.16, speed: 0.85, autoHold: true });
          g.actions.lockMove = false;
          if (ok) {
            w.unlockDoor('cupboard'); w.setDoorOpen('cupboard', true);
            if (g.audio) g.audio.event('door');
            this.toast('Under-stairs cupboard unlocked.', 2.0);
          } else {
            if (g.audio) g.audio.event('click');
            this.toast('The pick clicks loudly. Vane may have heard that.', 2.6);
            if (g.vane && g.vane.active) g.vane.hearNoise('lockpick', this.px, this.pz, this.room());
          }
          return true;
        }
        openDoor(); return true;
      }
      if (id === 'staff') {
        if (!d.unlocked) {
          if (g.hasKey('brass')) { w.unlockDoor('staff'); openDoor(); this.toast('Staff Room unlocked.', 2.0); return true; }
          this.toast('Locked. The brass key is in the Flooded Corridor fusebox cabinet.', 2.6); return true;
        }
        openDoor(); return true;
      }
      if (d.unlocked) { openDoor(); return true; }
      if (id === 'flood_far') { this.toast('The far door is dead-locked. Restore the power at the fuse box.', 2.4); return true; }
      return true;
    }
    if (await g.pickupNearest()) return true;
    if (this.tryPhone()) return true;
    if (this.hide()) return true;
    return false;
  }

  leave3BDoor() {
    const g = this.g, st = this.st, p = this.puz;
    if (st.s15 && st.s15.phase === 'wait') {
      p.s15Passed = true;
      g.scares.resolveS15('passed');
      if (g.vane.active) { g.vane._resumePatrolNearest(); g.vane._applyResumePoint(); }
    }
  }
}
