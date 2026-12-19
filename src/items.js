// Items — authored collectibles (14 batteries, 7 bandages, 13 tapes, 8 keys, 5 bells), pickups and visuals.
import * as THREE from 'three';

const NO_WORLD_MESH = { 'bell-wake': true, 'bell-dinner': true, 'bell-lab': true };

export class Items {
  constructor(game, scene, data) {
    this.game = game;
    this.scene = scene;
    this.data = data;
    this.byId = {};
    this.meshes = {};
    this.kinds = ['batteries', 'bandages', 'tapes', 'keys', 'bells'];
    for (const kind of this.kinds) {
      for (const it of data[kind] || []) {
        this.byId[it.id] = Object.assign({ kind: kind.replace(/s$/, '') === 'batterie' ? 'battery' : kind.replace(/s$/, ''), _kind: kind }, it);
      }
    }
    this.mats = {
      battery: new THREE.MeshStandardMaterial({ color: 0x2b2b28, roughness: 0.5, metalness: 0.4 }),
      bandage: new THREE.MeshStandardMaterial({ color: 0xd8d2c0, roughness: 0.9 }),
      tape: new THREE.MeshStandardMaterial({ color: 0x1d211f, roughness: 0.55 }),
      key: new THREE.MeshStandardMaterial({ color: 0xc9a34f, roughness: 0.35, metalness: 0.75 }),
      bell: new THREE.MeshStandardMaterial({ color: 0xc89d4b, roughness: 0.3, metalness: 0.8 }),
      label: new THREE.MeshBasicMaterial({ color: 0xe8dfc4 })
    };
    this._buildAll();
  }

  _buildAll() {
    for (const id in this.byId) {
      const it = this.byId[id];
      if (NO_WORLD_MESH[id]) continue;
      const g = new THREE.Group();
      if (it.kind === 'battery') {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.13, 8), this.mats.battery); g.add(c);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 8), this.mats.key); cap.position.y = 0.08; g.add(cap);
      } else if (it.kind === 'bandage') {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.11), this.mats.bandage); g.add(b);
        const cross = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.065, 0.02), new THREE.MeshBasicMaterial({ color: 0x8c2019 })); cross.position.y = 0.005; g.add(cross);
      } else if (it.kind === 'tape') {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, 0.1), this.mats.tape); g.add(b);
        const lab = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.07), this.mats.label); lab.position.y = 0.012; g.add(lab);
      } else if (it.kind === 'key') {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.013, 6, 12), this.mats.key); ring.rotation.x = Math.PI / 2; ring.position.x = -0.06; g.add(ring);
        const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.018, 0.022), this.mats.key); shaft.position.x = 0.05; g.add(shaft);
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.018, 0.055), this.mats.key); tooth.position.set(0.1, 0, 0.025); g.add(tooth);
      } else if (it.kind === 'bell') {
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), this.mats.bell); dome.position.y = 0.1; g.add(dome);
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.17, 0.1, 12), this.mats.bell); body.position.y = 0.06; g.add(body);
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.1, 8), this.mats.bell); handle.position.y = 0.27; g.add(handle);
      }
      const p = it.position || [0, 1, 0];
      g.position.set(p[0], p[1], p[2]);
      g.visible = false;
      g.traverse(o => { if (o.isMesh) { o.renderOrder = 3; } });
      this.scene.add(g);
      this.meshes[id] = g;
    }
  }

  itemChapterOk(it) {
    const st = this.game.state;
    const ch = this.game.currentChapter;
    const chOk = it.chapter === st.chapter || (ch && ch.itemChapter && ch.itemChapter(it));
    if (!chOk) return false;
    if (st.itemHidden && st.itemHidden[it.id]) return false;
    if (this.game.itemAllowed && !this.game.itemAllowed(it)) return false;
    return true;
  }

  isVisible(id) {
    const it = this.byId[id];
    if (!it || this.game.state.taken[id] || !this.meshes[id]) return false;
    return this.itemChapterOk(it);
  }

  nearest(x, z) {
    let best = null, bd = 1e9;
    for (const id in this.byId) {
      const it = this.byId[id];
      if (this.game.state.taken[id] || NO_WORLD_MESH[id]) continue;
      if (!this.itemChapterOk(it)) continue;
      const p = it.position;
      const d = Math.hypot(p[0] - x, p[2] - z);
      const r = it.kind === 'battery' || it.kind === 'tape' || it.kind === 'key' || it.kind === 'bell' ? 1.65 : 1.5;
      if (d <= r && d < bd) { bd = d; best = it; }
    }
    return best;
  }

  label(it) {
    if (!it) return '';
    if (it.kind === 'battery') return 'Take spare battery';
    if (it.kind === 'bandage') return 'Take bandage';
    if (it.kind === 'tape') return 'Take Tape ' + (it.tape != null ? it.tape : '');
    if (it.kind === 'key') return 'Take ' + it.name;
    if (it.kind === 'bell') return 'Take ' + it.name;
    return 'Take';
  }

  take(id, opts = {}) {
    const it = this.byId[id];
    const st = this.game.state;
    if (!it || st.taken[id]) return false;
    st.taken[id] = true;
    if (this.meshes[id]) this.meshes[id].visible = false;
    const inv = st.inventory;
    if (it.kind === 'battery') { inv.batteries += 1; st.stats.batteries = (st.stats.batteries || 0) + 1; }
    else if (it.kind === 'bandage') { inv.bandages += 1; st.stats.bandages = (st.stats.bandages || 0) + 1; }
    else if (it.kind === 'tape') { if (inv.tapes.indexOf(it.tape) < 0) inv.tapes.push(it.tape); inv.tapes.sort((a, b) => a - b); }
    else if (it.kind === 'key') { if (inv.keys.indexOf(it.key) < 0) inv.keys.push(it.key); }
    else if (it.kind === 'bell') { if (inv.bells.indexOf(it.bell) < 0) inv.bells.push(it.bell); inv.bells.sort((a, b) => a - b); st.itemHidden[id] = true; }
    if (!opts.silent) {
      if (this.game.audio) this.game.audio.event(it.kind === 'bell' ? 'bell' : 'pickup');
      let msg = '';
      if (it.kind === 'battery') msg = 'Spare battery collected (' + inv.batteries + ' spare).';
      else if (it.kind === 'bandage') msg = 'Bandage collected (' + inv.bandages + ').';
      else if (it.kind === 'tape') msg = 'Tape ' + it.tape + ' collected (' + inv.tapes.length + ' / 13).';
      else if (it.kind === 'key') msg = it.name + ' collected.';
      else if (it.kind === 'bell') msg = it.name + ' collected (' + inv.bells.length + ' / 5).';
      if (msg) this.game.ui.toast(msg, 2.4);
    }
    this.game.ui.updateHUD();
    if (this.game.onItemTaken) this.game.onItemTaken(it, opts);
    return true;
  }

  update(dt) {
    const st = this.game.state;
    const t = this.game.time || 0;
    for (const id in this.byId) {
      const m = this.meshes[id];
      if (!m) continue;
      const vis = this.itemChapterOk(this.byId[id]) && !st.taken[id];
      m.visible = vis;
      if (vis) {
        m.rotation.y = t * 0.8 + (m.position.x * 0.7);
        m.position.y = this.byId[id].position[1] + Math.sin(t * 1.9 + m.position.x) * 0.018;
      }
    }
  }
}
