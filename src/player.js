// Player — first-person movement, collision, camera pose and swap bookkeeping.
import * as THREE from 'three';

const EYE_STAND = 1.62;
const EYE_CROUCH = 1.04;
const WALK = 2.8;          // §3 choice, inside 2.6–3.2
const CROUCH_SPEED = 1.45;
const MARIAM_SPRINT = 4.5; // inside 4.2–4.8
const AFRAH_SPRINT = 4.9;  // inside 4.6–5.2
const MARIAM_SPRINT_MAX = 4.0;
const MARIAM_WINDED = 3.0;
const RADIUS = 0.28;

export class Player {
  constructor(game, camera) {
    this.game = game;
    this.camera = camera;
    this.x = 0; this.z = 8.2;
    this.yaw = 0; this.pitch = 0;
    this.height = EYE_STAND;
    this.crouching = false;
    this.sprinting = false;
    this.moving = false;
    this.bob = 0;
    this.stepT = 0;
    this.sprintNoiseCd = 0;
    this.sprintTime = 0;
    this.winded = 0;
    this.hiddenSpot = null;
    this.hideCam = { x: 0, y: 1.2, z: 0, yaw: 0 };
    this.listenT = 0;
    this.lookSens = 0.0022;
    this._fwd = new THREE.Vector3();
    this._right = new THREE.Vector3();
    camera.rotation.order = 'YXZ';
  }

  get stateSister() { return this.game.state.sisters[this.game.state.controlled]; }

  syncFromState() {
    const s = this.stateSister;
    this.x = s.x; this.z = s.z; this.yaw = s.yaw || 0; this.pitch = s.pitch || 0;
    this.hiddenSpot = null;
    this.height = EYE_STAND;
    if (s.crouch) this.height = EYE_CROUCH;
    this.applyCamera(0);
  }

  writeToState() {
    const s = this.stateSister;
    s.x = this.x; s.z = this.z; s.yaw = this.yaw; s.pitch = this.pitch;
  }

  onMouseMove(dx, dy) {
    if (this.game.mode !== 'playing' || this.game.cine || this.hiddenSpot) return;
    if (this.game.state.pausedByModal) return;
    this.yaw -= dx * this.lookSens;
    this.pitch -= dy * this.lookSens;
    this.clampPitch();
  }

  clampPitch() {
    const lim = Math.PI / 2 - 0.06;
    if (this.pitch > lim) this.pitch = lim;
    if (this.pitch < -lim) this.pitch = -lim;
  }

  setPose(x, z, yaw, pitch) {
    this.x = x; this.z = z;
    if (typeof yaw === 'number') this.yaw = yaw;
    if (typeof pitch === 'number') this.pitch = pitch;
    this.clampPitch();
    this.writeToState();
    this.applyCamera(0);
  }

  lookAtPoint(tx, ty, tz) {
    const dx = tx - this.x, dz = tz - this.z;
    this.yaw = Math.atan2(-dx, -dz);
    const dist = Math.hypot(dx, dz);
    const eyeY = this.height;
    this.pitch = Math.atan2(ty - eyeY, Math.max(0.1, dist));
    this.clampPitch();
  }

  turnToward(tx, ty, tz, dt, rate = 6) {
    const dx = tx - this.x, dz = tz - this.z;
    const targetYaw = Math.atan2(-dx, -dz);
    const dist = Math.hypot(dx, dz);
    const targetPitch = Math.atan2(ty - this.height, Math.max(0.1, dist));
    let diff = targetYaw - this.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.yaw += diff * Math.min(1, dt * rate);
    this.pitch += (targetPitch - this.pitch) * Math.min(1, dt * rate);
    this.clampPitch();
  }

  setHiddenView(spot) {
    this.hiddenSpot = spot;
    const kind = spot.kind;
    if (kind === 'desk') { this.hideCam.x = spot.x; this.hideCam.y = 0.58; this.hideCam.z = spot.z + 0.05; this.hideCam.yaw = Math.PI; }
    else if (kind === 'locker') { this.hideCam.x = spot.x; this.hideCam.y = 1.42; this.hideCam.z = spot.z + 0.12; this.hideCam.yaw = 0; }
    else if (kind === 'bed') { this.hideCam.x = spot.x; this.hideCam.y = 0.4; this.hideCam.z = spot.z; this.hideCam.yaw = 0; }
    else if (kind === 'curtain') { this.hideCam.x = spot.x; this.hideCam.y = 1.32; this.hideCam.z = spot.z; this.hideCam.yaw = 0; }
    else { this.hideCam.x = spot.x; this.hideCam.y = 1.0; this.hideCam.z = spot.z; this.hideCam.yaw = 0; }
    // Face the exit direction from the hide camera.
    const dx = (spot.exitX != null ? spot.exitX : spot.x) - this.hideCam.x;
    const dz = (spot.exitZ != null ? spot.exitZ : spot.z + 1) - this.hideCam.z;
    if (Math.hypot(dx, dz) > 0.05) this.hideCam.yaw = Math.atan2(-dx, -dz);
    this.applyCamera(0);
  }

  clearHiddenView() { this.hiddenSpot = null; this.applyCamera(0); }

  applyCamera(dt) {
    const cam = this.camera;
    if (this.hiddenSpot) {
      cam.position.set(this.hideCam.x, this.hideCam.y, this.hideCam.z);
      cam.rotation.set(0, this.hideCam.yaw, 0);
      return;
    }
    const bobY = this.moving && !this.crouching ? Math.sin(this.bob) * 0.028 : 0;
    const bobX = this.moving && !this.crouching ? Math.cos(this.bob * 0.5) * 0.015 : 0;
    cam.position.set(this.x + bobX * this._right.x, this.height + bobY, this.z + bobX * this._right.z);
    cam.rotation.set(this.pitch, this.yaw, 0);
  }

  update(dt) {
    const game = this.game;
    if (game.vent && game.vent.active) return;
    const st = game.state;
    const ctrl = st.controlled;
    this.sprintNoiseCd -= dt;
    if (this.winded > 0) {
      this.winded -= dt;
      if (this.winded <= 0) { this.winded = 0; this.sprintTime = 0; }
    }
    // no free movement in cinematic, hiding, timing bar, or forced lock
    const locked = game.mode !== 'playing' || !!game.cine || !!game.actions.lockMove || !!this.hiddenSpot || !!st.pausedByModal;
    if (locked) {
      this.moving = false; this.sprinting = false;
      if (game.cine && game.cine.aim && !this.hiddenSpot) {
        this.turnToward(game.cine.aim.x, game.cine.aim.y, game.cine.aim.z, dt, game.cine.aimRate || 8);
      }
      this.applyCamera(dt);
      return;
    }
    const keys = game.input.keys;
    let f = 0, r = 0;
    if (keys.KeyW) f += 1;
    if (keys.KeyS) f -= 1;
    if (keys.KeyD) r += 1;
    if (keys.KeyA) r -= 1;
    if (game.input.move) { f += game.input.move.f; r += game.input.move.r; }
    this.crouching = !!keys.KeyC;
    const carrying = !!(st.carry && (st.carry.chair || st.carry.ladder || st.carry.crate));
    const wantsSprint = (!!keys.ShiftLeft || !!keys.ShiftRight) && !carrying;
    // no sprint while listening or carrying the ladder/chair
    const listening = ctrl === 'mariam' && !!keys.KeyQ && game.canListen();
    this.listening = listening;
    if (listening) { f = 0; r = 0; }
    let len = Math.hypot(f, r);
    const moving = len > 0.01;
    this.moving = moving;
    this.sprinting = false;
    if (moving) {
      f /= len; r /= len;
      const sinY = Math.sin(this.yaw), cosY = Math.cos(this.yaw);
      let dx = (-sinY * f + cosY * r);
      let dz = (-cosY * f - sinY * r);
      let speed = WALK;
      if (this.crouching) speed = CROUCH_SPEED;
      else if (wantsSprint && !this.winded) {
        this.sprinting = true;
        if (ctrl === 'mariam') {
          speed = MARIAM_SPRINT;
          this.sprintTime += dt;
          if (this.sprintTime >= MARIAM_SPRINT_MAX) {
            this.sprintTime = 0; this.winded = MARIAM_WINDED; this.sprinting = false;
            speed = WALK;
            game.onMariamWinded();
          }
        } else {
          speed = AFRAH_SPRINT;
        }
      }
      const room = game.world.roomAt(this.x, this.z);
      const ch5 = game.state.chapter === 'chapter5' && game.currentChapter && game.currentChapter.puz;
      const labFlooded = room === 'lab' && !!(ch5 && game.currentChapter.puz.valve1 && !game.currentChapter.puz.valve3);
      const wading = room === 'flooded-corridor' || labFlooded;
      if (wading) speed *= 0.62; // wading is slow
      const vx = dx * speed, vz = dz * speed;
      const nx = this.x + vx * dt;
      const nz = this.z + vz * dt;
      // axis-separated collision; allow sliding along walls
      if (!game.world.isBlocked(nx, this.z, RADIUS, this.crouching) && !this._blockedBySister(nx, this.z)) this.x = nx;
      if (!game.world.isBlocked(this.x, nz, RADIUS, this.crouching) && !this._blockedBySister(this.x, nz)) this.z = nz;
      this.bob += dt * (this.sprinting ? 12 : 8.2) * (this.crouching ? 0.7 : 1);
      // wading noise (Flooded Corridor and the flooded Ch.5 Lab between valve step 1 and step 3)
      this.stepT -= dt;
      if (wading && this.stepT <= 0) {
        this.stepT = 0.56;
        game.audio.event('waterStep');
      }
      // sprint noise event to Vane: within 10 m
      if (this.sprinting && game.vane.active && game.vane.distTo(this.x, this.z) <= (game.noiseRange ? game.noiseRange(10) : 10) && this.sprintNoiseCd <= 0) {
        this.sprintNoiseCd = 1.7;
        game.vane.hearNoise('sprint', this.x, this.z, room);
      }
      // footstep creak occasionally (deterministic by distance step)
      if (!wading && this.stepT <= 0) {
        this.stepT = this.sprinting ? 0.3 : 0.5;
        if (game.audio) game.audio.event('waterStep');
      }
    }
    const targetH = this.crouching ? EYE_CROUCH : EYE_STAND;
    this.height += (targetH - this.height) * Math.min(1, dt * 10);
    this.clampPitch();
    this.writeToState();
    this.applyCamera(dt);
  }

  _blockedBySister(x, z) {
    const st = this.game.state;
    const other = st.controlled === 'mariam' ? 'afrah' : 'mariam';
    const o = st.sisters[other];
    if (!o || o.hidden || st.split) return false;
    // Only block if really close and getting closer: a step away must always work, or two sisters left on the
    // same spot (a shared hiding place, a cutscene) could never move again.
    const d = Math.hypot(x - o.x, z - o.z);
    return d < 0.42 && d < Math.hypot(this.x - o.x, this.z - o.z);
  }
}
