// Places remember. Where a ball was lost, where one told you its dream, where a dream came true: somebody chalks it on the ground.
// Come back with another ball and it goes quiet; throw there again and everybody knows what you are risking.
// Kept in save.marks: { kind: 'lost' | 'told' | 'true' | 'up' | 'left', id, name, col, place, p: [x, y, z], at, line }
// Mixed into Game.prototype by game.js, so `this` is the game.
import { THREE } from './render.js';
import { pick } from './util.js';
import { grow, storyOf } from './bond.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const MOST = 40,
  NEAR = 1.5;
const CHALK = { lost: '#fff8ea', told: '#ffd9e8', true: '#ffe27a', up: '#ffe27a', left: '#bfeee0' };
/** a chalk drawing on a square of nothing */
function drawing(m) {
  const n = 256,
    c = document.createElement('canvas'),
    x = c.getContext('2d');
  c.width = c.height = n;
  x.strokeStyle = x.fillStyle = CHALK[m.kind] || CHALK.lost;
  x.lineCap = 'round';
  /* chalk never draws a clean line: go round a few times, a little off each time */
  const shaky = (f, k = 3) => {
    for (let i = 0; i < k; i++) {
      x.globalAlpha = 0.34;
      x.lineWidth = 3 + Math.random() * 4;
      x.beginPath();
      f(() => (Math.random() - 0.5) * 5);
      x.stroke();
    }
    x.globalAlpha = 0.95;
  };
  const ring = (r, a0 = 0, a1 = 6.4) =>
    shaky((j) => {
      for (let a = a0; a <= a1; a += 0.2) x.lineTo(128 + Math.cos(a) * r + j(), 112 + Math.sin(a) * r + j());
    });
  if (m.kind === 'told')
    shaky((j) => {
      for (let t = 0; t <= 6.4; t += 0.16)
        x.lineTo(
          128 + 3.9 * 16 * Math.sin(t) ** 3 + j(),
          108 - 3.9 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) + j(),
        );
    });
  else ring(m.kind === 'left' ? 40 : 62);
  if (m.kind === 'lost') ring(17);
  if (m.kind === 'true' || m.kind === 'up')
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      shaky(
        (j) => (
          x.moveTo(128 + Math.cos(a) * 74 + j(), 112 + Math.sin(a) * 74 + j()),
          x.lineTo(128 + Math.cos(a) * 95 + j(), 112 + Math.sin(a) * 95 + j())
        ),
        2,
      );
    }
  x.font = `700 ${m.name.length > 12 ? 24 : 32}px "Zen Kaku Gothic New", sans-serif`;
  x.textAlign = 'center';
  x.fillText(m.name, 128, 238);
  /* worn by shoes */
  x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 700; i++) {
    x.globalAlpha = Math.random() * 0.8;
    x.fillRect(Math.random() * n, Math.random() * n, 1 + Math.random() * 3, 1 + Math.random() * 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const SAYS = {
  lost: (m) => [`This is where ${m.name} went.`, `Chalk. ${m.name}. I drew that.`, `Careful here. Ask ${m.name}.`],
  told: (m) => [`${m.name} told you its secret here, right?`],
  true: (m) => [`Here! ${m.name} did it here!`],
  up: (m) => [`I still look up when I walk past here. ${m.name}.`],
  left: (m) => [`${m.name} waited here for you. Right on that spot.`],
};
export const Marks = {
  /** p: where, if not under your feet */
  markPlace(kind, d, p, line = '') {
    if (!d?.name || d.house || !this.rules.story || this.sneak) return;
    const q = p || this.you.a.pos,
      y = this.phys.ground(q.x, q.y + 0.6, q.z, 0, 'crew');
    if (!Number.isFinite(y) || Math.abs(y - q.y) > 3) return;
    const S = this.save;
    /* favorite spots fill up: the next one goes beside the last, on the same floor */
    const others = (S.marks || []).filter((o) => o.place === this.place.name && !(o.kind === kind && o.id === d.id)),
      free = (x, z) => !others.some((o) => Math.hypot(o.p[0] - x, o.p[2] - z) < 1.1 && Math.abs(o.p[1] - y) < 1);
    let at = [q.x, y, q.z];
    for (let i = 0; i < 24 && !free(at[0], at[2]); i++) {
      const a = i * 2.4,
        r = 1.15 + i * 0.09,
        x = q.x + Math.cos(a) * r,
        z = q.z + Math.sin(a) * r,
        h = this.phys.ground(x, y + 0.6, z, 0, 'crew');
      if (Math.abs(h - y) < 0.12 && free(x, z)) at = [x, h, z];
    }
    const m = {
      kind,
      id: d.id,
      name: d.name,
      col: d.col[0],
      place: this.place.name,
      p: at.map((v) => +v.toFixed(2)),
      at: Date.now(),
      line,
    };
    /* one of each kind for a ball in a town is enough */
    S.marks = [...(S.marks || []).filter((o) => !(o.kind === kind && o.id === d.id && o.place === m.place)), m].slice(
      -MOST,
    );
    if (this.chalked) this.markSet();
  },
  markSet() {
    for (const c of this.chalked || []) {
      this.world.g.remove(c.q);
      c.q.material.map.dispose();
      c.q.material.dispose();
      c.q.geometry.dispose();
    }
    const was = new Map((this.chalked || []).map((c) => [c.m, c]));
    this.chalkFor = this.save;
    this.chalked = (this.save.marks || [])
      .filter((m) => m.place === this.place.name)
      .map((m) => {
        const [x, y, z] = m.p,
          g = (dx, dz) => this.phys.ground(x + dx, y + 0.5, z + dz, 0, 'crew'),
          h = [g(0.3, 0), g(-0.3, 0), g(0, 0.3), g(0, -0.3)],
          rough = Math.max(...h) - Math.min(...h),
          /* on a stair there is only room for a small one; on a slope it lies along the slope */
          s = rough > 0.35 ? 0.34 : 1.15,
          up = rough > 0.35 ? V(0, 1, 0) : V((h[1] - h[0]) / 0.6, 1, (h[3] - h[2]) / 0.6).normalize(),
          q = new THREE.Mesh(
            new THREE.PlaneGeometry(s, s),
            new THREE.MeshStandardMaterial({
              map: drawing(m),
              transparent: true,
              roughness: 1,
              depthWrite: false,
              polygonOffset: true,
              polygonOffsetFactor: -6,
            }),
          );
        q.quaternion.setFromUnitVectors(V(0, 0, 1), up);
        q.position.set(x, y + 0.012, z);
        q.receiveShadow = true;
        this.world.g.add(q);
        return { m, q, said: was.get(m)?.said, stay: 0 };
      });
  },
  markStep(dt) {
    if (this.sneak || !this.rules.story) return;
    if (this.chalkFor !== this.save) (this.chalked = this.chalked || []), this.markSet();
    const k = this.you,
      d = k.data,
      p = k.a.pos;
    this.onMark = null;
    for (const c of this.chalked) {
      const D = Math.hypot(p.x - c.m.p[0], p.z - c.m.p[2]);
      if (D > NEAR || Math.abs(p.y - c.m.p[1]) > 1) {
        c.stay = 0;
        continue;
      }
      if (!this.onMark || c.m.kind === 'lost') this.onMark = c.m;
      if (this.match || this.run || this.ui.open || this.cine || !d || d.house || k.st !== 'hand') continue;
      c.stay += dt;
      if (!c.said && c.stay > 0.8) {
        c.said = 1;
        this.ui.say(pick([this.juno, this.teo]).name, pick(SAYS[c.m.kind](c.m)), 4);
      }
      if (c.stay > 3.5 && !c.deep) {
        c.deep = 1;
        this.wishEvent(d, { type: 'near', what: 'mark', id: c.m.id, kind: c.m.kind, place: this.place.name });
        const s = storyOf(d);
        s.marks ||= [];
        const key = c.m.kind + c.m.id;
        if (c.m.id !== d.id && c.m.kind === 'lost' && !s.marks.includes(key)) {
          s.marks = [...s.marks, key].slice(-20);
          grow(d, { known: 1.5 });
          this.ui.say(d.name, `... So this is where ${c.m.name} went.`, 4.5);
          this.quiet(d, 'mark', `You showed ${d.name} where ${c.m.name} was lost.`);
        }
      }
    }
  },
  /** throwing from a place like that */
  markThrow() {
    const m = this.onMark,
      d = this.you.data;
    if (!m || m.kind !== 'lost' || !d || m.id === d.id || this.match || this.run || this.t - (this.markT ?? -99) < 40)
      return;
    this.markT = this.t;
    this.ui.say(
      pick([this.juno, this.teo]).name,
      pick([
        `Here? After ${m.name}?`,
        `You remember what happened to ${m.name}. Right?`,
        `${m.name} went from this exact spot. Just saying.`,
      ]),
      3.6,
    );
  },
  /** the label over a drawing you stand by */
  markLabel() {
    const m = this.onMark;
    if (!m || this.match || this.run) return null;
    const day = new Date(m.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
      t = {
        lost: `${m.name}, lost ${day}`,
        told: `${m.name} told you its dream, ${day}`,
        true: `${m.name}'s dream came true, ${day}`,
        up: `${m.name} ascended, ${day}`,
        left: `${m.name} waited here`,
      }[m.kind];
    return { t, p: V(m.p[0], m.p[1] + 0.25, m.p[2]) };
  },
};
