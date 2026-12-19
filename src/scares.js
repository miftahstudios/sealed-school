// ScaresEngine — 66-entry ledger, once-per-run firing, panic application and the S-15 door wait.
export class ScaresEngine {
  constructor(game, list) {
    this.game = game;
    this.list = list;
    this.byId = {};
    for (const s of list) this.byId[s.id] = s;
    this.s15PanicGiven = false;
  }

  get fired() { return this.game.state.fired; }
  hasFired(id) { return !!this.fired[id]; }

  fire(id, opts = {}) {
    const s = this.byId[id];
    if (!s) return false;
    if (this.fired[id]) return false;
    const st = this.game.state;
    if (opts.requireFlag && !st.flags[opts.requireFlag]) return false;
    this.fired[id] = true;
    if (id === 'S-15') {
      st.s15 = { phase: 'wait', t: 15.0 };
      if (!opts.silentText) this.game.ui.subtitle('', '[The door handle turns. She is standing on the other side.]', { duration: 3.2 });
      if (opts.text) this.game.ui.subtitle('', opts.text, { duration: 3.2 });
      this.game.onScareFired(id, opts);
      return true;
    }
    if (opts.recordOnly) return true;
    let panic = typeof opts.panic === 'number' ? opts.panic : (s.panic || 0);
    if (opts.noPanic) panic = 0;
    if (panic > 0) {
      this.game.sisters.addPanic(panic, { panicRoom: opts.panicRoom });
    }
    if (s.sting !== false && opts.sting !== false && this.game.audio) {
      this.game.audio.sting(id, opts);
    }
    if (!opts.silentText) {
      const text = opts.text || ('[' + s.description + ']');
      this.game.ui.subtitle('', text, { duration: opts.textDur || 3.6 });
    }
    this.game.onScareFired(id, opts);
    return true;
  }

  // Called by Vane when her 15-second wait at Room 3B's glass starts.
  onVaneAtDoor() {
    if (!this.fired['S-15']) {
      this.fired['S-15'] = true;
      const st = this.game.state;
      st.s15 = { phase: 'wait', t: 15.0 };
      this.game.ui.subtitle('', '[The door handle turns slowly. A candle flame rises behind the glass.]', { duration: 3.2 });
      this.game.onScareFired('S-15', {});
    } else if (!this.game.state.s15 || this.game.state.s15.phase === 'done') {
      this.game.state.s15 = { phase: 'wait', t: 15.0 };
    }
  }

  resolveS15(result) {
    const st = this.game.state;
    const wasWaiting = st.s15 && st.s15.phase === 'wait';
    st.s15 = null;
    if (result === 'passed') {
      if (wasWaiting || !this.s15PanicGiven) {
        this.s15PanicGiven = true;
        // She leaves; the fear catches up with Afrah (cap 99 while split).
        this.game.sisters.addPanic(20, {});
      }
      this.game.ui.subtitle('', '[The candle moves away from the glass. Footsteps fade down the corridor.]', { duration: 3.0 });
    } else if (result === 'marked') {
      this.game.ui.subtitle('', '[The door is open. Cold fingers reach in.]', { duration: 2.6 });
    }
    if (this.game.currentChapter && this.game.currentChapter.onS15Resolved) {
      this.game.currentChapter.onS15Resolved(result);
    }
  }

  update(dt) {
    const st = this.game.state;
    const s = st.s15;
    if (!s) return;
    if (s.phase === 'wait') {
      s.t -= dt;
      if (s.t <= 0) {
        s.phase = 'leave';
        const v = this.game.vane;
        if (this.game.audio) this.game.audio.event('door');
        if (v && v.active && v.state === 'wait3b') {
          v._resumePatrolNearest();
          v._applyResumePoint();
        }
        this.resolveS15('passed');
      }
    }
  }

  onPanic100() {
    const st = this.game.state;
    st.stats.panics = (st.stats.panics || 0) + 1;
  }

  isSaveBlocked() {
    const g = this.game, st = g.state, v = g.vane;
    if (st.flags.chase) return true;
    // Afrah is alone in the Library Office, but it is a safe room with the chapter's telephone.
    const inOffice = st.chapter === 'chapter2' && st.puz.ch2.inOffice && !st.puz.ch2.mariamSolo;
    if (st.split && !inOffice) return true;
    if (st.s15 && st.s15.phase === 'wait') return true;
    if (v && v.active && v.state !== 'scripted' && v.state !== 'patrol') return true;
    const p = st.puz[g.puzKey()];
    if (g.state.chapter === 'chapter5' && p && p.holding) return true;
    if (g.state.chapter === 'chapter3' && p && p.lightsOut && !p.lightsOutDone) return true;
    if (g.state.chapter === 'finale') {
      const f = st.puz.finale || {};
      return !!(f.climbStarted || f.ringStarted || f.endingBusy || f.ringDone);
    }
    return false;
  }
}
