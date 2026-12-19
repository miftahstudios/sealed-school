// World — school geometry, collision, doors, lights, props and scare staging.
import * as THREE from 'three';

const WALL_H = 3.2;
const WALL_T = 0.26;

export function makeTexture(draw, w = 256, h = 256) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class World {
  constructor(scene, map, itemsData) {
    this.scene = scene;
    this.map = map;
    this.itemsData = itemsData;
    this.rooms = map.rooms;
    this.colliders = [];
    this.doors = {};
    this.lights = [];
    this.powerOn = true;
    this.permanentOff = false;
    this.gateOpen = false;
    this.activeZone = 'base';
    this.zoneLights = {};
    this.time = 0;
    this.flickerT = 0;
    this.girls = {};
    this.chalk = { name: '', progress: 0, lastKey: '' };
    this._tmpV = new THREE.Vector3();
    scene.background = new THREE.Color(0x070b09);
    scene.fog = new THREE.FogExp2(0x0a100d, 0.017);
    // Every chapter's wing stands in the same space and some overlap (the Ch.4 scullery covers the west end of the
    // Ch.1 corridors), so each zone keeps its own scenery, walls, doors and rooms. Only the active zone exists.
    this.root = scene;
    this.zoneGroups = {};
    this._buildIn('base');
    this._materials();
    this._buildLights();
    this._buildFloorsAndCeilings();
    this._buildWalls();
    this._buildDoors();
    this._buildHall();
    this._buildEast();
    this._buildWest();
    this._buildFlooded();
    this._buildLockers();
    this._buildGirls();
    this._buildFootprints();
    this._buildExterior();
    this._buildExtraWorld();
    this.scene = scene;
    this.applyInitialDoors();
    this.setActiveZone('base');
  }

  _buildIn(zone) {
    if (!this.zoneGroups[zone]) { this.zoneGroups[zone] = new THREE.Group(); this.root.add(this.zoneGroups[zone]); }
    this.buildZone = zone; this.scene = this.zoneGroups[zone];
  }

  _materials() {
    this.mat = {
      wall: new THREE.MeshStandardMaterial({ color: 0x59635b, roughness: 0.96 }),
      wallDark: new THREE.MeshStandardMaterial({ color: 0x434c46, roughness: 0.97 }),
      wainscot: new THREE.MeshStandardMaterial({ color: 0x333c37, roughness: 0.92 }),
      floorHall: new THREE.MeshStandardMaterial({ color: 0x41453f, roughness: 0.93 }),
      floorCorr: new THREE.MeshStandardMaterial({ color: 0x353b37, roughness: 0.95 }),
      floorRoom: new THREE.MeshStandardMaterial({ color: 0x3b3d36, roughness: 0.96 }),
      floorWood: new THREE.MeshStandardMaterial({ color: 0x3e372f, roughness: 0.9 }),
      ceiling: new THREE.MeshStandardMaterial({ color: 0x202725, roughness: 1 }),
      wood: new THREE.MeshStandardMaterial({ color: 0x4a4035, roughness: 0.88 }),
      woodDark: new THREE.MeshStandardMaterial({ color: 0x2d2822, roughness: 0.9 }),
      metal: new THREE.MeshStandardMaterial({ color: 0x59615f, roughness: 0.55, metalness: 0.5 }),
      locker: new THREE.MeshStandardMaterial({ color: 0x4a5954, roughness: 0.68, metalness: 0.28 }),
      lockerDark: new THREE.MeshStandardMaterial({ color: 0x26332f, roughness: 0.8, metalness: 0.2 }),
      paper: new THREE.MeshStandardMaterial({ color: 0xbfc0ad, roughness: 0.95 }),
      glass: new THREE.MeshStandardMaterial({ color: 0x93ada1, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.2, depthWrite: false }),
      brass: new THREE.MeshStandardMaterial({ color: 0xc29a45, roughness: 0.32, metalness: 0.8, emissive: 0x4b360d, emissiveIntensity: 0.55 }),
      water: new THREE.MeshStandardMaterial({ color: 0x121c19, roughness: 0.18, metalness: 0.6, transparent: true, opacity: 0.89 }),
      skin: new THREE.MeshStandardMaterial({ color: 0x9a9c8d, roughness: 0.8 }),
      uniform: new THREE.MeshStandardMaterial({ color: 0x2a3636, roughness: 0.92 }),
      wetSkin: new THREE.MeshStandardMaterial({ color: 0x9eb1a4, roughness: 0.22, metalness: 0.1, emissive: 0x345046, emissiveIntensity: 0.35 }),
      wetHair: new THREE.MeshStandardMaterial({ color: 0x151b18, roughness: 0.32 }),
      dark: new THREE.MeshStandardMaterial({ color: 0x141a17, roughness: 0.95 }),
      blood: new THREE.MeshBasicMaterial({ color: 0x8f1010, transparent: true, opacity: 0.85, depthWrite: false }),
      candle: new THREE.MeshStandardMaterial({ color: 0xd8cfb2, roughness: 0.9 }),
      flame: new THREE.MeshBasicMaterial({ color: 0xffb45a }),
      red: new THREE.MeshStandardMaterial({ color: 0x2f1a18, roughness: 0.9 })
    };
  }

  _buildLights() {
    this.hemi = new THREE.HemisphereLight(0x94a096, 0x111714, 0.42);
    this.root.add(this.hemi);
    this.ambient = new THREE.AmbientLight(0x69756c, 0.34);
    this.root.add(this.ambient);
    // Cool grey-green interior lamps. Intensities are base values restored by setPower.
    const lampDefs = [
      [0, 2.95, -25, 0xbfc9b9, 24, 17], [0, 2.95, -17, 0xbfc9b9, 20, 16], [0, 2.95, -9, 0xb9c4b4, 20, 16], [0, 2.95, -1, 0xb9c4b4, 20, 16],
      [15, 2.95, -24, 0xb1c0b5, 18, 14], [27, 2.95, -24, 0xb1c0b5, 18, 14], [35, 2.95, -24, 0xaebcb1, 15, 12],
      [-15, 2.95, -24, 0xb1c0b5, 18, 14], [-27, 2.95, -24, 0xb1c0b5, 18, 14], [-35, 2.95, -24, 0xaebcb1, 15, 12],
      [15.5, 2.9, -19, 0x9bafa2, 9, 11], [26, 2.9, -19, 0x9bafa2, 9, 12], [-18.5, 2.9, -19, 0x9bafa2, 9, 11], [-28, 2.9, -19, 0xa5b2a4, 14, 12],
      [23, 2.9, -27.5, 0x9aaba0, 6, 9], [35.5, 2.9, -28, 0x8fa195, 5, 8],
      [-14, 2.85, -28.4, 0x7f9a8c, 2.4, 8], [-26, 2.85, -28.4, 0x7f9a8c, 2.4, 8], [-34, 2.85, -28.4, 0x7f9a8c, 2.4, 8]
    ];
    this.lampDefs = lampDefs;
    for (let i = 0; i < lampDefs.length; i++) {
      const d = lampDefs[i];
      const l = new THREE.PointLight(d[3], d[4], d[5], 2);
      l.position.set(d[0], d[1], d[2]);
      this.scene.add(l);
      this.lights.push({ light: l, base: d[4], idx: i });
      // simple fixture
      const fx = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 0.22), this.mat.dark);
      fx.position.set(d[0], 3.12, d[2]);
      this.scene.add(fx);
    }
  }

  _buildFloorsAndCeilings() {
    const addFloor = (x1, x2, z1, z2, m, y = 0) => {
      const w = x2 - x1, d = z2 - z1;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
      this.scene.add(mesh);
    };
    const addCeil = (x1, x2, z1, z2, y = WALL_H) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(x2 - x1, z2 - z1), this.mat.ceiling);
      mesh.rotation.x = Math.PI / 2;
      mesh.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
      this.scene.add(mesh);
    };
    addFloor(-9, 9, -30, 5, this.mat.floorHall);
    addFloor(9, 38, -25.5, -22.5, this.mat.floorCorr);
    addFloor(12, 19, -22.5, -15.5, this.mat.floorWood);
    addFloor(20, 26, -30.5, -25.5, this.mat.floorCorr);
    addFloor(22, 30, -22.5, -15.5, this.mat.floorWood);
    addFloor(32, 38, -30.5, -25.5, this.mat.floorRoom);
    addFloor(-38, -9, -25.5, -22.5, this.mat.floorCorr);
    addFloor(-38, -9, -29.8, -27.0, this.mat.floorCorr, -0.01);
    addFloor(-37.5, -35.5, -27.0, -25.5, this.mat.floorCorr);
    addFloor(-32, -24, -22.5, -15.5, this.mat.floorWood);
    addFloor(-22, -15, -22.5, -15.5, this.mat.floorWood);
    // ceilings (not exterior steps)
    addCeil(-9, 9, -30, 5);
    addCeil(9, 38, -25.5, -22.5);
    addCeil(12, 19, -22.5, -15.5);
    addCeil(20, 26, -30.5, -25.5);
    addCeil(22, 30, -22.5, -15.5);
    addCeil(32, 38, -30.5, -25.5);
    addCeil(-38, -9, -25.5, -22.5);
    addCeil(-38, -9, -29.8, -27.0);
    addCeil(-37.5, -35.5, -27.0, -25.5);
    addCeil(-32, -24, -22.5, -15.5);
    addCeil(-22, -15, -22.5, -15.5);
    // base skirting strips for low-poly definition
    // (kept simple; cheap dressing)
  }

  _buildWalls() {
    // Entrance Hall
    this.addWall(-9, -30, 9, -30);
    this.addWall(-9, 5, -1.1, 5);
    this.addWall(1.1, 5, 9, 5);
    this.addWall(9, -30, 9, -25.5);
    this.addWall(9, -22.5, 9, 5);
    this.addWall(-9, -30, -9, -28.8);
    this.addWall(-9, -27.4, -9, -25.5);
    this.addWall(-9, -22.5, -9, 5);
    // East Corridor
    this.addWall(9, -25.5, 20, -25.5);
    this.addWall(26, -25.5, 34.5, -25.5);
    this.addWall(36.5, -25.5, 38, -25.5);
    this.addWall(9, -22.5, 14.5, -22.5);
    this.addWall(16.5, -22.5, 25, -22.5);
    this.addWall(27, -22.5, 38, -22.5);
    this.addWall(38, -25.5, 38, -22.5);
    // 3A
    this.addWall(12, -22.5, 12, -15.5);
    this.addWall(19, -22.5, 19, -15.5);
    this.addWall(12, -15.5, 19, -15.5);
    // Alcove
    this.addWall(20, -30.5, 20, -25.5);
    this.addWall(26, -30.5, 26, -25.5);
    this.addWall(20, -30.5, 26, -30.5);
    // 3B
    this.addWall(22, -22.5, 22, -15.5);
    this.addWall(30, -22.5, 30, -15.5);
    this.addWall(22, -15.5, 30, -15.5);
    // Cupboard
    this.addWall(32, -30.5, 32, -25.5);
    this.addWall(38, -30.5, 38, -25.5);
    this.addWall(32, -30.5, 38, -30.5);
    // West Corridor
    this.addWall(-38, -22.5, -29, -22.5);
    this.addWall(-27, -22.5, -19.5, -22.5);
    this.addWall(-17.5, -22.5, -9, -22.5);
    this.addWall(-38, -25.5, -37.5, -25.5);
    this.addWall(-35.5, -25.5, -9, -25.5);
    this.addWall(-38, -25.5, -38, -22.5);
    // Staff Room
    this.addWall(-32, -22.5, -32, -15.5);
    this.addWall(-24, -22.5, -24, -15.5);
    this.addWall(-32, -15.5, -24, -15.5);
    // 3C
    this.addWall(-22, -22.5, -22, -15.5);
    this.addWall(-15, -22.5, -15, -15.5);
    this.addWall(-22, -15.5, -15, -15.5);
    // Flooded Corridor
    this.addWall(-38, -29.8, -9, -29.8);
    this.addWall(-38, -29.8, -38, -27.0);
    this.addWall(-38, -27.0, -37.5, -27.0);
    this.addWall(-35.5, -27.0, -9, -27.0);
    // connector sides
    this.addWall(-37.5, -27.0, -37.5, -25.5);
    this.addWall(-35.5, -27.0, -35.5, -25.5);
    // exterior steps railings
    this.addLowWall(-4.5, 5.2, -4.5, 13, 0.85);
    this.addLowWall(4.5, 5.2, 4.5, 13, 0.85);
    this.addLowWall(-4.5, 13, 4.5, 13, 0.85);
    // a low wainscot band on selected walls (visual only)
    const trim = new THREE.Mesh(new THREE.BoxGeometry(18, 0.9, 0.06), this.mat.wainscot);
    trim.position.set(0, 0.45, -29.82); this.scene.add(trim);
  }

  addWall(x1, z1, x2, z2, opts) {
    const o = opts || {};
    const h = o.height || WALL_H;
    const t = o.thickness || WALL_T;
    const dx = x2 - x1, dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.001) return null;
    const alongX = Math.abs(dx) >= Math.abs(dz);
    const w = alongX ? len + t : t;
    const d = alongX ? t : len + t;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), o.mat || this.mat.wall);
    mesh.position.set((x1 + x2) / 2, h / 2, (z1 + z2) / 2);
    this.scene.add(mesh);
    const pad = t / 2;
    this.colliders.push({
      minX: Math.min(x1, x2) - (alongX ? 0 : pad), maxX: Math.max(x1, x2) + (alongX ? 0 : pad),
      minZ: Math.min(z1, z2) - (alongX ? pad : 0), maxZ: Math.max(z1, z2) + (alongX ? pad : 0),
      tag: o.tag || 'wall', zone: this.buildZone
    });
    return mesh;
  }

  addLowWall(x1, z1, x2, z2, h) {
    return this.addWall(x1, z1, x2, z2, { height: h, thickness: 0.16, mat: this.mat.wallDark, tag: 'rail' });
  }

  addCollider(x1, z1, x2, z2, tag) {
    this.colliders.push({ minX: Math.min(x1, x2), maxX: Math.max(x1, x2), minZ: Math.min(z1, z2), maxZ: Math.max(z1, z2), tag: tag || 'prop', zone: this.buildZone });
  }

  _buildDoors() {
    for (const dd of this.map.doors) {
      this._buildIn(dd.zone || 'base');
      const isX = dd.axis === 'x';
      const w = dd.width;
      const baseY = isX ? 0 : -Math.PI / 2;
      const hingeX = isX ? dd.x - w / 2 : dd.x;
      const hingeZ = isX ? dd.z : dd.z - w / 2;
      const g = new THREE.Group();
      g.position.set(hingeX, 0, hingeZ);
      g.rotation.y = baseY;
      this.scene.add(g);
      const slabMat = dd.id === 'front' ? this.mat.woodDark : this.mat.wallDark;
      if (dd.glass) {
        // 3B door with a glass panel
        const frameMat = this.mat.woodDark;
        const stileGeo = new THREE.BoxGeometry(0.16, 2.32, 0.08);
        const sL = new THREE.Mesh(stileGeo, frameMat); sL.position.set(0.09, 1.18, 0); g.add(sL);
        const sR = new THREE.Mesh(stileGeo, frameMat); sR.position.set(w - 0.09, 1.18, 0); g.add(sR);
        const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.5, 0.08), frameMat); top.position.set(w / 2, 2.1, 0); g.add(top);
        const bottom = new THREE.Mesh(new THREE.BoxGeometry(w, 0.9, 0.08), frameMat); bottom.position.set(w / 2, 0.46, 0); g.add(bottom);
        const mid = new THREE.Mesh(new THREE.BoxGeometry(w, 0.09, 0.09), frameMat); mid.position.set(w / 2, 0.96, 0); g.add(mid);
        const glass = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.32, 0.88), this.mat.glass);
        glass.position.set(w / 2, 1.43, -0.005); glass.material.side = THREE.DoubleSide; g.add(glass);
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), this.mat.brass);
        knob.position.set(w - 0.16, 1.05, -0.08); g.add(knob);
      } else {
        const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 2.32, 0.08), slabMat);
        slab.position.set(w / 2, 1.16, 0); g.add(slab);
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), this.mat.brass);
        knob.position.set(w - 0.18, 1.05, -0.08); g.add(knob);
        if (dd.id === 'front') {
          for (let s = 0; s < 3; s++) {
            const panel = new THREE.Mesh(new THREE.BoxGeometry(w - 0.5, 0.46, 0.02), this.mat.wood);
            panel.position.set(w / 2, 0.5 + s * 0.62, -0.052); g.add(panel);
          }
        }
      }
      // door frame posts/lintel (visual)
      const postGeo = isX ? new THREE.BoxGeometry(0.14, 2.5, 0.22) : new THREE.BoxGeometry(0.22, 2.5, 0.14);
      const p1 = new THREE.Mesh(postGeo, this.mat.woodDark);
      const p2 = new THREE.Mesh(postGeo, this.mat.woodDark);
      if (isX) { p1.position.set(dd.x - w / 2, 1.25, dd.z); p2.position.set(dd.x + w / 2, 1.25, dd.z); }
      else { p1.position.set(dd.x, 1.25, dd.z - w / 2); p2.position.set(dd.x, 1.25, dd.z + w / 2); }
      this.scene.add(p1, p2);
      const lintel = new THREE.Mesh(isX ? new THREE.BoxGeometry(w + 0.28, 0.16, 0.24) : new THREE.BoxGeometry(0.24, 0.16, w + 0.28), this.mat.woodDark);
      lintel.position.set(dd.x, 2.5, dd.z); this.scene.add(lintel);
      let swing = -1.68;
      if (dd.id === 'front') swing = 1.55;
      if (dd.id === 'flood_hall') swing = 1.55;
      if (dd.id === 'flood_far') swing = -1.68;
      if (dd.id === 'specimens' || dd.id === 'lab' || dd.id === 'valve' || dd.id === 'kitchen-office' || dd.id === 'chamber-door') swing = 1.68;
      const init = dd.initial;
      this.doors[dd.id] = {
        def: dd, id: dd.id, group: g, baseY, swing, hingeX, hingeZ, w,
        unlocked: init.unlocked, open: init.open, amount: init.open ? 1 : 0, slow: false,
        collider: isX
          ? { minX: dd.x - w / 2, maxX: dd.x + w / 2, minZ: dd.z - 0.11, maxZ: dd.z + 0.11 }
          : { minX: dd.x - 0.11, maxX: dd.x + 0.11, minZ: dd.z - w / 2, maxZ: dd.z + w / 2 }
      };
    }
    // Chain across front doors after S-02
    this.chainGroup = new THREE.Group();
    for (let i = 0; i < 2; i++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.075, 0.07), this.mat.metal);
      bar.position.set(0, 1.15 + i * 0.13, 5.10 + i * 0.035);
      bar.rotation.z = (i === 0 ? 1 : -1) * 0.22;
      this.chainGroup.add(bar);
    }
    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.1), this.mat.woodDark);
    lock.position.set(0, 1.2, 5.14); this.chainGroup.add(lock);
    this.chainGroup.visible = false;
    this.scene.add(this.chainGroup);
    // Gate between Hall and West Corridor
    this.gateGroup = new THREE.Group();
    const gateX = this.map.gate.x;
    for (let i = 0; i < 7; i++) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.35, 6), this.mat.metal);
      bar.position.set(gateX, 1.2, -24 - 1.35 + i * 0.45);
      this.gateGroup.add(bar);
    }
    for (let h = 0; h < 2; h++) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 3.0), this.mat.metal);
      rail.position.set(gateX, 0.45 + h * 1.35, -24); this.gateGroup.add(rail);
    }
    const padlock = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.16), this.mat.brass);
    padlock.position.set(gateX + 0.1, 1.12, -23.7); this.gateGroup.add(padlock);
    this.scene.add(this.gateGroup);
    // register cards beside 3A, 3B, 3C
    const cardDefs = [[15.5, -22.62, 15.9], [26, -22.62, 27.15], [-18.5, -22.62, -17.75]];
    for (const cd of cardDefs) {
      const card = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.4, 0.02), this.mat.paper);
      card.position.set(cd[2], 1.45, cd[1]); this.scene.add(card);
      const nail = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 4), this.mat.brass);
      nail.position.set(cd[2], 1.61, cd[1] - 0.02); this.scene.add(nail);
    }
  }

  applyInitialDoors() {
    for (const d of Object.values(this.doors)) {
      const init = d.def.initial;
      d.unlocked = init.unlocked; d.open = init.open; d.amount = init.open ? 1 : 0; d.slow = false;
      d.group.rotation.y = d.baseY + d.swing * d.amount;
    }
    this.gateOpen = false;
    this.gateGroup.visible = true;
    this.chainGroup.visible = false;
  }

  resetDoors() {
    this.applyInitialDoors();
    this.permanentOff = false;
    this.powerOn = true;
    this.restorePower();
  }

  _buildHall() {
    // Floor plaque marking the group-photo spot.
    const spot = this.map.stations.groupPhotoSpot;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.52, 0.6, 20), this.mat.brass);
    ring.rotation.x = -Math.PI / 2; ring.position.set(spot.x, 0.012, spot.z); this.scene.add(ring);
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.22), this.mat.brass);
    plaque.position.set(spot.x, 0.015, spot.z); this.scene.add(plaque);
    // Tannoy horn directly above the hall centre.
    const t = this.map.stations.tannoy;
    const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.34, 0.32, 10, 1, true), this.mat.metal);
    horn.rotation.x = Math.PI / 2; horn.position.set(t.x, t.y, t.z); this.scene.add(horn);
    const hornBack = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.28, 0.18), this.mat.dark);
    hornBack.position.set(t.x, t.y, t.z - 0.16); this.scene.add(hornBack);
    // Grand staircase at the north wall.
    const stairMat = this.mat.woodDark;
    const steps = 8;
    for (let i = 0; i < steps; i++) {
      const h = (i + 1) * 0.3;
      const st = new THREE.Mesh(new THREE.BoxGeometry(7.0, h, 0.34), stairMat);
      st.position.set(0, h / 2, -28.05 - i * 0.33);
      this.scene.add(st);
    }
    const landing = new THREE.Mesh(new THREE.BoxGeometry(7.6, 2.52, 1.15), stairMat);
    landing.position.set(0, 1.26, -29.38); this.scene.add(landing);
    this.addCollider(-3.8, -30, 3.8, -27.35, 'stairs');
    for (const sx of [-3.75, 3.75]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.95, 4.0), this.mat.wood);
      rail.position.set(sx, 1.55, -28.7); rail.rotation.x = -0.42; this.scene.add(rail);
    }
    // A few pillars and notice boards as hall dressing.
    for (const px of [-6.8, 6.8]) for (const pz of [-28.2, -15, -7]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 3.2, 0.5), this.mat.wallDark);
      p.position.set(px, 1.6, pz); this.scene.add(p);
    }
    for (const pz of [-12, -3]) {
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.3, 2.2), this.mat.woodDark);
      board.position.set(8.82, 1.8, pz); this.scene.add(board);
      const paper = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.85), this.mat.paper);
      paper.rotation.y = -Math.PI / 2; paper.position.set(8.77, 1.85, pz); this.scene.add(paper);
    }
    // floor steps leading down outside facade (visual)
  }

  createDesk(parent, x, z, w = 0.9, d = 0.62, topY = 0.8, lidRefs = null) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.065, d), this.mat.wood);
    top.position.y = topY; g.add(top);
    const legs = [[-w / 2 + 0.06, -d / 2 + 0.06], [w / 2 - 0.06, -d / 2 + 0.06], [-w / 2 + 0.06, d / 2 - 0.06], [w / 2 - 0.06, d / 2 - 0.06]];
    const legGeo = new THREE.BoxGeometry(0.055, topY - 0.03, 0.055);
    for (const l of legs) {
      const leg = new THREE.Mesh(legGeo, this.mat.woodDark);
      leg.position.set(l[0], (topY - 0.03) / 2, l[1]); g.add(leg);
    }
    const frontPanel = new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 0.28, 0.035), this.mat.woodDark);
    frontPanel.position.set(0, topY - 0.23, d / 2 - 0.14); g.add(frontPanel);
    const ink = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.012, 0.12), this.mat.dark);
    ink.position.set(0.1, topY + 0.04, 0); g.add(ink);
    parent.add(g);
    if (lidRefs) lidRefs.push({ group: g, top });
    return g;
  }

  _buildEast() {
    // Classroom 3A: 12 desks, teacher's desk, battery #3.
    this.desks3A = [];
    const cols3A = [13.8, 15.5, 17.2];
    const rows3A = [-21.2, -19.9, -18.6, -17.3];
    for (const r of rows3A) for (const c of cols3A) this.createDesk(this.scene, c, r, 0.95, 0.62, 0.8, this.desks3A);
    this.desks3A.forEach((d, i) => { d.lid = d.top; d.idx = i; d.amount = 0; d.target = 0; });
    // sort far-to-near for the S-10 sequence (toward the corridor door at z=-22.5)
    this.desks3AOrder = this.desks3A.slice().sort((a, b) => a.group.position.z - b.group.position.z);
    this.createDesk(this.scene, 15.5, -16.25, 2.1, 0.9, 0.86, null);
    this._addPaper(this.scene, 13.95, 0.9, -16.25, 0.3, 0.4, 0.25);
    // under-desk hide spots: make the two marked desks a little darker (same geometry)
    // 3B: 13 desks, teacher desk, bell, first-aid box.
    const cols3B = [23.2, 24.9, 26.6, 28.3];
    const rows3B = [-21.5, -20.1, -18.7];
    this.desks3B = [];
    for (const r of rows3B) for (const c of cols3B) this.createDesk(this.scene, c, r, 0.95, 0.62, 0.8, null);
    this.createDesk(this.scene, 23.2, -17.6, 0.95, 0.62, 0.8, null); // thirteenth desk
    this.createDesk(this.scene, 26, -16.0, 2.15, 0.95, 0.88, null);
    this.teacherDesk3B = { x: 26, z: -16.0 };
    // Lesson Bell (brass) on the teacher's desk.
    const bell = new THREE.Group();
    const bBase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.055, 14), this.mat.woodDark); bBase.position.y = 0.03; bell.add(bBase);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), this.mat.brass);
    dome.position.y = 0.22; dome.scale.y = 1.08; bell.add(dome);
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.195, 0.12, 14, 1, true), this.mat.brass);
    skirt.position.y = 0.155; bell.add(skirt);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.14, 8), this.mat.brass); stem.position.y = 0.39; bell.add(stem);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), this.mat.brass); knob.position.y = 0.48; bell.add(knob);
    const tinyLight = new THREE.PointLight(0xffc66e, 1.8, 2.4, 2); tinyLight.position.set(0, 0.45, -0.15); bell.add(tinyLight);
    bell.position.set(26, 0.915, -16.0); bell.userData.isBell = true;
    this.scene.add(bell);
    this.bell = bell;
    this.bellLight = tinyLight;
    // first-aid box 3B on east wall
    this._addBox(this.scene, 29.82, 1.32, -16.2, 0.16, 0.32, 0.42, this.mat.paper);
    this._addBox(this.scene, 29.86, 1.48, -16.2, 0.04, 0.06, 0.14, this.mat.red);
    // 3C blackboard canvas
    this.chalkCanvas = document.createElement('canvas');
    this.chalkCanvas.width = 1024; this.chalkCanvas.height = 320;
    this.chalkTex = new THREE.CanvasTexture(this.chalkCanvas);
    this.chalkTex.colorSpace = THREE.SRGBColorSpace;
    const board = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.65), new THREE.MeshStandardMaterial({ map: this.chalkTex, roughness: 0.95 }));
    board.rotation.y = Math.PI; board.position.set(-18.5, 1.85, -15.64); this.scene.add(board);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(5.45, 1.9, 0.06), this.mat.woodDark);
    frame.position.set(-18.5, 1.85, -15.68); this.scene.add(frame);
    this.board = board;
    this._drawChalkBase();

    // 3C: 12 desks, key hook, vent cover, label.
    for (const r of [-21.2, -19.7, -18.2, -16.7]) for (const c of [-20.4, -18.5, -16.6]) this.createDesk(this.scene, c, r, 0.95, 0.62, 0.8, null);
    const vent = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.55), this.mat.metal);
    vent.rotation.y = Math.PI / 2; vent.position.set(-21.86, 2.1, -18.5); this.scene.add(vent);
    for (let i = 0; i < 4; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, 0.75), this.mat.dark);
      slat.position.set(-21.82, 1.97 + i * 0.09, -18.5); this.scene.add(slat);
    }
    // hooks
    this._addHook(-15.2, 1.62, -19.5, 'east');
    this._addHook(-31.82, 1.62, -19.6, 'west');
    this._addPaper(this.scene, -15.19, 1.42, -19.5, 0.16, 0.2, 0.45);
  }

  _addPaper(parent, x, y, z, w, h, rotY, rotX = 0) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, h), this.mat.paper);
    p.position.set(x, y, z); p.rotation.y = rotY || 0; p.rotation.x = rotX || 0;
    parent.add(p); return p;
  }

  _addBox(parent, x, y, z, w, h, d, mat) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    b.position.set(x, y, z); parent.add(b); return b;
  }

  _addHook(x, y, z, side) {
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.16), this.mat.brass);
    h.position.set(x + (side === 'west' ? 0.07 : -0.07), y, z); this.scene.add(h);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.32, 0.42), this.mat.woodDark);
    plate.position.set(x + (side === 'west' ? 0.02 : -0.02), y - 0.05, z); this.scene.add(plate);
  }

  _buildWest() {
    // Staff Room — telephone desk, side tables, first-aid box, drawer cabinet.
    this.createDesk(this.scene, -28, -17.35, 2.25, 0.9, 0.86, null);
    this.createDesk(this.scene, -30.25, -17.45, 1.25, 0.78, 0.86, null);
    this.createDesk(this.scene, -25.55, -17.85, 1.55, 0.85, 0.86, null);
    // rotary telephone
    const tel = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.13, 0.28), this.mat.dark); body.position.y = 0.07; tel.add(body);
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 12), this.mat.brass); dial.rotation.x = Math.PI / 2; dial.position.set(0, 0.16, 0.03); tel.add(dial);
    const handset = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.075, 0.09), this.mat.dark); handset.position.y = 0.19; tel.add(handset);
    for (const sx of [-0.2, 0.2]) { const cup = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.13), this.mat.dark); cup.position.set(sx, 0.16, 0); tel.add(cup); }
    const cord = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.018, 5, 12, Math.PI * 1.4), this.mat.dark); cord.rotation.x = Math.PI / 2; cord.position.set(0.28, 0.04, 0.12); tel.add(cord);
    tel.position.set(-28, 0.9, -17.35); this.scene.add(tel);
    // first-aid box on east wall
    this._addBox(this.scene, -24.18, 1.32, -19.4, 0.16, 0.32, 0.42, this.mat.paper);
    this._addBox(this.scene, -24.14, 1.48, -19.4, 0.04, 0.06, 0.14, this.mat.red);
    // filing cabinet / desk-plan drawer
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.34, 0.52), this.mat.metal);
    cab.position.set(-25.7, 0.67, -21.95); this.scene.add(cab);
    for (let i = 0; i < 3; i++) {
      const draw = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.32, 0.04), this.mat.locker);
      draw.position.set(-25.7, 0.3 + i * 0.4, -21.67); this.scene.add(draw);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.035, 0.04), this.mat.brass);
      handle.position.set(-25.7, 0.33 + i * 0.4, -21.63); this.scene.add(handle);
    }
    this.addCollider(-26.2, -22.5, -25.2, -21.65, 'cabinet');
    // 3C blackboard? already built. 3C extra: nothing.
  }

  _buildFlooded() {
    // water surface
    const water = new THREE.Mesh(new THREE.PlaneGeometry(29, 2.8), this.mat.water);
    water.rotation.x = -Math.PI / 2; water.position.set(-23.5, 0.07, -28.4); this.scene.add(water);
    this.water = water;
    // collapsed beam at x=-24
    const bGroup = new THREE.Group();
    // The fallen beam is wedged across the corridor above a low crawl gap (crouch to pass under).
    const beam1 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.62, 2.9), this.mat.woodDark);
    beam1.position.set(-24, 1.48, -28.4); beam1.rotation.z = 0.06; bGroup.add(beam1);
    const beam2 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 3.2), this.mat.wood);
    beam2.position.set(-24.1, 2.12, -28.4); beam2.rotation.z = -0.28; beam2.rotation.y = 0.08; bGroup.add(beam2);
    const chunk = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.7), this.mat.wallDark);
    chunk.position.set(-23.6, 0.35, -27.55); chunk.rotation.y = 0.4; bGroup.add(chunk);
    this.scene.add(bGroup);
    // fuse box on west wall
    const fuseOuter = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.78, 0.56), this.mat.metal);
    fuseOuter.position.set(-37.82, 1.42, -28.45); this.scene.add(fuseOuter);
    const fuseInset = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.62, 0.4), this.mat.dark);
    fuseInset.position.set(-37.71, 1.42, -28.45); this.scene.add(fuseInset);
    this.fuseDoorMesh = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.66, 0.46), this.mat.locker);
    this.fuseDoorMesh.position.set(-37.64, 1.42, -28.45); this.scene.add(this.fuseDoorMesh);
    const fh = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.18), this.mat.brass);
    fh.position.set(-37.59, 1.42, -28.25); this.scene.add(fh);
    // wall cabinet beside fuse box (key cabinet)
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.6, 0.6), this.mat.woodDark);
    cab.position.set(-37.82, 1.5, -29.25); this.scene.add(cab);
    const cabDoor = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.52, 0.5), this.mat.wood);
    cabDoor.position.set(-37.68, 1.5, -29.25); this.scene.add(cabDoor);
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.14), this.mat.brass);
    ch.position.set(-37.63, 1.5, -29.05); this.scene.add(ch);
    this.keyCabinetDoor = cabDoor;
    // fuse + fingers from inside
    this.fuseMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.22, 8), this.mat.brass);
    this.fuseMesh.rotation.z = Math.PI / 2; this.fuseMesh.position.set(-37.64, 1.42, -28.45); this.scene.add(this.fuseMesh);
    const fingers = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.32, 6), this.mat.wetSkin);
      f.rotation.z = Math.PI / 2; f.position.set(-37.55, 1.37 + i * 0.035, -28.52 + (i % 2) * 0.06); fingers.add(f);
    }
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.18), this.mat.wetSkin);
    palm.position.set(-37.78, 1.42, -28.45); fingers.add(palm);
    fingers.visible = false; this.scene.add(fingers); this.fuseFingers = fingers;

    // night-vision footprints on the ceiling
    this.footprintGroup = new THREE.Group();
    const fpMat = new THREE.MeshBasicMaterial({ color: 0x74ff9a, transparent: true, opacity: 0.86, depthWrite: false, side: THREE.DoubleSide });
    this.footprintMat = fpMat;
    for (let i = 0; i < 11; i++) {
      const shape = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.34), fpMat);
      shape.rotation.x = Math.PI / 2;
      shape.rotation.z = (i % 2 === 0 ? 0.16 : -0.16);
      shape.position.set(-37.0 + i * 0.78, 3.175, -28.38 + (i % 2 === 0 ? 0.17 : -0.17));
      shape.layers.set(2);
      this.footprintGroup.add(shape);
    }
    this.footprintGroup.visible = false;
    this.scene.add(this.footprintGroup);
  }

  _buildLockers() {
    const xs = [20.7, 21.95, 23.2, 24.45];
    this.lockers = [];
    for (let i = 0; i < xs.length; i++) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.2, 0.46), i === 3 ? this.mat.lockerDark : this.mat.locker);
      body.position.set(xs[i], 1.1, -30.05); this.scene.add(body);
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.04, 0.035), this.mat.lockerDark);
      door.position.set(xs[i], 1.1, -29.805); this.scene.add(door);
      for (let v = 0; v < 4; v++) {
        const slit = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.035, 0.02), this.mat.dark);
        slit.position.set(xs[i], 1.72 + v * 0.075, -29.78); this.scene.add(slit);
      }
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.2, 0.05), this.mat.brass);
      handle.position.set(xs[i] + 0.3, 1.2, -29.76); this.scene.add(handle);
      this.lockers.push({ x: xs[i], door, body, index: i });
    }
    // locker alcove bench / debris
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 0.5), this.mat.wood);
    bench.position.set(22.2, 0.45, -28.7); this.scene.add(bench);
    for (const bx of [20.8, 23.6]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.45, 0.4), this.mat.woodDark); leg.position.set(bx, 0.22, -28.7); this.scene.add(leg); }
    // cupboard shelves + crate (no door collider on shelves)
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.08, 0.75), this.mat.wood);
    shelf.position.set(35.5, 0.86, -29.85); this.scene.add(shelf);
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.42, 0.5), this.mat.woodDark);
    crate.position.set(35.5, 0.62, -29.65); this.scene.add(crate);
    const shelf2 = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.06, 0.55), this.mat.wood);
    shelf2.position.set(35.2, 1.5, -29.95); this.scene.add(shelf2);
    this.lockerShut = this.lockers[3];
  }

  _buildGirls() {
    // S-05: full girl figure on the stairs landing.
    this.girlStairs = this._makeGirlFigure({ scale: 1.0 });
    this.girlStairs.position.set(0, 2.52, -29.55);
    this.girlStairs.visible = false;
    this.scene.add(this.girlStairs);
    // S-06: face at 3B door glass
    const face = new THREE.Group();
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 1), this.mat.wetSkin);
    head.scale.set(0.86, 1.08, 0.86); face.add(head);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), this.mat.wetHair);
    hair.position.set(0, 0.035, 0.015); hair.scale.set(0.95, 1.02, 0.95); face.add(hair);
    const hairL = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.025, 0.42, 6), this.mat.wetHair);
    hairL.position.set(-0.13, -0.2, 0.04); hairL.rotation.z = 0.1; face.add(hairL);
    const hairR = hairL.clone(); hairR.position.x = 0.13; hairR.rotation.z = -0.1; face.add(hairR);
    for (const ex of [-0.06, 0.06]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), this.mat.dark);
      eye.position.set(ex, 0.015, 0.148); face.add(eye);
    }
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.013, 0.02), this.mat.dark);
    mouth.position.set(0, -0.075, 0.151); face.add(mouth);
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 4), this.mat.wetSkin);
    drop.position.set(0.035, -0.135, 0.14); face.add(drop);
    face.position.set(26, 1.5, -22.66); face.rotation.y = Math.PI;
    face.visible = false; this.scene.add(face); this.faceS06 = face;

    // S-14: girl under the next desk in 3B
    const seated = this._makeSeatedGirl();
    seated.position.set(26.6, 0, -18.7);
    seated.rotation.y = Math.PI; // faces the doorway / player
    seated.visible = false; this.scene.add(seated); this.girlUnderDesk = seated;

    // S-07: hand from the water
    const hand = new THREE.Group();
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.62, 7), this.mat.wetSkin);
    forearm.position.set(0, 0.3, 0); hand.add(forearm);
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.08), this.mat.wetSkin);
    palm.position.set(0, 0.63, 0.02); hand.add(palm);
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.023, 0.26, 6), this.mat.wetSkin);
      f.position.set(-0.075 + i * 0.05, 0.8, 0.03); f.rotation.z = (i - 1.5) * 0.08; f.rotation.x = -0.34; hand.add(f);
    }
    hand.position.set(-29.5, -0.5, -28.2); hand.visible = false; hand.rotation.z = 0.25;
    this.scene.add(hand); this.handS07 = hand;
  }

  _makeGirlFigure(opts) {
    const g = new THREE.Group();
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.32, 0.7, 8), this.mat.uniform);
    skirt.position.y = 0.72; g.add(skirt);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.55, 0.25), this.mat.uniform);
    torso.position.y = 1.3; g.add(torso);
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.27), this.mat.wall);
    collar.position.y = 1.55; g.add(collar);
    for (const sx of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.68, 6), this.mat.uniform);
      arm.position.set(sx * 0.27, 1.25, 0); arm.rotation.z = sx * 0.14; g.add(arm);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), this.mat.wetSkin);
      hand.position.set(sx * 0.33, 0.9, 0); g.add(hand);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.55, 6), this.mat.wall);
      leg.position.set(sx * 0.12, 0.3, 0); g.add(leg);
    }
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 1), this.mat.wetSkin);
    head.position.y = 1.76; head.scale.set(0.88, 1.05, 0.9); g.add(head);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.195, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.62), this.mat.wetHair);
    hair.position.set(0, 1.79, 0.015); g.add(hair);
    for (const sx of [-0.06, 0.06]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.021, 6, 5), this.mat.dark);
      eye.position.set(sx, 1.77, 0.15); g.add(eye);
    }
    const hairL = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.02, 0.44, 6), this.mat.wetHair);
    hairL.position.set(-0.14, 1.55, 0.07); g.add(hairL);
    const hairR = hairL.clone(); hairR.position.x = 0.14; g.add(hairR);
    if (opts && opts.scale) g.scale.setScalar(opts.scale);
    return g;
  }

  _makeSeatedGirl() {
    const g = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.25), this.mat.uniform);
    torso.position.y = 0.3; torso.rotation.x = 0.22; g.add(torso);
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.165, 1), this.mat.wetSkin);
    head.position.set(0, 0.67, 0.05); head.scale.set(0.88, 1.06, 0.9); g.add(head);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.19, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.64), this.mat.wetHair);
    hair.position.set(0, 0.7, 0.04); g.add(hair);
    const hairL = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.02, 0.48, 6), this.mat.wetHair);
    hairL.position.set(-0.14, 0.5, 0.08); g.add(hairL);
    const hairR = hairL.clone(); hairR.position.x = 0.14; g.add(hairR);
    for (const sx of [-0.058, 0.058]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.023, 6, 5), this.mat.dark);
      eye.position.set(sx, 0.69, 0.2); g.add(eye);
    }
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.012, 0.02), this.mat.dark);
    mouth.position.set(0, 0.585, 0.205); g.add(mouth);
    const hands = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.055, 0.5), this.mat.wetSkin);
    hands.position.set(0, 0.02, 0.25); g.add(hands);
    return g;
  }

  _buildFootprints() {
    // (built in _buildFlooded)
  }

  _buildExterior() {
    // Steps platform and sign; early-evening look comes from the hall lights through open doors.
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), new THREE.MeshStandardMaterial({ color: 0x1e2822, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.02, 9); this.scene.add(ground);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.18, 8.2), new THREE.MeshStandardMaterial({ color: 0x4a5049, roughness: 0.95 }));
    slab.position.set(0, -0.1, 9.0); this.scene.add(slab);
    for (let i = 0; i < 3; i++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(9.4 + i * 0.5, 0.14, 0.55), new THREE.MeshStandardMaterial({ color: 0x404840, roughness: 0.96 }));
      step.position.set(0, -0.06 - i * 0.07, 12.9 + i * 0.42); this.scene.add(step);
    }
    // facade pillars and sign over the front door
    for (const sx of [-2.2, 2.2]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 4.4, 8), this.mat.wallDark);
      col.position.set(sx, 2.2, 5.45); this.scene.add(col);
    }
    const sign = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.7, 0.16), this.mat.woodDark);
    sign.position.set(0, 4.2, 5.42); this.scene.add(sign);
    // exterior facade upper wall (visual)
    const facade = new THREE.Mesh(new THREE.BoxGeometry(18, 2.2, 0.35), this.mat.wallDark);
    facade.position.set(0, 4.3, 5.12); this.scene.add(facade);
    // podcast mic + recorder crate near the photo spot
    const rs = this.map.stations.recordSpot;
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.42, 0.5), this.mat.woodDark);
    crate.position.set(rs.x - 0.7, 0.21, rs.z + 0.25); this.scene.add(crate);
    const mic = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.26, 8), this.mat.metal);
    mic.position.set(rs.x - 0.7, 0.86, rs.z + 0.25); this.scene.add(mic);
    const micTop = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), this.mat.dark);
    micTop.position.set(rs.x - 0.7, 1.03, rs.z + 0.25); this.scene.add(micTop);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.55, 6), this.mat.metal);
    stand.position.set(rs.x - 0.7, 0.6, rs.z + 0.25); this.scene.add(stand);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5), new THREE.MeshBasicMaterial({ color: 0xb3261e }));
    led.position.set(rs.x - 0.44, 0.3, rs.z + 0.02); this.scene.add(led);
    this.recLed = led;
    // black iron fence/railing along street at z=13 is the low wall; add spikes
    for (let x = -4.4; x <= 4.41; x += 0.55) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.24, 5), this.mat.metal);
      spike.position.set(x, 0.98, 13); this.scene.add(spike);
    }
  }

  // ---------- extra wings (library, dormitory, dining, science, cellar, tower) ----------
  _buildExtraWorld() {
    if (!this.map.extraRooms) return;
    const M = this.mat;
    const extraMats = {
      white: new THREE.MeshStandardMaterial({ color: 0xa6a99c, roughness: 0.96 }),
      blue: new THREE.MeshStandardMaterial({ color: 0x4f5d59, roughness: 0.95 }),
      cloth: new THREE.MeshStandardMaterial({ color: 0xb0b2a4, roughness: 0.98 }),
      dead: new THREE.MeshStandardMaterial({ color: 0x8e978b, roughness: 0.8 }),
      brass2: this.mat.brass,
      jar: new THREE.MeshStandardMaterial({ color: 0x9fb3a7, roughness: 0.12, metalness: 0.05, transparent: true, opacity: 0.34, depthWrite: false }),
      glass2: new THREE.MeshStandardMaterial({ color: 0x99a89d, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.4, depthWrite: false }),
      coal: new THREE.MeshStandardMaterial({ color: 0x141715, roughness: 0.95 }),
      window: new THREE.MeshBasicMaterial({ color: 0x5f6f67 })
    };
    this.xm = extraMats;
    const addFloor = (x1, x2, z1, z2, matId) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(x2 - x1, z2 - z1), matId === 'wood' ? M.floorWood : (matId === 'room' ? M.floorRoom : M.floorCorr));
      mesh.rotation.x = -Math.PI / 2; mesh.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2); this.scene.add(mesh);
      const ceil = new THREE.Mesh(new THREE.PlaneGeometry(x2 - x1, z2 - z1), M.ceiling);
      ceil.rotation.x = Math.PI / 2; ceil.position.set((x1 + x2) / 2, WALL_H, (z1 + z2) / 2); this.scene.add(ceil);
    };
    const segs = (a, b, gaps) => {
      if (!gaps || !gaps.length) return [[a, b]];
      const sorted = gaps.slice().sort((p, q) => p[0] - q[0]);
      const out = []; let cur = a;
      for (const g of sorted) { if (g[0] > cur + 0.01) out.push([cur, g[0]]); cur = Math.max(cur, g[1]); }
      if (cur < b - 0.01) out.push([cur, b]);
      return out;
    };
    for (const r of this.map.extraRooms) {
      this._buildIn(r.zone);
      const floorKind = ['library-main', 'dining-hall', 'dorm-main', 'bell-chamber', 'library-office', 'matron-flat', 'flour-store'].includes(r.id) ? 'wood' : (['landing2', 'landing3', 'science-hall', 'tower-base', 'tower-stairs', 'cellar-stairs', 'coal-cellar'].includes(r.id) ? 'corr' : 'room');
      addFloor(r.x1, r.x2, r.z1, r.z2, floorKind);
      const g = r.gaps || {};
      for (const s of segs(r.x1, r.x2, g.n)) this.addWall(s[0], r.z1, s[1], r.z1);
      for (const s of segs(r.x1, r.x2, g.s)) this.addWall(s[0], r.z2, s[1], r.z2);
      for (const s of segs(r.z1, r.z2, g.w)) this.addWall(r.x1, s[0], r.x1, s[1]);
      for (const s of segs(r.z1, r.z2, g.e)) this.addWall(r.x2, s[0], r.x2, s[1]);
      const ld = r.light || [0xb2c0b3, 14, 14];
      const l = new THREE.PointLight(ld[0], 0, ld[2], 2);
      l.position.set((r.x1 + r.x2) / 2, 2.92, (r.z1 + r.z2) / 2);
      this.scene.add(l);
      if (!this.zoneLights[r.zone]) this.zoneLights[r.zone] = [];
      this.zoneLights[r.zone].push({ light: l, base: ld[1] });
    }
    this._buildIn('ch2'); this._buildCh2Props();
    this._buildIn('ch3'); this._buildCh3Props();
    this._buildIn('ch4'); this._buildCh4Props();
    this._buildIn('ch5'); this._buildCh5Props();
    this._buildIn('finale'); this._buildFinaleProps();
  }

  _box(parent, w, h, d, mat, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); parent.add(m); return m;
  }
  _cyl(parent, rt, rb, h, seg, mat, x, y, z) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z); parent.add(m); return m;
  }
  _label(text, w, h, color, bg) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128;
    const g = c.getContext('2d'); g.fillStyle = bg || '#c9c8b4'; g.fillRect(0, 0, 512, 128); g.fillStyle = color || '#25251f'; g.font = 'bold 44px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 66);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }));
  }

  _buildCh2Props() {
    const M = this.mat;
    // landing 2 window + bench (battery 7 alcove)
    this._box(this.scene, 3.6, 0.12, 0.55, M.wood, 76, 0.55, 1.25);
    for (const x of [74.4, 77.6]) this._box(this.scene, 0.1, 0.55, 0.45, M.woodDark, x, 0.28, 1.25);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.5), this.xm.window); win.position.set(76, 1.9, 1.99); win.rotation.y = Math.PI; this.scene.add(win);
    // Library stacks / shelves
    const shelfDefs = [
      [61.2,-12,0.5,8,2.7],[61.2,-26,0.5,10,2.7],[66,-35.6,6,0.5,2.6],[80,-35.6,8,0.5,2.6],[94.5,-14,0.5,7,2.6],
      [66,-22,0.9,2.6,1.35],[72,-34,1.2,1.2,1.05],[86,-10,1.2,1.2,0.95],[82,-30,3.2,0.8,0.95]
    ];
    for (const s of shelfDefs) this._box(this.scene, s[2], s[4], s[3], M.woodDark, s[0], s[4] / 2, s[1]);
    this.libShelves = [];
    for (let r = 0; r < 3; r++) { const sh = this._box(this.scene, 1.9, 0.28, 0.38, M.wood, 62.2, 0.55 + r * 0.62, -20); this.libShelves.push(sh); }
    // lectern with open book (M-01)
    const lect = new THREE.Group();
    this._box(lect, 0.9, 0.95, 0.6, M.woodDark, 0, 0.48, 0);
    const stand = this._box(lect, 1.1, 0.08, 0.65, M.wood, 0, 0.98, 0); stand.rotation.x = -0.28;
    this.lecternBook = new THREE.Group();
    this._box(this.lecternBook, 0.46, 0.035, 0.6, M.paper, -0.23, 0, 0);
    this._box(this.lecternBook, 0.46, 0.035, 0.6, M.paper, 0.23, 0, 0);
    this.lecternBook.position.set(0, 1.05, 0.02); this.lecternBook.rotation.x = -0.28; lect.add(this.lecternBook);
    lect.position.set(74, 0, -16); this.scene.add(lect);
    this.lectern = lect;
    // catalogue stand + drawers
    this.catalogue = new THREE.Group();
    this._box(this.catalogue, 2.2, 1.0, 0.65, M.woodDark, 0, 0.5, 0);
    this._box(this.catalogue, 2.3, 0.08, 0.75, M.wood, 0, 1.04, 0);
    for (let i = 0; i < 6; i++) this._box(this.catalogue, 0.26, 0.2, 0.05, M.wood, -0.85 + i * 0.34, 0.62, 0.36);
    this.catalogue.position.set(78, 0, -10); this.scene.add(this.catalogue);
    // three puzzle books on authored shelves
    const bookMat = new THREE.MeshStandardMaterial({ color: 0x6a6250, roughness: 0.9 });
    this.libBookMeshes = {};
    for (const [id, x, y, z] of [['book-780', 66, 1.46, -22], ['book-370', 72, 1.16, -34], ['book-900', 86, 1.06, -10]]) {
      const b = this._box(this.scene, 0.26, 0.38, 0.09, bookMat, x, y, z); b.rotation.y = 0.2; this.libBookMeshes[id] = b;
    }
    // breathing book dressing on Reference shelves
    this.breathingBook = this._box(this.scene, 0.16, 0.34, 0.08, bookMat, 68.4, 1.25, -35.25);
    // more books that open at M-10
    this.libBooks = [];
    for (let i = 0; i < 24; i++) {
      const bx = 64.4 + (i % 3) * 0.55, bz = -35.35, by = 0.55 + Math.floor(i / 3) * 0.5;
      const bb = this._box(this.scene, 0.36, 0.05, 0.28, M.paper, bx, by, bz);
      bb.rotation.x = 0; bb.userData.baseY = by; this.libBooks.push(bb);
    }
    // returns cage
    const cage = new THREE.Group();
    const cx1 = 88.8, cx2 = 93.0, cz1 = -34.0, cz2 = -29.2;
    for (const [px, pz] of [[cx1, cz1], [cx1, cz2], [cx2, cz1], [cx2, cz2]]) this._box(cage, 0.11, 2.6, 0.11, M.metal, px, 1.3, pz);
    for (let i = 0; i < 9; i++) { const bx = cx1 + 0.3 + i * 0.5; this._box(cage, 0.045, 2.3, 0.045, M.metal, bx, 1.25, cz2); }
    for (let i = 0; i < 8; i++) { const bz = cz1 + 0.4 + i * 0.55; this._box(cage, 0.045, 2.3, 0.045, M.metal, cx1, 1.25, bz); this._box(cage, 0.045, 2.3, 0.045, M.metal, cx2, 1.25, bz); }
    this._box(cage, cx2 - cx1, 0.1, cz2 - cz1, M.metal, (cx1 + cx2) / 2, 2.58, (cz1 + cz2) / 2);
    // cage front chain
    this.cageChain = new THREE.Group();
    for (let i = 0; i < 5; i++) { const ch = this._box(this.cageChain, 0.55, 0.08, 0.07, M.metal, (cx1 + cx2) / 2, 1.25 + i * 0.04, cz2 + 0.09); ch.rotation.z = (i % 2 ? 1 : -1) * 0.22; }
    cage.add(this.cageChain); this.scene.add(cage); this.cage = cage;
    // shelves inside cage
    for (let r = 0; r < 3; r++) this._box(this.scene, 3.5, 0.08, 0.5, M.wood, 90.9, 0.45 + r * 0.62, -33.4);
    // trolley
    this.trolley = new THREE.Group();
    this._box(this.trolley, 1.3, 0.08, 0.7, M.wood, 0, 0.55, 0);
    this._box(this.trolley, 1.3, 0.08, 0.7, M.wood, 0, 1.0, 0);
    for (const [wx, wz] of [[-0.55, -0.28], [0.55, -0.28], [-0.55, 0.28], [0.55, 0.28]]) { const w = this._cyl(this.trolley, 0.11, 0.11, 0.06, 8, M.dark, wx, 0.12, wz); w.rotation.x = Math.PI / 2; }
    for (const sx of [-0.62, 0.62]) this._box(this.trolley, 0.05, 1.05, 0.05, M.metal, sx, 0.6, 0);
    this.trolley.position.set(84, 0, -26); this.scene.add(this.trolley);
    // library tables, curtains, hide spots
    this._box(this.scene, 2.6, 0.1, 1.2, M.wood, 66, 0.78, -30);
    for (const x of [64.9, 67.1]) for (const z of [-30.45, -29.55]) this._box(this.scene, 0.08, 0.76, 0.08, M.woodDark, x, 0.38, z);
    for (let i = 0; i < 5; i++) this._box(this.scene, 0.35, 2.3, 0.05, M.cloth, 92.4 + i * 0.28, 1.35, -9.0);
    // office: desk, phone, chair, first-aid, shelves
    this._box(this.scene, 2.4, 0.86, 0.9, M.woodDark, 102, 0.43, -22);
    this._box(this.scene, 2.5, 0.07, 1.0, M.wood, 102, 0.9, -22);
    this._box(this.scene, 0.6, 0.06, 0.6, M.wood, 100.5, 0.55, -20.2); // chair seat
    this._box(this.scene, 0.6, 0.8, 0.06, M.wood, 100.5, 0.95, -19.9);
    this._buildPhoneProp(99.5, 0.93, -22.0);
    this._box(this.scene, 0.18, 0.3, 0.4, M.paper, 105.62, 1.32, -17.2);
    this._box(this.scene, 0.3, 2.2, 2.6, M.woodDark, 105.6, 1.1, -18.8);
    // ceiling vent duct and grilles
    this.ventPositions = [{ x: 68, z: -8.3 }, { x: 84, z: -8.3 }, { x: 100, z: -8.3 }];
    const ductMat = new THREE.MeshStandardMaterial({ color: 0x4c5652, roughness: 0.6, metalness: 0.4, side: THREE.DoubleSide });
    const duct = new THREE.Mesh(new THREE.BoxGeometry(39, 0.42, 0.76), ductMat); duct.position.set(81.5, 3.36, -8.3); this.scene.add(duct);
    const duct2 = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.42, 13), ductMat); duct2.position.set(100.6, 3.36, -14.5); this.scene.add(duct2);
    for (const vp of this.ventPositions) {
      for (let i = 0; i < 5; i++) this._box(this.scene, 0.36, 0.03, 0.04, M.dark, vp.x - 0.18 + i * 0.09, 3.15, vp.z);
    }
  }

  _buildPhoneProp(x, y, z) {
    const M = this.mat; const tel = new THREE.Group();
    this._box(tel, 0.36, 0.13, 0.28, M.dark, 0, 0.07, 0);
    const dial = this._cyl(tel, 0.075, 0.075, 0.03, 12, M.brass, 0, 0.16, 0.03); dial.rotation.x = Math.PI / 2;
    this._box(tel, 0.46, 0.075, 0.09, M.dark, 0, 0.19, 0);
    tel.position.set(x, y, z); this.scene.add(tel); return tel;
  }

  _buildCh3Props() {
    const M = this.mat;
    // landing 3: chart board, clock, linen cupboard, window
    this._box(this.scene, 1.1, 0.7, 0.08, M.paper, 142, 1.7, 1.9);
    this._box(this.scene, 0.34, 0.34, 0.12, M.woodDark, 144, 2.15, 1.88);
    this._box(this.scene, 1.0, 2.2, 0.7, M.woodDark, 147.4, 1.1, 1.5);
    this._box(this.scene, 0.9, 2.0, 0.05, M.wood, 147.4, 1.1, 1.12);
    // Dormitory: 26 beds
    this.beds = [];
    const madeMats = [M.paper, this.xm.blue];
    for (let i = 1; i <= 26; i++) {
      const east = i >= 14;
      const idx = east ? i - 14 : i - 1;
      const x = east ? 159.5 : 130.5;
      const z = -8 - idx * 1.95;
      const g = new THREE.Group();
      this._box(g, 1.2, 0.3, 1.95, M.woodDark, 0, 0.2, 0);
      const made = i === 14 || i <= 13;
      this._box(g, 1.12, 0.18, 1.85, made ? M.paper : this.xm.blue, 0, 0.44, 0);
      this._box(g, 0.8, 0.12, 0.36, M.paper, 0, 0.57, -0.7);
      this._box(g, 1.18, 0.85, 0.08, M.woodDark, 0, 0.65, -0.98);
      g.position.set(x, 0, z); this.scene.add(g);
      // seated girls for D-02 / wake beds (hidden until used)
      const girl = this._makeSeatedGirl(); girl.visible = false; girl.position.set(x, 0.15, z + 0.25); girl.rotation.y = east ? Math.PI : 0; this.scene.add(girl);
      this.beds.push({ i, x, z, group: g, girl, made });
    }
    // Layla name card on bed 14 (nearest door, east column)
    this._box(this.scene, 0.24, 0.16, 0.02, M.paper, 159.5, 0.82, -7.2);
    const cardL = this._label('Layla', 0.42, 0.16, '#25251f', '#c9c8b4'); cardL.position.set(159.5, 0.86, -7.32); this.scene.add(cardL);
    // window frames on north wall
    for (const wx of [136, 153]) { const win = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.1), this.xm.window); win.position.set(wx, 1.8, -34.98); this.scene.add(win); this._box(this.scene, 4.3, 0.08, 0.1, M.woodDark, wx, 0.75, -34.9); this._box(this.scene, 4.3, 0.08, 0.1, M.woodDark, wx, 2.85, -34.9); }
    // dorm clock
    this._box(this.scene, 0.4, 0.4, 0.12, M.woodDark, 158, 2.3, -5.24);
    // Wake Bell prop above dormitory door (inside dorm)
    const wb = new THREE.Group();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), M.brass); dome.position.y = 0.2; wb.add(dome);
    this._cyl(wb, 0.19, 0.24, 0.14, 12, M.brass, 0, 0.14, 0);
    this._cyl(wb, 0.03, 0.03, 0.14, 8, M.brass, 0, 0.4, 0);
    wb.position.set(144, 2.72, -6.1); this.scene.add(wb); this.wakeBellMesh = wb;
    // ladder prop in Matron's Flat
    this.ladderProp = new THREE.Group();
    for (const sx of [-0.28, 0.28]) this._box(this.ladderProp, 0.07, 2.1, 0.07, M.wood, sx, 1.05, 0);
    for (let i = 0; i < 6; i++) this._box(this.ladderProp, 0.6, 0.06, 0.06, M.wood, 0, 0.25 + i * 0.32, 0);
    this.ladderProp.position.set(169, 0, -33.2); this.ladderProp.rotation.z = 0.16; this.scene.add(this.ladderProp);
    // Bathroom: counter, taps, mirror, cubicle
    this._box(this.scene, 3.6, 0.86, 0.7, M.woodDark, 115, 0.43, -33.5);
    this._box(this.scene, 3.7, 0.08, 0.8, M.paper, 115, 0.9, -33.5);
    this.tapMeshes = [];
    for (const tx of [114, 116]) { const tap = this._box(this.scene, 0.07, 0.24, 0.16, M.metal, tx, 1.05, -33.7); this.tapMeshes.push(tap); }
    const mirror = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.3), new THREE.MeshStandardMaterial({ color: 0x5b6b64, roughness: 0.08, metalness: 0.7 }));
    mirror.rotation.y = Math.PI / 2; mirror.position.set(108.12, 1.72, -28.8); this.scene.add(mirror); this.bathMirror = mirror;
    // cubicle walls/door
    this._box(this.scene, 0.08, 2.1, 2.2, M.wallDark, 118.2, 1.05, -32.5);
    this._box(this.scene, 2.0, 2.1, 0.08, M.wallDark, 119.2, 1.05, -33.6);
    this._box(this.scene, 2.0, 2.1, 0.08, M.wallDark, 119.2, 1.05, -31.4);
    this.cubicleDoor = this._box(this.scene, 0.07, 2.05, 1.5, M.locker, 119.6, 1.04, -32.5);
    this._box(this.scene, 0.05, 0.08, 0.16, M.brass, 119.54, 1.1, -32.2);
    // Matron's Flat: rocking chair, desk, sofa, shelves, phone
    this.rockingChair = new THREE.Group();
    this._box(this.rockingChair, 0.85, 0.14, 0.85, M.wood, 0, 0.5, 0);
    this._box(this.rockingChair, 0.85, 1.05, 0.12, M.wood, 0, 1.05, -0.4);
    for (const sx of [-0.36, 0.36]) this._box(this.rockingChair, 0.08, 0.55, 0.08, M.wood, sx, 0.25, 0.3);
    for (const sx of [-0.45, 0.45]) { const rock = this._box(this.rockingChair, 0.08, 0.08, 1.25, M.woodDark, sx, 0.08, 0); rock.rotation.x = 0.12; }
    this.rockingChair.position.set(170, 0, -29); this.scene.add(this.rockingChair);
    this._box(this.scene, 2.6, 0.86, 0.9, M.woodDark, 173, 0.43, -34.5);
    this._box(this.scene, 2.7, 0.07, 1.0, M.wood, 173, 0.9, -34.5);
    this._box(this.scene, 1.8, 0.65, 0.85, M.cloth, 172, 0.35, -26.5);
    this._buildPhoneProp(167, 0.93, -33.5);
    this._box(this.scene, 0.18, 0.3, 0.4, M.paper, 168.2, 1.32, -24.15);
  }

  _buildCh4Props() {
    const M = this.mat;
    // dining table
    this._box(this.scene, 26, 0.14, 4.6, M.wood, -91, 0.78, -33);
    for (const tx of [-103, -91, -79]) for (const tz of [-34.8, -31.2]) this._box(this.scene, 0.3, 0.75, 0.3, M.woodDark, tx, 0.38, tz);
    const xsS = [-97, -94.4, -91.8, -89.2, -86.6, -84.0, -81.4];
    const xsN = [-97, -94.4, -91.8, -89.2, -86.6, -84.0];
    const defs = [];
    for (let i = 0; i < 7; i++) defs.push({ i: i + 1, x: xsS[i], z: -35.25, chair: true });
    for (let i = 0; i < 6; i++) defs.push({ i: i + 8, x: xsN[i], z: -30.75, chair: true });
    defs.push({ i: 14, x: -101.6, z: -35.25, chair: true });
    defs.push({ i: 15, x: -104.6, z: -33.0, chair: true, head: true });
    this.diningSettings = [];
    const plateMat = new THREE.MeshStandardMaterial({ color: 0xa9ac9e, roughness: 0.5, metalness: 0.2 });
    const bloodMat = new THREE.MeshStandardMaterial({ color: 0x7c1111, roughness: 0.5 });
    for (const d of defs) {
      const s = { i: d.i, x: d.x, z: d.z, head: !!d.head, chair: null, plate: null, card: null, glass: null };
      if (d.i !== 7) {
        const c = new THREE.Group();
        this._box(c, 0.58, 0.08, 0.58, M.woodDark, 0, 0.48, 0);
        this._box(c, 0.58, 0.8, 0.08, M.woodDark, 0, 0.9, d.head ? 0.3 : (d.z < -33 ? -0.3 : 0.3));
        for (const [cx, cz] of [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]]) this._box(c, 0.06, 0.46, 0.06, M.woodDark, cx, 0.23, cz);
        c.position.set(d.x, 0, d.z + (d.head ? 0 : (d.z < -33 ? 0.25 : -0.25))); c.rotation.y = d.head ? Math.PI / 2 : 0; this.scene.add(c); s.chair = c;
      }
      const plate = this._cyl(this.scene, 0.21, 0.2, 0.025, 14, plateMat, d.x, 0.87, d.z); s.plate = plate;
      const card = this._box(this.scene, 0.22, 0.13, 0.02, M.paper, d.x, 0.89, d.z + (d.z < -33 ? 0.28 : -0.28)); s.card = card;
      if (d.i === 13) { const g = this._cyl(this.scene, 0.055, 0.045, 0.16, 10, bloodMat, d.x + 0.32, 0.955, d.z + 0.1); s.glass = g; s.glassBlood = g; }
      else { const g = this._cyl(this.scene, 0.05, 0.04, 0.14, 10, this.xm.glass2, d.x + 0.32, 0.945, d.z + 0.1); s.glass = g; }
      this.diningSettings.push(s);
    }
    // head plate full initially (covered with dark red-brown roast)
    const headS = this.diningSettings.find(s => s.i === 15);
    this.headFood = this._cyl(this.scene, 0.16, 0.17, 0.07, 12, new THREE.MeshStandardMaterial({ color: 0x4a3b32, roughness: 0.9 }), headS.x, 0.92, headS.z);
    // dinner bell above serving hatch
    const db = new THREE.Group();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), M.brass); dome.position.y = 0.24; db.add(dome);
    this._cyl(db, 0.22, 0.28, 0.15, 14, M.brass, 0, 0.16, 0);
    this._cyl(db, 0.035, 0.035, 0.16, 8, M.brass, 0, 0.45, 0);
    db.position.set(-73.6, 2.55, -33); this.scene.add(db); this.dinnerBellMesh = db;
    // menu card stand
    this._box(this.scene, 0.5, 0.3, 0.1, M.paper, -99.2, 1.05, -29.0);
    // kitchens counters, sink, oven, knife strip
    this._box(this.scene, 22, 0.9, 1.1, M.metal, -60, 0.45, -20.7);
    this._box(this.scene, 0.6, 0.15, 0.5, M.dark, -58, 0.82, -20.6); // sink basin
    this._box(this.scene, 0.06, 0.34, 0.06, M.metal, -58, 1.02, -20.5);
    this.kitchenSink = { x: -58, z: -21.2 };
    this.oven = new THREE.Group();
    this._box(this.oven, 2.3, 1.9, 0.8, M.metal, 0, 0.95, 0);
    this.ovenDoorMesh = this._box(this.oven, 1.7, 1.1, 0.08, M.lockerDark, 0, 0.75, 0.42);
    this._box(this.oven, 1.2, 0.5, 0.04, M.dark, 0, 1.48, 0.41);
    this.oven.position.set(-68, 0, -50.8); this.scene.add(this.oven);
    this.knives = [];
    for (let i = 0; i < 6; i++) {
      const k = new THREE.Group();
      this._box(k, 0.05, 0.2, 0.02, M.woodDark, 0, 0.1, 0);
      this._box(k, 0.08, 0.42, 0.025, M.metal, 0, -0.22, 0);
      k.position.set(-64 + i * 0.35, 1.55, -21.1); k.rotation.x = 1.25; this.scene.add(k); this.knives.push(k);
      k.userData.hangX = k.position.x; k.userData.hangY = k.position.y; k.userData.hangZ = k.position.z;
    }
    // pantry shelves
    for (let r = 0; r < 4; r++) this._box(this.scene, 7.2, 0.07, 0.6, M.wood, -41.2, 0.45 + r * 0.42, -42.35);
    for (let r = 0; r < 3; r++) this._box(this.scene, 0.6, 0.07, 7.2, M.wood, -45.55, 0.5 + r * 0.5, -47);
    // flour store: flour dusted floor
    const flour = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 9.6), new THREE.MeshStandardMaterial({ color: 0x8d9188, roughness: 1 })); flour.rotation.x = -Math.PI / 2; flour.position.set(-31.5, 0.015, -50); this.scene.add(flour);
    // cold store meat hooks
    this.coldShapes = [];
    for (let i = 0; i < 5; i++) {
      const z = -38.2 + i * 1.4, x = -42.8 + (i % 2) * 1.1;
      const shape = this._box(this.scene, 0.42, 0.95, 0.32, new THREE.MeshStandardMaterial({ color: i === 2 ? 0x3d4a43 : 0x55524b, roughness: 0.9 }), x, 1.75, z);
      this._cyl(this.scene, 0.015, 0.015, 0.55, 5, M.metal, x, 2.4, z);
      this.coldShapes.push(shape);
    }
    this.coldWrong = this.coldShapes[2]; this.coldWrong.scale.set(1.35, 1.55, 1.25);
    // scullery: extra chair for setting 7
    this.extraChair = new THREE.Group();
    this._box(this.extraChair, 0.58, 0.08, 0.58, M.woodDark, 0, 0.48, 0);
    this._box(this.extraChair, 0.58, 0.8, 0.08, M.woodDark, 0, 0.9, -0.27);
    for (const [cx, cz] of [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]]) this._box(this.extraChair, 0.06, 0.46, 0.06, M.woodDark, cx, 0.23, cz);
    this.extraChair.position.set(-40, 0, -23.2); this.scene.add(this.extraChair);
    // kitchen office desk, phone, chair
    this._box(this.scene, 4.2, 0.86, 0.9, M.woodDark, -68, 0.43, -59.2);
    this._box(this.scene, 4.3, 0.07, 1.0, M.wood, -68, 0.9, -59.2);
    this._buildPhoneProp(-70, 0.93, -54.0);
    this._box(this.scene, 0.18, 0.3, 0.4, M.paper, -64.2, 1.32, -56.0);
    // serving hatch shelf
    this._box(this.scene, 1.2, 0.1, 4.0, M.wood, -72.6, 1.05, -33);
    // ch4 hide curtain
    for (let i = 0; i < 4; i++) this._box(this.scene, 0.05, 2.2, 0.36, M.cloth, -45.3, 1.3, -31.5 + i * 0.3);
  }

  _buildCh5Props() {
    const M = this.mat;
    // science hall benches/curtain/windows
    this._box(this.scene, 1.4, 0.75, 3.2, M.woodDark, 192, 0.38, -9.5);
    for (let i = 0; i < 5; i++) this._box(this.scene, 0.05, 2.2, 0.35, M.cloth, 190.6, 1.3, -10.6 + i * 0.28);
    // specimens shelves + 13 jars
    for (let r = 0; r < 3; r++) { this._box(this.scene, 14, 0.08, 0.6, M.wood, 196, 0.55 + r * 0.55, -57.4); this._box(this.scene, 8.5, 0.08, 0.7, M.woodDark, 199.2, 0.9, -46.4); }
    this.jarContents = []; this.jars = [];
    for (let i = 0; i < 13; i++) {
      let x = 190.5 + i * 0.9; const z = -56.9;
      if (i >= 7) x = 190.5 + (i - 7) * 1.2;
      const jar = new THREE.Group();
      this._cyl(jar, 0.17, 0.17, 0.38, 10, this.xm.jar, 0, 0.19, 0);
      this._cyl(jar, 0.18, 0.18, 0.06, 10, M.metal, 0, 0.4, 0);
      const content = new THREE.Group();
      this._box(content, 0.15, 0.22, 0.11, i === 0 ? this.xm.dead : this.xm.dead, 0, 0.16, 0);
      this._cyl(content, 0.06, 0.06, 0.08, 7, this.xm.dead, 0, 0.31, 0);
      content.visible = i !== 0; jar.add(content);
      jar.position.set(x, i < 7 ? 0.59 : 1.6, i < 7 ? z : -57.2); this.scene.add(jar);
      this.jars.push(jar); this.jarContents.push(content);
    }
    // empty cracked jar on central table (L-02)
    this.crackedJar = new THREE.Group();
    this._cyl(this.crackedJar, 0.22, 0.22, 0.46, 12, this.xm.jar, 0, 0.3, 0);
    this._cyl(this.crackedJar, 0.23, 0.23, 0.06, 12, M.metal, 0, 0.54, 0);
    const crack = this._box(this.crackedJar, 0.015, 0.34, 0.02, M.dark, 0.215, 0.31, 0.02); crack.rotation.z = 0.12;
    this.crackedJar.position.set(196, 0.94, -52); this.scene.add(this.crackedJar);
    const lbl = this._label('L. HADDAD — DO NOT RELEASE', 1.5, 0.36, '#1b1b17', '#c6c3ae'); lbl.position.set(196, 1.38, -52.26); this.scene.add(lbl);
    // cabinet under empty jar
    this._box(this.scene, 2.2, 0.9, 0.7, M.woodDark, 198, 0.45, -53.0);
    // lab benches, gas vent, water plane
    this._box(this.scene, 9, 0.88, 1.0, M.woodDark, 213, 0.44, -52.0);
    this._box(this.scene, 9.2, 0.08, 1.1, M.wood, 213, 0.9, -52.0);
    this._box(this.scene, 3.6, 0.88, 0.9, M.woodDark, 222, 0.44, -46.0);
    this._box(this.scene, 3.7, 0.08, 1.0, M.wood, 222, 0.9, -46.0);
    this._box(this.scene, 0.45, 0.32, 0.18, M.metal, 224, 2.0, -57.8);
    this.labWater = new THREE.Mesh(new THREE.PlaneGeometry(19.6, 17.6), M.water);
    this.labWater.rotation.x = -Math.PI / 2; this.labWater.position.set(218, 0.09, -49); this.labWater.visible = false; this.scene.add(this.labWater);
    // skeleton + tie (L-03)
    const sk = new THREE.Group();
    const bone = new THREE.MeshStandardMaterial({ color: 0xb0b2a3, roughness: 0.85 });
    this._cyl(sk, 0.05, 0.06, 0.8, 6, bone, 0, 0.45, 0);
    this._cyl(sk, 0.25, 0.3, 0.1, 6, bone, 0, 0.92, 0);
    this._box(sk, 0.34, 0.42, 0.16, bone, 0, 1.2, 0);
    const skull = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 1), bone); skull.position.y = 1.58; sk.add(skull);
    this.skeletonTie = this._box(sk, 0.09, 0.36, 0.03, new THREE.MeshStandardMaterial({ color: 0x394640, roughness: 0.9 }), 0, 1.25, 0.1);
    sk.position.set(210, 0, -56.8); this.scene.add(sk); this.skeleton = sk;
    // valve room: water wheel + pipes
    this.waterWheel = new THREE.Group();
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.06, 8, 20), M.metal); this.waterWheel.add(wheel);
    for (let i = 0; i < 4; i++) { const spoke = this._box(this.waterWheel, 1.0, 0.05, 0.05, M.metal, 0, 0, 0); spoke.rotation.z = i * Math.PI / 4; }
    this.waterWheel.position.set(236, 1.25, -57.5); this.scene.add(this.waterWheel);
    this._box(this.scene, 0.18, 2.6, 0.18, M.metal, 236, 1.3, -57.75);
    this._box(this.scene, 3.6, 0.16, 0.16, M.metal, 236, 0.4, -57.5);
    // prep room: desk, phone, first-aid, lever
    this._box(this.scene, 3.2, 0.86, 0.9, M.woodDark, 217, 0.43, 5.8);
    this._box(this.scene, 3.3, 0.07, 1.0, M.wood, 217, 0.9, 5.8);
    this._buildPhoneProp(218.5, 0.93, 5.5);
    this._box(this.scene, 0.18, 0.3, 0.4, M.paper, 208.2, 1.32, 6.5);
    this.fireLever = this._box(this.scene, 0.3, 0.08, 0.12, new THREE.MeshStandardMaterial({ color: 0x6b2a22, roughness: 0.7 }), 219.5, 1.45, 7.84);
    this._box(this.scene, 0.5, 0.7, 0.08, M.metal, 219.5, 1.45, 7.9);
    // cellar stairs: rails
    for (const sx of [262.25, 267.75]) this._box(this.scene, 0.12, 1.0, 30, M.woodDark, sx, 1.7, -27);
    // the fire door, shut behind them at the top of the stairs
    this._box(this.scene, 2.3, 2.4, 0.08, M.woodDark, 264, 1.2, -12.16); this._box(this.scene, 0.5, 0.06, 0.08, M.brass, 264.6, 1.05, -12.24);
    // coal cellar: coal pile, lab bell, lectern/register, chute
    const coalGroup = new THREE.Group();
    for (let i = 0; i < 12; i++) {
      const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55 + (i % 3) * 0.12, 0), this.xm.coal);
      rock.position.set(((i * 1.31) % 4) - 2, 0.25 + (i % 3) * 0.32, -64.8 + ((i * 0.87) % 2) - 1); rock.rotation.set(i * 0.4, i * 0.7, i * 0.2); coalGroup.add(rock);
    }
    coalGroup.position.set(270, 0, -65.2); this.scene.add(coalGroup); this.coalPile = coalGroup;
    const lb = new THREE.Group();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), M.brass); dome.position.y = 0.2; lb.add(dome);
    this._cyl(lb, 0.2, 0.25, 0.14, 12, M.brass, 0, 0.14, 0); this._cyl(lb, 0.03, 0.03, 0.14, 8, M.brass, 0, 0.4, 0);
    lb.position.set(270, 0.82, -63.5); this.scene.add(lb); this.labBellMesh = lb;
    this._box(this.scene, 1.4, 0.95, 1.0, M.woodDark, 274, 0.48, -60);
    this._box(this.scene, 1.5, 0.08, 1.1, M.wood, 274, 0.97, -60);
    this.registerBook = this._box(this.scene, 0.8, 0.06, 0.56, M.paper, 274, 1.04, -60);
    this._box(this.scene, 0.4, 0.06, 0.3, M.paper, 274, 1.08, -60.05);
    this._cyl(this.scene, 0.22, 0.28, 1.0, 8, M.metal, 254, 2.4, -57);
    this._box(this.scene, 1.1, 0.14, 0.5, M.woodDark, 253.2, 2.2, -57);
    // scratch marks on cellar door
    const scratch = new THREE.Group();
    for (let i = 0; i < 16; i++) { const l = this._box(scratch, 0.02, 0.22 + (i % 4) * 0.08, 0.01, M.paper, -0.5 + (i % 8) * 0.14, 0.95 + Math.floor(i / 8) * 0.3, 0); l.rotation.z = (i % 3 - 1) * 0.25; }
    scratch.position.set(264, 0, -42.55); this.scene.add(scratch); this.cellarScratches = scratch;
  }

  _buildFinaleProps() {
    const M = this.mat;
    // tower base: desk + phone + bench
    this._box(this.scene, 2.6, 0.86, 0.9, M.woodDark, 326, 0.43, -5.6);
    this._box(this.scene, 2.7, 0.07, 1.0, M.wood, 326, 0.9, -5.6);
    this._buildPhoneProp(325, 0.93, -6);
    // stairs: step slabs and landing platforms
    for (let i = 0; i < 20; i++) this._box(this.scene, 7.6, 0.14, 2.2, M.woodDark, 335, 0.05 + (i % 2) * 0.02, -18 - i * 2.2);
    for (const fz of [-32, -44, -56]) { this._box(this.scene, 7.6, 0.05, 2.2, M.wood, 335, 0.12, fz); }
    // landing windows (pale night-metal reflections)
    for (const wz of [-32, -44]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.8), new THREE.MeshBasicMaterial({ color: 0x3f4f47 })); w.rotation.y = Math.PI / 2; w.position.set(331.08, 1.8, wz); this.scene.add(w); }
    // chamber: 5 bell hooks, hanging beams, rope
    this.finaleHooks = [];
    const hookXs = [325, 330, 335, 340, 345];
    for (let i = 0; i < 5; i++) {
      this._box(this.scene, 0.5, 0.3, 0.35, M.woodDark, hookXs[i], 2.9, -82.4);
      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.025, 6, 10, Math.PI), M.brass); hook.position.set(hookXs[i], 2.56, -82.2); this.scene.add(hook);
      const num = this._label(String(i + 1), 0.3, 0.3, '#e7e2cf', '#2b2a23'); num.position.set(hookXs[i], 3.2, -82.2); this.scene.add(num);
      this.finaleHooks.push({ x: hookXs[i], y: 2.5, z: -82.0, bell: null, bellIndex: i + 1 });
    }
    this.ropeGroup = new THREE.Group();
    for (let i = 0; i < 16; i++) this._box(this.ropeGroup, 0.06, 0.2, 0.06, M.paper, 335, 3.05 - i * 0.18, -76);
    this._box(this.ropeGroup, 0.16, 0.3, 0.16, M.brass, 335, 0.05, -76);
    this.ropeGroup.position.set(0, 0, 0); this.scene.add(this.ropeGroup);
    // bell-chamber bell visuals can be added by finale; we also prepare a bell mesh per hook with null
  }

  _makeFinaleBell(number) {
    const M = this.mat; const g = new THREE.Group();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), M.brass); dome.position.y = 0.22; g.add(dome);
    this._cyl(g, 0.21, 0.27, 0.15, 12, M.brass, 0, 0.15, 0); this._cyl(g, 0.03, 0.03, 0.14, 8, M.brass, 0, 0.42, 0);
    const num = this._label(String(number), 0.34, 0.3, '#1c1a12', '#c8a24b'); num.position.set(0, 0.3, 0.28); g.add(num);
    return g;
  }

  moveTrolley(x, z) { this.trolley.position.set(x, 0, z); }
  setCageChain(locked) { if (this.cageChain) this.cageChain.visible = !!locked; }
  openAllLibBooks(open) { if (!this.libBooks) return; for (let i = 0; i < this.libBooks.length; i++) { this.libBooks[i].rotation.x = open ? -1.75 + (i % 3) * 0.4 : 0; this.libBooks[i].position.z = open ? -34.75 : -35.35; } }

  // ---------- doors / power ----------
  roomAt(x, z) {
    const rs = this.rooms;
    for (let i = 0; i < rs.length; i++) {
      const r = rs[i];
      if ((r.zone || 'base') !== this.activeZone) continue;
      if (x >= r.x1 && x <= r.x2 && z >= r.z1 && z <= r.z2) {
        // entrance steps overlap hall south wall line; order has steps first
        return r.id;
      }
    }
    return null;
  }

  roomName(id) {
    for (const r of this.rooms) if (r.id === id) return r.name;
    return '';
  }

  doorBlockAt(x, z, r) {
    for (const id in this.doors) {
      const d = this.doors[id];
      if (d.amount < 0.5 && this.inZone(d)) {
        const c = d.collider;
        if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) return d;
      }
    }
    return null;
  }

  inZone(door) { return (door.def.zone || 'base') === this.activeZone; }

  isBlocked(x, z, r, crouch) {
    const cl = this.colliders;
    for (let i = 0; i < cl.length; i++) {
      const c = cl[i];
      if (c.zone !== this.activeZone) continue;
      if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) return true;
    }
    if (this.doorBlockAt(x, z, r || 0.27)) return true;
    if (this.activeZone !== 'base') return false;
    // gate between Hall and West Corridor
    if (!this.gateOpen) {
      const g = this.map.gate;
      if (x + r > g.x - 0.16 && x - r < g.x + 0.16 && z + r > g.z - g.width / 2 && z - r < g.z + g.width / 2) return true;
    }
    // collapsed beam in the Flooded Corridor (a low crawl gap: only crouching gets under it)
    if (!crouch && x + r > -24.38 && x - r < -23.62 && z + r > -29.8 && z - r < -27.0) return true;
    // lockers body
    if (x + r > 20.15 && x - r < 24.95 && z + r > -30.5 && z - r < -29.76) return true;
    return false;
  }

  unlockDoor(id) { const d = this.doors[id]; if (d) d.unlocked = true; }
  setDoorOpen(id, open, slow) {
    const d = this.doors[id]; if (!d) return;
    d.open = !!open;
    if (slow) d.slow = true;
    else if (!slow && !d.slow) d.slow = false;
  }
  setDoorSlowAll(slow) { for (const id in this.doors) this.doors[id].slow = !!slow; }
  openAllWingDoorsSlow() {
    // Only the Chapter 1 wing doors; later-chapter doors keep their own state.
    for (const dd of this.map.doors) {
      if (dd.zone || dd.id === 'front') continue; // extraDoors carry a later-chapter zone
      const d = this.doors[dd.id];
      if (!d) continue;
      d.unlocked = true; d.open = true; d.slow = true;
    }
  }
  showChains(on) { this.chainGroup.visible = !!on; }
  setChalkName(name, progress) {
    this.chalk.name = name || '';
    this.chalk.progress = progress == null ? 1 : Math.max(0, Math.min(1, progress));
    this._drawChalk();
  }
  _drawChalkBase() {
    const g = this.chalkCanvas.getContext('2d');
    g.fillStyle = '#1c2822'; g.fillRect(0, 0, 1024, 320);
    // smudges (deterministic pattern)
    for (let i = 0; i < 30; i++) {
      const x = (i * 197 + 63) % 1024, y = (i * 83 + 31) % 300, w = 60 + (i * 37) % 150;
      const grd = g.createLinearGradient(x, y, x + w, y);
      grd.addColorStop(0, 'rgba(205,220,205,0)'); grd.addColorStop(0.5, 'rgba(205,220,205,0.035)'); grd.addColorStop(1, 'rgba(205,220,205,0)');
      g.fillStyle = grd; g.fillRect(x - w / 2, y, w, 8 + (i % 5) * 3);
    }
    g.strokeStyle = 'rgba(200,215,200,0.22)'; g.lineWidth = 3; g.beginPath(); g.moveTo(50, 262); g.lineTo(974, 256); g.stroke();
    g.font = '24px "Courier New", monospace'; g.fillStyle = 'rgba(205,220,205,0.35)';
    g.fillText('III B', 64, 74);
    this.chalkTex.needsUpdate = true;
  }
  _drawChalk() {
    this._drawChalkBase();
    if (!this.chalk.name) return;
    const g = this.chalkCanvas.getContext('2d');
    const text = this.chalk.name;
    g.font = 'italic 148px Georgia, "Times New Roman", serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(236,240,226,0.94)';
    g.shadowColor = 'rgba(236,240,226,0.5)'; g.shadowBlur = 4;
    const total = g.measureText(text).width;
    const shown = text.slice(0, Math.ceil(text.length * this.chalk.progress));
    g.beginPath(); g.rect(512 - total / 2 - 20, 80, (total + 40) * this.chalk.progress, 180); g.clip();
    g.fillText(text, 512, 178);
    g.shadowBlur = 0;
    // chalk dust and a wet smear under the name
    g.fillStyle = 'rgba(225,235,225,0.08)'; g.fillRect(180, 250, 660, 16);
    this.chalkTex.needsUpdate = true;
  }
  showFootprints(on) { this.footprintGroup.visible = !!on; }
  showFuseFingers(on) { this.fuseFingers.visible = !!on; }
  showFaceS06(on) { this.faceS06.visible = !!on; }
  showGirlStairs(on) { this.girlStairs.visible = !!on; }
  showGirlUnderDesk(on) { this.girlUnderDesk.visible = !!on; }
  setFuseState(state) {
    // 'closed' | 'open' | 'fitted'
    this.fuseMesh.visible = state !== 'fitted';
    this.fuseDoorMesh.rotation.y = state === 'closed' ? 0 : -1.1;
    this.fuseDoorMesh.position.x = state === 'closed' ? -37.64 : -37.62;
  }
  setKeyCabinet(open) {
    this.keyCabinetDoor.rotation.y = open ? -1.2 : 0;
  }
  setWaterLevelVisible(on) { if (this.water) this.water.visible = !!on; }

  setPower(on, permanent) {
    this.powerOn = !!on;
    if (permanent) this.permanentOff = true;
    this.restorePower();
  }
  setActiveZone(zone) {
    this.activeZone = zone || 'base';
    for (const z in this.zoneGroups) this.zoneGroups[z].visible = z === this.activeZone;
    this.restorePower();
  }
  restorePower() {
    // The Chapter-1 "Lights out" permanent-off state belongs to the ground-floor wing only; later zones have their own power.
    const baseOn = this.powerOn && !this.permanentOff;
    for (let i = 0; i < this.lights.length; i++) {
      this.lights[i].light.intensity = baseOn && this.activeZone === 'base' ? this.lights[i].base : 0;
    }
    for (const z in this.zoneLights) {
      const arr = this.zoneLights[z];
      for (let i = 0; i < arr.length; i++) arr[i].light.intensity = this.powerOn && this.activeZone === z ? arr[i].base : 0;
    }
    if (this.bellLight) this.bellLight.intensity = baseOn && this.activeZone === 'base' && this.bell.visible ? 1.8 : 0;
  }

  // ---------- sync / save ----------
  doorState() {
    const out = {};
    for (const id in this.doors) { const d = this.doors[id]; out[id] = { unlocked: d.unlocked, open: d.open, amount: d.amount, slow: d.slow }; }
    out.__gate = this.gateOpen;
    return out;
  }
  applyDoorState(st) {
    if (!st) return;
    for (const id in this.doors) {
      const d = this.doors[id], s = st[id];
      if (!s) continue;
      d.unlocked = !!s.unlocked; d.open = !!s.open;
      d.amount = typeof s.amount === 'number' ? s.amount : (d.open ? 1 : 0);
      d.slow = !!s.slow;
      d.group.rotation.y = d.baseY + d.swing * d.amount;
    }
    this.gateOpen = !!st.__gate;
    this.gateGroup.visible = !this.gateOpen;
  }
  openGate() { this.gateOpen = true; this.gateGroup.visible = false; }

  update(dt) {
    this.time += dt;
    for (const id in this.doors) {
      const d = this.doors[id];
      const target = d.open ? 1 : 0;
      if (Math.abs(target - d.amount) > 0.0005) {
        const speed = d.slow ? 0.38 : 7.5;
        const step = dt * speed;
        if (d.amount < target) d.amount = Math.min(target, d.amount + step);
        else d.amount = Math.max(target, d.amount - step);
        d.group.rotation.y = d.baseY + d.swing * d.amount;
      }
    }
    // Bell flicker when powered.
    if (this.bellLight) this.bellLight.intensity = (this.powerOn && !this.permanentOff && this.activeZone === 'base' && this.bell.visible) ? 1.6 + Math.sin(this.time * 5.1) * 0.25 : 0;
    // desk lid slam animation (S-10)
    if (this.desks3A) {
      for (let i = 0; i < this.desks3A.length; i++) {
        const d = this.desks3A[i];
        if (d.target > 0) {
          if (d.amount < 1) { d.amount = Math.min(1, d.amount + dt * 9); d.lid.rotation.x = -0.75 * d.amount; }
        } else if (d.amount > 0) {
          d.amount = Math.max(0, d.amount - dt * 5); d.lid.rotation.x = -0.75 * d.amount;
        }
      }
    }
    // water shimmer
    if (this.water) this.water.position.y = 0.07 + Math.sin(this.time * 1.6) * 0.012;
    // stale footprints fade after S-11 handled by game
  }
}
