// Sisters — companion Follow/Stay, panic, calm, hiding, Marks, cuts and blood trails.
import * as THREE from 'three';

const CALM_RADIUS = 1.5;
const IMMUNITY_SECONDS = 60;
const WHIMPER_FIRST = 4;
const WHIMPER_EVERY = 9;
const BLEED_SECONDS = 60;
const TRAIL_LIFE = 60;

export class Sisters {
  constructor(game, scene) {
    this.game = game;
    this.scene = scene;
    this.meshes = {};
    this.trails = { mariam: [], afrah: [] };
    this.whimperT = 0;
    this.hidingActive = false;
    this.dropGeo = new THREE.CircleGeometry(0.12, 9);
    this.dropMat = new THREE.MeshBasicMaterial({ color: 0x861010, transparent: true, opacity: 0.78, depthWrite: false });
    this.tmp = new THREE.Vector3();
    this._buildMeshes();
  }

  _buildMeshes() {
    this.meshes.mariam = this._makeSister('mariam');
    this.meshes.afrah = this._makeSister('afrah');
    this.scene.add(this.meshes.mariam, this.meshes.afrah);
  }

  _makeSister(id) {
    const g = new THREE.Group();
    const isM = id === 'mariam';
    const coat = new THREE.MeshStandardMaterial({ color: isM ? 0x2b3230 : 0x3b443f, roughness: 0.93 });
    const trousers = new THREE.MeshStandardMaterial({ color: 0x252b28, roughness: 0.95 });
    const skin = new THREE.MeshStandardMaterial({ color: isM ? 0x9d9a89 : 0xa9a592, roughness: 0.85 });
    const hair = new THREE.MeshStandardMaterial({ color: 0x171a17, roughness: 0.8 });
    const s = isM ? 1.03 : 0.95;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.25), coat); torso.position.y = 1.28 * s; g.add(torso);
    const hip = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.28, 0.25), coat); hip.position.y = 0.93 * s; g.add(hip);
    for (const sx of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.062, 0.86, 6), trousers);
      leg.position.set(sx * 0.11, 0.45 * s, 0); g.add(leg);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.052, 0.66, 6), coat);
      arm.position.set(sx * 0.27, 1.25 * s, 0); arm.rotation.z = sx * 0.12; g.add(arm);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), skin);
      hand.position.set(sx * 0.32, 0.9 * s, 0); g.add(hand);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.27), trousers);
      shoe.position.set(sx * 0.11, 0.045, 0.045); g.add(shoe);
    }
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.1, 6), skin); neck.position.y = 1.61 * s; g.add(neck);
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.165, 1), skin); head.position.y = 1.78 * s; head.scale.set(0.88, 1.06, 0.9); g.add(head);
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.19, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.64), hair); hairCap.position.set(0, 1.8 * s, 0.025); g.add(hairCap);
    if (isM) {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.09, 7, 6), hair); bun.position.set(0, 1.86 * s, -0.17); g.add(bun);
      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.045, 6, 12), new THREE.MeshStandardMaterial({ color: 0x55584b, roughness: 0.95 }));
      scarf.rotation.x = Math.PI / 2; scarf.position.y = 1.6 * s; g.add(scarf);
      // small notebook in hand
      const nb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.04), new THREE.MeshStandardMaterial({ color: 0x2b2d25, roughness: 0.9 }));
      nb.position.set(0.3, 0.94, 0.09); nb.rotation.x = 0.5; g.add(nb);
    } else {
      const hairL = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.025, 0.35, 6), hair); hairL.position.set(-0.13, 1.64 * s, 0.06); g.add(hairL);
      const headphones = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.028, 6, 12, Math.PI), new THREE.MeshStandardMaterial({ color: 0x1d2220, roughness: 0.7 })); headphones.position.set(0, 1.82 * s, 0); g.add(headphones);
      for (const sx of [-1, 1]) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 8), new THREE.MeshStandardMaterial({ color: 0x1d2220, roughness: 0.7 })); cup.rotation.z = Math.PI / 2; cup.position.set(sx * 0.2, 1.76 * s, 0); g.add(cup); }
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.36, 0.16), new THREE.MeshStandardMaterial({ color: 0x333d37, roughness: 0.92 }));
      bag.position.set(0, 1.08, -0.2); g.add(bag);
    }
    // no eyes needed for back-of-head companion view; add tiny dots so she reads as facing forward
    for (const sx of [-0.055, 0.055]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 5, 4), new THREE.MeshStandardMaterial({ color: 0x161915 }));
      eye.position.set(sx, 1.79 * s, 0.149); g.add(eye);
    }
    return g;
  }

  // ---------- simple accessors ----------
  get afrah() { return this.game.state.sisters.afrah; }
  get mariam() { return this.game.state.sisters.mariam; }
  isHidden(id) { return !!this.game.state.sisters[id].hiddenSpot; }
  isControlledHidden() { return this.isHidden(this.game.state.controlled); }
  distSisters() { const a = this.afrah, m = this.mariam; return Math.hypot(a.x - m.x, a.z - m.z); }
  canCalm() { return this.canCalmNow(); }
  canCalmNow() {
    return this.distSisters() <= CALM_RADIUS && this.afrah.panic > 0;
  }

  // ---------- panic ----------
  addPanic(amount, opts) {
    const o = opts || {};
    const a = this.afrah;
    if (!amount || amount <= 0) return;
    if (a.immunity > 0) return;
    const was = a.panic;
    let cap = 100;
    if (this.game.state.split || this.game.state.panicCap99) cap = 99; // ruling 4(b) + Ch.5 valve holds
    a.panic = Math.min(cap, a.panic + amount);
    this.game.ui.updateHUD();
    if (was < 80 && a.panic >= 80 && a.calloutArmed) {
      a.calloutArmed = false;
      this._callout();
    }
    if (a.panic >= 100 && !this.game.state.split && !this.game.state.panicCap99 && !a.cowering) {
      this._startCower(o.panicRoom || this.game.roomAt(a.x, a.z));
    }
  }

  _callout() {
    const g = this.game;
    const a = this.afrah;
    if (g.audio) { g.audio.event('scream'); g.audio.event('breathLoud'); }
    g.ui.subtitle('Afrah', '“No— no, no, no, I can’t— I can’t do this—”', { voice: 'afrah' });
    const room = g.roomAt(a.x, a.z);
    if (g.vane && g.vane.active) g.vane.hearNoise('callout', a.x, a.z, room);
  }

  _spotForRoom(roomId) {
    const spots = this.game.map.panicSpots;
    if (spots[roomId]) return spots[roomId];
    // nearest listed spot by corridor distance: fall back along the corridor plan
    if (roomId === 'flooded-corridor' || roomId === 'flood-connector') return spots['west-corridor'];
    if (roomId === 'locker-alcove') return spots['east-corridor'];
    if (roomId === 'classroom-3b' || roomId === 'under-stairs-cupboard') return spots['east-corridor'];
    if (roomId === 'entrance-steps') return spots['entrance-hall'];
    return spots['entrance-hall'];
  }

  _startCower(roomId) {
    const g = this.game, a = this.afrah;
    const sp = this._spotForRoom(roomId || g.roomAt(a.x, a.z));
    if (!sp) return;
    a.cowering = true;
    a.cowerX = sp.x; a.cowerZ = sp.z;
    if (g.audio) g.audio.event('fumble');
    g.ui.subtitle('Afrah', '“I’m not— I can’t breathe— Mariam!”', { voice: 'afrah' });
    if (g.state.controlled === 'mariam') g.ui.toast('Afrah has panicked. Go to her and hold E to calm her.');
    else g.ui.toast('Afrah has panicked. Swap to Mariam (Tab) and hold E to calm her.');
    g.scares.onPanic100();
  }

  calmSuccess() {
    const a = this.afrah;
    a.panic = 0;
    a.immunity = IMMUNITY_SECONDS; // exactly 60 s
    a.cowering = false;
    a.calloutArmed = true; // re-armed because panic is now below 80
    this.whimperT = WHIMPER_FIRST;
    this.game.ui.toast('Afrah is calm. 60 seconds of panic immunity.');
    this.game.ui.subtitle('Mariam', '“Breathe. I’m here. Count with me.”', { voice: 'mariam' });
    if (this.game.audio) this.game.audio.event('save');
    this.game.ui.updateHUD();
  }

  calmMiss() {
    const g = this.game, a = this.afrah;
    if (g.audio) g.audio.event('scream');
    g.ui.subtitle('Afrah', '“Don’t touch me— don’t—”', { voice: 'afrah' });
    const room = g.roomAt(a.x, a.z);
    if (g.vane && g.vane.active) g.vane.hearNoise('scream', a.x, a.z, room);
    else if (g.vane) g.vane.pendingNoise = { type: 'scream', x: a.x, z: a.z, room };
  }

  useBandage() {
    const st = this.game.state;
    if (st.inventory.bandages <= 0) return false;
    const ctrl = st.controlled;
    let target = null;
    if (st.sisters[ctrl].cut > 0) target = ctrl;
    else if (st.sisters.mariam.cut > 0) target = 'mariam';
    else if (st.sisters.afrah.cut > 0) target = 'afrah';
    if (!target) return false;
    st.inventory.bandages -= 1;
    st.sisters[target].cut = 0;
    st.sisters[target].bleed = 0;
    this._clearTrail(target);
    this.game.ui.subtitle(target === 'mariam' ? 'Mariam' : 'Afrah', '“Bandage on. It’ll hold.”', { voice: target });
    this.game.ui.updateHUD();
    return true;
  }

  _clearTrail(id) {
    const arr = this.trails[id];
    for (const d of arr) if (d.mesh && d.mesh.parent) d.mesh.parent.remove(d.mesh);
    arr.length = 0;
  }

  // ---------- Marks, cuts, blood trails ----------
  applyMark(id, source) {
    const g = this.game, s = g.state.sisters[id];
    s.mark = Math.min(3, (s.mark || 0) + 1);
    s.cut = BLEED_SECONDS;
    s.bleed = BLEED_SECONDS;
    const pos = this.game.state.sisters[id];
    this._dropBlood(id, pos.x, pos.z, true);
    g.ui.updateHUD();
    g.ui.subtitle(id === 'mariam' ? 'Mariam' : 'Afrah', '“She touched me— she touched me—”', { voice: id });
    if (g.audio) g.audio.event('hit');
    g.shake(0.8, 0.35);
    if (s.mark >= 3) g.keepBack(id);
  }

  _dropBlood(id, x, z, force) {
    const arr = this.trails[id];
    const last = arr.length ? arr[arr.length - 1] : null;
    if (!force && last && Math.hypot(x - last.x, z - last.z) < 0.5) return;
    if (arr.length > 90) return;
    const mesh = new THREE.Mesh(this.dropGeo, this.dropMat);
    const room = this.game.world.roomAt(x, z);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = (arr.length * 1.7) % 3.1;
    mesh.position.set(x + ((arr.length % 3) - 1) * 0.07, room === 'flooded-corridor' ? 0.1 : 0.025, z + ((arr.length % 2) - 0.5) * 0.08);
    mesh.scale.setScalar(0.8 + (arr.length % 4) * 0.13);
    mesh.renderOrder = 2;
    this.scene.add(mesh);
    arr.push({ x, z, mesh, life: TRAIL_LIFE, owner: id, seq: this.game.time });
  }

  nearestThreatTier() {
    const g = this.game;
    let minD = 999;
    if (g.vane && g.vane.active) {
      const vd = g.vane.distTo(g.player.x, g.player.z);
      if (vd < minD) minD = vd;
    }
    // manifested Class girls that are currently visible
    const world = g.world;
    if (world.faceS06 && world.faceS06.visible) minD = Math.min(minD, Math.hypot(g.player.x - 26, g.player.z + 22.5));
    if (world.girlUnderDesk && world.girlUnderDesk.visible) minD = Math.min(minD, Math.hypot(g.player.x - 26.6, g.player.z + 18.7));
    if (world.girlStairs && world.girlStairs.visible) minD = Math.min(minD, Math.hypot(g.player.x, g.player.z + 29.5));
    if (minD > 12) return 0;
    if (minD > 8) return 1;
    if (minD > 4) return 2;
    return 3;
  }

  // ---------- hiding ----------
  enterHide(spotId) {
    const g = this.game, st = g.state, w = g.world;
    const spot = g.hideSpot(spotId);
    if (!spot) return;
    const ctrl = st.controlled, other = ctrl === 'mariam' ? 'afrah' : 'mariam';
    // Vane might see them enter: check before setting hidden.
    if (g.vane) g.vane.onHideAttempt(spot, ctrl, other);
    st.sisters[ctrl].hiddenSpot = spot.id;
    st.sisters[ctrl].crouch = false;
    g.player.setHiddenView(spot);
    const comp = st.sisters[other];
    if (!comp.cowering && !st.split) {
      let cs = g.hideSpot(spot.companion) || spot;
      // ordinary exits must be close enough; companions hide with the player even if a little behind
      comp.hiddenSpot = cs.id;
      comp.x = cs.x; comp.z = cs.z;
      comp.yaw = (spot.yaw || 0);
    }
    this.hidingActive = true;
    this.whimperT = WHIMPER_FIRST;
    g.ui.updateHUD();
  }

  exitHide(forced) {
    const g = this.game, st = g.state;
    const ctrl = st.controlled;
    for (const id of ['mariam', 'afrah']) {
      const s = st.sisters[id];
      if (!s.hiddenSpot) continue;
      const spot = g.hideSpot(s.hiddenSpot);
      s.hiddenSpot = null;
      if (spot) {
        let ex = spot.exitX != null ? spot.exitX : spot.x;
        let ez = spot.exitZ != null ? spot.exitZ : spot.z + 0.8;
        if (spot.id === 'cupboard-1') { ex = 35.5; ez = -26.5; }
        // avoid exiting into a blocked spot
        if (!g.world.isBlocked(ex, ez, 0.28)) { s.x = ex; s.z = ez; }
      }
    }
    g.player.clearHiddenView();
    g.player.syncFromState();
    this.hidingActive = false;
    g.ui.updateHUD();
  }

  // ---------- companion / visuals ----------
  update(dt, simDt) {
    const g = this.game, st = g.state;
    const ctrl = st.controlled;
    const other = ctrl === 'mariam' ? 'afrah' : 'mariam';
    // timers tick only on simulated time
    if (simDt > 0) {
      const a = this.afrah, m = this.mariam;
      if (a.immunity > 0) {
        a.immunity = Math.max(0, a.immunity - simDt);
        if (a.immunity === 0) g.ui.updateHUD();
        else if (Math.floor(a.immunity * 2) !== Math.floor((a.immunity + simDt) * 2)) g.ui.updateHUD();
      }
      if (m.immunity > 0) m.immunity = Math.max(0, m.immunity - simDt);
      for (const id of ['mariam', 'afrah']) {
        const s = st.sisters[id];
        if (s.cut > 0) s.cut = Math.max(0, s.cut - simDt);
        if (s.bleed > 0) {
          s.bleed = Math.max(0, s.bleed - simDt);
          if (s.bleed === 0) s.cut = 0;
          const p = st.sisters[id];
          if (s.cut > 0) this._dropBlood(id, p.x, p.z, false);
        }
      }
      // blood trail expiry
      for (const id of ['mariam', 'afrah']) {
        const arr = this.trails[id];
        for (let i = arr.length - 1; i >= 0; i--) {
          arr[i].life -= simDt;
          if (arr[i].life <= 0) {
            if (arr[i].mesh && arr[i].mesh.parent) arr[i].mesh.parent.remove(arr[i].mesh);
            arr.splice(i, 1);
          }
        }
      }
      // panic cower run
      if (a.cowering) {
        const tx = a.cowerX, tz = a.cowerZ;
        const dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz);
        if (d > 0.12) {
          const step = Math.min(d, 4.9 * simDt);
          a.x += (dx / d) * step; a.z += (dz / d) * step;
          const sctrl = st.controlled === 'afrah' ? g.player : null;
          if (sctrl) { sctrl.x = a.x; sctrl.z = a.z; }
        } else { a.x = tx; a.z = tz; }
      }
      // hidden whimper rhythm
      if (this.hidingActive && (this.afrah.hiddenSpot || this.mariam.hiddenSpot)) {
        if (this.afrah.panic >= 80) {
          this.whimperT -= simDt;
          if (this.whimperT <= 0) {
            this.whimperT = WHIMPER_EVERY;
            const aspot = this.afrah.hiddenSpot ? g.hideSpot(this.afrah.hiddenSpot) : null;
            const px = this.afrah.x, pz = this.afrah.z;
            if (g.audio) g.audio.event('whisper');
            g.ui.subtitle('Afrah', '“—Mm— mmph—”', { voice: 'afrah' });
            if (g.vane && g.vane.active) g.vane.hearWhimper(px, pz, aspot ? aspot.id : null);
          }
        } else this.whimperT = WHIMPER_FIRST;
      }
    }
    // Companion follow while free-roaming.
    const compS = st.sisters[other];
    const controllable = g.mode === 'playing' && !g.cine && st.freeplay && !st.split && !compS.cowering && !compS.hiddenSpot && !this.isHidden(ctrl) && st.follow === 'follow';
    if (controllable) {
      const dx = g.player.x - compS.x, dz = g.player.z - compS.z;
      const d = Math.hypot(dx, dz);
      if (d > 3.0) {
        const sp = d > 6 ? 4.6 : 3.55;
        const step = Math.min(d - 2.4, sp * dt);
        if (step > 0) {
          const vx = (dx / d) * step, vz = (dz / d) * step;
          const nx = compS.x + vx, nz = compS.z + vz;
          if (!g.world.isBlocked(nx, compS.z, 0.27)) compS.x = nx;
          if (!g.world.isBlocked(compS.x, nz, 0.27)) compS.z = nz;
          compS.yaw = Math.atan2(-dx, -dz);
          compS.walkT = (compS.walkT || 0) + dt;
        }
      }
    }
    this._syncMeshes(dt);
  }

  _syncMeshes(dt) {
    const g = this.game, st = g.state;
    const ctrl = st.controlled;
    for (const id of ['mariam', 'afrah']) {
      const mesh = this.meshes[id], s = st.sisters[id];
      let visible = true;
      if (id === ctrl) visible = false; // first person
      if (s.hiddenSpot) visible = false;
      if (g.mode === 'title' || g.mode === 'photo' || g.mode === 'end' || g.mode === 'keptback') visible = false;
      mesh.visible = visible;
      mesh.position.set(s.x, 0, s.z);
      mesh.rotation.y = s.yaw || 0;
      if (id !== ctrl) {
        if (s.cowering || (this.isHidden(ctrl) && s.hiddenSpot)) {
          mesh.position.y = s.cowering ? -0.22 : -0.9;
        } else mesh.position.y = 0;
      }
    }
  }
}
