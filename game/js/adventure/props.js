// Procedural 3D Ball Stands and interactive Throwing-Secret props for Adventure mode.
// Auto-grounds stands and ground-placed props with phys.ground(), registers every collider in both phys and place.col,
// and animates spinning display balls, swinging bells, target wobbles, chimes, rings, and cup sparkles.
import { THREE } from '../render.js';
import { BallMesh } from '../ball.js';
import { makeBall } from '../balls/odds.js';
import { standBallsFor, standUnlocked, standPrice } from '../balls/stand-balls.js';
import * as Snd from '../audio.js';
import { propsFor, standColliders, propColliders, localToWorld } from './prop-defs.js';
import { townState } from './roster.js';
import { clamp } from '../util.js';

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function stripeTex(c1, c2) {
  return canvasTex(256, 128, (x, w, h) => {
    const n = 8,
      sw = w / n;
    for (let i = 0; i < n; i++) {
      x.fillStyle = i % 2 ? c2 : c1;
      x.fillRect(i * sw, 0, sw + 1, h);
    }
    x.fillStyle = 'rgba(30,27,69,0.12)';
    x.fillRect(0, h - 18, w, 18);
  });
}

function signTex(title, c1, c2) {
  return canvasTex(512, 128, (x, w, h) => {
    x.fillStyle = '#fffaf0';
    x.fillRect(0, 0, w, h);
    x.strokeStyle = '#1e1b45';
    x.lineWidth = 10;
    x.strokeRect(8, 8, w - 16, h - 16);
    x.fillStyle = c1;
    x.fillRect(14, 14, w - 28, 16);
    x.fillStyle = c2;
    x.fillRect(14, h - 30, w - 28, 16);
    x.fillStyle = '#1e1b45';
    x.font = '700 42px "Dela Gothic One", system-ui, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(title, w / 2, h / 2 + 2, w - 44);
  });
}

function targetTex(c1, c2) {
  return canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#fffaf0';
    x.fillRect(0, 0, w, h);
    x.strokeStyle = '#1e1b45';
    x.lineWidth = 14;
    x.strokeRect(10, 10, w - 20, h - 20);
    for (const [r, col] of [
      [88, c1],
      [56, '#fffaf0'],
      [28, c2],
    ]) {
      x.fillStyle = col;
      x.beginPath();
      x.arc(w / 2, h / 2, r, 0, Math.PI * 2);
      x.fill();
    }
    x.fillStyle = '#1e1b45';
    x.beginPath();
    x.arc(w / 2, h / 2, 10, 0, Math.PI * 2);
    x.fill();
  });
}

function questionTex() {
  return canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = '#1e1b45';
    x.beginPath();
    x.arc(w / 2, h / 2, 56, 0, Math.PI * 2);
    x.fill();
    x.strokeStyle = '#fffaf0';
    x.lineWidth = 6;
    x.stroke();
    x.fillStyle = '#ffd56b';
    x.font = '700 72px "Dela Gothic One", system-ui, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText('?', w / 2, h / 2 + 4);
  });
}

let qTex = null;
const qMark = () => (qTex ||= questionTex());

function safeGround(phys, x, y, z) {
  if (!phys?.ground) return y;
  const gy = phys.ground(x, y + 2.4, z, 0, 'feet');
  if (Number.isFinite(gy) && gy > -28 && gy < 40 && Math.abs(gy - y) < 6) return gy;
  return y;
}

export class AdventureProps {
  constructor(world, place, phys, save) {
    this.world = world;
    this.place = place;
    this.phys = phys;
    this.save = save;
    this.group = new THREE.Group();
    this.group.name = 'adventure-props';
    this.items = new Map();
    this.rings = [];
    this.standData = null;
    this.icicleData = null;
    this.pedestals = [];
    this.t = 0;

    const spec = propsFor(place?.name);
    if (!spec.stand) return;

    this.townId = spec.stand.townId;
    this.spec = spec;

    // register every surface in both phys and place
    for (const [id, def] of Object.entries(spec.surfs)) {
      phys.surf[id] = def;
      if (place?.surf) place.surf[id] = def;
    }

    // build and ground the Ball Stand
    this.mountStand(spec.stand, save);

    // build and ground all secret props
    spec.props.forEach((p, idx) => this.mountProp(p, idx));

    world.g.add(this.group);
    this.syncProgress(save);
  }

  addColliders(list) {
    for (const c of list) {
      this.phys.add(c);
      this.place?.col?.push(c);
    }
  }

  mountStand(stand, save) {
    const [sx, sy, sz] = stand.at;
    const gy = stand.ground ? safeGround(this.phys, sx, sy, sz) : sy;
    const at = [sx, gy, sz];
    const yaw = stand.yaw || 0;
    this.standData = { ...stand, at, x: sx, y: gy, z: sz, yaw };

    this.addColliders(standColliders(at, yaw, stand.surf));

    const [c1, c2, wood] = stand.colors || ['#f2552c', '#ffd56b', '#7b482e'];
    const root = new THREE.Group();
    root.position.set(sx, gy, sz);
    root.rotation.y = yaw;

    const woodMat = new THREE.MeshStandardMaterial({ color: wood, roughness: 0.78 });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.65 });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#1e1b45', roughness: 0.75 });
    const awningMat = new THREE.MeshStandardMaterial({ map: stripeTex(c1, c2), roughness: 0.82 });
    const signMat = new THREE.MeshStandardMaterial({ map: signTex(stand.name, c1, c2), roughness: 0.5 });

    // counter body + lip
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.92, 0.84), woodMat);
    body.position.set(0, 0.46, 0);
    body.castShadow = body.receiveShadow = true;
    root.add(body);

    const frontStripe = new THREE.Mesh(
      new THREE.BoxGeometry(1.78, 0.16, 0.03),
      new THREE.MeshStandardMaterial({ color: c1, roughness: 0.65 }),
    );
    frontStripe.position.set(0, 0.68, 0.425);
    root.add(frontStripe);

    const lip = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.08, 0.96), trimMat);
    lip.position.set(0, 0.94, 0.02);
    lip.castShadow = lip.receiveShadow = true;
    root.add(lip);

    // awning posts
    const postGeo = new THREE.CylinderGeometry(0.045, 0.045, 1.24, 10);
    for (const px of [-0.86, 0.86]) {
      const post = new THREE.Mesh(postGeo, darkMat);
      post.position.set(px, 1.56, -0.32);
      post.castShadow = true;
      root.add(post);
    }

    // striped canvas awning
    const awning = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.14, 1.12), awningMat);
    awning.position.set(0, 2.26, 0.06);
    awning.rotation.x = 0.14;
    awning.castShadow = awning.receiveShadow = true;
    root.add(awning);

    // scalloped front valance trim
    const valGeo = new THREE.BoxGeometry(2.16, 0.14, 0.04);
    const valance = new THREE.Mesh(valGeo, awningMat);
    valance.position.set(0, 2.1, 0.6);
    root.add(valance);

    // painted signboard
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.36, 0.08), [
      darkMat,
      darkMat,
      darkMat,
      darkMat,
      signMat,
      signMat,
    ]);
    board.position.set(0, 2.52, -0.32);
    board.castShadow = true;
    root.add(board);

    // 3 pedestals holding the town's themed Stand balls
    const balls = standBallsFor(this.townId);
    const pedGeo = new THREE.CylinderGeometry(0.14, 0.18, 0.12, 16);
    const ringGeo = new THREE.TorusGeometry(0.16, 0.018, 8, 24);
    const xs = [-0.56, 0, 0.56];
    for (let i = 0; i < 3; i++) {
      const entry = balls[i] || null;
      const slot = new THREE.Group();
      slot.position.set(xs[i], 0.98, 0.08);

      const ped = new THREE.Mesh(pedGeo, darkMat);
      ped.position.y = 0.06;
      ped.castShadow = ped.receiveShadow = true;
      slot.add(ped);

      const haloMat = new THREE.MeshStandardMaterial({
        color: '#ffd56b',
        emissive: '#ff9a2e',
        emissiveIntensity: 0.7,
        roughness: 0.3,
      });
      const halo = new THREE.Mesh(ringGeo, haloMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.13;
      halo.visible = false;
      slot.add(halo);

      const holder = new THREE.Group();
      holder.position.y = 0.25;
      slot.add(holder);

      root.add(slot);
      this.pedestals.push({ entry, slot, holder, halo, mesh: null, locked: null, qDisc: null, unclaimed: false });
    }

    this.standGroup = root;
    this.group.add(root);
    this.refreshStand(save);
  }

  refreshStand(save) {
    this.save = save || this.save;
    if (!this.pedestals.length) return;
    const lockMat = new THREE.MeshStandardMaterial({
      color: '#282342',
      roughness: 0.6,
      metalness: 0.15,
      transparent: true,
      opacity: 0.82,
    });
    const qMat = new THREE.MeshBasicMaterial({ map: qMark(), transparent: true, side: THREE.DoubleSide });

    for (const p of this.pedestals) {
      // clear old display mesh
      while (p.holder.children.length) p.holder.remove(p.holder.children[0]);
      p.mesh = null;
      p.locked = null;
      p.qDisc = null;
      p.unclaimed = false;
      if (!p.entry) continue;

      const unlocked = standUnlocked(this.save, p.entry);
      const price = standPrice(this.save, p.entry);
      p.unclaimed = unlocked && price === 0;
      p.halo.visible = p.unclaimed;

      if (unlocked) {
        const sample = makeBall(p.entry, { seed: 42 + p.entry.id.length * 17 });
        const m = new BallMesh(this.world.R, sample);
        m.studio(true);
        m.scale.setScalar(0.115);
        p.holder.add(m);
        p.mesh = m;
      } else {
        const sph = new THREE.Mesh(new THREE.IcosahedronGeometry(0.105, 2), lockMat);
        p.holder.add(sph);
        const q = new THREE.Mesh(new THREE.CircleGeometry(0.085, 20), qMat);
        q.position.set(0, 0.18, 0);
        p.holder.add(q);
        p.locked = sph;
        p.qDisc = q;
      }
    }
  }

  mountProp(prop, idx) {
    const [px, py, pz] = prop.at;
    const gy = prop.ground ? safeGround(this.phys, px, py, pz) : py;
    const at = [px, gy, pz];
    const yaw = prop.yaw || 0;

    this.addColliders(propColliders(prop, gy));

    const root = new THREE.Group();
    root.position.set(px, gy, pz);
    root.rotation.y = yaw;

    const item = {
      prop: { ...prop, at },
      idx,
      root,
      pivot: null,
      glowMat: null,
      swing: 0,
      swingVel: 0,
      wobble: 0,
      flash: 0,
      sparkle: 0,
      tagged: false,
      sparks: null,
    };

    if (prop.kind === 'target') {
      const pivot = new THREE.Group();
      const s = (prop.size || 0.3) * 2;
      const sideMat = new THREE.MeshStandardMaterial({ color: '#1e1b45', roughness: 0.7 });
      const faceMat = new THREE.MeshStandardMaterial({
        map: targetTex(prop.color || '#ff5a1f', prop.accent || '#ffd56b'),
        emissive: new THREE.Color('#000000'),
        emissiveIntensity: 0,
        roughness: 0.45,
      });
      const plate = new THREE.Mesh(new THREE.BoxGeometry(s, s, 0.09), [
        sideMat,
        sideMat,
        sideMat,
        sideMat,
        faceMat,
        faceMat,
      ]);
      plate.castShadow = plate.receiveShadow = true;
      pivot.add(plate);

      const tagRingMat = new THREE.MeshStandardMaterial({
        color: '#8fe3cf',
        emissive: '#8fe3cf',
        emissiveIntensity: 0.9,
        roughness: 0.3,
      });
      const tagRing = new THREE.Mesh(new THREE.TorusGeometry(s * 0.62, 0.024, 8, 24), tagRingMat);
      tagRing.visible = false;
      pivot.add(tagRing);

      root.add(pivot);
      item.pivot = pivot;
      item.glowMat = faceMat;
      item.tagRing = tagRing;
    } else if (prop.kind === 'bell') {
      const pivot = new THREE.Group();
      pivot.position.y = 0.22;
      const brassMat = new THREE.MeshStandardMaterial({
        color: prop.color || '#e8b13a',
        emissive: new THREE.Color('#ffaa22'),
        emissiveIntensity: 0.08,
        metalness: 0.65,
        roughness: 0.28,
      });
      const darkMat = new THREE.MeshStandardMaterial({ color: prop.accent || '#4a3525', roughness: 0.7 });
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.08), darkMat);
      bracket.position.y = 0.24;
      root.add(bracket);

      const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.2, 0.34, 16), brassMat);
      dome.position.y = -0.2;
      dome.castShadow = true;
      pivot.add(dome);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.025, 8, 20), brassMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = -0.37;
      pivot.add(rim);

      const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), darkMat);
      clapper.position.y = -0.4;
      pivot.add(clapper);

      root.add(pivot);
      item.pivot = pivot;
      item.glowMat = brassMat;
    } else if (prop.kind === 'chime') {
      const pivot = new THREE.Group();
      pivot.position.y = 0.34;
      const barMat = new THREE.MeshStandardMaterial({ color: '#5d4a3a', roughness: 0.75 });
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 8), barMat);
      bar.rotation.z = Math.PI / 2;
      pivot.add(bar);

      const chimeMat = new THREE.MeshStandardMaterial({
        color: prop.color || '#8fe3cf',
        emissive: new THREE.Color(prop.accent || '#ffd56b'),
        emissiveIntensity: 0.25,
        metalness: 0.55,
        roughness: 0.25,
      });
      const offsets = [
        [-0.14, 0.52],
        [-0.05, 0.66],
        [0.05, 0.58],
        [0.14, 0.44],
      ];
      for (const [ox, len] of offsets) {
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, len, 10), chimeMat);
        tube.position.set(ox, -len / 2 - 0.03, 0);
        tube.castShadow = true;
        pivot.add(tube);
      }
      root.add(pivot);
      item.pivot = pivot;
      item.glowMat = chimeMat;
    } else if (prop.kind === 'cup') {
      const r = prop.radius || 0.27,
        h = prop.height || 0.25;
      const bodyMat = new THREE.MeshStandardMaterial({
        color: prop.color || '#ffd23f',
        emissive: new THREE.Color('#ffd56b'),
        emissiveIntensity: 0.06,
        roughness: 0.48,
        side: THREE.DoubleSide,
      });
      const rimMat = new THREE.MeshStandardMaterial({
        color: prop.accent || '#f2552c',
        emissive: new THREE.Color('#ff8844'),
        emissiveIntensity: 0.15,
        roughness: 0.38,
      });
      const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.86, h * 2, 20, 1, true), bodyMat);
      wall.position.y = h;
      wall.castShadow = wall.receiveShadow = true;
      root.add(wall);

      const base = new THREE.Mesh(new THREE.CircleGeometry(r * 0.86, 20), bodyMat);
      base.rotation.x = -Math.PI / 2;
      base.position.y = 0.015;
      root.add(base);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.025, 8, 24), rimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = h * 2;
      root.add(rim);

      // celebratory sparkle stars above the cup
      const sparks = new THREE.Group();
      sparks.position.y = h * 2 + 0.12;
      sparks.visible = false;
      const sMat = new THREE.MeshBasicMaterial({ color: '#ffd56b' });
      for (let i = 0; i < 6; i++) {
        const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), sMat);
        const a = (i / 6) * Math.PI * 2;
        star.position.set(Math.cos(a) * 0.22, (i % 2) * 0.08, Math.sin(a) * 0.22);
        sparks.add(star);
      }
      root.add(sparks);
      item.glowMat = rimMat;
      item.sparks = sparks;
    } else if (prop.kind === 'ring') {
      const R = prop.radius || 0.48,
        tube = prop.tube || 0.045;
      const hoopMat = new THREE.MeshStandardMaterial({
        color: prop.color || '#3f8fe0',
        emissive: new THREE.Color(prop.accent || '#ffd56b'),
        emissiveIntensity: 0.32,
        metalness: 0.5,
        roughness: 0.3,
      });
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(R, tube, 12, 28), hoopMat);
      hoop.castShadow = true;
      root.add(hoop);

      const innerMat = new THREE.MeshBasicMaterial({
        color: prop.accent || '#ffd56b',
        transparent: true,
        opacity: 0.2,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const shimmer = new THREE.Mesh(new THREE.RingGeometry(R * 0.72, R * 0.94, 24), innerMat);
      root.add(shimmer);

      // register geometric plane for flight pass-through checks
      const normal = localToWorld([0, 0, 0], yaw, [0, 0, 1]);
      this.rings.push({
        surf: prop.surf,
        center: new THREE.Vector3(px, gy, pz),
        normal: new THREE.Vector3(...normal).normalize(),
        radius: R,
        item,
      });

      item.glowMat = hoopMat;
      item.shimmerMat = innerMat;
    } else if (prop.kind === 'icicle') {
      const isSummer = this.place?.name === 'wedding';
      const iceMat = new THREE.MeshStandardMaterial({
        color: isSummer ? '#bfefff' : '#ffe08a',
        emissive: new THREE.Color(isSummer ? '#7be3ff' : '#ffb84d'),
        emissiveIntensity: isSummer ? 0.36 : 0.42,
        roughness: 0.14,
        metalness: 0.16,
        transparent: true,
        opacity: 0.9,
      });
      const frostMat = new THREE.MeshStandardMaterial({
        color: isSummer ? '#eefaff' : '#fff4d2',
        emissive: new THREE.Color(isSummer ? '#b8efff' : '#ffd57a'),
        emissiveIntensity: 0.2,
        roughness: 0.35,
      });
      // rime-frost cap tucked up against the shaded porch pillar
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.08, 10), frostMat);
      cap.position.y = 0.28;
      root.add(cap);
      // 3 sculpted crystalline icicle cones hanging downward
      for (const [ox, oz, r, h, tilt] of [
        [0, 0, 0.075, 0.58, 0],
        [-0.085, 0.04, 0.046, 0.36, 0.08],
        [0.08, 0.05, 0.042, 0.28, -0.09],
      ]) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), iceMat);
        cone.rotation.x = Math.PI;
        cone.rotation.z = tilt;
        cone.position.set(ox, 0.26 - h / 2, oz);
        cone.castShadow = true;
        root.add(cone);
      }
      // faint frosty/sunlit sparkle crystals orbiting the tip
      const sparks = new THREE.Group();
      sparks.position.y = -0.18;
      const sMat = new THREE.MeshBasicMaterial({ color: isSummer ? '#e6fbff' : '#fff3b8' });
      for (let i = 0; i < 4; i++) {
        const mote = new THREE.Mesh(new THREE.OctahedronGeometry(0.024, 0), sMat);
        const a = (i / 4) * Math.PI * 2;
        mote.position.set(Math.cos(a) * 0.15, (i % 2) * 0.12, Math.sin(a) * 0.15);
        sparks.add(mote);
      }
      root.add(sparks);
      item.glowMat = iceMat;
      item.motes = sparks;
      this.icicleData = { x: px, y: gy, z: pz, surf: prop.surf, isSummer };
    }

    this.group.add(root);
    this.items.set(prop.surf, item);
  }

  syncProgress(save) {
    this.save = save || this.save;
    if (!this.townId) return;
    const st = townState(this.save, this.townId);
    for (const item of this.items.values()) {
      if (item.tagRing) {
        const done = Object.values(st.secrets).some(Boolean) && !!st.secretsTagged?.[item.prop.surf];
        item.tagged = done;
        item.tagRing.visible = done;
      }
    }
    this.refreshStand(this.save);
  }

  markTagged(surf) {
    const item = this.items.get(surf);
    if (!item) return;
    item.tagged = true;
    if (item.tagRing) item.tagRing.visible = true;
    item.flash = 1.0;
  }

  onHit(e, world) {
    const item = this.items.get(e?.s);
    if (!item) return;
    const speed = clamp(e?.v || 4, 1.5, 14);
    if (item.prop.kind === 'bell') {
      item.swingVel = clamp(speed * 0.85, 3.0, 9.5) * (Math.random() < 0.5 ? 1 : -1);
      item.flash = 1.0;
      Snd.sfx.land?.(6);
    } else if (item.prop.kind === 'target') {
      item.wobble = 1.0;
      item.flash = 1.0;
      if (item.tagRing) item.tagRing.visible = true;
      Snd.sfx.tick?.();
    } else if (item.prop.kind === 'chime') {
      item.swingVel = 5.2 * (item.idx % 2 ? -1 : 1);
      item.flash = 1.0;
      Snd.sfx.land?.(4 + (item.idx % 4));
    } else if (item.prop.kind === 'cup') {
      item.sparkle = 1.2;
      item.flash = 1.0;
    } else if (item.prop.kind === 'ring') {
      item.flash = 1.0;
      Snd.sfx.tick?.();
    } else if (item.prop.kind === 'icicle') {
      item.flash = 1.6;
      Snd.sfx.pure?.();
    }
    void world;
  }

  onRingPass(surf) {
    const item = this.items.get(surf);
    if (!item) return;
    item.flash = 1.4;
    Snd.sfx.coin?.();
  }

  onCupSink(surf) {
    const item = this.items.get(surf);
    if (!item) return;
    item.sparkle = 2.0;
    item.flash = 1.2;
    Snd.sfx.land?.(8);
  }

  update(dt, t) {
    this.t = t ?? this.t + dt;
    const cam = this.world?.R?.cam;
    const H = globalThis.innerHeight || 720;

    // spin display balls on the Stand counter
    for (let i = 0; i < this.pedestals.length; i++) {
      const p = this.pedestals[i];
      if (p.mesh) {
        p.mesh.rotation.y += dt * 1.15;
        p.mesh.position.y = p.unclaimed ? Math.sin(this.t * 3.2 + i) * 0.035 : 0;
        if (cam) p.mesh.frame(dt, cam, H);
      } else if (p.locked) {
        p.locked.rotation.y += dt * 0.45;
        if (p.qDisc && cam) p.qDisc.lookAt(cam.position);
      }
      if (p.halo.visible) {
        const sc = 1 + Math.sin(this.t * 4.5 + i) * 0.09;
        p.halo.scale.setScalar(sc);
      }
    }

    // animate interactive secret props
    for (const item of this.items.values()) {
      if (item.prop.kind === 'bell' || item.prop.kind === 'chime') {
        const k = item.prop.kind === 'bell' ? 28 : 22;
        const damp = item.prop.kind === 'bell' ? 2.4 : 1.9;
        item.swingVel += (-k * item.swing - damp * item.swingVel) * dt;
        item.swing = clamp(item.swing + item.swingVel * dt, -0.95, 0.95);
        if (item.pivot) item.pivot.rotation.z = item.swing + Math.sin(this.t * 1.6 + item.idx) * 0.035;
      }

      if (item.prop.kind === 'target' && item.pivot) {
        if (item.wobble > 0) {
          item.wobble = Math.max(0, item.wobble - dt * 1.5);
          item.pivot.rotation.x = Math.sin(item.wobble * Math.PI * 3.5) * item.wobble * 0.72;
        } else {
          item.pivot.rotation.x *= Math.exp(-8 * dt);
        }
      }

      if (item.flash > 0) {
        item.flash = Math.max(0, item.flash - dt * 1.8);
      }

      if (item.glowMat) {
        if (item.prop.kind === 'ring') {
          const base = 0.25 + 0.16 * Math.sin(this.t * 2.6 + item.idx);
          item.glowMat.emissiveIntensity = base + item.flash * 1.4;
          if (item.shimmerMat)
            item.shimmerMat.opacity = clamp(0.16 + 0.08 * Math.sin(this.t * 3) + item.flash * 0.55, 0.1, 0.85);
        } else if (item.prop.kind === 'target') {
          item.glowMat.emissive.set(item.tagged || item.flash > 0.05 ? '#ffd56b' : '#000000');
          item.glowMat.emissiveIntensity = item.flash * 0.7 + (item.tagged ? 0.14 : 0);
        } else if (item.prop.kind === 'icicle') {
          const base = 0.34 + 0.14 * Math.sin(this.t * 3.1);
          item.glowMat.emissiveIntensity = base + item.flash * 1.4;
          if (item.motes) {
            item.motes.rotation.y += dt * 1.4;
            item.motes.position.y = -0.18 + Math.sin(this.t * 2.4) * 0.04;
          }
        } else {
          item.glowMat.emissiveIntensity = 0.12 + item.flash * 1.2;
        }
      }

      if (item.sparks) {
        if (item.sparkle > 0) {
          item.sparkle = Math.max(0, item.sparkle - dt);
          item.sparks.visible = true;
          item.sparks.rotation.y += dt * 4.2;
          item.sparks.scale.setScalar(0.6 + Math.min(1, item.sparkle) * 0.6);
        } else {
          item.sparks.visible = false;
        }
      }
    }
  }

  standPos() {
    if (!this.standData) return null;
    const { x, y, z, yaw, name } = this.standData;
    return { x, y, z, yaw, name };
  }

  iciclePos() {
    if (!this.icicleData) return null;
    return { ...this.icicleData };
  }
}
