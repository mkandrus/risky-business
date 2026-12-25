// The cut-in, painted into the place instead of pasted onto the screen.
//
// One huge brush stroke sweeps across the wall the ball is heading for (or across the sky if there is no wall), and inside it are the
// thrower's own face (portrait.js): squeezed shut with the effort, then the eyes snap open. Palm trees, wires and people in front still
// cover it, because it is a thing in the world.
import { THREE } from '../render.js';
import { clamp, lerp, smooth } from '../util.js';
import { bristles, ink, P } from './ink.js';
import { Portrait, ROWS } from './portrait.js';
import { BRUSH, LAYER } from './marks.js';
const V = () => new THREE.Vector3(),
  A = V(),
  B = V(),
  C = V(),
  D = V(),
  UP = new THREE.Vector3(0, 1, 0);
const vert = /* glsl */ `uniform vec3 uU,uV; uniform float uBias; out vec2 v; void main(){ v=position.xy; vec3 w=modelMatrix[3].xyz+uU*position.x+uV*position.y; vec4 m=viewMatrix*vec4(w,1.); gl_Position=projectionMatrix*m;
 vec4 q=projectionMatrix*(m+vec4(0.,0.,min(uBias,-m.z*.5),0.)); if(q.w>.06&&gl_Position.w>.06) gl_Position.z=q.z/q.w*gl_Position.w; }`;
const frag = /* glsl */ `precision highp float; in vec2 v; out vec4 o; ${BRUSH}
uniform sampler2D tV; uniform float uGrow,uDry,uSeed,uAsp,uTime; uniform vec3 uA,uB,uInk,uLight; uniform vec2 uPan; uniform vec3 uRow;
void main(){ vec2 p=v; float x=p.x*.5+.5;
 // one long stroke, laid from left to right, dry at the far end
 float st=texture(tN,vec2(x*.32+uSeed,p.y*.23+uSeed*3.)).g,wob=texture(tN,vec2(x*.23+uSeed,.3)).r-.5; float y=p.y+wob*.16; float w=smoothstep(-.02,.16,x)*mix(1.,smoothstep(1.03,.70,x),.8);
 float d=w*.90-abs(y)+(st-.5)*.22; d=min(d,(uGrow*1.2-x)*uAsp+(st-.5)*1.6); d-=uDry*(st*1.5+.2)+smoothstep(.72,1.05,x)*st*.55; float back=min(w*1.02-abs(y-.03)+(st-.5)*.30,(uGrow*1.25-x)*uAsp+(st-.5)*1.4)-uDry*(st*1.5+.1);
 float al=edge(back); if(al<.01) discard;
 // behind the face: speed, in a few fat strokes of flat colour
 float sp=texture(tN,vec2(p.x*.055-uTime*.8,p.y*.30+uSeed)).g; vec3 bg=mix(uA,uB,edge(sp-.5)); bg=mix(bg,uLight,edge(sp-.79));
 // the face, one of the stills of its strip (row, how many, how near)
 vec2 q=(p+uPan)/uRow.z*.5+.5,in2=step(vec2(0.),q)*step(q,vec2(1.)); q.y=clamp(q.y,.004,.996); vec4 t=texture(tV,vec2(q.x,(q.y+uRow.x)/uRow.y)); bg=mix(bg,t.rgb*t.rgb*2.,t.a*in2.x*in2.y);
 o=vec4(mix(uInk,bg,edge(d)),al); }`;
class Pane {
  constructor(order) {
    const u = (v) => ({ value: v });
    this.u = {
      tN: u(bristles()),
      tV: u(null),
      uGrow: u(0),
      uDry: u(0),
      uSeed: u(0.2),
      uAsp: u(3),
      uTime: u(0),
      uBias: u(0.3),
      uU: u(V()),
      uV: u(V()),
      uPan: u(new THREE.Vector2()),
      uRow: u(new THREE.Vector3(0, ROWS, 1)),
      uA: u(ink(P.pink)),
      uB: u(ink(P.vermilion)),
      uInk: u(ink(P.ink)),
      uLight: u(ink(P.butter)),
    };
    const g = new THREE.PlaneGeometry(2, 2);
    this.mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: vert,
        fragmentShader: frag,
        uniforms: this.u,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = order;
    this.mesh.layers.set(LAYER);
    this.mesh.visible = false;
    this.t = 0;
    this.life = 0;
    this.k = null;
    this.key = '';
  }
  get on() {
    return this.life > 0;
  }
}
const SIDES = [0, 0.35, -0.35, 0.7, -0.7],
  HIGHS = [0.2, 0.32, 0.44];
export class CutIn {
  constructor(fx) {
    this.fx = fx;
    this.e = new Pane(5);
    this.face = new Portrait(fx.R);
    this.e.u.tV.value = this.face.tex;
    fx.group.add(this.e.mesh);
    this.last = -99;
    this.look = 1;
    this.spot = V();
  }
  stop(key) {
    const p = this.e;
    if (!p.on || (key && p.key !== key)) return;
    p.life = key ? Math.min(p.life, p.t + 0.1) : 0;
    if (!key) p.mesh.visible = false;
  }
  /** first: where the ball will hit, n: the way that surface faces, has: whether it hits anything */
  /** how many of the next moments of the flight a stroke here would sit behind or in front of. y: middle, 0..1 from the top */
  covers(way, x, y, w, h) {
    let n = 0;
    for (let i = 0; way && i < way.length; i += 3) {
      const q = this.fx.spot(D.set(way[i], way[i + 1], way[i + 2]));
      if (q.z > 0 && Math.abs(q.x - x) < w && Math.abs(q.y - y) < h) n++;
    }
    return n;
  }
  eyes(k, first, n, has, tier, key, way = null) {
    const fx = this.fx,
      p = this.e,
      u = p.u,
      R = fx.R,
      eye = R.cam.position,
      phys = fx.game.phys;
    p.k = k;
    p.look = fx.game.lookOf?.(k) || null;
    p.key = key;
    // looking the way the ball goes
    this.look = fx.spot(first).x < fx.spot(k.ball.position).x ? -1 : 1;
    p.t = 0;
    p.life = 0.72 + 0.14 * tier;
    u.uSeed.value = (u.uSeed.value + 0.37) % 1;
    u.uA.value = ink([P.pink, P.cobalt, P.vermilion][(p.turn = ((p.turn || 0) + 1) % 3)]);
    u.uB.value = ink([P.vermilion, P.pink, P.butter][p.turn]);
    u.uLight.value = ink([P.butter, P.sky, P.white][p.turn]);
    const tan = Math.tan((R.lens.fov * Math.PI) / 360),
      wide = fx.W / fx.H,
      e = R.cam.matrixWorld.elements;
    D.set(-e[8], -e[9], -e[10]); // the way you look
    let ok = false;
    if (has && Math.abs(n.y) < 0.4) {
      // painted on the wall itself, above where the ball will hit
      const far = first.distanceTo(eye),
        w = clamp(far * tan * Math.min(wide * 0.85, 0.92), 1.2, 7),
        h = w * 0.27;
      B.copy(UP).addScaledVector(n, -n.y).normalize();
      A.crossVectors(B, n).normalize();
      let best = 99;
      const pw = (w / (far * tan * wide)) * 0.5,
        ph = (h / (far * tan)) * 0.55;
      for (let up = 9; up > -4; up -= 0.35)
        for (const s of SIDES) {
          C.copy(first)
            .addScaledVector(B, up)
            .addScaledVector(A, s * w);
          const q = fx.spot(C),
            qx = q.x,
            qy = q.y;
          if (q.z < 0 || qy < 0.12 || qy > 0.5 || qx < 0.3 || qx > 0.7) continue;
          // where the eye is, a little lower or higher if most of the flight would be in front of it. The ball is nearer, so it draws on top
          const cost = this.covers(way, qx, qy, pw, ph) * 0.07 + Math.abs(qy - 0.33) * 3 + Math.abs(qx - 0.5);
          if (cost >= best) continue;
          let hits = 0;
          for (let i = 0; i < 6; i++) {
            const m = phys.near(
              C.x + A.x * w * ((i % 3) - 1) * 0.8 + B.x * h * (i < 3 ? 0.6 : -0.6),
              C.y + A.y * w * ((i % 3) - 1) * 0.8 + B.y * h * (i < 3 ? 0.6 : -0.6),
              C.z + A.z * w * ((i % 3) - 1) * 0.8 + B.z * h * (i < 3 ? 0.6 : -0.6),
              phys.now,
              'crew',
            );
            if (m.d < 0.45) hits++;
          }
          if (hits < 5) continue;
          best = cost;
          ok = true;
          this.spot.copy(C);
        }
      if (ok) {
        const t = -0.05;
        u.uU.value.copy(A).addScaledVector(B, t).multiplyScalar(w);
        u.uV.value.copy(B).addScaledVector(A, -t).multiplyScalar(h);
        p.mesh.position.copy(this.spot).addScaledVector(n, 0.05);
        // enough to clear a window sill, not enough to get in front of the ball
        u.uBias.value = 0.2;
      }
    }
    if (!ok) {
      // in the sky, far behind the roofs; or, in a street with no sky in it, hanging in the air in front of whatever is there
      const X = 0.5,
        pw = Math.min(wide * 0.85, 0.92) / wide / 2,
        ph = Math.min(wide * 0.85, 0.92) * 0.15;
      let Y = 0.2;
      for (const y of HIGHS) if (this.covers(way, X, y, pw, ph) < this.covers(way, X, Y, pw, ph)) Y = y;
      D.set(-e[8], -e[9], -e[10]);
      A.set(e[0], e[1], e[2]);
      B.set(e[4], e[5], e[6]);
      C.copy(D)
        .addScaledVector(A, (X * 2 - 1) * tan * wide)
        .addScaledVector(B, (1 - Y * 2) * tan)
        .normalize();
      let open = 0;
      for (let i = -1; i <= 1; i++) {
        const q = B.copy(C)
          .addScaledVector(A, i * 0.25)
          .normalize();
        open += phys.ray(eye.x, eye.y, eye.z, q.x, q.y, q.z, 50, phys.now, 0, 'view') >= 50 ? 1 : 0;
      }
      const at = open >= 2 ? 70 : clamp(has ? first.distanceTo(eye) * 0.9 : 9, 3, 14),
        w = at * tan * Math.min(wide * 0.85, 0.92),
        h = w * 0.27;
      p.mesh.position.copy(eye).addScaledVector(C, at);
      B.set(e[4], e[5], e[6]);
      u.uU.value.copy(A).addScaledVector(B, -0.06).multiplyScalar(w);
      u.uV.value.copy(B).addScaledVector(A, 0.06).multiplyScalar(h);
      u.uBias.value = 0.1;
    }
    u.uAsp.value = 3.7;
    this.last = fx.t;
    fx.sound.sweep(tier);
  }
  update(dt) {
    const p = this.e,
      u = p.u;
    if (!p.on) return this.prepare();
    p.t += dt;
    if (p.t >= p.life) {
      p.life = 0;
      p.mesh.visible = false;
      return;
    }
    p.mesh.visible = true;
    u.uTime.value += dt;
    u.uGrow.value = smooth(0, 0.13, p.t);
    u.uDry.value = smooth(0.24, 0, p.life - p.t) * 1.25;
    const z = clamp(p.t / p.life);
    this.face.draw(p.look, p.t, this.look);
    u.tV.value = this.face.tex;
    u.uRow.value.set(this.face.row, ROWS, this.face.near);
    u.uPan.value.set(lerp(-0.2, 0.04, 1 - (1 - z) ** 2) + this.face.shake, 0);
  }
  /** between throws: the pictures of you, of whoever is up, and of everybody else in the street, one small step a frame */
  prepare() {
    const { fx, face } = this,
      g = fx.game;
    if (!fx.lively || !fx.T.cutins || g.kids.some((k) => k.p?.wind || k.st === 'fly')) return;
    const list = [];
    for (const k of new Set([fx.me, g.match?.cur, ...g.kids])) {
      const look = k && g.lookOf?.(k);
      if (look) list.push([look, 1], [look, -1]);
    }
    face.prepare(list);
  }
  dispose() {
    this.face.dispose();
  }
}
