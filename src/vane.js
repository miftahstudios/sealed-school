// Vane — fixed patrol, one allowed 5 s investigation pause, detection, Marks and the 3B door wait.
import * as THREE from 'three';

export class Vane {
  constructor(game, scene, data) {
    this.game = game;
    this.scene = scene;
    this.data = data;
    this.chaptersData = data.chapters || {};
    this.chapter = 'chapter1';
    this.generic = false;
    this.roomMap = {};
    this.openRooms = [];
    this.route = (this.chaptersData.chapter1 && this.chaptersData.chapter1.route) || data.route || [];
    this.speed = data.speed;               // 2.0 m/s, constant, inside 1.9–2.2
    this.litRange = data.detectLit;        // 12 m
    this.darkRange = data.detectDark;      // 6 m
    this.pauseSeconds = data.investigatePause; // exactly 5 s
    this.doorWaitSeconds = data.doorWait;  // 15 s
    this.spawns = data.spawns;
    this.door3b = data.door3b;
    this.active = false;
    this.state = 'inactive';
    this.x = -31; this.z = -24;
    this.routeIndex = 0;
    this.yaw = 0;
    this.path = [];
    this.pathIdx = 0;
    this.investigateNode = -1;
    this.pendingHideSpot = null;
    this.pendingWhimper = false;
    this.lookX = 0; this.lookZ = 0;
    this.lookRoom = null;
    this.pauseT = 0;
    this.waitT = 0;
    this.sightCd = 0;
    this.bloodCd = 0;
    this.bloodOwner = null;
    this.bloodSeq = 0;
    this.targetX = 0; this.targetZ = 0;
    this.moving = false;
    this.time = 0;
    this.waitAnnounced = false;
    this._buildNav();
    this.baseNodes = this.nodes;
    this.baseEdges = this.edges;
    this._buildMesh(scene);
  }

  // Switch the navigation graph and route for a chapter. Chapter 1 keeps the hand-authored base graph.
  setChapterPatrol(chapterId, opts = {}) {
    const cfg = this.chaptersData[chapterId];
    this.chapter = chapterId;
    this.generic = chapterId !== 'chapter1';
    if (chapterId === 'chapter1' || !cfg) {
      this.route = this.chaptersData.chapter1.route;
      this.nodes = this.baseNodes; this.edges = this.baseEdges; this.roomMap = {}; this.openRooms = [];
    } else {
      this.route = cfg.route;
      if (cfg.nodes && cfg.nodes.length) {
        this.nodes = cfg.nodes; this.edges = cfg.edges.map(e => [e[0], e[1], 0]);
      }
      this.roomMap = cfg.roomMap || {}; this.openRooms = cfg.openRooms || [];
    }
    this._dist = new Array(this.nodes.length).fill(0);
    this._prev = new Array(this.nodes.length).fill(-1);
    this._done = new Array(this.nodes.length).fill(false);
    this.active = false; this.state = 'inactive'; this.mesh.visible = false;
    this.path = []; this.pathIdx = 0; this.pendingHideSpot = null; this.pendingWhimper = false; this.lookRoom = null;
    this.pauseT = 0; this.waitT = 0; this.waitAnnounced = false; this.bloodCd = 0; this.sightCd = 1.0; this.moving = false;
    this.mesh.position.y = 0;
    if (opts.inactive) return;
    if ((cfg && cfg.scripted) || opts.scripted) {
      this.active = true; this.state = 'scripted'; this.mesh.visible = opts.visible !== false;
      const p = opts.pos || this.route[0]; this.x = p.x; this.z = p.z; this.yaw = opts.yaw || 0;
      this.moving = false; this.path = []; this.pathIdx = 0;
      this._syncMesh(0); return;
    }
    this.active = true; this.mesh.visible = true; this.state = 'patrol';
    let ri = opts.spawnRouteIndex != null ? opts.spawnRouteIndex : 0;
    ri = ((ri % this.route.length) + this.route.length) % this.route.length;
    this.x = this.route[ri].x; this.z = this.route[ri].z;
    this.routeIndex = (ri + 1) % this.route.length;
    this.targetX = this.route[this.routeIndex].x; this.targetZ = this.route[this.routeIndex].z;
    this.yaw = Math.atan2(-(this.targetX - this.x), -(this.targetZ - this.z));
    this.sightCd = opts.sightCd != null ? opts.sightCd : 1.2;
    this.bloodCd = 0; this.lookArrived = false;
    this._syncMesh(0);
  }

  holdAt(x, z, yaw, visible) {
    this.state = 'scripted'; this.active = true;
    if (visible != null) this.mesh.visible = !!visible;
    this.x = x; this.z = z; this.yaw = yaw != null ? yaw : this.yaw; this.moving = false;
    this.path = []; this.pathIdx = 0; this._syncMesh(0);
  }

  // ---------- navigation graph ----------
  _buildNav() {
    this.nodes = [
      { x: 0, z: -27.2 },     // 0 h_n
      { x: 0, z: -24 },       // 1 h_c
      { x: -5, z: -24 },      // 2 h_w
      { x: 5, z: -24 },       // 3 h_e
      { x: -8.15, z: -28.1 }, // 4 h_fh (outside flooded door)
      { x: -10.2, z: -24 },   // 5 w_gate
      { x: -18, z: -24 },     // 6 w_mid
      { x: -18.5, z: -23.2 }, // 7 w_3c
      { x: -28, z: -23.2 },   // 8 w_staff
      { x: -31, z: -24 },     // 9 w_far
      { x: -36.5, z: -24.5 }, // 10 w_conn
      { x: 11, z: -24 },      // 11 e_start
      { x: 15.5, z: -23.2 },  // 12 e_3a
      { x: 18.5, z: -24 },    // 13 e_13
      { x: 26, z: -23.35 },   // 14 e_3b
      { x: 30.8, z: -24 },    // 15 e_28
      { x: 35.5, z: -24.8 },  // 16 e_cup
      { x: 23, z: -25.8 },    // 17 a_open
      { x: 23, z: -26.8 }     // 18 a_in
    ];
    // [from, to, needs gate open]
    this.edges = [
      [0, 1, 0], [1, 2, 0], [1, 3, 0], [1, 4, 0],
      [2, 5, 1], [5, 6, 0], [6, 7, 0], [6, 8, 0], [8, 9, 0], [9, 10, 0], [6, 9, 0],
      [3, 11, 0], [11, 12, 0], [12, 13, 0], [13, 14, 0], [14, 15, 0], [15, 16, 0],
      [13, 17, 0], [17, 18, 0]
    ];
    this._dist = new Array(this.nodes.length).fill(0);
    this._prev = new Array(this.nodes.length).fill(-1);
    this._done = new Array(this.nodes.length).fill(false);
  }

  _nearestNode(x, z) {
    let best = 0, bd = 1e9;
    for (let i = 0; i < this.nodes.length; i++) {
      const n = this.nodes[i], dx = n.x - x, dz = n.z - z, d = dx * dx + dz * dz;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  _nearestNodeFrom(x, z, list) {
    let best = list[0], bd = 1e9;
    for (let k = 0; k < list.length; k++) {
      const i = list[k], n = this.nodes[i], dx = n.x - x, dz = n.z - z, d = dx * dx + dz * dz;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  _findPath(from, to) {
    if (from === to) return [];
    const n = this.nodes.length;
    for (let i = 0; i < n; i++) { this._dist[i] = 1e9; this._prev[i] = -1; this._done[i] = false; }
    this._dist[from] = 0;
    for (let iter = 0; iter < n; iter++) {
      let u = -1, ud = 1e9;
      for (let i = 0; i < n; i++) if (!this._done[i] && this._dist[i] < ud) { ud = this._dist[i]; u = i; }
      if (u < 0) break;
      this._done[u] = true;
      if (u === to) break;
      for (let e = 0; e < this.edges.length; e++) {
        const ed = this.edges[e];
        if (ed[2] && !this.game.world.gateOpen) continue;
        let v = -1;
        if (ed[0] === u) v = ed[1]; else if (ed[1] === u) v = ed[0];
        if (v < 0) continue;
        const dx = this.nodes[u].x - this.nodes[v].x, dz = this.nodes[u].z - this.nodes[v].z;
        const nd = this._dist[u] + Math.hypot(dx, dz);
        if (nd < this._dist[v]) { this._dist[v] = nd; this._prev[v] = u; }
      }
    }
    const path = [];
    let cur = to, guard = 0;
    while (cur !== from && cur >= 0 && guard++ < 64) { path.push(cur); cur = this._prev[cur]; }
    path.reverse();
    return path;
  }

  _targetNode(roomId, x, z, hideSpotId) {
    if (this.roomMap && this.roomMap[roomId] != null) return this.roomMap[roomId];
    if (hideSpotId && this.chapter === 'chapter1') {
      if (hideSpotId.indexOf('locker') === 0) return 18;
      if (hideSpotId === 'cupboard-1') return 16;
      if (hideSpotId.indexOf('3a') === 0) return 12;
      if (hideSpotId.indexOf('3b') === 0) return 14;
    }
    switch (roomId) {
      case 'staff-room': return 8;
      case 'classroom-3a': return 12;
      case 'classroom-3b': return 14;
      case 'classroom-3c': return 7;
      case 'under-stairs-cupboard': return 16;
      case 'locker-alcove': return 18;
      case 'flooded-corridor': return 4;
      case 'flood-connector': return 10;
      case 'east-corridor': return this._nearestNodeFrom(x, z, [11, 12, 13, 14, 15, 16]);
      case 'west-corridor': return this._nearestNodeFrom(x, z, [5, 6, 7, 8, 9, 10]);
      case 'entrance-hall': return this._nearestNodeFrom(x, z, [0, 1, 2, 3, 4]);
      case 'entrance-steps': return 1;
      default: return this._nearestNode(x, z);
    }
  }

  // ---------- mesh ----------
  _buildMesh() {
    const g = new THREE.Group();
    const dress = new THREE.MeshStandardMaterial({ color: 0x181c1a, roughness: 0.96 });
    const shawl = new THREE.MeshStandardMaterial({ color: 0x292c2a, roughness: 0.94 });
    const skin = new THREE.MeshStandardMaterial({ color: 0xa9ab9d, roughness: 0.78 });
    const hair = new THREE.MeshStandardMaterial({ color: 0x9a9b91, roughness: 0.85 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.4, 1.32, 8), dress); body.position.y = 0.7; g.add(body);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.46, 0.27), shawl); torso.position.y = 1.42; g.add(torso);
    for (const sx of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.72, 6), dress);
      arm.position.set(sx * 0.27, 1.34, 0); arm.rotation.z = sx * 0.1; g.add(arm);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), skin); hand.position.set(sx * 0.33, 0.97, 0); g.add(hand);
    }
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.14, 6), skin); neck.position.y = 1.69; g.add(neck);
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 1), skin); head.position.y = 1.88; head.scale.set(0.86, 1.08, 0.9); g.add(head);
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.115, 8, 7), hair); bun.position.set(0, 2.04, -0.06); g.add(bun);
    const hairSide = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), hair); hairSide.position.set(0, 1.94, -0.025); g.add(hairSide);
    for (const sx of [-0.055, 0.055]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 5, 4), new THREE.MeshStandardMaterial({ color: 0x141614 }));
      eye.position.set(sx, 1.89, 0.15); g.add(eye);
    }
    // raised arm with candle (her main tell)
    const candleArm = new THREE.Group();
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.55, 6), dress); upper.position.set(0, 0.2, 0); candleArm.add(upper);
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.45, 6), dress); fore.position.set(0, 0.45, 0.14); fore.rotation.x = -0.6; candleArm.add(fore);
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.042, 0.25, 8), new THREE.MeshStandardMaterial({ color: 0xd8cfb2, roughness: 0.9 }));
    candle.position.set(0, 0.75, 0.32); candleArm.add(candle);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.11, 7), new THREE.MeshBasicMaterial({ color: 0xffbf68 }));
    flame.position.set(0, 0.94, 0.32); candleArm.add(flame);
    const light = new THREE.PointLight(0xffb45c, 13, 13, 2);
    light.position.set(0, 1.0, 0.34); candleArm.add(light);
    candleArm.position.set(0.36, 1.22, 0.1);
    g.add(candleArm);
    this.candleArm = candleArm;
    this.candleLight = light;
    this.candleFlame = flame;
    // register book hanging from the belt
    const book = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.28, 0.06), new THREE.MeshStandardMaterial({ color: 0x2b241d, roughness: 0.9 }));
    book.position.set(-0.28, 0.92, 0.12); book.rotation.z = 0.2; g.add(book);
    g.visible = false;
    this.scene.add(g);
    this.mesh = g;
  }

  // ---------- activation / reset ----------
  activate(reason) {
    if (this.active) return;
    this.active = true;
    this.mesh.visible = true;
    this.pendingHideSpot = null; this.pendingWhimper = false;
    this.path.length = 0; this.pathIdx = 0;
    const sp = reason === 'key' ? this.spawns.key : this.spawns.mariam;
    this.x = sp.x; this.z = sp.z;
    this.routeIndex = reason === 'key' ? 3 : 2;
    this.state = 'patrol';
    this.lookRoom = null;
    this.targetX = this.route[this.routeIndex].x;
    this.targetZ = this.route[this.routeIndex].z;
    this.sightCd = 0.8; this.bloodCd = 0;
    this.waitAnnounced = false;
    this.yaw = Math.atan2(-(this.targetX - this.x), -(this.targetZ - this.z));
    this._syncMesh(0);
    if (this.game.audio) this.game.audio.event('candle');
  }

  deactivate() {
    this.active = false;
    this.state = 'inactive';
    this.mesh.visible = false;
    this.path.length = 0; this.pendingHideSpot = null;
  }

  resetFar() {
    // Catch reset: the point on her route furthest from both sisters, never shown teleporting. A fixed point can be
    // where the sisters are standing, and she would touch them again at once.
    const sis = this.game.state.sisters, R = this.route;
    let far = 0, bd = -1;
    for (let i = 0; i < R.length; i++) {
      const d = Math.min(Math.hypot(R[i].x - sis.mariam.x, R[i].z - sis.mariam.z), Math.hypot(R[i].x - sis.afrah.x, R[i].z - sis.afrah.z));
      if (d > bd) { bd = d; far = i; }
    }
    this.x = R[far].x; this.z = R[far].z;
    this.routeIndex = (far + 1) % R.length;
    this.touchCd = 2.5;
    this.state = 'patrol';
    this.path.length = 0; this.pathIdx = 0;
    this.pendingHideSpot = null; this.pendingWhimper = false;
    this.lookRoom = null;
    this.targetX = R[this.routeIndex].x; this.targetZ = R[this.routeIndex].z;
    this.sightCd = 1.0;
    this.waitAnnounced = false;
  }

  getSave() {
    return { active: this.active, state: this.state, x: this.x, z: this.z, routeIndex: this.routeIndex };
  }

  applySave(v) {
    if (!v) { this.deactivate(); return; }
    this.active = !!v.active;
    this.mesh.visible = this.active && v.visible !== false;
    this.x = v.x != null ? v.x : -31; this.z = v.z != null ? v.z : -24;
    this.routeIndex = ((v.routeIndex != null ? v.routeIndex : 0) % Math.max(1, this.route.length) + Math.max(1, this.route.length)) % Math.max(1, this.route.length);
    this.state = this.active ? (v.state === 'scripted' ? 'scripted' : 'patrol') : 'inactive';
    if (v.yaw != null) this.yaw = v.yaw;
    this.path.length = 0; this.pathIdx = 0; this.pendingHideSpot = null; this.pendingWhimper = false;
    this.lookRoom = null;
    if (this.active) {
      const r = this.route[this.routeIndex];
      this.targetX = r.x; this.targetZ = r.z;
      this.sightCd = 0.8; this.bloodCd = 0;
      this.yaw = Math.atan2(-(this.targetX - this.x), -(this.targetZ - this.z));
    }
    this._syncMesh(0);
  }

  isDetectedOrChasing() {
    if (!this.active) return false;
    return this.state === 'investigate' || this.state === 'approach' || this.state === 'look' || this.state === 'blood' || this.state === 'to3b' || this.state === 'wait3b' || this.state === 'wait3b' || this.state === 'scripted';
  }

  distTo(x, z) { return Math.hypot(x - this.x, z - this.z); }

  // ---------- events from the game ----------
  hearNoise(type, x, z, roomId) {
    if (!this.active) return;
    if (this.game.vent && this.game.vent.active) return;
    if (this.state === 'to3b' || this.state === 'wait3b' || this.state === 'scripted') return;
    const room = roomId || this.game.world.roomAt(x, z);
    this._startInvestigate(x, z, room, null, false);
  }

  hearWhimper(x, z, spotId) {
    if (!this.active) return;
    if (this.state === 'to3b' || this.state === 'wait3b' || this.state === 'scripted') return;
    const room = this.game.world.roomAt(x, z);
    this._startInvestigate(x, z, room, spotId || null, true);
  }

  onHideAttempt(spot, ctrl, other) {
    if (!this.active) return;
    if (this.state === 'to3b' || this.state === 'wait3b' || this.state === 'scripted') return;
    const st = this.game.state;
    let saw = false;
    for (const id of [ctrl, other]) {
      const s = st.sisters[id];
      if (id === other && s.cowering) continue;
      if (this._canSeeSister(s)) { saw = true; break; }
    }
    if (saw) {
      this._startInvestigate(spot.x, spot.z, this.game.world.roomAt(spot.x, spot.z), spot.id, false);
    }
  }

  sendTo3B() {
    if (!this.active) this.activate('mariam');
    this.pendingHideSpot = null; this.pendingWhimper = false;
    this.lookRoom = 'classroom-3b';
    const from = this._nearestNode(this.x, this.z);
    const to = 14;
    this.path = this._findPath(from, to);
    this.pathIdx = 0;
    this.state = 'to3b';
    this.waitAnnounced = false;
  }

  _startInvestigate(x, z, roomId, hideSpotId, whimper) {
    const to = this._targetNode(roomId, x, z, hideSpotId);
    const from = this._nearestNode(this.x, this.z);
    this.path = from === to ? [] : this._findPath(from, to);
    this.pathIdx = 0;
    this.state = 'investigate';
    this.investigateNode = to;
    this.pendingHideSpot = hideSpotId || null;
    this.pendingWhimper = !!whimper;
    this.lookX = x; this.lookZ = z; this.lookRoom = roomId;
    this.lookArrived = false;
  }

  _startInvestigateFromCurrent(x, z, roomId, hideSpotId, whimper) {
    // Used when Vane is already standing in a place with no need for a graph path.
    this.lookX = x; this.lookZ = z; this.lookRoom = roomId;
    this.pendingHideSpot = hideSpotId || null;
    this.pendingWhimper = !!whimper;
  }

  // ---------- line of sight ----------
  _hasLOS(tx, tz) {
    const sx = this.x, sz = this.z;
    const dx = tx - sx, dz = tz - sz;
    const d = Math.hypot(dx, dz);
    if (d < 0.001) return true;
    const steps = Math.max(2, Math.ceil(d / 0.45));
    const w = this.game.world;
    // Skip the first and last half-metres so Vane/door frames do not block themselves.
    for (let i = 1; i < steps; i++) {
      const f = i / steps;
      if (f * d < 0.35 || (1 - f) * d < 0.3) continue;
      if (w.isBlocked(sx + dx * f, sz + dz * f, 0.02)) return false;
    }
    return true;
  }

  _isLit(roomId) {
    const w = this.game.world;
    if (!w.powerOn || w.permanentOff) return false;
    for (const r of w.rooms) if (r.id === roomId) return r.lit === undefined ? true : !!r.lit;
    return false;
  }

  _canSeeSister(s) {
    if (s.hiddenSpot) return false;
    if (this.game.vent && this.game.vent.active) return false;
    const w = this.game.world;
    const room = w.roomAt(s.x, s.z);
    if (!room || room === 'staff-room' || room === 'matron-flat' || room === 'entrance-steps') return false;
    const d = Math.hypot(s.x - this.x, s.z - this.z);
    const max = this._isLit(room) ? this.litRange : this.darkRange;
    if (d > max) return false;
    return this._hasLOS(s.x, s.z);
  }

  _checkSight(dt) {
    this.sightCd -= dt;
    if (this.touchCd > 0) this.touchCd -= dt;
    if (this.state === 'to3b' || this.state === 'wait3b' || this.state === 'scripted') return;
    const st = this.game.state;
    let chosen = null, best = 1e9;
    for (let i = 0; i < 2; i++) {
      const id = i === 0 ? 'mariam' : 'afrah';
      const s = st.sisters[id];
      if (this._canSeeSister(s)) {
        const d = Math.hypot(s.x - this.x, s.z - this.z);
        if (d < best) { best = d; chosen = id; }
      }
    }
    if (!chosen) return;
    const s = st.sisters[chosen];
    if (best < 0.9) { if (!(this.touchCd > 0)) this._touchSister(chosen); return; }
    const room = this.game.world.roomAt(s.x, s.z);
    const node = this._targetNode(room, s.x, s.z, null);
    if (this.sightCd <= 0) {
      if (this.state !== 'investigate' || this.investigateNode !== node) {
        this._startInvestigate(s.x, s.z, room, null, false);
        this.sightCd = 0.85;
      }
    }
  }

  _touchSister(id) {
    const g = this.game;
    g.sisters.applyMark(id, 'vane');
    g.startBlackout(1.0);
    this.resetFar();
  }

  _resolveHideCatch() {
    const g = this.game, st = g.state;
    const spotId = this.pendingHideSpot;
    let target = null;
    if (spotId) {
      if (this.pendingWhimper && st.sisters.afrah.hiddenSpot === spotId) target = 'afrah';
      else if (st.sisters[st.controlled].hiddenSpot === spotId) target = st.controlled;
      else {
        for (const id of ['mariam', 'afrah']) if (st.sisters[id].hiddenSpot === spotId) { target = id; break; }
      }
    }
    if (!target) {
      this.pendingHideSpot = null; this.pendingWhimper = false;
      this.state = 'look'; this.pauseT = this.pauseSeconds; this.lookArrived = true;
      return;
    }
    const spot = g.hideSpot(spotId);
    const kind = spot ? spot.kind : 'locker';
    if (g.audio) g.audio.event(kind === 'locker' ? 'locker' : 'door');
    // Vane never crosses a classroom threshold; she marks and the blackout covers the reset.
    g.sisters.applyMark(target, 'vane');
    g.startBlackout(1.0);
    g.sisters.exitHide(true);
    this.pendingHideSpot = null; this.pendingWhimper = false;
    this.resetFar();
  }

  _resumePatrolNearest() {
    // Resume the loop at the nearest route point.
    let best = 0, bd = 1e9;
    for (let i = 0; i < this.route.length; i++) {
      const r = this.route[i], dx = r.x - this.x, dz = r.z - this.z, d = dx * dx + dz * dz;
      if (d < bd) { bd = d; best = i; }
    }
    this.routeIndex = best;
    this.state = 'patrol';
    this.pendingHideSpot = null; this.pendingWhimper = false;
    this.path.length = 0; this.pathIdx = 0;
    this.sightCd = 0.9;
    this.targetX = this.route[this.routeIndex].x;
    this.targetZ = this.route[this.routeIndex].z;
  }

  _applyResumePoint() {
    this.sightCd = 0.9;
    this.targetX = this.route[this.routeIndex].x;
    this.targetZ = this.route[this.routeIndex].z;
  }

  // ---------- movement primitives ----------
  _moveToward(tx, tz, dt, speed) {
    const dx = tx - this.x, dz = tz - this.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.001) return true;
    const step = Math.min(d, speed * dt);
    const nx = this.x + (dx / d) * step, nz = this.z + (dz / d) * step;
    // Patrol movement follows authored corridor lines; never let Vane enter a wall by accident.
    this.x = nx; this.z = nz;
    const targetYaw = Math.atan2(-dx, -dz);
    let diff = targetYaw - this.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.yaw += diff * Math.min(1, dt * 7);
    this.moving = true;
    return d - step < 0.07;
  }

  _followPath(dt, speed) {
    if (this.pathIdx >= this.path.length) return true;
    const n = this.nodes[this.path[this.pathIdx]];
    const done = this._moveToward(n.x, n.z, dt, speed);
    if (done) this.pathIdx++;
    return this.pathIdx >= this.path.length;
  }

  _arriveAtInvestigatePoint() {
    // Reached Vane's nav node. If the last-seen point is in an open corridor/hall, walk directly to it.
    const g = this.game, w = g.world;
    const room = this.lookRoom;
    const openRoom = room === 'entrance-hall' || room === 'east-corridor' || room === 'west-corridor' || room === 'locker-alcove' || (this.openRooms && this.openRooms.indexOf(room) >= 0);
    const dx = this.lookX - this.x, dz = this.lookZ - this.z;
    const d = Math.hypot(dx, dz);
    if (openRoom && d > 0.35 && w.roomAt(this.lookX, this.lookZ) === room) {
      this.state = 'approach';
      this.targetX = this.lookX; this.targetZ = this.lookZ;
      return;
    }
    if (this.pendingHideSpot) { this._resolveHideCatch(); return; }
    this.state = 'look';
    this.pauseT = this.pauseSeconds;
    this.lookArrived = true;
  }

  _seenSisterIn3B() {
    const st = this.game.state;
    const desks = [
      [23.2, -21.5, 0.5, 0.34], [24.9, -21.5, 0.5, 0.34], [26.6, -21.5, 0.5, 0.34], [28.3, -21.5, 0.5, 0.34],
      [23.2, -20.1, 0.5, 0.34], [24.9, -20.1, 0.5, 0.34], [26.6, -20.1, 0.5, 0.34], [28.3, -20.1, 0.5, 0.34],
      [23.2, -18.7, 0.5, 0.34], [24.9, -18.7, 0.5, 0.34], [26.6, -18.7, 0.5, 0.34], [28.3, -18.7, 0.5, 0.34],
      [23.2, -17.6, 0.5, 0.34], [26.0, -16.0, 1.1, 0.5]
    ];
    for (let i = 0; i < 2; i++) {
      const id = i === 0 ? 'mariam' : 'afrah';
      const s = st.sisters[id];
      if (s.hiddenSpot) continue;
      if (this.game.world.roomAt(s.x, s.z) !== 'classroom-3b') continue;
      if (this._segmentHitsAnyDesk(26, -22.5, s.x, s.z, desks)) continue;
      return id;
    }
    return null;
  }

  _segmentHitsAnyDesk(x1, z1, x2, z2, desks) {
    for (let k = 0; k < desks.length; k++) {
      const d = desks[k];
      if (this._segmentHitsAABB(x1, z1, x2, z2, d[0] - d[2], d[0] + d[2], d[1] - d[3], d[1] + d[3])) return true;
    }
    return false;
  }

  _segmentHitsAABB(x1, z1, x2, z2, minX, maxX, minZ, maxZ) {
    // Liang–Barsky clipping.
    let t0 = 0, t1 = 1;
    const dx = x2 - x1, dz = z2 - z1;
    const p = [-dx, dx, -dz, dz];
    const q = [x1 - minX, maxX - x1, z1 - minZ, maxZ - z1];
    for (let i = 0; i < 4; i++) {
      if (Math.abs(p[i]) < 1e-9) { if (q[i] < 0) return false; }
      else {
        const r = q[i] / p[i];
        if (p[i] < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
        else { if (r < t0) return false; if (r < t1) t1 = r; }
      }
    }
    return t0 <= t1;
  }

  _checkBloodTrail(dt) {
    this.bloodCd -= dt;
    if (this.bloodCd > 0) return;
    const trails = this.game.sisters.trails;
    for (let oi = 0; oi < 2; oi++) {
      const owner = oi === 0 ? 'mariam' : 'afrah';
      const arr = trails[owner];
      for (let i = 0; i < arr.length; i++) {
        const d = arr[i];
        if (Math.hypot(this.x - d.x, this.z - d.z) < 1.05) {
          this.state = 'blood';
          this.bloodOwner = owner;
          this.bloodSeq = d.seq - 0.0001;
          this.path.length = 0;
          this.sightCd = 0.4;
          return;
        }
      }
    }
  }

  _updateBlood(dt) {
    const arr = this.game.sisters.trails[this.bloodOwner];
    if (!arr || arr.length === 0) { this._lookAfterTrail(); return; }
    // Next drop ahead in the trail (oldest not-yet-reached with seq > bloodSeq and still alive).
    let next = null;
    for (let i = 0; i < arr.length; i++) {
      const d = arr[i];
      if (d.seq > this.bloodSeq && d.life > 0.4) { next = d; break; }
    }
    if (!next) { this._lookAfterTrail(); return; }
    const dx = next.x - this.x, dz = next.z - this.z;
    const d = Math.hypot(dx, dz);
    if (d > 0.35) {
      const step = Math.min(d, this.speed * dt);
      this.x += (dx / d) * step; this.z += (dz / d) * step;
      const targetYaw = Math.atan2(-dx, -dz);
      let diff = targetYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, dt * 7);
      this.moving = true;
    } else {
      this.bloodSeq = next.seq;
    }
  }

  _lookAfterTrail() {
    // She ends the trail at its newest drop, looks for the one allowed 5 seconds, then resumes.
    this.state = 'look';
    this.pauseT = this.pauseSeconds;
    this.lookArrived = true;
    this.bloodCd = 7.0;
  }

  // ---------- main update ----------
  update(dt) {
    this.time += dt;
    if (!this.active) { this.mesh.visible = !!this.keepVisible; return; }
    this.moving = false;
    const g = this.game;
    if (this.state === 'scripted') { this._syncMesh(dt); return; }
    // Normal sight detection (not during her scripted walk / wait at 3B).
    if (this.state !== 'to3b' && this.state !== 'wait3b') this._checkSight(dt);

    switch (this.state) {
      case 'patrol': {
        if (this.sightCd > 0) { /* sight retarget handled in _checkSight */ }
        const r = this.route[this.routeIndex];
        const done = this._moveToward(r.x, r.z, dt, this.speed);
        if (done) this.routeIndex = (this.routeIndex + 1) % this.route.length;
        this._checkBloodTrail(dt);
        break;
      }
      case 'investigate': {
        const done = this._followPath(dt, this.speed);
        if (done) this._arriveAtInvestigatePoint();
        break;
      }
      case 'approach': {
        const done = this._moveToward(this.targetX, this.targetZ, dt, this.speed);
        if (done) {
          if (this.pendingHideSpot) this._resolveHideCatch();
          else { this.state = 'look'; this.pauseT = this.pauseSeconds; this.lookArrived = true; }
        }
        break;
      }
      case 'look': {
        this.pauseT -= dt;
        if (this.pauseT <= 0) {
          this.pauseT = 0;
          this.sightCd = 0;
          this._resumePatrolNearest();
          this._applyResumePoint();
        }
        break;
      }
      case 'blood': {
        this._updateBlood(dt);
        break;
      }
      case 'to3b': {
        const done = this._followPath(dt, this.speed);
        if (done) {
          this.state = 'wait3b';
          this.waitT = this.doorWaitSeconds; // exactly 15 s
          this.waitAnnounced = false;
        }
        break;
      }
      case 'wait3b': {
        if (!this.waitAnnounced) {
          this.waitAnnounced = true;
          this.waitT = this.doorWaitSeconds;
          if (g.scares) g.scares.onVaneAtDoor();
        }
        this.waitT -= dt;
        if (this.waitT <= 0) {
          this.waitT = 0;
          const target = this._seenSisterIn3B();
          if (target) {
            // She does not cross the classroom threshold: opens the door and reaches in.
            g.world.unlockDoor('3b');
            g.world.setDoorOpen('3b', true, false);
            if (g.audio) g.audio.event('door');
            this.x = this.door3b.x; this.z = this.door3b.z;
            if (g.scares) g.scares.resolveS15('marked');
            g.sisters.applyMark(target, 'vane');
            g.startBlackout(1.0);
            this.resetFar();
          } else {
            if (g.scares) g.scares.resolveS15('passed');
            this._resumePatrolNearest();
            this._applyResumePoint();
          }
        }
        break;
      }
      default: break;
    }
    this._syncMesh(dt);
  }

  _syncMesh(dt) {
    if (!this.mesh) return;
    this.mesh.position.set(this.x, this.moving ? Math.abs(Math.sin(this.time * 4.2)) * 0.035 : 0, this.z);
    this.mesh.rotation.y = this.yaw;
    // Candle raised during the 5-second look and while waiting at 3B's glass.
    const raised = this.state === 'look' || this.state === 'wait3b';
    const targetY = raised ? 1.58 : 1.22;
    this.candleArm.position.y += (targetY - this.candleArm.position.y) * Math.min(1, dt * 4);
    const flick = 0.86 + 0.1 * Math.sin(this.time * 11.3) + 0.04 * Math.sin(this.time * 23.7);
    this.candleLight.intensity = 13 * flick;
    this.candleFlame.scale.setScalar(0.9 + 0.12 * Math.sin(this.time * 17.1));
  }
}
