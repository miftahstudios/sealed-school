// Prologue — the break-in, tutorial, group photo, sealed doors and the first stations of the register.
import { ChapterBase } from './base.js';

const frames = n => new Promise(res => { let i = 0; const step = () => { i++; if (i >= n) res(); else requestAnimationFrame(step); }; requestAnimationFrame(step); });

export class Prologue extends ChapterBase {
  constructor(game) {
    super(game);
    this.ch = 'prologue'; this.zid = 'prologue';
  }

  async start(opts = {}) {
    const g = this.g, st = this.st, p = this.puz;
    st.settings = st.settings || {};
    if (opts.loaded) {
      this.g.setClock(22, 0);
      this.g.ui.updateHUD();
      g.mode = 'playing'; st.freeplay = true;
      g.vane.setChapterPatrol('chapter1', { inactive: true });
      g.world.applyDoorState(st.doors);
      g.player.syncFromState();
      return;
    }
    g.fadeInstant(1);
    st.flags.notebook = false; st.flags.torch = false; st.flags.camera = false;
    st.objective = 'Take the group photo for the survey. Then find a way into Ashford Hall.';
    st.controlled = 'mariam'; st.follow = 'follow'; st.split = false;
    g.world.resetDoors();
    g.world.setPower(true);
    g.world.setActiveZone('base');
    g.world.setDoorOpen('front', true);
    g.world.update(0.016);
    g.vane.setChapterPatrol('chapter1', { inactive: true });
    this.place({ x: 0.9, z: 10.4, yaw: 0, pitch: 0.02 }, { x: -0.5, z: 10.8, yaw: 0, pitch: 0.02 }, 'mariam');
    g.setClock(21, 0);
    p.step = 0; p.nbOpened = false; p.recT = 0; p.recShown = -1; p.s05 = false; p.calmDone = false; p.transition = false; p.tapeDropped = false; p.photoDone = false; p.startX = 0.9; p.startZ = 10.4;
    const meta = (g.save && g.save.getMeta) ? g.save.getMeta() : {};
    p.replayIntro = !!meta.prologueDone;
    g.ui.updateHUD();
    await this.cut();
    await g.card({ kicker: 'PROLOGUE · 9:00 PM', main: 'THE SEALED SCHOOL', small: 'Ashford Hall Academy for Girls · closed since 1998', duration: 2400 });
    g.fadeInstant(0);
    this.uncut();
    this.showTutorialForStep();
    g.ui.updateHUD();
  }

  calmBlocked() { return !this.fired('S-05'); }
  itemChapter() { return false; }
  // update() does not run while the notebook is open, so the tutorial is told directly.
  onNotebookOpen() { this.puz.nbOpened = true; }

  showTutorialForStep() {
    const p = this.puz, ui = this.g.ui;
    if (p.step === 0) ui.setTutorial('PROLOGUE TUTORIAL · 1 / 6', 'Move with <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>. Look with the mouse (click the view to capture it). Walk to the steps.');
    else if (p.step === 1) ui.setTutorial('PROLOGUE TUTORIAL · 2 / 6', 'Open Mariam’s notebook with <kbd>J</kbd>. Read the survey plan, then close it with <kbd>J</kbd>.');
    else if (p.step === 2) ui.setTutorial('PROLOGUE TUTORIAL · 3 / 6', 'Hold <kbd>F</kbd> for 2 seconds to wind and switch on the torch.');
    else if (p.step === 3) ui.setTutorial('PROLOGUE TUTORIAL · 4 / 6', 'Press <kbd>Tab</kbd> to swap to Afrah, the sound recordist.');
    else if (p.step === 4) ui.setTutorial('PROLOGUE TUTORIAL · 5 / 6', 'As Afrah, press <kbd>F</kbd> to switch on her camera. Point it at the school.');
    else if (p.step === 5) ui.setTutorial('PROLOGUE TUTORIAL · 6 / 6', 'Stand on the marked step and hold the camera on the school. Recording: 0.0 / 10.0 s' + (p.replayIntro ? ' — press <kbd>ENTER</kbd> to skip the intro.' : ''));
    else if (p.step === 7) ui.setTutorial('PROLOGUE', 'Press <kbd>Tab</kbd> to return to Mariam.');
    else if (p.step === 8) ui.setTutorial('PROLOGUE', 'The front doors are open. Enter the Entrance Hall.');
    else if (p.step === 20) ui.setTutorial('CALM AFRAH', 'Afrah’s panic is high. Swap to Mariam (<kbd>Tab</kbd>), stand close to Afrah, then hold <kbd>E</kbd> and let go when the marker is in the gold zone.');
    else ui.setTutorial(null);
  }

  update(dt, simDt) {
    const g = this.g, st = this.st, p = this.puz, ui = g.ui;
    if (g.mode !== 'playing' || !st.freeplay) return;
    // S-03 phone delay / S-13-like fixed timers
    if (p.s03T != null && p.s03T > 0) {
      p.s03T -= simDt;
      if (p.s03T <= 0) {
        p.s03T = 0;
        this.scare('S-03', { text: '[Both phones light up at once. A register types itself across the screens: Mariam… present. Afrah… present.]' });
        const ph = document.getElementById('phone-hud');
        if (ph) ph.classList.remove('hidden');
        p.phoneT = 3.2;
      }
    }
    if (p.phoneT > 0) {
      p.phoneT -= simDt;
      if (p.phoneT <= 0) { const ph = document.getElementById('phone-hud'); if (ph) ph.classList.add('hidden'); }
    }
    const step = p.step;
    if (step === 0) {
      if (Math.hypot(g.player.x - p.startX, g.player.z - p.startZ) > 1.6) { p.step = 1; st.flags.notebook = true; this.showTutorialForStep(); ui.toast('Notebook ready — press J.', 2.2); }
    } else if (step === 1) {
      if (p.nbOpened) { p.step = 2; st.flags.torch = true; this.showTutorialForStep(); }
    } else if (step === 2) {
      if (st.torchOn) { p.step = 3; this.showTutorialForStep(); }
    } else if (step === 3) {
      if (st.controlled === 'afrah') { p.step = 4; st.flags.camera = true; this.showTutorialForStep(); }
    } else if (step === 4) {
      if (st.cameraOn) { p.step = 5; this.showTutorialForStep(); }
    } else if (step === 5) {
      const keys = g.input && g.input.keys ? g.input.keys : {};
      const skipIntro = p.replayIntro && !!(keys.Enter || keys.NumpadEnter);
      const onSpot = Math.hypot(g.player.x - 0.6, g.player.z - 9.6) <= 3.2;
      if (skipIntro) {
        // Replay skip: a returning player can skip the fixed 10 s recording and go to the same photo review.
        p.recT = 10; p.step = 6; st.cameraOn = false; p.photoDone = true;
        this.beginPhotoReview();
      } else if (st.controlled === 'afrah' && st.cameraOn && onSpot) {
        p.recT = Math.min(10, p.recT + simDt);
        const tenths = Math.floor(p.recT * 10);
        if (tenths !== p.recShown) {
          p.recShown = tenths;
          ui.setTutorial('PROLOGUE TUTORIAL · 6 / 6', 'Recording the school… ' + p.recT.toFixed(1) + ' / 10.0 s' + (p.replayIntro ? ' — press <kbd>ENTER</kbd> to skip' : ''));
        }
        if (p.recT >= 10) {
          p.step = 6; st.cameraOn = false; p.photoDone = true;
          this.beginPhotoReview();
        }
      } else if (p.recShown !== -2 && !onSpot) {
        ui.setTutorial('PROLOGUE TUTORIAL · 6 / 6', 'Stand on the marked step (the brass plaque) and point the camera at the school. Recording: ' + p.recT.toFixed(1) + ' / 10.0 s' + (p.replayIntro ? ' — press <kbd>ENTER</kbd> to skip the intro.' : ''));
        p.recShown = -2;
      }
    } else if (step === 7) {
      if (st.controlled === 'mariam') {
        p.step = 8;
        this.setObj('Enter Ashford Hall through the open front doors.');
        this.showTutorialForStep();
      }
    } else if (step === 20) {
      if (st.sisters.afrah.immunity > 0 && !p.transition) {
        p.calmDone = true; p.transition = true;
        ui.setTutorial(null);
        this.toChapter1();
      }
    }
    // Prologue world beats (only after tutorial photo)
    if (p.step >= 8) {
      if (!this.fired('S-02') && g.player.z <= 4.6 && Math.abs(g.player.x) <= 4.2) this.triggerS02();
      if (this.fired('S-02') && !this.fired('S-04') && (Math.hypot(g.player.x, g.player.z + 2) <= 1.9 || g.player.z <= -6)) this.triggerS04();
      if (this.fired('S-04') && !p.s05 && g.player.z <= -25.6 && Math.abs(g.player.x) <= 3.8) this.triggerS05();
    }
  }

  async beginPhotoReview() {
    const g = this.g, st = this.st, ui = g.ui;
    await this.cut();
    ui.setTutorial(null);
    this.scare('S-01', { text: '[The photo shows thirteen girls in uniform on the steps behind you, holding hands. The steps behind you are empty.]' });
    await g.sleep(350);
    await ui.showPhoto();
    st.cameraOn = false;
    p_step7(this.puz);
    this.face(0, 2.0, 5.6);
    this.uncut();
  }

  triggerS02() {
    const g = this.g, ui = g.ui, p = this.puz;
    p.step = 9;
    // Whoever is still on the steps slips in before the doors shut.
    const sis = this.st.sisters, other = this.st.controlled === 'mariam' ? sis.afrah : sis.mariam;
    if (other.z > 4.4) { other.x = g.player.x + (g.player.x > 0 ? -0.9 : 0.9); other.z = Math.min(4.2, g.player.z); }
    g.world.setDoorOpen('front', false);
    g.world.showChains(true);
    this.scare('S-02', { text: '[The front doors slam shut behind you. A chain snaps taut across the handles. Something clatters on the tiles — Tape 1.]' });
    if (g.audio) g.audio.event('door');
    g.shake(0.7, 0.3);
    p.tapeDropped = true;
    g.items.take('tape-1', { silent: true });
    ui.toast('Tape 1 collected. The doors have locked behind you.', 3.0);
    this.setObj('Find out what the tannoy wants. Walk into the Entrance Hall.');
    ui.setTutorial(null);
    p.s03T = 10.0;
  }

  triggerS04() {
    const g = this.g, ui = g.ui, p = this.puz;
    this.scare('S-04', { text: '“Mariam… present. Afrah… present.”', textDur: 3.8 });
    if (g.audio) g.audio.event('register');
    p.s04 = true;
    this.setObj('Climb the Grand Staircase to the first floor.');
    ui.toast('The tannoy is speaking from directly above you.', 2.6);
  }

  async triggerS05() {
    const g = this.g, st = this.st, p = this.puz, ui = g.ui;
    if (p.s05) return;
    p.s05 = true;
    await this.cut();
    // Afrah holds the camera for the final flash.
    if (st.controlled !== 'afrah') {
      const cur = st.sisters[st.controlled];
      st.sisters.afrah.x = cur.x; st.sisters.afrah.z = cur.z;
      st.controlled = 'afrah';
      g.sisters.separate();
      g.player.syncFromState();
    }
    st.cameraOn = true;
    this.face(0, 2.7, -29.5);
    g.world.showGirlStairs(true);
    const reduced = st.settings.scares === 'REDUCED';
    if (reduced) {
      await g.fadeTo(0.86, 160);
      await frames(4);
      await g.sleep(500);
      g.world.showGirlStairs(false);
      g.flash('#fff6d8', 120);
      await g.sleep(200);
      await g.fadeTo(0, 240);
    } else {
      g.flash('#f5f1dc', 140);
      await frames(4);
      g.world.showGirlStairs(false);
      await g.sleep(140);
    }
    st.cameraOn = false;
    st.starters = st.sisters;
    this.scare('S-05', { text: '[For four frames of the camera flash, a girl in uniform stands at the top of the stairs. The stairs are empty again.]', textDur: 3.6 });
    p.step = 20;
    this.uncut();
    this.showTutorialForStep();
    this.setObj('Afrah’s panic is at its limit. Calm her before you go on.');
    ui.toast('Stand close to Afrah and hold E as Mariam.', 3.2);
  }

  async toChapter1() {
    const g = this.g, ui = g.ui;
    await this.cut();
    // Remember the intro is complete so it can be skipped on later runs.
    if (g.save && g.save.getMeta && g.save.setMeta) {
      const meta = g.save.getMeta() || {};
      meta.prologueDone = true;
      g.save.setMeta(meta);
    }
    this.setObj('Find a way past the sealed doors.');
    await g.card({ kicker: '10:00 PM', main: 'CHAPTER 1', small: 'THE FLOODED HALL', duration: 2900 });
    g.setClock(22, 0);
    await g.fadeTo(1, 350);
    await g.loadChapter('chapter1', {});
  }

  getPrompt() {
    const p = this.puz;
    if (p.step >= 8) {
      const it = this.g.items.nearest(this.px, this.pz);
      if (it) return this.g.items.label(it);
    }
    return null;
  }

  statusLines() {
    const p = this.puz;
    if (p.step === 5) return ['Recording ' + p.recT.toFixed(1) + ' / 10.0 s' + (p.replayIntro ? ' — ENTER skips' : '')];
    return [];
  }
}

function p_step7(p) { p.step = 7; }
