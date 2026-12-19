// Finale — The Bell Tower: tower base save, 4-flight climb with Vane one flight below, Bell Chamber, 5 bells, dawn register, endings.
import * as THREE from 'three';
import { ChapterBase } from './base.js';
import { REGISTER_NAMES, SURVIVOR_NAME } from '../ui.js';

const BELL_NAMES = { 1: 'Lesson', 2: 'Study', 3: 'Wake', 4: 'Dinner', 5: 'Lab' };
const BELL_ORDER = [1, 2, 3, 4, 5];
const BELL_FREQ = { 1: 294, 2: 330, 3: 370, 4: 415, 5: 466 };
const CLASS_NAMES_13 = REGISTER_NAMES.slice(); // Ruth Calder ... Winnifred Lowe (13)
const SISTER_FULL = { mariam: 'Mariam Rahimi', afrah: 'Afrah Siddiqui' };

export class Finale extends ChapterBase {
  constructor(game) {
    super(game);
    this.ch = 'finale'; this.zid = 'finale';
    this.propsBuilt = false;
  }

  _ensureProps() {
    if (this.propsBuilt) return;
    const g = this.g, w = g.world, sc = g.scene;
    // Bell mesh on each hook
    for (let i = 0; i < w.finaleHooks.length; i++) {
      const h = w.finaleHooks[i];
      h.bell = null; h.hung = false;
    }
    // F-02 runner: a girl who overtakes the player up the stairs, soundlessly.
    this.runner = w._makeGirlFigure({ scale: 0.95 });
    this.runner.position.set(334.6, 0.12, -40); this.runner.visible = false; sc.add(this.runner);
    // Landing-window reflection surface at flight 3 (polished bell-metal tone).
    const refl = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.8), new THREE.MeshBasicMaterial({ color: 0x66766c }));
    refl.rotation.y = Math.PI / 2; refl.position.set(331.08, 1.8, -56); sc.add(refl);
    // F-05: all 13 girls on the stairs beneath Vane, holding hands across the flight.
    const gg = new THREE.Group();
    for (let i = 0; i < 13; i++) {
      const f = w._makeGirlFigure({ scale: 0.92 });
      f.position.set(331.3 + i * 0.6, 0.12, -49.2 + (i % 2) * 0.35);
      f.rotation.y = Math.PI; // facing up the stairs
      gg.add(f);
      if (i < 12) { const arm = w._box(gg, 0.6, 0.06, 0.06, new THREE.MeshStandardMaterial({ color: 0x9ea18f, roughness: 0.9 }), 331.6 + i * 0.6, 1.04 + (i % 2) * 0.05, -49.05 + (i % 2) * 0.35, 0); }
    }
    gg.visible = false; sc.add(gg); this.thirteen = gg;
    this.propsBuilt = true;
  }

  async start(opts = {}) {
    const g = this.g, st = this.st, p = this.puz, w = g.world;
    this._ensureProps();
    if (opts.loaded) { this.resume(); return; }
    g.fadeInstant(1);
    Object.assign(p, {
      climbStarted: false, f05Done: false, f05Busy: false, inChamber: false, ropeTouched: false, ropeT: 0,
      hung: [null, null, null, null, null], allHung: false, ringStarted: false, ringIdx: 0, strikes: 0, rung: [false, false, false, false, false],
      readT: 1.6, readIdx: 0, runnerT: 0, runnerStart: -40, swingT: 0, swingHook: -1, panicSpiked: false,
      endingBusy: false, cleanDone: false, tutorialKey: ''
    });
    st.flags.notebook = true; st.flags.torch = true; st.flags.camera = true; st.flags.mic = true; st.flags.listenUnlocked = true; st.flags.chase = false;
    st.panicCap99 = false; st.split = false; st.splitId = null; st.cameraOn = false; st.torchOn = false; st.micOn = false; st.carry = {};
    st.stats.strikes = 0; st.ending = null;
    w.setActiveZone('finale'); w.setPower(true);
    w.visible = true;
    w.doors['chamber-door'].unlocked = true; w.setDoorOpen('chamber-door', false);
    for (const h of w.finaleHooks) { if (h.bell && h.bell.parent) h.bell.parent.remove(h.bell); h.bell = null; h.hung = false; }
    if (w.ropeGroup) { w.ropeGroup.rotation.x = 0; w.ropeGroup.visible = true; }
    this.runner.visible = false; this.thirteen.visible = false;
    g.vane.setChapterPatrol('finale', { inactive: true });
    if (g.vane.mesh) { g.vane.mesh.visible = false; g.vane.mesh.scale.set(1, 1, 1); }
    g.setClock(5, 0);
    // In-story: the Tower Key opens the Bell Tower base door; the sisters climb the first steps in the loading card and arrive at the base.
    this.place({ x: 336.2, z: -9.2, yaw: 0.25, pitch: 0 }, { x: 334.8, z: -8.8, yaw: 0.25, pitch: 0 }, 'mariam');
    this.setObj('Use the telephone if you need it — then climb the tower to the Bell Chamber.');
    this.refreshTutorial(true);
    await this.cut();
    await g.fadeTo(0, 700);
    await this.say('Mariam', '“The Tower Key fits. Four flights. The bells are at the top.”', 2800);
    await this.say('Afrah', '“And the register is reading itself behind us. Great. Love that.”', 2800);
    this.setObj('Use the telephone if you need it — then climb the tower to the Bell Chamber.');
    this.uncut();
    g.ui.updateHUD();
  }

  resume() {
    const g = this.g, st = this.st, p = this.puz, w = g.world;
    this._ensureProps();
    g.fadeInstant(0);
    st.cameraOn = false; st.micOn = false; st.flags.listening = false; st.panicCap99 = false; st.split = false; st.carry = {};
    p.climbStarted = false; p.f05Done = false; p.f05Busy = false; p.inChamber = false; p.endingBusy = false; p.ringStarted = false; p.ringDone = false;
    p.hung = [null, null, null, null, null]; p.rung = [false, false, false, false, false]; p.strikes = 0; p.ringIdx = 0; p.allHung = false;
    st.stats.strikes = 0;
    for (const h of w.finaleHooks) { if (h.bell && h.bell.parent) h.bell.parent.remove(h.bell); h.bell = null; h.hung = false; }
    if (w.ropeGroup) { w.ropeGroup.rotation.x = 0; w.ropeGroup.visible = true; }
    w.doors['chamber-door'].unlocked = true; w.setDoorOpen('chamber-door', false);
    this.runner.visible = false; this.thirteen.visible = false;
    g.vane.setChapterPatrol('finale', { inactive: true });
    if (g.vane.mesh) { g.vane.mesh.visible = false; g.vane.mesh.scale.set(1, 1, 1); }
    this.runner.rotation.set(0, 0, 0);
    st.freeplay = true; st.pausedByModal = false; g.mode = 'playing';
    g.player.syncFromState();
    this.refreshTutorial(true);
    g.ui.updateHUD();
  }

  itemChapter() { return false; }
  itemAllowed() { return false; }
  room() { return this.g.world.roomAt(this.px, this.pz); }

  refreshTutorial(force) {
    const p = this.puz, ui = this.g.ui, st = this.st;
    let key = '', title = '', body = '';
    if (p.endingBusy) { key = 'end'; title = ''; body = ''; }
    else if (p.ringStarted) { key = 'ring'; title = 'RING THE REGISTER'; body = 'Order: <b>1 Lesson → 2 Study → 3 Wake → 4 Dinner → 5 Lab</b>. Go to the next bell, press <kbd>E</kbd> and hold until the marker reaches the gold zone, then release. A wrong bell or a missed bar is one strike. Three strikes end the night.'; }
    else if (p.allHung) { key = 'allhung'; title = 'ALL FIVE HUNG'; body = 'Now ring them in register order: <b>1 Lesson → 2 Study → 3 Wake → 4 Dinner → 5 Lab</b>. Go to a hung bell and press <kbd>E</kbd>.'; }
    else if (p.inChamber && !p.ropeTouched) { key = 'rope'; title = 'THE BELL CHAMBER'; body = 'Five hooks wait. The bell rope hangs in the middle of the floor. Touch it first (<kbd>E</kbd>).'; }
    else if (p.inChamber) { key = 'hang'; title = 'HANG THE FIVE BELLS'; body = 'Go to each of the five hooks and press <kbd>E</kbd> to hang a bell. Any hook takes any bell — hanging is not the puzzle.'; }
    else if (p.climbStarted) { key = 'climb'; title = 'THE CLIMB'; body = 'Climb four flights to the Bell Chamber. Vane walks one flight below you. If Afrah’s panic reaches 100 she runs down to the tower base — as Mariam, stay close and hold <kbd>E</kbd> to calm her before that.'; }
    else { key = 'base'; title = 'THE LAST TELEPHONE'; body = 'The Bell Tower base telephone is the last save point. Save if you need to, then climb the stairs north (<kbd>W</kbd>).'; }
    if (!force && key === p.tutorialKey) return;
    p.tutorialKey = key; ui.setTutorial(title || null, body || '');
  }

  statusLines() {
    const p = this.puz, st = this.st, arr = [];
    if (p.ringStarted && !p.cleanDone) arr.push('STRIKES ' + (p.strikes || 0) + ' / 3');
    if (p.inChamber && p.allHung && !p.cleanDone && st.afrah) {}
    if (p.ringStarted && !p.cleanDone) arr.push('Next: ' + BELL_NAMES[BELL_ORDER[Math.min(4, p.ringIdx)]] + ' Bell');
    return arr;
  }

  // ---------- climb state ----------
  _startClimb() {
    const g = this.g, p = this.puz;
    p.climbStarted = true;
    this.scare('F-01', { text: '[One flight below you, Vane is climbing too — reading the register aloud as she walks.]', textDur: 3.4 });
    const v = g.vane;
    v.active = true; v.state = 'scripted'; v.mesh.visible = true; v.mesh.scale.set(1, 1, 1);
    v.x = 335; v.z = -18.2; v.yaw = 0; v.moving = true; v._syncMesh(0);
    if (g.audio) g.audio.event('whisper');
    this.refreshTutorial(true);
    this.setObj('Climb the four flights to the Bell Chamber. Keep Afrah calm.');
    g.ui.updateHUD();
  }

  _vaneTargetZ() { return Math.max(-58, Math.min(-17.2, this.pz + 7.5)); }

  // ---------- timing for each bell ----------
  _bellTiming(idx) {
    const d = this.st.settings.difficulty || 'standard';
    let dur = 2.0 + (1.1 - 2.0) * (idx / 4);
    let width = 0.18 + (0.12 - 0.18) * (idx / 4);
    if (d === 'relaxed') { dur = Math.min(2.0, dur * 1.08); width = Math.min(0.18, width + 0.02); }
    else if (d === 'brutal') { dur = Math.max(1.1, dur * 0.92); width = Math.max(0.12, width - 0.015); }
    return { dur, width, zoneStart: 0.5 - width / 2 };
  }

  async _ringBellHook(i) {
    const g = this.g, p = this.puz, w = this.g.world;
    const num = p.hung[i];
    if (!num || p.endingBusy || p.cleanDone) return;
    const expected = BELL_ORDER[Math.min(4, p.ringIdx)];
    const hook = w.finaleHooks[i];
    // Ring visual: swing the bell.
    p.swingT = 0.9; p.swingHook = i;
    const ringBellSound = (freq, vol) => { if (g.audio) g.audio.event('bell', { freq: freq * vol, gain: 0.9 }); };
    if (num !== expected) {
      ringBellSound(BELL_FREQ[num], 0.85);
      await this._strike('Wrong bell — that is the ' + BELL_NAMES[num] + ' Bell. The register wanted the ' + BELL_NAMES[expected] + ' Bell.');
      return;
    }
    // Correct next bell: timing bar.
    p.ringStarted = true; g.ui.updateHUD();
    const t = this._bellTiming(p.ringIdx);
    g.actions.lockMove = true;
    const ok = await g.ui.runTiming({
      label: 'RING THE ' + BELL_NAMES[num].toUpperCase() + ' BELL (' + num + ')',
      hint: 'Hold E. Release when the marker is in the gold zone. Bell ' + (p.ringIdx + 1) + ' of 5.',
      zoneStart: t.zoneStart, zoneWidth: t.width, speed: 1 / t.dur, autoHold: true
    });
    g.actions.lockMove = false;
    if (p.endingBusy) return;
    if (!ok) {
      ringBellSound(BELL_FREQ[num], 0.5);
      await this._strike('Missed the bar. The ' + BELL_NAMES[num] + ' Bell clangs flat.');
      return;
    }
    // Good ring: advance the register.
    p.rung[i] = true; p.ringIdx += 1;
    ringBellSound(BELL_FREQ[num], 1.0);
    this.sub('', '[‘' + BELL_NAMES[num] + ' Bell.’ A girl’s voice answers from the dark: “Present.”]', 2.4);
    if (p.ringIdx >= 5) { await this.cleanRing(); return; }
    this.setObj('Ring the next bell: ' + BELL_NAMES[BELL_ORDER[p.ringIdx]] + ' Bell (' + BELL_ORDER[p.ringIdx] + ').');
    this.refreshTutorial(true);
    g.ui.updateHUD();
  }

  async _strike(reason) {
    const g = this.g, p = this.puz, st = this.st;
    if (p.endingBusy) return;
    p.strikes = (p.strikes || 0) + 1; st.stats.strikes = p.strikes;
    this.sub('', '[' + reason + ' STRIKE ' + p.strikes + ' / 3.]', 3.0);
    if (g.audio) g.audio.event('fail');
    g.ui.updateHUD();
    if (p.strikes >= 3) { await this.badEndingStrikes(); return; }
    this.setObj('Strikes: ' + p.strikes + ' / 3. Ring the next bell: ' + BELL_NAMES[BELL_ORDER[p.ringIdx]] + ' Bell (' + BELL_ORDER[p.ringIdx] + ').');
    this.refreshTutorial(true);
  }

  // ---------- 3 strikes: BAD — Vane rings it perfectly ----------
  async badEndingStrikes() {
    const g = this.g, p = this.puz, st = this.st, w = this.g.world;
    if (p.endingBusy) return;
    p.endingBusy = true; p.cleanDone = true;
    g.actions.lockMove = true; g.ui.cancelTiming();
    await this.cut();
    this.face(335, 1.6, -68);
    await g.sleep(450);
    // Vane arrives, takes the rope.
    await this.moveVane(335, -75.6, 0, 2200, true);
    this.sub('Vane', '“Thirteen. Fourteen. It is finished. I will take the register.”', 3.0);
    await g.sleep(2500);
    // She rings the sequence perfectly herself.
    for (let k = 0; k < 5; k++) {
      const num = BELL_ORDER[k];
      if (g.audio) g.audio.event('bell', { freq: BELL_FREQ[num] });
      const hi = p.hung.indexOf(num); if (hi >= 0) { p.swingT = 0.8; p.swingHook = hi; }
      this.sub('', '[Vane rings the ' + BELL_NAMES[num] + ' Bell.]', 0.9);
      await g.sleep(760);
    }
    if (g.audio) g.audio.event('chain');
    await g.sleep(450);
    // Her register has 15 names: the 13, Layla Haddad, and the controlled sister (the extra name).
    const extra = SISTER_FULL[st.controlled] || SISTER_FULL.mariam;
    const other = st.controlled === 'mariam' ? 'afrah' : 'mariam';
    const names = CLASS_NAMES_13.concat([SURVIVOR_NAME, extra]);
    st.ending = 'keptback'; st.stats.strikes = 3;
    g.setClock(6, 0);
    await this.say('Afrah', '“Mariam — the register — she’s written you into it.”', 2800);
    await g.sleep(300);
    g.flash('#ded6c0', 900);
    await g.sleep(700);
    this.showEnd({
      kicker: 'ASHFORD HALL ACADEMY · REGISTER OF THE SEALED CLASS · 6:00 AM',
      title: 'KEPT BACK',
      tannoy: ['“Register complete. Fifteen present.”'],
      paragraphs: [
        'Vane arrives at the Bell Chamber. She takes the rope from your hands and rings the five bells in perfect register order herself: Lesson, Study, Wake, Dinner, Lab. The doors unchain. The night ends.',
        'But her register has fifteen names. The thirteen girls of the Class of ’98. Layla Haddad. And one more — the extra name — ' + extra + ', the sister you were controlling. ' + extra + ' walks out into the morning.',
        'The final shot is from ' + (other === 'mariam' ? 'Mariam' : 'Afrah') + '’s camera. ' + extra + ' is not in the footage.'
      ],
      register: { names, extraName: extra, title: 'REGISTER OF THE SEALED CLASS · 1998 · ADDENDUM' },
      stats: 'ENDING KEPT BACK (3 STRIKES) · TAPES ' + st.inventory.tapes.length + ' / 13 · STRIKES 3 / 3 · MARKS ' + (st.sisters.mariam.mark || 0) + '/' + (st.sisters.afrah.mark || 0),
      endingKind: 'keptback'
    });
  }

  // ---------- clean ring: F-06, 6:00 AM register ----------
  async cleanRing() {
    const g = this.g, p = this.puz, st = this.st, w = this.g.world;
    if (p.endingBusy) return;
    p.endingBusy = true; p.ringDone = true; p.cleanDone = true;
    g.actions.lockMove = true; g.ui.cancelTiming();
    g.setClock(6, 0);
    await this.cut();
    this.face(335, 1.6, -70);
    // F-06: the catalogue's one deliberate silence — no sting, no panic, birdsong under the last name.
    this.scare('F-06', { silentText: true, panic: 0, noPanic: true, sting: false });
    if (g.audio) g.audio.event('choir');
    await g.sleep(650);
    this.sub('', '[6:00 AM. The register begins to read itself.]', 2.2);
    await g.sleep(1700);
    for (let i = 0; i < CLASS_NAMES_13.length; i++) {
      this.sub('', '[tannoy — above] “' + CLASS_NAMES_13[i] + '.”', 1.05);
      await g.sleep(560);
      this.sub('', '[a girl’s voice, in the chamber] “Present.”', 0.55);
      await g.sleep(540);
    }
    this.sub('', '[tannoy — above] “Layla Haddad.”', 1.8);
    await g.sleep(1100);
    const hasTape7 = st.inventory.tapes.indexOf(7) >= 0;
    if (hasTape7) {
      if (g.audio) g.audio.event('birdsong');
      await this.say('Afrah', '“Present.”', 2200);
      this.sub('', '[Afrah holds up the survivor’s tape.]', 2.2);
      await g.sleep(1900);
    } else {
      if (g.audio) g.audio.event('birdsong');
      await this.say('Afrah', '“Present.”', 2200);
      await g.sleep(600);
    }
    if (g.audio) g.audio.event('chain');
    await g.sleep(900);
    g.flash('#f2ead4', 1100);
    await g.sleep(700);
    const tapes = st.inventory.tapes.slice();
    const n = tapes.length;
    const strikes = p.strikes || 0;
    const marks = (st.sisters.mariam.mark || 0) + '/' + (st.sisters.afrah.mark || 0);
    const stats = 'ENDING %E% · TAPES ' + n + ' / 13 · STRIKES ' + strikes + ' / 3 · MARKS ' + marks + ' · PANICS ' + (st.stats.panics || 0);
    if (n === 13) {
      st.ending = 'true';
      this.showEnd({
        kicker: 'ASHFORD HALL ACADEMY · TANNOY · 6:00 AM',
        title: 'REGISTER COMPLETE',
        tannoy: ['“Lesson Bell… present.”', '“Study Bell… present.”', '“Wake Bell… present.”', '“Dinner Bell… present.”', '“Lab Bell… present.”', '“Layla Haddad… present.”'],
        paragraphs: [
          'Doors unchain. Dawn comes through the Bell Chamber windows, and the school lets go of the night.',
          'The podcast episode airs — all thirteen tapes, the whole register, nothing missing. The cellar is opened on camera in daylight. Eleanor Vane’s name is cleared of murder and charged with the truth instead.',
          'Final scene: the mother, Layla Haddad, hears the episode at her own table. She rings a small handbell once, and says: “Present.”',
          'Post-credits: Ashford Hall, empty in the morning light. The tannoy is silent — for the first time in the game.'
        ],
        stats: stats.replace('%E%', 'TRUE — REGISTER COMPLETE'),
        endingKind: 'true'
      });
    } else if (n >= 8) {
      st.ending = 'standard';
      this.showEnd({
        kicker: 'ASHFORD HALL ACADEMY · TANNOY · 6:00 AM',
        title: 'EXPELLED',
        tannoy: ['“Register complete. Thirteen present. Fourteen present.”'],
        paragraphs: [
          'The sisters escape at dawn with the register rung clean, but the archive is incomplete: ' + n + ' of 13 tapes.',
          'The episode airs incomplete. The school is demolished within a year.',
          'On the last tape collected, under the static, a girl is still asking for the register to be finished.'
        ],
        stats: stats.replace('%E%', 'STANDARD — EXPELLED'),
        endingKind: 'standard'
      });
    } else {
      st.ending = 'standard-low';
      this.showEnd({
        kicker: 'ASHFORD HALL ACADEMY · TANNOY · 6:00 AM',
        title: 'EXPELLED',
        tannoy: ['“Register complete. Thirteen present. Fourteen present.”'],
        paragraphs: [
          'The sisters escape at dawn with the register rung clean, but they carry away only ' + n + ' of 13 tapes.',
          'The episode airs incomplete — and is pulled after one day. There is no demolition scene.',
          'On the last tape collected, under the static, a girl is still asking for the register to be finished.'
        ],
        stats: stats.replace('%E%', 'STANDARD — EXPELLED (LOW-TAPE VARIANT)'),
        endingKind: 'standard-low'
      });
    }
  }

  showEnd(d) {
    const g = this.g, st = this.st;
    g.mode = 'end'; st.freeplay = false; g.actions.lockMove = false;
    if (g.releasePointer) g.releasePointer();
    g.ui.setPrompt(null); g.ui.setTutorial(null); g.ui.setStatusLines([]); g.ui.cancelTiming();
    g.ui.showEnding({
      kicker: d.kicker, tannoy: d.tannoy, title: d.title, paragraphs: d.paragraphs, stats: d.stats,
      register: d.register
    });
    g.ui.updateHUD();
  }

  // ---------- loop ----------
  update(dt, simDt) {
    const g = this.g, st = this.st, p = this.puz, w = g.world;
    if (g.mode !== 'playing' || !st.freeplay) return;
    const room = this.room();
    // Start of the climb
    if (!p.climbStarted && room === 'tower-stairs') this._startClimb();
    // Vane walks one flight below the player the whole climb; she does not patrol the chamber.
    if (p.climbStarted && !p.endingBusy) {
      const v = g.vane;
      if (!v.active || v.state !== 'scripted' || !v.mesh.visible) {
        v.active = true; v.state = 'scripted'; v.mesh.visible = true; v.mesh.scale.set(1, 1, 1);
        if (v.z == null) v.z = -20;
      }
      const tz = this._vaneTargetZ();
      v.x = 335; v.yaw = 0;
      v.z += (tz - v.z) * Math.min(1, simDt * 2.6);
      v.moving = Math.abs(tz - v.z) > 0.05;
      v._syncMesh(simDt);
      // Names only, in register order, looping the 13.
      if (!p.inChamber && g.ui.subT <= 0.25) {
        p.readT -= simDt;
        if (p.readT <= 0) {
          p.readT = 2.7;
          const nm = CLASS_NAMES_13[p.readIdx % 13]; p.readIdx = (p.readIdx + 1) % 13;
          this.sub('', '[Vane — one flight below] “' + nm + '.”', 1.9);
        }
      }
    }
    // Flight 2 landing — F-02: a girl overtakes the player, running up. No sound.
    if (p.climbStarted && !this.fired('F-02') && room === 'tower-stairs' && this.pz <= -42.2) {
      this.scare('F-02', { text: '[A girl overtakes you on the stairs, running up toward the bells. Her feet make no sound.]' });
      p.runnerStart = this.pz + 3.4; p.runnerT = 1.2;
      this.runner.position.set(334.4, 0.12, p.runnerStart); this.runner.rotation.set(0, 0, 0); this.runner.visible = true;
    }
    if (p.runnerT > 0) {
      p.runnerT -= simDt;
      this.runner.position.z = p.runnerStart - (1 - Math.max(0, p.runnerT) / 1.2) * 9.5;
      if (p.runnerT <= 0) this.runner.visible = false;
    }
    // Flight 3 landing — F-04: reflection one second late + Afrah's scripted panic spike.
    if (p.climbStarted && !this.fired('F-04') && room === 'tower-stairs' && this.pz <= -55.2) {
      const a = st.sisters.afrah;
      if (!(a.immunity > 0) && a.panic < 65) { a.panic = 65; g.ui.updateHUD(); }
      p.panicSpiked = true;
      this.scare('F-04', { text: '[In the polished bell-metal reflection at the landing window, Afrah’s reflection answers her movements one second late.]' });
      this.sub('Afrah', '“Mariam— she’s right there— she’s right behind us—”', 2.6);
      this.setObj('Afrah is panicking. As Mariam, hold E to calm her before 100.');
      this.refreshTutorial(true);
    }
    // Chamber door — F-05: the 13 girls hold hands across the flight beneath Vane, stopping her.
    if (!p.f05Done && !p.f05Busy && !p.inChamber && room === 'tower-stairs' && this.pz <= -62.3) {
      p.f05Busy = true; this.f05Scene();
    }
    // Entering the chamber
    if (!p.inChamber && room === 'bell-chamber') {
      p.inChamber = true;
      this.setObj(p.ropeTouched ? 'Hang the five bells on the hooks (any order).' : 'Touch the bell rope in the middle of the chamber.');
      this.refreshTutorial(true);
      g.ui.updateHUD();
    }
    // Rope swaying
    if (w.ropeGroup) {
      if (p.ropeT > 0) { p.ropeT -= simDt; w.ropeGroup.rotation.x = Math.sin(g.time * 3.2) * 0.045 * Math.min(1, p.ropeT); if (p.ropeT <= 0) w.ropeGroup.rotation.x = 0; }
      else if (p.ropeTouched && !p.cleanDone) w.ropeGroup.rotation.x = Math.sin(g.time * 1.4) * 0.012;
    }
    // Bell swing after each ring
    if (p.swingT > 0) {
      p.swingT -= simDt;
      const h = w.finaleHooks[p.swingHook];
      if (h && h.bell) h.bell.rotation.x = Math.sin(g.time * 15) * 0.28 * Math.max(0, p.swingT);
      if (p.swingT <= 0 && h && h.bell) h.bell.rotation.x = 0;
    }
    this.refreshTutorial(false);
  }

  updateVisual(dt) {
    if (this.runner && this.runner.visible && this.puz && this.puz.runnerT > 0) {
      this.puz.runnerT -= dt;
      this.runner.position.z = this.puz.runnerStart - (1 - Math.max(0, this.puz.runnerT) / 1.2) * 9.5;
      if (this.puz.runnerT <= 0) this.runner.visible = false;
    }
    if (this.g.vane && this.g.vane.mesh && this.g.vane.mesh.visible) this.g.vane._syncMesh(dt);
  }

  async f05Scene() {
    const g = this.g, p = this.puz, w = g.world;
    p.f05Done = true;
    await this.cut();
    this.face(335, 1.1, -49.5);
    this.thirteen.visible = true;
    const v = g.vane;
    v.active = true; v.state = 'scripted'; v.mesh.visible = true; v.mesh.scale.set(1, 1, 1);
    v.x = 335; v.z = -55.6; v.yaw = 0; v.moving = false; v._syncMesh(0);
    this.scare('F-05', { text: '[Below, all thirteen girls are on the stairs beneath Vane, holding hands across the flight. They stop her. She cannot push past them.]', textDur: 4.2 });
    if (g.audio) g.audio.event('whisper');
    await g.sleep(3300);
    this.thirteen.visible = false;
    // Vane is held one flight below; the way to the chamber is clear.
    this.face(335, 1.6, -65.5);
    p.inChamber = false;
    this.setObj('Open the door to the Bell Chamber.');
    this.refreshTutorial(true);
    p.f05Busy = false;
    this.uncut();
    g.ui.updateHUD();
  }

  async ropeTouch() {
    const g = this.g, p = this.puz, w = g.world;
    if (p.ropeTouched) return;
    p.ropeTouched = true; p.ropeT = 2.8;
    this.scare('F-03', { text: '[Before you pull, the rope is already moving — gently, on its own.]', textDur: 3.6 });
    if (g.audio) g.audio.event('creak');
    this.setObj('Hang the five bells on the hooks (any order).');
    this.refreshTutorial(true);
    g.ui.updateHUD();
  }

  async hangBell(i) {
    const g = this.g, p = this.puz, w = g.world, st = this.st;
    if (p.hung[i] || p.endingBusy) return;
    const avail = st.inventory.bells.filter(n => p.hung.indexOf(n) < 0);
    if (!avail.length) { this.toast('You have no bells left to hang.', 2.2); return; }
    g.player.writeToState();
    const labels = avail.map(n => BELL_NAMES[n] + ' Bell (' + n + ')');
    labels.push('Step back');
    const ans = await g.ui.choice({
      kicker: 'BELL HOOK ' + (i + 1), title: 'Hang a bell', sub: 'Any hook takes any bell. Hanging is not the puzzle.',
      options: labels, canBack: false
    });
    g.requestPointer();
    if (ans == null || ans < 0 || ans >= avail.length) return;
    const num = avail[ans];
    const h = w.finaleHooks[i];
    const mesh = w._makeFinaleBell(num);
    mesh.position.set(h.x, 2.06, h.z); mesh.rotation.y = 0;
    g.scene.add(mesh);
    h.bell = mesh; h.hung = true; p.hung[i] = num;
    if (g.audio) g.audio.event('bell', { freq: BELL_FREQ[num] * 0.6 });
    this.toast(BELL_NAMES[num] + ' Bell hung on hook ' + (i + 1) + '.', 2.2);
    if (p.hung.every(x => x)) {
      p.allHung = true;
      this.setObj('Ring the bells in register order: Lesson → Study → Wake → Dinner → Lab.');
      this.refreshTutorial(true);
    } else {
      this.setObj('Hang the remaining bells on the hooks (any order). ' + p.hung.filter(x => x).length + ' / 5 hung.');
    }
    g.ui.updateHUD();
  }

  _hookNear(i) {
    const h = this.g.world.finaleHooks[i];
    return h && this.room() === 'bell-chamber' && this.near(h.x, h.z, 2.7);
  }

  getPrompt() {
    const g = this.g, p = this.puz, w = g.world, room = this.room();
    if (g.mode !== 'playing' || p.endingBusy) return null;
    if (room === 'tower-base') return this.phonePrompt();
    if (room === 'bell-chamber') {
      // Chamber door (from inside) — no prompt if open.
      if (w.doors['chamber-door'] && !w.doors['chamber-door'].open && this.near(335, -63.4, 2.4)) return 'Open the door';
      if (!p.ropeTouched && this.near(335, -75.4, 2.5)) return 'Touch the bell rope';
      for (let i = 0; i < 5; i++) {
        if (!this._hookNear(i)) continue;
        if (!p.ropeTouched) return 'Touch the bell rope first';
        if (!p.hung[i]) return 'Hang a bell on hook ' + (i + 1);
        if (p.allHung) return 'Ring the ' + BELL_NAMES[p.hung[i]] + ' Bell (' + p.hung[i] + ')';
      }
      return null;
    }
    if (room === 'tower-stairs' && !p.inChamber && this.near(335, -63.8, 2.1)) {
      const d = w.doors['chamber-door'];
      if (d && !d.open) return d.unlocked ? 'Open the door to the Bell Chamber' : 'Locked — Bell Chamber';
    }
    return null;
  }

  async interact() {
    const g = this.g, p = this.puz, w = g.world, room = this.room();
    if (p.endingBusy || g.mode !== 'playing') return false;
    if (room === 'tower-base') {
      if (this.tryPhone()) return true;
      return false;
    }
    if (room === 'bell-chamber') {
      const d = w.doors['chamber-door'];
      if (d && !d.open && this.near(335, -63.4, 2.4)) { w.setDoorOpen('chamber-door', true); if (g.audio) g.audio.event('door'); return true; }
      if (!p.ropeTouched && this.near(335, -75.4, 2.5)) { await this.ropeTouch(); return true; }
      for (let i = 0; i < 5; i++) {
        if (!this._hookNear(i)) continue;
        if (!p.ropeTouched) { this.toast('Touch the bell rope first.', 2.0); return true; }
        if (!p.hung[i]) { await this.hangBell(i); return true; }
        if (p.allHung) { await this._ringBellHook(i); return true; }
        this.toast('All five bells must hang before you ring.', 2.2);
        return true;
      }
      return false;
    }
    if (room === 'tower-stairs' && !p.inChamber) {
      const d = w.doors['chamber-door'];
      if (d && !d.open && this.near(335, -63.6, 2.6)) {
        if (d.unlocked) { w.setDoorOpen('chamber-door', true); if (g.audio) g.audio.event('door'); return true; }
        this.toast('Locked.', 2.0); return true;
      }
    }
    return false;
  }
}
