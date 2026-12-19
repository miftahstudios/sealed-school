// Shared chapter helpers: state access, cutscenes, prompts, telephones, hiding and placement.
export class ChapterBase {
  constructor(game) {
    this.g = game;
    this.ch = game.state.chapter;
    this.zid = game.puzKey();
    this.title = '';
  }
  get st() { return this.g.state; }
  get puz() { const k = this.zid; if (!this.g.state.puz[k]) this.g.state.puz[k] = {}; return this.g.state.puz[k]; }
  get px() { return this.g.player.x; }
  get pz() { return this.g.player.z; }
  get sisters() { return this.g.state.sisters; }
  near(x, z, r) { return Math.hypot(this.px - x, this.pz - z) <= r; }
  say(speaker, text, ms = 2300) { return this.g.ui.say(speaker, text, ms); }
  card(data) { return this.g.ui.card(data); }
  toast(text, d) { this.g.ui.toast(text, d); }
  sub(speaker, text, duration) { this.g.ui.subtitle(speaker, text, { duration: duration || 3.2 }); }
  doc(id) { return this.g.giveDoc(id); }
  scare(id, opts) { return this.g.scares.fire(id, opts || {}); }
  fired(id) { return !!this.st.fired[id]; }
  setObj(t) { this.g.setObjective(t); }
  async cut() { this.g.player.writeToState(); this.g.cutscene(true); }
  uncut() {
    this.g.cutscene(false);
    this.g.ui.updateHUD();
  }
  async titleCard(kicker, main, small, duration = 2800) {
    await this.card({ kicker, main, small, duration });
  }
  // Face the camera at a world point.
  face(x, y, z) { this.g.player.lookAtPoint(x, y == null ? 1.6 : y, z); this.g.player.writeToState(); }
  // Place both sisters and set control (used at chapter start and scene changes).
  place(m, a, controlled) {
    const st = this.st;
    if (m) { st.sisters.mariam.x = m.x; st.sisters.mariam.z = m.z; st.sisters.mariam.yaw = m.yaw || 0; st.sisters.mariam.pitch = m.pitch || 0; }
    if (a) { st.sisters.afrah.x = a.x; st.sisters.afrah.z = a.z; st.sisters.afrah.yaw = a.yaw || 0; st.sisters.afrah.pitch = a.pitch || 0; }
    if (controlled) st.controlled = controlled;
    st.sisters.mariam.hiddenSpot = null; st.sisters.afrah.hiddenSpot = null;
    st.sisters.afrah.cowering = false;
    st.split = false;
    this.g.player.clearHiddenView();
    this.g.player.syncFromState();
    this.g.ui.updateHUD();
  }
  hidePrompt(maxR = 2.1) {
    if (this.g.sisters.isControlledHidden()) return null;
    const h = this.g.nearestHide(this.px, this.pz, maxR);
    if (!h) return null;
    const label = { desk: 'Hide under cover', locker: 'Hide in locker', cupboard: 'Hide in cupboard', bed: 'Hide under bed', curtain: 'Hide behind curtain' }[h.kind] || 'Hide';
    return label;
  }
  hide(maxR = 2.1) {
    if (this.g.sisters.isControlledHidden()) return true;
    return this.g.hideNearby(maxR);
  }
  phoneNear() {
    const list = this.g.map.saveTelephones || [];
    for (const p of list) {
      if (p.chapter !== this.ch) continue;
      if (this.near(p.x, p.z, 2.0)) return p;
    }
    return null;
  }
  phonePrompt() { const p = this.phoneNear(); return p ? 'Use telephone — save progress' : null; }
  tryPhone() {
    const p = this.phoneNear();
    if (!p) return false;
    this.g.trySavePhone(p.name);
    return true;
  }
  nearDoor(maxR = 2.2) {
    const w = this.g.world; let best = null, bd = 1e9;
    for (const id in w.doors) {
      const d = w.doors[id];
      if (d.open || !w.inZone(d)) continue;
      const dist = Math.hypot(this.px - d.def.x, this.pz - d.def.z);
      const lim = maxR + (d.def.width || 2) * 0.35;
      if (dist <= lim && dist < bd) { bd = dist; best = d; }
    }
    return best;
  }
  doorPrompt() {
    const d = this.nearDoor();
    if (!d) return null;
    if (d.unlocked && !d.open) return 'Open door';
    return null;
  }
  tryDoor() {
    const d = this.nearDoor();
    if (!d) return false;
    if (d.unlocked && !d.open) {
      this.g.world.setDoorOpen(d.def.id, true);
      if (this.g.audio) this.g.audio.event('door');
      return true;
    }
    return false;
  }
  itemAllowed() { return true; }
  statusLines() { return []; }
  // What E does here, in the order interact() tries it: pick up, telephone, hide.
  nearbyPrompt() {
    const it = this.g.items.nearest(this.px, this.pz);
    return (it && this.g.items.label(it)) || this.phonePrompt() || this.hidePrompt();
  }
  getPrompt() { return this.nearbyPrompt() || this.doorPrompt(); }
  // Finale chapter sets visually during cutscenes; default keeps Vane candle sync when scripted.
  updateVisual(dt) {
    if (this.g.vane && this.g.vane.mesh && this.g.vane.mesh.visible) this.g.vane._syncMesh(dt);
  }
  // Cutscene movement helper: move Vane manually with no simulation.
  async moveVane(x, z, yaw, ms = 800, visible = true) {
    const v = this.g.vane;
    v.state = 'scripted'; v.active = true; v.mesh.visible = visible;
    const sx = v.x, sz = v.z;
    v.yaw = yaw != null ? yaw : Math.atan2(-(x - sx), -(z - sz));
    const t0 = performance.now();
    while (true) {
      const k = Math.min(1, (performance.now() - t0) / Math.max(1, ms));
      const e = k * k * (3 - 2 * k);
      v.x = sx + (x - sx) * e; v.z = sz + (z - sz) * e; v.moving = k < 1;
      v._syncMesh(0.016);
      if (k >= 1) break;
      await this.g.sleep(16);
    }
    v.x = x; v.z = z; v.moving = false; v._syncMesh(0.016);
  }
}
