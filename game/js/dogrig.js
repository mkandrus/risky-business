// A dog's body: fur, bones and gaits. What it wants is in dogs.js. Nothing is a recorded clip. A planted paw stays where it is on the ground until it
// lifts, and the legs reach for it, so no dog slides. Coats and proportions come from a file made by a script, one per dog.
import { THREE } from './render.js';
import { clamp, damp, lerp, smooth, angleDiff, TAU } from './util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  Q = () => new THREE.Quaternion(),
  X = V(1, 0, 0),
  Y = V(0, 1, 0),
  Z = V(0, 0, 1);
const LEGS = ['HL', 'FL', 'HR', 'FR'];
/* where in the stride each paw comes down (hind left, front left, hind right, front right), and how much of the stride it stays down */
const GAITS = {
  walk: { off: [0, 0.25, 0.5, 0.75], duty: 0.64 },
  trot: { off: [0, 0.5, 0.5, 0], duty: 0.45 },
  gallop: { off: [0, 0.58, 0.1, 0.48], duty: 0.29 },
  bound: { off: [0, 0.47, 0.03, 0.51], duty: 0.31 },
};
const bytes = (s, T) => {
  const b = atob(s),
    a = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
  return new T(a.buffer);
};
// ---------- fur ----------
/* a block of space filled with hairs: r how far to the nearest hair, g which hair it is, b slow noise. It repeats without a seam, so no dog needs unwrapping */
let HAIR;
const hair = () => {
  if (HAIR) return HAIR;
  const N = 64,
    C = 16,
    S = N / C,
    d = new Uint8Array(N * N * N * 4);
  let s = 7;
  const r = () => ((s = (s * 16807) % 2147483647), s / 2147483647),
    P = Array.from({ length: C ** 3 }, () => [r(), r(), r(), r()]),
    L = Array.from({ length: 4 ** 3 }, () => r()),
    low = (x, y, z) => {
      const i = [x, y, z].map((v) => Math.floor((v / N) * 4)),
        f = [x, y, z].map((v, k) => smooth(0, 1, (v / N) * 4 - i[k]));
      let o = 0;
      for (let k = 0; k < 8; k++) {
        const q = [k & 1, (k >> 1) & 1, k >> 2],
          w = q.reduce((a, b, j) => a * (b ? f[j] : 1 - f[j]), 1);
        o += w * L[((i[0] + q[0]) % 4) + ((i[1] + q[1]) % 4) * 4 + ((i[2] + q[2]) % 4) * 16];
      }
      return o;
    };
  for (let z = 0, o = 0; z < N; z++)
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++, o += 4) {
        const c = [x, y, z].map((v) => Math.floor(v / S));
        let b = 9,
          id = 0;
        for (let k = 0; k < 27; k++) {
          const e = [(k % 3) - 1, (((k / 3) | 0) % 3) - 1, ((k / 9) | 0) - 1],
            g = c.map((v, j) => v + e[j]),
            p = P[((g[0] + C) % C) + ((g[1] + C) % C) * C + ((g[2] + C) % C) * C * C],
            l = Math.hypot((g[0] + p[0]) * S - x, (g[1] + p[1]) * S - y, (g[2] + p[2]) * S - z) / S;
          if (l < b) (b = l), (id = p[3]);
        }
        d[o] = Math.min(255, b * 255);
        d[o + 1] = id * 255;
        d[o + 2] = low(x, y, z) * 255;
        d[o + 3] = 255;
      }
  const t = (HAIR = new THREE.Data3DTexture(d, N, N, N));
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.unpackAlignment = 1;
  t.dispose = () => {}; /* kept from place to place */
  t.needsUpdate = true;
  return t;
};
const PUSH = `attribute vec3 comb; attribute float len; attribute vec4 mask; uniform float uN,uLay,uLong; uniform vec3 uSway;
vec3 grow(float h){ return (normal*(1.-uLay*h)+comb*uLay*1.15*h+uSway*h*h)*len*uLong*h; }`;
const furMat = (c, u) => {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, envMapIntensity: 1 });
  m.alphaToCoverage = true;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\n${PUSH}\nvarying vec3 vR,vNo,vCo; varying vec4 vK; varying float vH,vLe;`,
      )
      .replace(
        '#include <begin_vertex>',
        `float hh=1.-float(gl_InstanceID)/max(uN-1.,1.); vec3 transformed=position+grow(hh); vR=position; vK=mask; vH=hh; vLe=len; vNo=normal; vCo=normalize(comb+vec3(0.,1e-4,0.));`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nprecision highp sampler3D; uniform sampler3D uHair; uniform vec3 uBase,uOne,uTwo,uBare,uPale; uniform vec4 uCoat; uniform float uCurl,uN,uDeep; varying vec3 vR,vNo,vCo; varying vec4 vK; varying float vH,vLe;`,
      )
      .replace(
        '#include <color_fragment>',
        /* uCoat: hairs per metre, locks per metre, how much locks stand out, thickness */
        `vec3 fn=normalize(vNo),t1=normalize(cross(fn,vec3(.31,.2,.93))),t2=cross(fn,t1);
 float low=texture(uHair,vR*3.1).b, ph=low*31.+dot(vR,vec3(47.,39.,43.)); vec3 swirl=(t1*sin(ph+vH*4.6)+t2*cos(ph+vH*4.6))*uCurl*vH;
 vec3 q=vR+swirl; vec4 hr=texture(uHair,q*uCoat.x); vec3 lp=vR+swirl*.6;
#ifndef SOFT
 lp-=vCo*dot(vR-vec3(0.,.25,0.),vCo)*.62;
#endif
 lp*=uCoat.y; float lk=texture(uHair,lp).r,l1=lk,l2=lk; if(uN>6.){ l1=texture(uHair,lp+t1*.02).r; l2=texture(uHair,lp+t2*.02).r; }
 float tuft=smoothstep(.016,.032,vLe); float tall=clamp(1.12-lk*lk*1.7*uCoat.z*tuft-(1.-hr.g)*.24,.12,1.), left=1.-vH/tall, rad=uCoat.w*pow(max(left,0.),.36), fw=fwidth(hr.r)+.02;
 float al=vH<.001?1.:(left<=0.?0.:clamp((rad-hr.r)/fw+.5,0.,1.)); if(al<.12) discard; diffuseColor.a=al;
 float jag=mix(.22,1.,smoothstep(.005,.016,vLe)), j=((hr.g-.5)*.42+(low-.5)*.30)*jag, w1=smoothstep(.36,.64,vK.x+j), w2=smoothstep(.36,.64,vK.y+j);
#ifdef SOFT
 w1=clamp(vK.x*(.75+hr.g*.5),0.,1.); w2=clamp(vK.y*(.7+hr.g*.6),0.,1.);
#endif
 vec3 warm=mix(uBase,uPale,clamp(vK.w+(low-.5)*.5*jag+(hr.g-.5)*.35*jag,0.,1.));
#ifndef SOFT
 w2*=1.-.75*jag*step(.88,hr.g)*(1.-smoothstep(.75,1.,vK.y)*.6);
#endif
 vec3 cc=mix(warm,uTwo,w2);
#ifdef SOFT
 cc=mix(mix(uBase,uOne,w1),uTwo,w2);
#else
 cc=mix(cc,uOne,w1);
#endif
 float deep=smoothstep(DEEP0,DEEP1,vLe); cc*=mix(1.,mix(uDeep,1.08,smoothstep(0.,.85,vH/tall)),deep)*(.90+.22*hr.g)*mix(1.,mix(1.05,mix(.62,1.,uDeep),lk),uCoat.z*tuft*deep);
 diffuseColor.rgb=mix(cc,uBare,smoothstep(.1,.9,vK.z));`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `vec3 gb=(t1*(l1-lk)+t2*(l2-lk))*2.6*uCoat.z*tuft*deep+(t1*(hr.g-.5)+t2*(fract(hr.g*7.3)-.5))*.28*deep; normal=normalize(normal+mat3(viewMatrix)*(uTurn*gb));`,
      )
      .replace(
        '#include <opaque_fragment>',
        /* light that comes through the tips, against the sky */
        `float edge=pow(1.-saturate(dot(normalize(vViewPosition),normal)),2.5); outgoingLight+=diffuseColor.rgb*edge*.34*vH*(reflectedLight.indirectDiffuse/max(diffuseColor.rgb,vec3(.03)));\n#include <opaque_fragment>`,
      )
      .replace('varying float vH,vLe;', 'varying float vH,vLe; uniform mat3 uTurn;');
    if (c.soft) s.fragmentShader = '#define SOFT\n' + s.fragmentShader;
    s.fragmentShader =
      (c.soft ? '#define DEEP0 0.\n#define DEEP1 .012\n' : '#define DEEP0 .009\n#define DEEP1 .026\n') +
      s.fragmentShader;
  };
  m.customProgramCacheKey = () => 'fur' + (c.soft ? 1 : 0);
  return m;
};
/* a sculpted dog: colours and bumps come from pictures, and a few thin layers of short fuzz soften the outline */
const skinMat = (d, u) => {
  const pic = (src, srgb) => {
      const t = new THREE.TextureLoader().load(src);
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    },
    m = new THREE.MeshStandardMaterial({ map: pic(d.map, 1), normalMap: pic(d.nor), roughness: 1, metalness: 0 });
  m.alphaToCoverage = true;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${PUSH}\nvarying vec3 vR; varying float vH,vLe,vG;`)
      .replace(
        '#include <begin_vertex>',
        'float hh=1.-float(gl_InstanceID)/max(uN-1.,1.); vec3 transformed=position+grow(hh); vR=position; vH=hh; vLe=len; vG=mask.x;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nprecision highp sampler3D; uniform sampler3D uHair; uniform vec4 uCoat; uniform float uDeep; varying vec3 vR; varying float vH,vLe,vG;',
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
 vec4 hr=texture(uHair,vR*uCoat.x); float tall=.5+.5*hr.g, left=1.-vH/tall, fw=fwidth(hr.r)+.02;
 float al=vH<.001?1.:(left<=0.||vLe<.0006?0.:clamp((uCoat.w*pow(max(left,0.),.36)-hr.r)/fw+.5,0.,1.)); if(al<.12) discard; diffuseColor.a=al;
 float fuzz=smoothstep(.001,.006,vLe); diffuseColor.rgb*=mix(1.,mix(uDeep,1.1,smoothstep(0.,.8,vH/tall))*(.92+.16*hr.g),fuzz);`,
      )
      .replace('float roughnessFactor = roughness;', 'float roughnessFactor = clamp(vG,.05,1.);');
  };
  m.customProgramCacheKey = () => 'dogskin';
  return m;
};
const bitsMat = () => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float gloss; varying float vG;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=gloss;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vG;')
      .replace('float roughnessFactor = roughness;', 'float roughnessFactor = max(vG,.03);')
      /* dark eyes stay dark: snow and sky all round would turn them grey */
      .replace(
        '#include <lights_fragment_end>',
        '#include <lights_fragment_end>\nif(vG<.1) { reflectedLight.indirectSpecular*=.015; reflectedLight.directSpecular*=.1; reflectedLight.indirectDiffuse=diffuseColor.rgb*(.25+dot(reflectedLight.indirectDiffuse,vec3(.4))/max(dot(diffuseColor.rgb,vec3(.333)),.02)); }',
      )
      .replace('#include <color_fragment>', 'diffuseColor.rgb*=pow(vColor.rgb*4.,vec3(2.2));');
  };
  m.customProgramCacheKey = () => 'dogbits';
  return m;
};
const geo = (d, fur) => {
  const g = fur ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry(),
    at = (n, a, k, norm) => g.setAttribute(n, new THREE.BufferAttribute(a, k, norm)),
    p = bytes(d.p, Int16Array);
  at(
    'position',
    Float32Array.from(p, (v) => v / 30000),
    3,
  );
  at('normal', bytes(d.n, Int8Array), 3, true);
  at('skinIndex', bytes(d.k, Uint8Array), 4);
  at('skinWeight', bytes(d.w, Uint8Array), 4, true);
  if (d.uv) at('uv', bytes(d.uv, Uint16Array), 2, true);
  if (fur) {
    at('comb', bytes(d.c, Int8Array), 3, true);
    at(
      'len',
      Float32Array.from(bytes(d.l, Uint8Array), (v) => v / 4000),
      1,
    );
    at('mask', bytes(d.m, Uint8Array), 4, true);
    g.instanceCount = 1;
  } else {
    at('color', bytes(d.c, Uint8Array), 3, true);
    at('gloss', bytes(d.g, Uint8Array), 1, true);
  }
  g.setIndex(new THREE.BufferAttribute(bytes(d.i, Uint16Array), 1));
  return g;
};
const HEAD = new Set('head jaw tongue lidL lidR earL earL2 earR earR2 browL browR'.split(' '));
const STAND = {
  hy: 0,
  cy: 0,
  hz: 0,
  cz: 0,
  roll: 0,
  curl: 0,
  arch: 0,
  np: 0,
  hp: 0,
  hr: 0,
  jaw: 0,
  tongue: 0,
  tail: 0,
  wag: 0.25,
  wf: 1.2,
  ear: 0,
  lid: 0,
  sink: 0,
};
/* poses in shares of the leg length. feet: where each paw goes from its place under the body, [out, up, ahead], and up only counts when it is lifted */
const POSES = {
  stand: {},
  sit: {
    hy: -0.62,
    cy: 0.03,
    hz: 0.16,
    np: -0.12,
    feet: { HL: [0.12, 0, 0.62], HR: [0.12, 0, 0.62], FL: [0, 0, -0.05], FR: [0, 0, -0.05] },
  },
  lie: { hy: -0.63, cy: -0.6, feet: { HL: [0.18, 0, 0.45], HR: [0.18, 0, 0.45], FL: [0, 0, 0.8], FR: [0, 0, 0.8] } },
  belly: {
    roll: Math.PI,
    np: 0.25,
    jaw: 0.5,
    tongue: 0.8,
    wag: 0.8,
    wf: 2.4,
    ear: -0.4,
    air: { HL: [0.35, 0.42, 0.15], HR: [0.35, 0.42, 0.15], FL: [0.05, 0.5, 0.15], FR: [0.05, 0.42, 0.25] },
  },
  bow: {
    cy: -0.55,
    hy: 0.06,
    np: -0.5,
    jaw: 0.5,
    tongue: 0.6,
    wag: 1.1,
    wf: 3.4,
    ear: 0.6,
    feet: { FL: [0.1, 0, 0.75], FR: [0.1, 0, 0.75], HL: [0, 0, -0.1], HR: [0, 0, -0.1] },
  },
  stretch: {
    cy: -0.5,
    hy: 0.1,
    np: -0.9,
    jaw: 0.9,
    lid: 0.8,
    ear: -0.7,
    wag: 0.1,
    feet: { FL: [0, 0, 1.0], FR: [0, 0, 0.9], HL: [0, 0, -0.25], HR: [0, 0, -0.2] },
  },
  sniff: { np: 1.0, cy: -0.08, tail: -0.1, ear: 0.3, wag: 0.35, wf: 1.6 },
  dig: { cy: -0.3, hy: 0.05, np: 0.75, tail: 0.5, wag: 0.8, wf: 3, ear: 0.4 },
  point: { np: 0.25, tail: 0.35, wag: 0, ear: 1, cz: 0.08, air: { FR: [0, 0.42, 0.12] } },
  guilty: { cy: -0.1, hy: -0.12, np: 0.55, ear: -1, tail: -1, wag: 0.12, wf: 1.8, lid: 0.35 },
  scratch: {
    hy: -0.62,
    hz: 0.16,
    np: -0.1,
    hr: 0.5,
    lid: 0.6,
    feet: { HR: [0.12, 0, 0.62], FL: [0, 0, 0], FR: [0.1, 0, 0] },
    air: { HL: [0.5, 0.75, 0.75] },
  },
  timid: { cy: -0.12, hy: -0.2, np: 0.3, ear: -1, tail: -1, wag: 0, air: { FR: [0, 0.4, 0.1] } },
  tug: {
    cy: -0.32,
    hy: -0.12,
    hz: -0.25,
    cz: -0.2,
    np: -0.1,
    jaw: 0.25,
    wag: 1,
    wf: 3.6,
    ear: 0.3,
    feet: { FL: [0.1, 0, 0.5], FR: [0.1, 0, 0.5], HL: [0.1, 0, 0.1], HR: [0.1, 0, 0.1] },
  },
  pant: {
    hy: -0.63,
    cy: -0.6,
    jaw: 0.95,
    tongue: 1,
    wag: 0.5,
    wf: 1.6,
    feet: { HL: [0.3, 0, 0.35], HR: [0.3, 0, 0.35], FL: [0.05, 0, 0.8], FR: [0.05, 0, 0.8] },
  },
  lean: { np: -0.15, lid: 0.75, ear: -0.6, wag: 0.9, wf: 2.4, jaw: 0.35, tongue: 0.5, curl: 0.2 },
};
const _m = new THREE.Matrix4(),
  _v = V(),
  _q = Q();
export class DogRig {
  constructor(R, d, c) {
    Object.assign(this, {
      R,
      d,
      c,
      t: Math.random() * 9,
      ph: Math.random(),
      pos: V(),
      yaw: 0,
      spin: 0,
      v: 0,
      body: { ...STAND },
      pose: 'stand',
      extra: {},
      gait: 'walk',
      off: [...GAITS.walk.off],
      duty: 0.64,
      gz: [0, 0],
      look: null,
      gaze: [0, 0],
      blink: 1,
      bark: 0,
      shake: 0,
      lift: 0,
      deep: 0,
      acc: V(),
      last: V(),
      sway: V(),
      tilt: 0,
      size: c.size || 1,
      lap: 0,
      foot: null,
    });
    const J = (this.J = Object.fromEntries(Object.entries(d.joints).map(([k, v]) => [k, V(...v)])));
    this.root = new THREE.Group();
    this.flip = new THREE.Group();
    this.root.add(this.flip);
    this.root.scale.setScalar(this.size);
    this.b = d.bones.map((n) => {
      const b = new THREE.Bone();
      b.name = n;
      b.matrixAutoUpdate = false;
      this.flip.add(b);
      return b;
    });
    this.i = Object.fromEntries(d.bones.map((n, i) => [n, i]));
    this.rest = d.bones.map((n) => (J[n] || J.head).clone());
    d.bones.forEach((n, i) => n === 'lidR' && this.rest[i].copy(J.lidR));
    const sk = new THREE.Skeleton(
      this.b,
      this.rest.map((p) => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z)),
    );
    const col = (h) => ({ value: new THREE.Color(h) });
    this.u = {
      uHair: { value: hair() },
      uN: { value: 16 },
      uLay: { value: c.lay ?? 0.6 },
      uSway: { value: V() },
      uBase: col(c.base),
      uOne: col(c.one),
      uTwo: col(c.two),
      uBare: col(c.bare || '#7a3a3c'),
      uPale: col(c.pale || c.base),
      uCoat: { value: new THREE.Vector4(...c.coat) },
      uCurl: { value: c.curl || 0 },
      uLong: { value: c.long || 1 },
      uDeep: { value: c.deep || 0.5 },
      uTurn: { value: new THREE.Matrix3() },
    };
    const g = geo(d.fur, true),
      f = (this.fur = new THREE.SkinnedMesh(g, d.map ? skinMat(d, this.u) : furMat(c, this.u))),
      e = (this.bits = new THREE.SkinnedMesh(geo(d.bits), bitsMat()));
    const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    dm.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\n' + PUSH)
        .replace('#include <begin_vertex>', '#include <beginnormal_vertex>\nvec3 transformed=position+grow(.04);');
    };
    f.customDepthMaterial = dm;
    f.onBeforeShadow = () => (g.instanceCount = 1);
    f.onAfterShadow = () => (g.instanceCount = this.u.uN.value);
    this.sphere = new THREE.Sphere(V(), 0.75);
    for (const m of [f, e]) {
      m.bind(sk, new THREE.Matrix4());
      m.castShadow = m.receiveShadow = true;
      m.boundingSphere = this.sphere;
      m.computeBoundingSphere = () => {};
      this.flip.add(m);
    }
    this.sk = sk;
    /* leg lengths, and where each paw stands under the body */
    this.leg = {};
    for (const n of LEGS) {
      const [a, b, k, p] = [...'abcd'].map((q) => J[n + q]);
      this.leg[n] = {
        a: b.distanceTo(a),
        b: k.distanceTo(b),
        m: p.clone().sub(k),
        home: V(p.x, 0, p.z),
        up: p.y,
        reach: b.distanceTo(a) + k.distanceTo(b),
        front: n[0] === 'F',
        s: Math.sign(p.x),
      };
    }
    this.H = J.FLa.y; /* leg length, the yardstick for speed and poses */
    this.span = J.FLa.z - J.HLa.z;
    this.feet = Object.fromEntries(
      LEGS.map((n) => [n, { at: V(), from: V(), to: V(), u: 1, up: 0, stance: true, g: 0, air: V(), aw: 0 }]),
    );
    this.ears = ['L', 'R'].map(() => ({ x: 0, z: 0, vx: 0, vz: 0 }));
    this.tl = [0, 1, 2, 3].map(() => ({ x: 0, y: 0, vx: 0, vy: 0 }));
    R.scene.add(this.root);
  }
  toWorld(v, o = v) {
    const s = Math.sin(this.yaw),
      c = Math.cos(this.yaw),
      k = this.size,
      x = v.x * k,
      z = v.z * k;
    return o.set(this.pos.x + x * c + z * s, this.pos.y + v.y * k, this.pos.z - x * s + z * c);
  }
  toLocal(v, o = v) {
    const s = Math.sin(this.yaw),
      c = Math.cos(this.yaw),
      k = 1 / this.size,
      x = (v.x - this.pos.x) * k,
      z = (v.z - this.pos.z) * k;
    return o.set(x * c - z * s, (v.y - this.pos.y) * k, x * s + z * c);
  }
  /** put it somewhere at once */
  place(x, y, z, yaw) {
    this.pos.set(x, y, z);
    this.last.copy(this.pos);
    this.yaw = yaw;
    for (const n of LEGS) {
      const f = this.feet[n];
      this.toWorld(this.leg[n].home, f.at);
      f.at.y = f.g = this.ground(f.at.x, f.at.z);
      f.u = 1;
      f.stance = true;
    }
  }
  ground(x, z) {
    const y = this.floor ? this.floor(x, this.pos.y, z) : this.pos.y;
    return Math.abs(y - this.pos.y) < 0.5 ? y : this.pos.y;
  }
  home(n, o) {
    const l = this.leg[n],
      p = POSES[this.pose].feet?.[n];
    o.copy(l.home);
    if (p) (o.x += p[0] * this.H * l.s), (o.z += p[2] * this.H);
    return o;
  }
  // ---------- paws ----------
  gaits(dt) {
    const v = this.v,
      H = this.H * this.size,
      go = v > 0.06,
      k = v / Math.sqrt(9.8 * H),
      deep = this.deep > 0.4;
    /* the change of gait comes at the same Froude number in every dog, so short legs hurry */
    const G = (this.gait =
        deep && k > 0.75
          ? 'bound'
          : k > (this.gait === 'gallop' ? 1.65 : 1.9)
            ? 'gallop'
            : k > (this.gait === 'trot' ? 0.6 : 0.72)
              ? 'trot'
              : 'walk'),
      g = GAITS[G];
    const T =
      (G === 'walk'
        ? 0.62 - 0.2 * clamp(k / 0.7)
        : G === 'trot'
          ? 0.44 - 0.1 * clamp((k - 0.6) / 1.2)
          : G === 'bound'
            ? 0.46
            : 0.4 - 0.05 * clamp((k - 1.7) / 1.5)) * Math.sqrt(H / 0.24);
    this.T = T;
    this.duty = damp(this.duty, g.duty, 7, dt);
    for (let i = 0; i < 4; i++)
      this.off[i] = (this.off[i] + (((g.off[i] - this.off[i] + 1.5) % 1) - 0.5) * (1 - Math.exp(-7 * dt)) + 1) % 1;
    if (go) this.ph = (this.ph + dt / T) % 1;
    this.go = damp(this.go || 0, go ? 1 : 0, 9, dt);
    const s = Math.sin(this.yaw),
      c = Math.cos(this.yaw),
      P = POSES[this.pose];
    let moving = 0;
    for (const n of LEGS) moving += this.feet[n].u < 1 ? 1 : 0;
    LEGS.forEach((n, i) => {
      const f = this.feet[n],
        l = this.leg[n],
        air = this.airOf?.[n] || P.air?.[n];
      f.aw = damp(f.aw, air ? 1 : 0, 9, dt);
      if (air) {
        /* a lifted paw goes with the body */
        const y =
          (this.pose === 'belly' ? this.J.root.y * 0.9 - (air[1] * H) / this.size : air[1] * this.H) +
          (air[3] || 0) * this.H;
        _v.set(l.home.x + air[0] * this.H * l.s, y, l.home.z + air[2] * this.H);
        (f.air.x = damp(f.air.x, _v.x, 14, dt)),
          (f.air.y = damp(f.air.y, _v.y, 14, dt)),
          (f.air.z = damp(f.air.z, _v.z, 14, dt));
        if (this.pose === 'belly') return;
      } else if (f.aw < 0.02) this.toLocal(_v.copy(f.at), f.air);
      if (go) {
        const p = (this.ph + this.off[i]) % 1,
          st = p < this.duty;
        if (st) {
          if (!f.stance) {
            f.stance = true;
            f.u = 1;
            f.at.set(f.to.x, f.g, f.to.z);
            this.onstep?.(f.at, l, this.yaw);
          }
        } else {
          if (f.stance || f.free) {
            f.stance = f.free = false;
            f.from.copy(f.at);
          }
          const u = (p - this.duty) / (1 - this.duty),
            left = (1 - u) * (1 - this.duty) * T,
            yw = this.yaw + this.spin * left,
            q = this.home(n, _v).multiplyScalar(this.size),
            ahead = v * (left + this.duty * T * 0.5);
          /* where it will come down: under the shoulder as that will be half way through the next step */
          const mx = this.pos.x + Math.sin(this.yaw + this.spin * left * 0.5) * ahead,
            mz = this.pos.z + Math.cos(this.yaw + this.spin * left * 0.5) * ahead,
            x = mx + q.x * Math.cos(yw) + q.z * Math.sin(yw),
            z = mz - q.x * Math.sin(yw) + q.z * Math.cos(yw);
          if (u < 0.7 || !f.known) {
            f.to.set(x, 0, z);
            if (((this.tick = (this.tick || 0) + 1) & 3) === 0 || !f.known || u > 0.55) f.g = this.ground(x, z);
            f.known = 1;
          }
          f.u = Math.min(0.999, u);
          const e = smooth(0, 1, u);
          f.at.lerpVectors(f.from, f.to, e);
          f.at.y =
            lerp(f.from.y, f.g, e) +
            Math.sin(Math.PI * Math.pow(u, 0.85)) *
              H *
              (G === 'walk' ? 0.2 : G === 'trot' ? 0.27 : 0.34) *
              (deep ? 1.5 : 1) +
            Math.max(0, f.g - f.from.y) * Math.sin(Math.PI * u) * 0.6;
        }
        return;
      }
      /* standing: a paw that is no longer where it should be takes a small step, one or two at a time */
      const h = this.toWorld(this.home(n, _v));
      if (f.u >= 1) {
        const far = Math.hypot(h.x - f.at.x, h.z - f.at.z);
        f.stance = true;
        if (far > H * (this.settle > 0 ? 0.08 : 0.24) && moving < 2) {
          moving++;
          f.u = 0;
          f.from.copy(f.at);
        }
      }
      if (f.u < 1) {
        if (!f.stance && !f.idle) f.from.copy(f.at), (f.u = 0);
        f.idle = f.stance = true;
        f.u = Math.min(1, f.u + dt / 0.2);
        f.to.copy(h);
        f.g = this.ground(h.x, h.z);
        const e = smooth(0, 1, f.u);
        f.at.lerpVectors(f.from, f.to, e);
        f.at.y = lerp(f.from.y, f.g, e) + Math.sin(Math.PI * f.u) * H * 0.16;
        if (f.u === 1) (f.idle = false), this.onstep?.(f.at, l, this.yaw);
      }
      f.free = true;
    });
  }
  bone(n, p, q, k = 1) {
    const i = this.i[n];
    this.b[i].matrix.compose(p, q, _v.setScalar((HEAD.has(n) ? this.c.head || 1 : 1) * k));
    return i;
  }
  limb(n, hipP, bodyQ, restBody) {
    const L = this.leg[n],
      f = this.feet[n],
      J = this.J,
      sw = f.stance ? 0 : Math.sin(Math.PI * clamp(f.u)) * this.go,
      fr = L.front;
    const t = this.toLocal(f.at, (this._t ||= V()));
    t.lerp(f.air, f.aw);
    const lifted = Math.max(sw, f.aw),
      a = (this._a ||= V())
        .copy(J[n + 'a'])
        .sub(restBody)
        .applyQuaternion(bodyQ)
        .add(hipP);
    /* the shoulder blade swings with the leg and gives the front legs half their reach */
    const rel = clamp((t.z - a.z) / this.H, -1.2, 1.4),
      home = (L.home.z - J[n + 'a'].z) / this.H;
    if (fr) (a.z += (rel - home) * this.H * 0.17), (a.y -= Math.abs(rel - home) * this.H * 0.03);
    const d = (this._d ||= V()).set(t.x, t.y + L.up, t.z);
    /* the part above the paw: upright under load, tipped forward as the leg trails, folded in the air */
    const tip = fr
        ? clamp(-(rel - home) * 0.75, -0.35, 0.7) + sw * 1.15 + f.aw * (this.pose === 'belly' ? 1.6 : 1)
        : clamp(-(rel - home) * 0.55, -0.55, 0.45) -
          sw * 0.25 +
          (this.pose === 'sit' || this.pose === 'lie' ? 1.05 * (1 - f.aw) : 0) * clamp(-this.body.hy / this.H / 0.5),
      mq = (this._mq ||= Q()).setFromAxisAngle(X, tip),
      c = (this._c ||= V()).copy(L.m).negate().applyQuaternion(mq).add(d);
    const max = (L.a + L.b) * 0.995,
      ac = (this._ac ||= V()).copy(c).sub(a);
    let D = ac.length();
    if (D > max) {
      c.copy(a).addScaledVector(ac, max / D);
      ac.setLength((D = max));
    }
    ac.divideScalar(D || 1);
    const ca = clamp((L.a * L.a + D * D - L.b * L.b) / (2 * L.a * D), -1, 1),
      pole = (this._p ||= V()).set(L.s * 0.18, 0.1, fr ? -1 : 1);
    pole.addScaledVector(ac, -pole.dot(ac)).normalize();
    const b = (this._b ||= V())
      .copy(a)
      .addScaledVector(ac, L.a * ca)
      .addScaledVector(pole, L.a * Math.sqrt(1 - ca * ca));
    const seg = (name, r0, r1, p0, p1) => {
      const u = (this._u ||= V()).copy(r1).sub(r0).normalize().applyQuaternion(bodyQ),
        w = (this._w ||= V()).copy(p1).sub(p0).normalize();
      this.bone(name, p0, _q.setFromUnitVectors(u, w).multiply(bodyQ));
    };
    seg(n + 'a', J[n + 'a'], J[n + 'b'], a, b);
    seg(n + 'b', J[n + 'b'], J[n + 'c'], b, c);
    seg(n + 'c', J[n + 'c'], J[n + 'd'], c, d);
    const toe = (this._e ||= Q()).setFromAxisAngle(
      X,
      sw * (fr ? 1.25 : 0.9) + f.aw * 0.9 + (f.stance && this.go > 0.5 ? clamp(-(rel - home) - 0.35, 0, 0.5) * 0.7 : 0),
    );
    this.bone(n + 'd', d, toe);
    /* how far this leg falls short: the body comes down to it */
    return f.stance && f.aw < 0.1 ? D : 0;
  }
  update(dt, cam) {
    const B = this.body,
      J = this.J,
      H = this.H,
      P = POSES[this.pose];
    this.t += dt;
    this.settle = this.pose !== this.was ? 0.8 : (this.settle || 0) - dt;
    this.was = this.pose;
    const k = this.pose === 'belly' || B.roll > 0.3 ? 5.5 : 8;
    for (const n in STAND) {
      let v = (P[n] ?? STAND[n]) + (this.extra[n] || 0);
      if (n === 'hy' || n === 'cy' || n === 'hz' || n === 'cz') v *= H;
      B[n] = damp(B[n], v, n === 'jaw' ? 16 : n === 'ear' ? 12 : k, dt);
    }
    this.gaits(dt);
    const go = this.go,
      fast = this.gait === 'gallop' || this.gait === 'bound' ? 1 : 0;
    this.fly = damp(this.fly || 0, fast * go, 7, dt);
    const fl = this.fly,
      w = this.ph * TAU,
      jog = this.gait === 'trot' ? 1 : 0.45;
    /* slopes and steps: the front and the back stand at their own height */
    let gf = 0,
      gh = 0;
    for (const n of LEGS) this.leg[n].front ? (gf += this.feet[n].g / 2) : (gh += this.feet[n].g / 2);
    this.gz[0] = damp(this.gz[0], (gh - this.pos.y) / this.size, 12, dt);
    this.gz[1] = damp(this.gz[1], (gf - this.pos.y) / this.size, 12, dt);
    const bob = Math.cos(w * 2 + 0.6) * H * 0.028 * go * jog * (1 - fl),
      lope = Math.sin(w - 0.9),
      breathe = Math.sin(this.t * (2 + 9 * (this.pant || 0))) * 0.002;
    this.crouch = damp(this.crouch || 0, go * (0.025 + 0.055 * fl) * H, 6, dt);
    const hp = (this._hp ||= V()).copy(J.hips),
      cp = (this._cp ||= V()).copy(J.chest);
    hp.y +=
      B.hy +
      this.gz[0] +
      bob -
      this.crouch +
      fl * H * (0.1 * Math.sin(w + 0.5) + 0.05 * (this.deep > 0.4 ? 1 : 0)) -
      (this.dropH || 0) -
      B.sink;
    cp.y +=
      B.cy +
      this.gz[1] -
      bob * 0.6 -
      this.crouch +
      fl * H * 0.12 * Math.sin(w - 2.3) -
      (this.dropF || 0) -
      B.sink +
      breathe;
    hp.z += B.hz + fl * H * 0.1 * lope;
    cp.z += B.cz - fl * H * 0.07 * lope;
    hp.x += Math.sin(w) * H * 0.02 * go * (1 - fl);
    const pit = -(Math.atan2(cp.y - hp.y, cp.z - hp.z) - Math.atan2(J.chest.y - J.hips.y, J.chest.z - J.hips.z)),
      bend = clamp(this.spin * 0.16, -0.5, 0.5) * go + B.curl,
      flex = fl * 0.3 * lope,
      sh = this.shake > 0 ? Math.sin(this.t * 47) * 0.42 * smooth(0, 0.25, this.shake) : 0,
      roll = Math.sin(w) * 0.035 * go * (1 - fl) + (this.lean || 0);
    const E = new THREE.Euler(0, 0, 0, 'YXZ'),
      hq = (this._hq ||= Q()).setFromEuler(
        E.set(pit - flex - (this.pose === 'sit' || this.pose === 'scratch' ? 0.12 : 0), -bend, sh * 0.9 + roll),
      ),
      cq = (this._cq ||= Q()).setFromEuler(E.set(pit + flex * 0.8, bend * 0.6, sh - roll * 0.5)),
      wq = (this._wq ||= Q()).slerpQuaternions(hq, cq, 0.5),
      wp = (this._wp ||= V()).copy(J.waist).sub(J.chest).applyQuaternion(cq).add(cp);
    const w2 = V().copy(J.waist).sub(J.hips).applyQuaternion(hq).add(hp);
    wp.lerp(w2, 0.5);
    wp.y += fl * H * 0.07 * -lope + B.arch * H;
    this.bone('root', wp, wq);
    this.bone('hips', hp, hq);
    this.bone('waist', wp, wq);
    this.bone('chest', cp, cq);
    // ---------- neck and head: the head keeps still while the body moves ----------
    const np = (this._np ||= V()).copy(J.neck).sub(J.chest).applyQuaternion(cq).add(cp);
    let gy = 0,
      gp = 0;
    if (this.look) {
      const l = this.toLocal(_v.copy(this.look));
      if (B.roll > 1.5) (l.x *= -1), (l.y = 0.1 - l.y);
      gy = clamp(Math.atan2(l.x - np.x, l.z - np.z), -1.35, 1.35);
      gp = clamp(-Math.atan2(l.y - np.y - 0.1, Math.hypot(l.x - np.x, l.z - np.z)), -0.75, 0.75);
      if (Math.abs(Math.atan2(l.x, l.z)) > 2.4) gy *= 0.4;
    }
    this.gaze[0] = damp(this.gaze[0], gy, 8, dt);
    this.gaze[1] = damp(this.gaze[1], gp, 8, dt);
    const nq = (this._nq ||= Q()).setFromEuler(
      E.set(
        pit * 0.35 + B.np * 0.95 + this.gaze[1] * 0.35 + go * (0.12 + 0.18 * fl) - this.bark * 0.12,
        this.gaze[0] * 0.45 + bend * 0.7,
        sh * 0.6,
      ),
    );
    const hd = (this._hd ||= V()).copy(J.head).sub(J.neck).applyQuaternion(nq).add(np);
    hd.z -= Math.max(0, B.np) * 0.02;
    const q = (this._q ||= Q()).setFromEuler(
      E.set(
        B.np * 0.45 + B.hp + this.gaze[1] * 0.9 - this.bark * 0.3 + Math.sin(w * 2) * 0.02 * go,
        this.gaze[0] * 0.95 + bend * 0.8,
        B.hr - sh * 1.5,
      ),
    );
    this.bone('neck', np, nq);
    this.bone('head', hd, q);
    const hs = this.c.head || 1,
      at = (n, o = V()) => o.copy(J[n]).sub(J.head).multiplyScalar(hs).applyQuaternion(q).add(hd);
    this.headAt = hd;
    this.headQ = q;
    /* the mouth was modelled a little open */
    const open = clamp(
        Math.max(
          B.jaw * 0.95 + (B.jaw > 0.2 ? Math.sin(this.t * 13) * 0.05 * (this.pant || 0) : 0),
          this.bark * 0.75,
          this.mouth || 0,
        ),
      ),
      jq = Q()
        .setFromAxisAngle(X, lerp(this.c.shut ?? -0.13, this.c.gape || 0.42, open))
        .premultiply(q);
    this.bone('jaw', at('jaw'), jq);
    const tg = clamp(B.tongue) * clamp(open * 3),
      tp = V().copy(J.tongue).sub(J.jaw).multiplyScalar(hs).applyQuaternion(jq).add(at('jaw'));
    /* a sculpted tongue is made hanging out: it shrinks back into the mouth */
    const made = this.d.map;
    if (!made) tp.add(_v.set(0, -0.006 + 0.002 * tg, -0.022 + 0.056 * tg).applyQuaternion(jq));
    this.bone(
      'tongue',
      tp,
      Q()
        .setFromAxisAngle(X, (made ? 0 : 0.1 + tg * 0.6) + Math.sin(this.t * 13) * 0.06 * tg)
        .premultiply(jq),
      made ? lerp(0.3, 1, tg) : 1,
    );
    this.blink -= dt;
    if (this.blink < -0.14) this.blink = 1.6 + Math.random() * 4;
    const lid =
      Math.max(B.lid, this.blink < 0 ? 1 : 0, this.shake > 0 ? 1 : 0, this.c.lid || 0) * (this.c.swing || 1.15) +
      this.gaze[1] * 0.12;
    for (const n of ['lidL', 'lidR'])
      this.bone(
        n,
        at(n),
        Q()
          .setFromAxisAngle(X, (this.c.lidUp || 0) + lid * (1 - (this.c.lidUp || 0)))
          .premultiply(q),
      );
    /* brows: up when it listens, sad when it is sorry */
    if (this.i.browL !== undefined) {
      this.brow = damp(this.brow || 0, clamp(B.ear, -1, 1) * 0.8 + this.gaze[1] * -0.5, 9, dt);
      for (const n of ['browL', 'browR'])
        this.bone(
          n,
          at(n).add(_v.set(0, Math.abs(this.brow) * 0.0035 - lid * 0.0012, 0).applyQuaternion(q)),
          Q()
            .setFromAxisAngle(Z, (n === 'browL' ? -1 : 1) * Math.max(0, -this.brow) * 0.22)
            .premultiply(q),
        );
    }
    // ---------- ears and tail on springs ----------
    const hw = this.toWorld(V().copy(hd)),
      vel = V().copy(hw).sub(this.last).divideScalar(Math.max(dt, 1e-3));
    this.last.copy(hw);
    if (vel.length() > 12) vel.set(0, 0, 0);
    this.acc
      .lerp(
        V()
          .copy(vel)
          .sub(this.lv || vel)
          .divideScalar(Math.max(dt, 1e-3)),
        0.35,
      )
      .clampLength(0, 60);
    this.lv = vel;
    const s = Math.sin(this.yaw),
      c = Math.cos(this.yaw),
      al = V(this.acc.x * c - this.acc.z * s, this.acc.y, this.acc.x * s + this.acc.z * c),
      fv = this.v,
      up = this.c.ears !== 'drop',
      st = up ? 260 : 60,
      dm = up ? 17 : 8;
    this.ears.forEach((e, i) => {
      const sg = i ? -1 : 1,
        /* pricked: fold back flat when guilty or fast. Hanging: swing, and fly out in a gallop */
        tx = up
          ? -Math.min(0, B.ear) * -1.0 -
            0.1 * Math.max(0, B.ear) -
            clamp(fv / 5) * 0.35 +
            (this.twitch?.[i] || 0) +
            (i ? (this.c.flop || 0) * (1 - Math.max(0, B.ear)) : 0)
          : -clamp(fv / 6) * 0.5 - B.ear * 0.12,
        tz = up
          ? (Math.min(0, B.ear) * -0.55 - (i ? (this.c.flop || 0) * 0.8 * (1 - Math.max(0, B.ear)) : 0)) * sg
          : (clamp(fv / 6) * 0.45 + Math.max(0, B.ear) * 0.22) * sg,
        gx = up ? 0.35 : 1.5;
      e.vx += ((tx - e.x) * st + clamp(up ? al.y * 0.5 - al.z : al.z, -50, 50) * gx + sh * 60) * dt;
      e.vz += ((tz - e.z) * st + clamp(up ? al.x : -al.x + al.y * sg * 0.7, -50, 50) * gx * sg * sg - sh * 130) * dt;
      e.vx *= Math.exp(-dm * dt);
      e.vz *= Math.exp(-dm * dt);
      e.x = clamp(e.x + e.vx * dt, -1.2, 1.2);
      e.z = clamp(e.z + e.vz * dt, -1.1, 1.1);
      const n = i ? 'earR' : 'earL',
        q1 = Q()
          .setFromEuler(E.set(e.x * 0.6, 0, e.z * 0.6))
          .premultiply(q),
        p1 = at(n);
      this.bone(n, p1, q1);
      this.bone(
        n + '2',
        V()
          .copy(J[n + '2'])
          .sub(J[n])
          .multiplyScalar(hs)
          .applyQuaternion(q1)
          .add(p1),
        Q()
          .setFromEuler(E.set(e.x * (this.c.tip ?? 0.7), 0, e.z * (this.c.tip ?? 0.7)))
          .multiply(q1),
      );
    });
    this.wt = (this.wt || 0) + dt * B.wf * TAU;
    let tq = Q().copy(hq),
      tpz = V().copy(J.tail).sub(J.hips).applyQuaternion(hq).add(hp);
    ['tail', 'tail2', 'tail3', 'tail4'].forEach((n, i) => {
      const e = this.tl[i],
        ty = Math.sin(this.wt - i * 0.75) * B.wag * (up ? 0.5 : 0.36),
        tx = (B.tail > 0 ? B.tail * 0.16 : B.tail * -0.55 * -1) * (up ? 0.4 : 1) - clamp(fv / 6) * 0.22;
      e.vy += ((ty - e.y) * 190 - al.x * 0.35) * dt;
      e.vx += ((tx - e.x) * 120 + al.y * 0.25) * dt;
      e.vy *= Math.exp(-13 * dt);
      e.vx *= Math.exp(-11 * dt);
      e.x = clamp(e.x + e.vx * dt, -0.9, 0.9);
      e.y = clamp(e.y + e.vy * dt, -0.8, 0.8);
      tq = Q()
        .setFromEuler(E.set(e.x, 0, 0))
        .premultiply(Q().setFromAxisAngle(Y, e.y))
        .premultiply(tq);
      this.bone(n, tpz, tq);
      const nx = ['tail2', 'tail3', 'tail4', 'end'][i];
      tpz = V().copy(J[nx]).sub(J[n]).applyQuaternion(tq).add(tpz);
    });
    // ---------- legs ----------
    let nf = 0,
      nh = 0;
    for (const n of LEGS) {
      const fr = this.leg[n].front,
        l = this.limb(n, fr ? cp : hp, fr ? cq : hq, fr ? J.chest : J.hips),
        over = Math.max(0, l - this.leg[n].reach * 0.985);
      if (fr) nf = Math.max(nf, over);
      else nh = Math.max(nh, over);
    }
    this.dropF = damp(this.dropF || 0, clamp((this.dropF || 0) * 0.9 + nf * 1.5, 0, H * 0.3), 14, dt);
    this.dropH = damp(this.dropH || 0, clamp((this.dropH || 0) * 0.9 + nh * 1.5, 0, H * 0.3), 14, dt);
    // ---------- all of it: over on its back, down in the snow ----------
    const r = B.roll + (this.pose === 'belly' ? Math.sin(this.t * 2.2) * 0.22 * smooth(2.4, 3, B.roll) : 0),
      cy = J.waist.y,
      low = lerp(cy, cy * (this.c.back || 0.45), smooth(0.3, 2.6, r));
    this.flip.quaternion.setFromAxisAngle(Z, r);
    this.flip.position.set(0, -cy, 0).applyQuaternion(this.flip.quaternion);
    this.flip.position.y += low;
    this.root.position.copy(this.pos);
    this.root.rotation.y = this.yaw;
    if (this.shake > 0) this.shake -= dt;
    this.bark = damp(this.bark, 0, 13, dt);
    this.root.updateMatrixWorld(true);
    this.sphere.center.set(0, cy, 0);
    this.u.uTurn.value.setFromMatrix4(this.root.matrixWorld).multiplyScalar(1 / this.size);
    this.sway.lerp(
      V(-al.x, -al.y - 6, -al.z - fv * 6)
        .multiplyScalar(0.011)
        .clampLength(0, 0.45),
      1 - Math.exp(-10 * dt),
    );
    this.u.uSway.value.copy(this.sway);
    if (cam) {
      const D = cam.position.distanceTo(this.pos) * (cam.fov / 50);
      this.u.uN.value = this.fur.geometry.instanceCount =
        this.shells ||
        (this.d.map
          ? D < 1.6
            ? 10
            : D < 3
              ? 8
              : D < 5
                ? 5
                : D < 9
                  ? 3
                  : 2
          : D < 1.6
            ? 24
            : D < 3
              ? 16
              : D < 5
                ? 9
                : D < 9
                  ? 5
                  : 3);
      this.near = D;
    }
  }
  /** a point on the head, in the world */
  headPoint(x, y, z, o = V()) {
    o.set(x, y, z)
      .multiplyScalar(this.c.head || 1)
      .applyQuaternion(this.headQ || Q())
      .add(this.headAt || this.J.head);
    return o.applyMatrix4(this.flip.matrixWorld);
  }
}
