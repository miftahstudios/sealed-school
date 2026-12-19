// AudioSys — every sound is generated with WebAudio. No audio files, no random number generator.
export class AudioSys {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noise = null;
    this.volume = 0.8;
    this.started = false;
    this.ambient = null;
    this.water = null;
    this.breath = null;
    this.hbTimer = 0;
    this.hum = null;
    this.reduced = false;
  }

  init() {
    if (this.started) { this.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.ctx.destination);
      // Fixed deterministic noise buffer (LCG, seeded 1998).
      const len = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      let seed = 1998;
      for (let i = 0; i < len; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        d[i] = (seed / 2147483648) - 1;
      }
      this.noise = buf;
      this.started = true;
      this._buildAmbient();
    } catch (e) { this.started = false; }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.master) this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
  }

  setReduced(on) { this.reduced = !!on; }

  _buildAmbient() {
    const c = this.ctx;
    // Low school hum.
    const humGain = c.createGain();
    humGain.gain.value = 0.045;
    const osc = c.createOscillator();
    osc.type = 'sine'; osc.frequency.value = 55;
    const osc2 = c.createOscillator();
    osc2.type = 'triangle'; osc2.frequency.value = 82.5;
    const g2 = c.createGain(); g2.gain.value = 0.24;
    osc.connect(humGain); osc2.connect(g2); g2.connect(humGain);
    humGain.connect(this.master);
    osc.start(); osc2.start();
    this.hum = humGain;

    const mkNoiseLoop = (freq, q, gainVal) => {
      const src = c.createBufferSource();
      src.buffer = this.noise; src.loop = true;
      const filt = c.createBiquadFilter();
      filt.type = 'bandpass'; filt.frequency.value = freq; filt.Q.value = q;
      const g = c.createGain(); g.gain.value = gainVal;
      src.connect(filt); filt.connect(g); g.connect(this.master);
      src.start();
      return g;
    };
    this.water = mkNoiseLoop(420, 0.45, 0);
    this.breath = mkNoiseLoop(760, 0.9, 0);
    this.ambient = mkNoiseLoop(180, 0.25, 0.022);
  }

  _tone(freq, dur, type, gain, slideTo, delay = 0, dest = null) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + Math.min(0.03, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || this.master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  _noise(dur, gain, freq, q, delay = 0, type = 'bandpass') {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + delay;
    const src = c.createBufferSource(); src.buffer = this.noise; src.loop = true;
    const filt = c.createBiquadFilter(); filt.type = type; filt.frequency.value = freq; filt.Q.value = q || 0.7;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filt); filt.connect(g); g.connect(this.master);
    src.start(t); src.stop(t + dur + 0.05);
  }

  event(name, opts) {
    if (!this.ctx) return;
    const o = opts || {};
    switch (name) {
      case 'ui': this._tone(520, 0.06, 'square', 0.025); break;
      case 'pickup': this._tone(660, 0.09, 'triangle', 0.07); this._tone(990, 0.12, 'triangle', 0.045, null, 0.06); break;
      case 'paper': this._noise(0.22, 0.055, 2400, 0.7); break;
      case 'flash': this._noise(0.05, 0.22, 3400, 0.6); this._tone(1800, 0.04, 'square', 0.04); break;
      case 'door': this._tone(120, 0.22, 'triangle', 0.12, 70); this._noise(0.16, 0.035, 280, 0.7); break;
      case 'doorLocked': this._tone(170, 0.08, 'square', 0.055); this._tone(140, 0.09, 'square', 0.045, null, 0.09); break;
      case 'chain': this._noise(0.38, 0.2, 1700, 0.7); this._tone(310, 0.22, 'square', 0.08, 190); this._tone(740, 0.1, 'triangle', 0.06, null, 0.12); break;
      case 'slam': this._tone(70, 0.55, 'sine', 0.34, 36); this._noise(0.38, 0.24, 160, 0.5); break;
      case 'phone': this._tone(880, 0.12, 'sine', 0.07); this._tone(1180, 0.16, 'sine', 0.06, null, 0.1); this._noise(0.2, 0.035, 1900, 1); break;
      case 'phoneDie': this._noise(0.25, 0.14, 900, 1.3); this._tone(420, 0.36, 'sawtooth', 0.08, 55); break;
      case 'tannoy': this._noise(0.2, 0.055, 1500, 1.2); this._tone(240, 0.22, 'square', 0.028); break;
      case 'whisper': this._noise(0.85, 0.07, 1900, 1.6); this._tone(310, 0.8, 'sine', 0.022, 260); break;
      case 'whisperLoud': this._noise(0.7, 0.15, 1400, 1.1); this._tone(190, 0.65, 'sawtooth', 0.09, 90); break;
      case 'chalk': for (let i = 0; i < 7; i++) this._noise(0.07, 0.055, 2500, 2.4, i * 0.15); break;
      case 'deskLid': this._tone(95 + ((o.i || 0) % 5) * 8, 0.17, 'square', 0.09, 48); this._noise(0.12, 0.13, 420, 0.7); break;
      case 'locker': this._noise(0.12, 0.2, 1600, 0.9); this._tone(240, 0.2, 'square', 0.06, 170); this._noise(0.2, 0.11, 1000, 0.8, 0.11); break;
      case 'save': this._tone(520, 0.16, 'sine', 0.05); this._tone(680, 0.22, 'sine', 0.05, null, 0.12); break;
      case 'powerDown': this._tone(220, 0.5, 'sawtooth', 0.1, 38); this._noise(0.5, 0.07, 300, 0.6); break;
      case 'lightsOut': this._tone(48, 0.9, 'sine', 0.32, 24); this._noise(0.8, 0.2, 120, 0.6); break;
      case 'hit': this._tone(84, 0.38, 'sawtooth', 0.24, 34); this._noise(0.22, 0.24, 900, 0.7); break;
      case 'splash': this._noise(0.38, 0.19, 680, 0.7); this._noise(0.25, 0.11, 330, 0.8, 0.12); break;
      case 'grab': this._tone(150, 0.32, 'sawtooth', 0.16, 62); this._noise(0.2, 0.14, 520, 1.1); break;
      case 'heartbeat': this._tone(64, 0.12, 'sine', o.gain || 0.14, 40); this._tone(54, 0.16, 'sine', (o.gain || 0.14) * 0.75, 34, 0.19); break;
      case 'creak': this._tone(180, 0.5, 'sawtooth', 0.03, 120); break;
      case 'click': this._tone(1100, 0.045, 'square', 0.1); this._noise(0.035, 0.11, 2300, 1.3); break;
      case 'breathLoud': this._noise(0.65, 0.075, 640, 0.8); this._noise(0.55, 0.05, 780, 0.8, 0.75); break;
      case 'scream': this._tone(640, 0.45, 'sawtooth', 0.11, 380); this._tone(740, 0.36, 'triangle', 0.06, 470, 0.05); break;
      case 'fumble': this._tone(210, 0.14, 'square', 0.05, 150); break;
      case 'wind': this._noise(1.3, 0.075, 950, 0.9); this._tone(310, 1.2, 'sawtooth', 0.018, 460); break;
      case 'windDone': this._tone(500, 0.25, 'sawtooth', 0.035, 760); this._noise(0.2, 0.035, 3000, 1.2); break;
      case 'waterStep': this._noise(0.22, 0.035, 520, 0.7); break;
      case 'candle': this._noise(0.4, 0.025, 300, 0.6); break;
      case 'knock': this._tone(120, 0.12, 'square', 0.11, 70); this._tone(110, 0.12, 'square', 0.1, 65, 0.2); break;
      case 'dent': this._tone(80, 0.35, 'sawtooth', 0.2, 42); this._noise(0.3, 0.17, 260, 0.7); break;
      case 'scrape': this._noise(0.55, 0.09, 760, 1.8); this._tone(170, 0.5, 'sawtooth', 0.025, 120); break;
      case 'drag': this._noise(0.9, 0.14, 520, 1.1); this._tone(140, 0.8, 'sawtooth', 0.05, 80); break;
      case 'grace': for (let i = 0; i < 12; i++) this._tone(170 + (i % 5) * 23, 0.8, 'sine', 0.035, 160, i * 0.12); this._noise(2.2, 0.035, 650, 1.4); break;
      case 'choir': for (let i = 0; i < 6; i++) this._tone(220 + i * 28, 1.9, 'sine', 0.022, null, i * 0.18); break;
      case 'bell': this._tone(o.freq || 392, 1.4, 'sine', 0.13, (o.freq || 392) * 0.5); this._tone((o.freq || 392) * 2.01, 0.9, 'sine', 0.05); this._noise(0.3, 0.035, 1900, 1.2); break;
      case 'register': this._tone(180, 0.5, 'sawtooth', 0.035, 140); this._noise(0.6, 0.035, 900, 1.6); break;
      case 'birdsong': for (let i = 0; i < 5; i++) this._tone(1300 + (i % 3) * 320, 0.16, 'sine', 0.04, 1800 + (i % 2) * 200, i * 0.34); break;
      case 'mic': this._noise(0.18, 0.03, 1400, 2.0); this._tone(720, 0.1, 'sine', 0.025); break;
      case 'oven': this._tone(90, 0.5, 'sawtooth', 0.05, 55); this._noise(0.4, 0.04, 320, 0.8); break;
      case 'crash': this._tone(75, 0.7, 'sine', 0.32, 34); this._noise(0.6, 0.25, 380, 0.6); this._noise(0.35, 0.15, 1300, 0.8, 0.08); break;
      case 'crawl': this._noise(0.25, 0.035, 350, 0.8); break;
      default: break;
    }
  }

  sting(id) {
    if (!this.ctx) return;
    const cap = this.reduced ? 0.5 : 1;
    const g = (v) => v * cap;
    switch (id) {
      case 'S-01':
        this._tone(880, 0.12, 'sine', g(0.11)); this._tone(660, 0.3, 'sine', g(0.09), 330, 0.12); this._noise(0.5, g(0.1), 900, 0.8, 0.15); break;
      case 'S-02':
        this._tone(72, 0.7, 'sine', g(0.38), 32); this._noise(0.5, g(0.27), 200, 0.5); break;
      case 'S-03':
        this._noise(0.25, g(0.17), 880, 1.1); this._tone(390, 0.42, 'sawtooth', g(0.09), 48); break;
      case 'S-04':
        this._noise(0.2, g(0.13), 1600, 1.3); for (let i = 0; i < 4; i++) this._tone(196 - i * 12, 0.32, 'square', g(0.055), null, i * 0.28); this._noise(0.7, g(0.09), 600, 1.8, 0.2); break;
      case 'S-05':
        this._noise(0.08, g(0.28), 3200, 0.6); this._tone(1240, 1.1, 'sawtooth', g(0.08), 510, 0.05); this._tone(93, 0.7, 'sine', g(0.21), 45); break;
      case 'S-06':
        this._tone(1100, 0.09, 'sine', g(0.08)); this._tone(820, 0.45, 'triangle', g(0.08), 410, 0.05); this._noise(0.45, g(0.11), 1300, 1.1, 0.08); break;
      case 'S-07':
        this._noise(0.36, g(0.2), 700, 0.7); this._tone(145, 0.36, 'sawtooth', g(0.15), 65); this._tone(280, 0.16, 'square', g(0.06), null, 0.19); break;
      case 'S-08':
        this._noise(0.16, g(0.11), 1100, 1.2); this._tone(150, 0.45, 'sine', g(0.12), 110); this._noise(0.3, g(0.08), 2000, 1.3, 0.1); break;
      case 'S-09':
        this._noise(0.12, g(0.2), 1400, 0.9); this._tone(230, 0.2, 'square', g(0.07), 160); this._noise(0.6, g(0.12), 1100, 1.5, 0.2); this._tone(142, 0.6, 'sawtooth', g(0.05), 98, 0.2); break;
      case 'S-10':
        for (let i = 0; i < 8; i++) { this._tone(96 + i * 7, 0.13, 'square', g(0.075), 46, i * 0.11); this._noise(0.1, g(0.11), 420, 0.7, i * 0.11); }
        this._tone(60, 0.42, 'sine', g(0.26), 34, 0.88); break;
      case 'S-11':
        this._tone(210, 0.65, 'sawtooth', g(0.11), 36); this._noise(0.6, g(0.15), 320, 0.6); this._tone(122, 0.9, 'sine', g(0.12), 58, 0.2); break;
      case 'S-12':
        this._tone(68, 0.7, 'sine', g(0.28), 34); this._noise(1.2, g(0.1), 260, 0.7); for (let i = 0; i < 4; i++) this._tone(180 - i * 15, 0.3, 'square', g(0.035), null, i * 0.2); break;
      case 'S-13':
        for (let i = 0; i < 6; i++) this._noise(0.07, g(0.065), 2600, 2.3, i * 0.13);
        this._tone(170, 0.55, 'sawtooth', g(0.06), 120, 0.15); this._noise(0.5, g(0.07), 800, 1.7, 0.35); break;
      case 'S-14':
        this._tone(500, 0.13, 'sine', g(0.11), 240); this._tone(188, 0.6, 'sawtooth', g(0.11), 92, 0.08); this._noise(0.5, g(0.13), 620, 1.2, 0.1); break;
      case 'S-16':
        this._tone(52, 0.9, 'sine', g(0.3), 27); this._noise(0.75, g(0.2), 130, 0.6); this._tone(392, 0.5, 'sine', g(0.07), 330, 0.25); break;
      default: {
        // Deterministic generated sting for later-chapter ledger entries (M/D/N/L/F).
        let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
        const base = 196 + (h % 9) * 26;
        this._tone(base, 0.16, 'triangle', g(0.09), base * 0.72);
        this._tone(base * 1.5, 0.34, 'sawtooth', g(0.045), base * 0.64, 0.07);
        this._noise(0.42, g(0.09), 760 + (h % 5) * 140, 1.2, 0.04);
        if ((h % 3) === 0) this._tone(base * 0.5, 0.55, 'sine', g(0.1), base * 0.3, 0.1);
        break;
      }
    }
  }

  // Per-frame: cheap gain updates and timed heartbeat.
  update(game, dt) {
    if (!this.ctx) return;
    const inWater = game.roomAt(game.player.x, game.player.z) === 'flooded-corridor';
    const inCine = !!game.cine;
    if (this.water) this.water.gain.setTargetAtTime(inWater ? 0.065 : 0.0, this.ctx.currentTime, 0.25);
    const panic = game.state.sisters.afrah.panic;
    if (this.breath) this.breath.gain.setTargetAtTime((panic >= 50 && game.state.controlled === 'afrah') ? 0.03 : 0.0, this.ctx.currentTime, 0.3);
    if (this.hum) this.hum.gain.setTargetAtTime(game.world.powerOn && !inCine ? 0.045 : 0.018, this.ctx.currentTime, 0.5);
    const tier = game.noseTier || 0;
    this.hbTimer -= dt;
    if (tier >= 2 && this.hbTimer <= 0) {
      this.hbTimer = tier === 3 ? 0.62 : 1.08;
      this.event('heartbeat', { gain: tier === 3 ? 0.19 : 0.07 });
    } else if (tier < 2) this.hbTimer = 0;
  }
}
