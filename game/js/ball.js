// The ball: real rubber you can see into. The interior is ray-marched (after Rossman's "Magical Marbles"), with true
// refraction in and out, reflections from a live cube map of the street, and scuffs that stay where they happened.
// Includes procedural ball models and signature look-alikes inspired by the 2015 family bouncy-ball collection.
import { THREE, G } from './render.js';
import { TAU, rng, hex01 } from './util.js';

export const KINDS = [
  { id: 'swirl', n: 0, name: 'ribbon swirl' },
  { id: 'cloud', n: 1, name: 'marbled' },
  { id: 'glitter', n: 2, name: 'glitter' },
  { id: 'confetti', n: 3, name: 'confetti' },
  { id: 'cateye', n: 4, name: "cat's eye" },
  { id: 'planet', n: 5, name: 'banded planet' },
  { id: 'half', n: 6, name: 'two-tone' },
  { id: 'eyeball', n: 7, name: 'eyeball' },
  { id: 'galaxy', n: 8, name: 'galaxy' },
  { id: 'starry', n: 9, name: 'starry foil' },
  { id: 'grid', n: 10, name: 'windowpane grid' },
  { id: 'baseball', n: 11, name: 'baseball' },
  { id: 'soccer', n: 12, name: 'soccer' },
  { id: 'bball', n: 13, name: 'basketball' },
  { id: 'vball', n: 14, name: 'volleyball' },
  { id: 'melon', n: 15, name: 'watermelon' },
  { id: 'smiley', n: 16, name: 'smiley face' },
  { id: 'skull', n: 17, name: 'pirate skull' },
  { id: 'heart', n: 18, name: 'frosted heart' },
  { id: 'mosaic', n: 19, name: 'shard mosaic' },
  { id: 'frosted', n: 20, name: 'frosted core' },
  { id: 'critter', n: 21, name: 'clear critter' },
  { id: 'marble', n: 22, name: 'folded marble' },
  { id: 'tennis', n: 23, name: 'tennis' },
];

const PAL = [
  ['#ff3d6e', '#ffd23f', '#e8fbff'],
  ['#1fa2ff', '#f7f7ff', '#c9f0ff'],
  ['#ff7a1a', '#2b1a5e', '#ffe9c9'],
  ['#29c98a', '#f4ff61', '#e4fff2'],
  ['#8a4dff', '#ff8ad8', '#efe0ff'],
  ['#e02f2f', '#ffffff', '#ffe0dc'],
  ['#00b8a9', '#f8485e', '#e5fff9'],
  ['#ffb400', '#0f4c81', '#fff3cf'],
  ['#ff5da2', '#3ddbd9', '#ffe6f3'],
  ['#22306e', '#ffcf5c', '#cfd9ff'],
  ['#1d8f44', '#e8d425', '#dff5dc'],
  ['#7c61a8', '#f2efe4', '#e5c535'],
  ['#c9425b', '#efe2a8', '#f5eee8'],
  ['#f23869', '#141414', '#f7d9e0'],
  ['#23599c', '#f2f2f2', '#141414'],
  ['#5cd143', '#f0eedc', '#eb6e44'],
];

const TRAITS = [
  { id: 'true', label: 'bounces true', e: 0.885, ex: 0.6, r: 0.032 },
  { id: 'lively', label: 'way too bouncy', e: 0.925, ex: 0.66, r: 0.03 },
  { id: 'big', label: 'big and heavy', e: 0.865, ex: 0.55, r: 0.041 },
  { id: 'tiny', label: 'tiny and quick', e: 0.905, ex: 0.62, r: 0.0255 },
  { id: 'lop', label: 'slightly lopsided', e: 0.88, ex: 0.6, r: 0.033, lop: 0.035 },
  { id: 'grippy', label: 'grips like crazy', e: 0.87, ex: 0.78, r: 0.033, curve: 1.8 },
  { id: 'tired', label: 'a bit dead, honestly', e: 0.82, ex: 0.5, r: 0.034 },
];

/**
 * Curated 2015 Collection balls modeled directly on the real bouncy balls in Inspo/Balls/.
 * Used both as selectable balls in Multiplayer and as special rolls in the 25-cent dispenser!
 * Note on smiley seeds (seed % 997 / 997): <0.33 classic smiley, 0.33..0.66 toothy grin, >=0.66 bug-eyed surprise.
 * Note on mosaic seeds: <0.50 two-tone shattered shards (Abraham Pinkerton), >=0.50 primary stained-glass puzzle.
 * Note on frosted seeds: <0.50 glowing coral/colored mosaic blocks, >=0.50 milky internal webbed veins.
 */
export const INSPO_BALLS = [
  {
    id: 'inspo-michelangelo',
    name: 'Michelangelo',
    tag: 'Green & yellow grid',
    kind: 'grid',
    col: ['#1d8f44', '#e8d425', '#156b32'],
    trait: 'true',
    seed: 112,
  },
  {
    id: 'inspo-vangoghgurt',
    name: 'Van Goghgurt',
    tag: 'Jumbo starry foil',
    kind: 'starry',
    col: ['#d9c468', '#d42626', '#2860b8'],
    trait: 'big',
    seed: 204,
  },
  {
    id: 'inspo-universe',
    name: 'The Universe',
    tag: 'Jumbo cosmic strata',
    kind: 'marble',
    col: ['#c95228', '#3ba6a8', '#b8db48'],
    trait: 'big',
    seed: 780,
  },
  {
    id: 'inspo-billnye',
    name: 'Bill Nye',
    tag: 'Neon pink smiley',
    kind: 'smiley',
    col: ['#f23869', '#141414', '#ffffff'],
    trait: 'lively',
    seed: 120,
  },
  {
    id: 'inspo-neymarjr',
    name: 'Neymar Jr.',
    tag: 'Blue toothy grin',
    kind: 'smiley',
    col: ['#23599c', '#141414', '#f2f2f2'],
    trait: 'tiny',
    seed: 480,
  },
  {
    id: 'inspo-neymarsr',
    name: 'Neymar Sr.',
    tag: 'Blue bug-eyed face',
    kind: 'smiley',
    col: ['#255c9e', '#141414', '#f0f0f0'],
    trait: 'true',
    seed: 820,
  },
  {
    id: 'inspo-mrsrobinson',
    name: 'Mrs. Robinson',
    tag: 'Miniature baseball',
    kind: 'baseball',
    col: ['#eae3ce', '#c42828', '#d8cfb8'],
    trait: 'grippy',
    seed: 315,
  },
  {
    id: 'inspo-mrssimi',
    name: 'Mrs. Simi',
    tag: 'Cherry glass clouds',
    kind: 'cloud',
    col: ['#e82c48', '#f5eee8', '#f0a6b4'],
    trait: 'lively',
    seed: 409,
  },
  {
    id: 'inspo-drsimi',
    name: 'Dr. Simi',
    tag: 'Green & orange split',
    kind: 'marble',
    col: ['#38b532', '#d95838', '#e3b82b'],
    trait: 'true',
    seed: 512,
  },
  {
    id: 'inspo-pinkerton',
    name: 'Abraham Pinkerton',
    tag: 'Raspberry & cream shards',
    kind: 'mosaic',
    col: ['#c9425b', '#efe2a8', '#f5eee8'],
    trait: 'grippy',
    seed: 210,
  },
  {
    id: 'inspo-aescylus',
    name: 'Aescylus',
    tag: 'Lavender & gold swirl',
    kind: 'marble',
    col: ['#7c61a8', '#f2efe4', '#e5c535'],
    trait: 'true',
    seed: 145,
  },
  {
    id: 'inspo-lilwayne',
    name: 'Lil Wayne',
    tag: 'Lime & cream swirl',
    kind: 'marble',
    col: ['#5cd143', '#f0eedc', '#9be66e'],
    trait: 'lively',
    seed: 333,
  },
  {
    id: 'inspo-ovary',
    name: 'The Ovary',
    tag: 'Frosted coral mosaic',
    kind: 'frosted',
    col: ['#eb4b32', '#e0dcd8', '#ff8b66'],
    trait: 'lop',
    seed: 240,
  },
  {
    id: 'inspo-uterus',
    name: 'The Uterus',
    tag: 'Frosted neon blocks',
    kind: 'frosted',
    col: ['#ff482b', '#e4e0dc', '#ff9b54'],
    trait: 'true',
    seed: 390,
  },
  {
    id: 'inspo-watermelon',
    name: 'Watermelon',
    tag: 'Striped melon rind',
    kind: 'melon',
    col: ['#36a838', '#112210', '#69cc52'],
    trait: 'lively',
    seed: 177,
  },
  {
    id: 'inspo-critter',
    name: 'Clear Critter',
    tag: 'Embedded bear toy',
    kind: 'critter',
    col: ['#c7e823', '#e2ef7a', '#1a1a1a'],
    trait: 'true',
    seed: 615,
  },
  {
    id: 'inspo-pinkheart',
    name: 'Pink Heart',
    tag: 'Frosted heart stamp',
    kind: 'heart',
    col: ['#ed1e5c', '#f6dce4', '#ff7aa8'],
    trait: 'tiny',
    seed: 290,
  },
  {
    id: 'inspo-skull',
    name: 'Red Skull',
    tag: 'Pirate crossbones',
    kind: 'skull',
    col: ['#b81d24', '#f5ecec', '#141414'],
    trait: 'grippy',
    seed: 550,
  },
  {
    id: 'inspo-stainedglass',
    name: 'Stained Glass',
    tag: 'Primary puzzle blocks',
    kind: 'mosaic',
    col: ['#ebca1e', '#ca2424', '#16447d'],
    trait: 'true',
    seed: 760,
  },
  {
    id: 'inspo-soccer',
    name: 'Neon Soccer',
    tag: 'Lime & black pentagons',
    kind: 'soccer',
    col: ['#29e038', '#141414', '#b8f7bc'],
    trait: 'lively',
    seed: 188,
  },
  {
    id: 'inspo-bball',
    name: 'Court Classic',
    tag: 'Orange basketball',
    kind: 'bball',
    col: ['#f04e11', '#141414', '#ff8c42'],
    trait: 'grippy',
    seed: 422,
  },
  {
    id: 'inspo-vball',
    name: 'Beach Volley',
    tag: 'Crimson & cream panels',
    kind: 'vball',
    col: ['#f0ece4', '#b81e24', '#dcd6cc'],
    trait: 'true',
    seed: 505,
  },
  {
    id: 'inspo-tennis',
    name: 'Green Tennis',
    tag: 'Chalk seam rubber',
    kind: 'tennis',
    col: ['#009e3d', '#eaeaea', '#34c762'],
    trait: 'lively',
    seed: 604,
  },
  {
    id: 'inspo-pinkweb',
    name: 'Pink Web',
    tag: 'Translucent vein marble',
    kind: 'frosted',
    col: ['#f42e6d', '#f5c7d4', '#ff75a0'],
    trait: 'tiny',
    seed: 790,
  },
];

/** Build a playable ball record from any INSPO_BALLS preset (used for multiplayer picker & house loans). */
export function makeInspoBall(spec, opts = {}) {
  return {
    id: opts.id || spec.id,
    seed: spec.seed,
    kind: spec.kind,
    col: [...spec.col],
    trait: spec.trait,
    from: opts.from || '2015 Collection',
    name: opts.name ?? spec.name,
    inspoName: spec.name,
    bond: opts.bond ?? 40,
    scuffs: [],
    log: [],
    best: 0,
    landed: 0,
    dropped: 0,
    dream: null,
    state: 'pocket',
    house: !!opts.house,
    got: Date.now(),
  };
}

/** Curated default palettes for specialty kinds when rolled procedurally in the 25-cent machine. */
const KIND_PALS = {
  grid: [
    ['#1d8f44', '#e8d425', '#156b32'],
    ['#1c64ad', '#ffd23f', '#103c6b'],
    ['#c9425b', '#f2efe4', '#8f2439'],
  ],
  baseball: [['#eae3ce', '#c42828', '#d8cfb8']],
  tennis: [
    ['#009e3d', '#eaeaea', '#34c762'],
    ['#b5e61d', '#f4f4ee', '#d4f55a'],
  ],
  vball: [
    ['#f0ece4', '#b81e24', '#dcd6cc'],
    ['#f2efe8', '#1d56a8', '#e8c426'],
  ],
  bball: [
    ['#f04e11', '#141414', '#ff8c42'],
    ['#c41e24', '#141414', '#eb4b4b'],
    ['#22b538', '#141414', '#5cd143'],
  ],
  soccer: [
    ['#29e038', '#141414', '#b8f7bc'],
    ['#ede8de', '#d1242b', '#ffffff'],
    ['#1d66b8', '#141414', '#8ec5ff'],
    ['#e8c61c', '#141414', '#fff29c'],
    ['#eb4b15', '#141414', '#ffb088'],
  ],
  melon: [
    ['#36a838', '#112210', '#69cc52'],
    ['#1d853a', '#0f1f14', '#48b534'],
  ],
  smiley: [
    ['#f23869', '#141414', '#ffffff'],
    ['#30d62b', '#141414', '#ffffff'],
    ['#23599c', '#141414', '#f2f2f2'],
    ['#f0c419', '#141414', '#ffffff'],
  ],
  skull: [
    ['#b81d24', '#f5ecec', '#141414'],
    ['#e5b818', '#f7f7ee', '#141414'],
  ],
  heart: [
    ['#ed1e5c', '#f6dce4', '#ff7aa8'],
    ['#2eb838', '#e6f0e6', '#72e67c'],
  ],
  starry: [
    ['#d9c468', '#d42626', '#2860b8'],
    ['#b8e8ff', '#ff4d88', '#ffd23f'],
    ['#e5c4ff', '#29c98a', '#ffd23f'],
  ],
  critter: [
    ['#c7e823', '#e2ef7a', '#1a1a1a'],
    ['#6fd8ff', '#fff0c8', '#1a1a1a'],
    ['#ff88b8', '#ffeef5', '#1a1a1a'],
  ],
  frosted: [
    ['#eb4b32', '#e0dcd8', '#ff8b66'],
    ['#f42e6d', '#f5c7d4', '#ff75a0'],
    ['#24d63b', '#cde0cc', '#7cf088'],
  ],
  mosaic: [
    ['#c9425b', '#efe2a8', '#f5eee8'],
    ['#ebca1e', '#ca2424', '#16447d'],
    ['#15b097', '#67449b', '#eae6d8'],
  ],
};

export function rollBall(seed, place) {
  const r = rng(seed);
  // 38% chance to pull a faithful look-alike from the 2015 Inspo collection in the 25c machine!
  if (r() < 0.38) {
    const spec = INSPO_BALLS[Math.floor(r() * INSPO_BALLS.length)];
    return {
      seed: spec.seed,
      kind: spec.kind,
      col: [...spec.col],
      trait: spec.trait,
      from: place,
      name: '',
      inspoName: spec.name,
      bond: 0,
      scuffs: [],
      log: [],
      best: 0,
      landed: 0,
      dropped: 0,
      dream: null,
      state: 'pocket',
      got: Date.now(),
    };
  }
  const k = KINDS[Math.floor(r() * KINDS.length)],
    kp = KIND_PALS[k.id],
    p = kp ? kp[Math.floor(r() * kp.length)] : PAL[Math.floor(r() * PAL.length)],
    t = TRAITS[Math.floor(r() * TRAITS.length)];
  return {
    seed,
    kind: k.id,
    col: [...p],
    trait: t.id,
    from: place,
    name: '',
    bond: 0,
    scuffs: [],
    log: [],
    best: 0,
    landed: 0,
    dropped: 0,
    dream: null,
    state: 'pocket',
    got: Date.now(),
  };
}
export const kindOf = (b) => KINDS.find((k) => k.id === b.kind) || KINDS[0];
export const traitOf = (b) => TRAITS.find((t) => t.id === b.trait) || TRAITS[0];

const vert =
  'uniform vec4 uSq; uniform float uGrow; out vec3 vL,vW,vN; void main(){ vL=position; mat3 R=mat3(modelMatrix); vec3 n=normalize(R*position); vec3 p=(R*position)*uGrow; float k=uSq.w; float d=dot(p,uSq.xyz); p-=uSq.xyz*d*k; p+=(p-uSq.xyz*dot(p,uSq.xyz))*k*.45; vec4 w=vec4(modelMatrix[3].xyz+p,1.); vW=w.xyz; vN=n; gl_Position=projectionMatrix*viewMatrix*w; }';

const frag = /* glsl */ `precision highp float; precision highp int; in vec3 vL,vW,vN; out vec4 o;
uniform samplerCube uEnv; uniform vec3 uA,uB,uC,uSun,uSunC; uniform mat3 uInv; uniform int uType; uniform float uSeed,uVis,uDamp; uniform vec4 uSc[24];
vec3 env(vec3 d,float l){ return textureLod(uEnv,d,l).rgb; }
float h13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
vec3 h33(vec3 p){ return vec3(h13(p),h13(p+17.13),h13(p+31.7)); }
float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z); }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }

// 3D Voronoi returning vec3(F1, F2 - F1 edge dist, cellHash)
vec3 voro(vec3 x){
  vec3 n=floor(x), f=fract(x);
  float d1=8., d2=8., id=0.;
  for(int k=-1;k<=1;k++) for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
    vec3 g=vec3(float(i),float(j),float(k));
    vec3 o=.5+.42*sin(6.2831*h33(n+g));
    vec3 r=g+o-f;
    float d=dot(r,r);
    if(d<d1){ d2=d1; d1=d; id=h13(n+g); }
    else if(d<d2){ d2=d; }
  }
  return vec3(sqrt(d1), sqrt(d2)-sqrt(d1), id);
}

// 2D 5-pointed star SDF (negative inside)
float sdStar5(vec2 p, float r, float rf){
  const vec2 k1=vec2(.80901699,-.58778525);
  const vec2 k2=vec2(-k1.x,k1.y);
  p.x=abs(p.x);
  p-=2.*max(dot(k1,p),0.)*k1;
  p-=2.*max(dot(k2,p),0.)*k2;
  p.x=abs(p.x);
  p.y-=r;
  vec2 ba=rf*vec2(-k1.y,k1.x)-vec2(0.,1.);
  float h=clamp(dot(p,ba)/dot(ba,ba),0.,r);
  return length(p-ba*h)*sign(p.y*ba.x-p.x*ba.y);
}

// 2D heart SDF (negative inside, centered nicely around origin)
float sdHeart(vec2 p){
  p.x=abs(p.x);
  if(p.y+p.x>1.) return sqrt(dot(p-vec2(.25,.75),p-vec2(.25,.75)))-.35355;
  return sqrt(min(dot(p-vec2(0.,1.),p-vec2(0.,1.)), dot(p-.5*max(p.x+p.y,0.),p-.5*max(p.x+p.y,0.))))*sign(p.x-p.y);
}

// Segment SDF in 2D
float sdSeg(vec2 p, vec2 a, vec2 b){
  vec2 pa=p-a, ba=b-a;
  return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.));
}

// Exact analytical figure-8 tennis/baseball seam on unit sphere: tan(lat) = 0.86 * cos(2*phi)
vec2 saddleSeam(vec3 p){
  float rxy=max(length(p.xy),1e-4);
  float phi=atan(p.y,p.x);
  float lat=atan(p.z,rxy);
  float target=atan(.86*cos(2.*phi));
  // approximate perpendicular distance on unit sphere
  float df=-1.72*sin(2.*phi)/(1.+.7396*cos(2.*phi)*cos(2.*phi));
  float d=abs(lat-target)/sqrt(1.+df*df/(rxy*rxy));
  return vec2(d, phi);
}

// Volumetric interior for translucent/clear balls
vec4 inside(vec3 p){
  float s=uSeed*17., r=length(p);
  if(uType==0){ vec3 q=p; q.xz=rot(q.y*3.4+s)*q.xz; float b=abs(q.x+.16*sin(q.y*5.+s)),k=smoothstep(.12,.03,b)*smoothstep(1.,.86,r),b2=abs(q.z-.10*sin(q.y*4.)),k2=smoothstep(.08,.02,b2)*smoothstep(.95,.8,r); return k>k2?vec4(uA,k*10.):vec4(uB,k2*8.); }
  if(uType==1){ float n=vn(p*2.1+s)+.5*vn(p*4.6-s)+.25*vn(p*9.),k=smoothstep(.62,1.05,n); return vec4(mix(mix(uA,uB,k),uC,smoothstep(1.02,1.22,n)),4.+9.*k); }
  if(uType==3){ vec3 g=p*4.6+s,i=floor(g),f=fract(g)-.5; float h=h13(i); f-=(vec3(h13(i+7.),h13(i+13.),h13(i+19.))-.5)*.3; f.xy=rot(h*6.)*f.xy; f.yz=rot(h*4.)*f.yz; float d=max(max(abs(f.x)-.27,abs(f.y)-.17),abs(f.z)-.05); return vec4(h<.33?uA:h<.66?uB:vec3(.95),step(.42,h13(i+3.))*smoothstep(.02,-.01,d)*28.*smoothstep(1.,.93,r)); }
  if(uType==4){ vec3 q=p; q.xz=rot(q.y*1.3+s)*q.xz; float w=.60*sqrt(max(1.-q.y*q.y,0.)),k=smoothstep(.11,.02,abs(q.x)-.03*cos(q.z*3.))*smoothstep(w,w-.08,abs(q.z)); return vec4(mix(mix(uA,uB,smoothstep(-.2,.2,q.z)),vec3(1.),smoothstep(.10,.02,abs(q.z))),k*15.); }
  if(uType==8){ float n=vn(p*3.+s)+.5*vn(p*7.),c=exp(-r*r*3.); return vec4(mix(uB,uA,c)+uC*smoothstep(1.05,1.3,n)*.8,smoothstep(.5,1.2,n)*3.4+c*3.8); }
  if(uType==9){
    // Van Goghgurt: 3D suspended 5-pointed metallic foil stars + faint internal crackle
    vec3 g=p*3.8+s*.2, i=floor(g), f=fract(g)-.5;
    float h=h13(i);
    f-=(h33(i+9.1)-.5)*.36;
    f.xy=rot(h*6.28)*f.xy; f.yz=rot(h*4.7)*f.yz;
    float ds=sdStar5(f.xy, .28, .44);
    float star=step(.36,h13(i+3.7))*smoothstep(.025,-.01,ds)*smoothstep(.07,.015,abs(f.z))*smoothstep(.94,.78,r);
    vec3 sc=h<.25?uB:h<.50?uC:h<.75?vec3(.12,.58,.24):vec3(.96,.78,.18);
    float cr=smoothstep(.045,.005,abs(vn(p*6.5+s)-.5))*smoothstep(.92,.5,r)*.7;
    return star>.01?vec4(sc*1.15, star*34.):vec4(vec3(.96,.92,.78), cr);
  }
  if(uType==18){
    // Frosted heart body: soft glowing translucent rubber interior
    float glow=.55+.45*vn(p*2.6+s);
    return vec4(mix(uA,uC,.18*glow), 4.2);
  }
  if(uType==20){
    // The Ovary / The Uterus / Frosted Webbed Vein: milky frosted outer shell over glowing Voronoi chunks or veins
    vec3 v=voro(p*(uSeed<.32?3.0:uSeed<.5?4.1:3.9)+s*.3);
    float shell=smoothstep(.88,.99,r);
    if(uSeed<.5){
      float chunk=smoothstep(.09,.22,v.y)*(1.-shell*.32);
      vec3 col=mix(uB, mix(uA,uC,v.z*.35), chunk);
      return vec4(col, mix(2.2, 22., chunk)+shell*1.8);
    } else {
      float vein=smoothstep(.18,.03,v.y)*(1.-shell*.4);
      vec3 col=mix(uA, uB, vein);
      return vec4(col, mix(3.2, 13., vein)+shell*2.4);
    }
  }
  if(uType==21){
    // Clear Critter (IMG_8301): opaque 3D cartoon bear/cat figurine suspended inside crystal-clear tinted rubber
    vec3 q=p;
    float head=length(q-vec3(0.,.22,0.))-.27;
    float earL=length(q-vec3(-.20,.44,-.02))-.11;
    float earR=length(q-vec3(.20,.44,-.02))-.11;
    float body=length((q-vec3(0.,-.18,0.))*vec3(1.05,.92,1.15))-.28;
    float armL=length(q-vec3(-.26,-.12,.11))-.10;
    float armR=length(q-vec3(.26,-.12,.11))-.10;
    float legL=length(q-vec3(-.14,-.44,.07))-.11;
    float legR=length(q-vec3(.14,-.44,.07))-.11;
    float snout=length(q-vec3(0.,.17,.22))-.09;
    float d=min(min(min(head,body),min(earL,earR)),min(min(armL,armR),min(min(legL,legR),snout)));
    if(d<.025){
      vec3 col=uB;
      float eyeL=length(q-vec3(-.10,.26,.235));
      float eyeR=length(q-vec3(.10,.26,.235));
      float nose=length(q-vec3(0.,.20,.295));
      float pawL=length(q-vec3(-.14,-.44,.16));
      float pawR=length(q-vec3(.14,-.44,.16));
      if(eyeL<.052||eyeR<.052||nose<.045||pawL<.05||pawR<.05) col=uC;
      else if(snout<.095) col=mix(uB,vec3(1.),.45);
      return vec4(col, smoothstep(.025,-.01,d)*48.);
    }
    return vec4(uA, 0.);
  }
  return vec4(uA,0.);
}

// Surface paint for opaque rubber balls (and surface stamps)
vec3 paint(vec3 p){
  if(uType==5){ float b=p.y+.07*sin(p.x*5.+uSeed*9.)+.10*(vn(p*3.+uSeed*9.)-.5),k=fract(b*2.6+.2); return k<.38?uA:k<.68?uB:uC; }
  if(uType==6) return mix(uA,uB,smoothstep(-.012,.012,p.x+.10*sin(p.y*4.+uSeed*6.)));
  if(uType==7){
    float d=acos(clamp(p.z,-1.,1.)); vec3 c=vec3(.93,.90,.84); float ve=vn(p*7.+uSeed*5.);
    c=mix(c,vec3(.72,.10,.08),smoothstep(.04,.0,abs(ve-.5))*smoothstep(.7,1.6,d)*.8);
    if(d<.62) c=mix(uA,uB,vn(vec3(atan(p.y,p.x)*6.,d*4.,1.)))*(d>.55?.5:1.);
    if(d<.27) c=vec3(.01);
    return c;
  }
  if(uType==10){
    // Michelangelo: emerald green with organic intersecting yellow windowpane grid lines
    vec3 w=p+.045*vec3(vn(p*5.+uSeed*7.)-.5, vn(p*5.+9.3)-.5, vn(p*5.+17.1)-.5);
    float phi=atan(w.z,w.x), lat=asin(clamp(w.y,-1.,1.));
    float glon=abs(fract(phi*8./6.283185+.5)-.5)*max(cos(lat),.25);
    float glat=abs(fract(lat*6./3.14159+.5)-.5);
    float line=max(smoothstep(.042,.018,glon), smoothstep(.048,.020,glat));
    return mix(uA, uB, line);
  }
  if(uType==11){
    // Mrs. Robinson: miniature ivory baseball with figure-8 crimson V-chevron stitches
    vec2 sm=saddleSeam(p);
    float d=sm.x, phi=sm.y;
    float baseLine=smoothstep(.026,.011,d);
    // V-shaped chevron ticks along the seam
    float along=fract(phi*22./6.283185)-.5;
    float chev=abs(d-.052*abs(along)-.018);
    float st=smoothstep(.022,.009,chev)*smoothstep(.09,.05,d)*step(abs(along),.38);
    vec3 c=mix(uA, uC, baseLine*.6);
    return mix(c, uB, max(st, baseLine*.65));
  }
  if(uType==12){
    // Soccer ball: exact 12 truncated-icosahedron pentagons
    const float G_=1.618034;
    const float N_=0.525731; // 1/sqrt(1+G^2)
    const float GN=0.850651; // G/sqrt(1+G^2)
    float m=-1.;
    m=max(m, abs(dot(p,vec3(0.,N_,GN))));
    m=max(m, abs(dot(p,vec3(0.,-N_,GN))));
    m=max(m, abs(dot(p,vec3(N_,GN,0.))));
    m=max(m, abs(dot(p,vec3(-N_,GN,0.))));
    m=max(m, abs(dot(p,vec3(GN,0.,N_))));
    m=max(m, abs(dot(p,vec3(GN,0.,-N_))));
    float pent=smoothstep(.928,.936,m);
    return mix(uA, uB, pent);
  }
  if(uType==13){
    // Basketball: equatorial band, meridian, and twin curved side channels
    float w=.024;
    float rib=smoothstep(w,w*.4,abs(p.y));
    rib=max(rib, smoothstep(w,w*.4,abs(p.z)));
    float side=abs(abs(p.x)-.56+.17*(p.y*p.y-p.z*p.z));
    rib=max(rib, smoothstep(w*1.05,w*.45,side));
    float peb=.95+.08*vn(p*48.);
    return mix(uA*peb, uB, rib);
  }
  if(uType==14){
    // Volleyball: classic 18-panel cube-projected 3-strip panels
    vec3 ap=abs(p);
    vec2 uv; float face;
    if(ap.x>=ap.y && ap.x>=ap.z){ uv=p.yz/ap.x; face=0.; }
    else if(ap.y>=ap.x && ap.y>=ap.z){ uv=p.zx/ap.y; face=1.; }
    else { uv=p.xy/ap.z; face=2.; }
    float border=smoothstep(.96,.99,max(abs(uv.x),abs(uv.y)));
    float strip=smoothstep(.026,.010,abs(abs(uv.y)-.333));
    float seam=max(border, strip);
    // slight alternating cream/off-white sheen per panel
    float panel=floor((uv.y+1.)*1.5);
    vec3 c=mix(uA, uC, mod(panel+face,2.)*.45);
    return mix(c, uB, seam);
  }
  if(uType==15){
    // Watermelon: jagged wavy dark rind stripes radiating from the poles
    float phi=atan(p.z,p.x);
    float w=phi+.22*(vn(p*4.5+uSeed*7.)-.5)+.09*(vn(p*12.+3.1)-.5);
    float band=sin(w*9.);
    float jag=vn(p*19.+uSeed*11.)*.45;
    float pole=smoothstep(.94,.82,abs(p.y));
    float dark=smoothstep(.25,.55,band+jag)*pole + (1.-pole);
    float fleck=smoothstep(.76,.84,vn(p*24.+5.2))*.35;
    return mix(mix(uA,uC,fleck), uB, clamp(dark,0.,1.));
  }
  if(uType==16){
    // Smiley / Cartoon Faces: 3 real variants from Inspo/Balls!
    vec3 c=uA;
    if(p.z>0.){
      vec2 q=p.xy/(p.z+.55);
      if(uSeed<.33){
        // Bill Nye / Green Smiley: two vertical oval eyes + thick upward smile with serif ticks
        float eL=length((q-vec2(-.19,.14))*vec2(1.45,.82));
        float eR=length((q-vec2(.19,.14))*vec2(1.45,.82));
        float eyes=smoothstep(.085,.070,min(eL,eR));
        float mr=length(q-vec2(0.,.06));
        float mouth=smoothstep(.036,.022,abs(mr-.29))*smoothstep(.02,-.06,q.y);
        float tL=sdSeg(q, vec2(-.30,-.06), vec2(-.25,.01));
        float tR=sdSeg(q, vec2(.30,-.06), vec2(.25,.01));
        float ticks=smoothstep(.024,.012,min(tL,tR));
        c=mix(c, uB, max(eyes, max(mouth, ticks)));
      } else if(uSeed<.66){
        // Neymar Jr.: two close black dots + goofy wide asymmetric toothy grin
        float eL=length(q-vec2(-.12,.22));
        float eR=length(q-vec2(.13,.21));
        float eyes=smoothstep(.058,.045,min(eL,eR));
        vec2 mq=(q-vec2(0.,-.10))*rot(.11);
        float topEdge=mq.y-.045-.08*mq.x*mq.x;
        float botEdge=-(mq.y+.22-.55*mq.x*mq.x);
        float inM=smoothstep(.015,-.015,max(max(topEdge,botEdge),abs(mq.x)-.38));
        // blocky white teeth with a missing-tooth gap!
        float tx=fract((mq.x+.36)*5.5);
        float gap=step(.06,abs(mq.x-.06));
        float teeth=inM*smoothstep(-.05,.0,mq.y)*step(.12,tx)*step(tx,.88)*gap;
        c=mix(c, uB, max(eyes, inM));
        c=mix(c, uC, teeth);
      } else {
        // Neymar Sr.: bug-eyed surprised face — two big touching white eyes + pinpoint pupils + O mouth
        float eL=length((q-vec2(-.155,.12))*vec2(1.,.86));
        float eR=length((q-vec2(.145,.13))*vec2(1.06,.92));
        float wEye=smoothstep(.165,.150,min(eL,eR));
        float oEye=smoothstep(.185,.170,min(eL,eR))-wEye;
        float pL=length(q-vec2(-.14,.11));
        float pR=length(q-vec2(.13,.13));
        float pup=smoothstep(.042,.030,min(pL,pR));
        float om=length((q-vec2(0.,-.20))*vec2(1.2,.9));
        float mouth=smoothstep(.095,.080,om);
        c=mix(c, uC, wEye);
        c=mix(c, uB, max(max(oEye, pup), mouth));
      }
    }
    return c;
  }
  if(uType==17){
    // Pirate Skull & Crossbones (IMG_8309 Red / IMG_8310 Yellow)
    vec3 c=uA;
    if(p.z>0.){
      vec2 q=p.xy/(p.z+.55);
      // crossed bones behind skull
      float b1=sdSeg(q, vec2(-.30,-.28), vec2(.30,.12));
      float b2=sdSeg(q, vec2(.30,-.28), vec2(-.30,.12));
      float bones=smoothstep(.048,.036,min(b1,b2));
      // skull cranium + jaw
      float cran=length((q-vec2(0.,.07))*vec2(.92,1.05));
      float jaw=max(abs(q.x)-.11, abs(q.y+.14)-.09);
      float sk=max(smoothstep(.20,.185,cran), smoothstep(.02,.0,jaw));
      float outline=max(smoothstep(.225,.20,cran), smoothstep(.042,.02,jaw));
      // eyes, nose, smiling teeth
      float eL=length(q-vec2(-.075,.06));
      float eR=length(q-vec2(.075,.06));
      float nose=length((q-vec2(0.,-.03))*vec2(1.4,1.));
      float grin=smoothstep(.022,.010,abs(q.y+.14))*step(abs(q.x),.08);
      float dark=max(smoothstep(.055,.042,min(eL,eR)), max(smoothstep(.032,.022,nose), grin));
      // pirate bandana stripe across forehead
      float band=sk*smoothstep(.15,.17,q.y);
      c=mix(c, uB, max(bones, sk));
      c=mix(c, uC, max(outline*(1.-sk), dark));
      c=mix(c, mix(uA,uC,.55), band);
    }
    return c;
  }
  if(uType==19){
    // Shard Mosaic (Abraham Pinkerton <0.5) & Primary Stained-Glass Puzzle (>=0.5)
    vec3 w=p+.12*vec3(vn(p*4.+uSeed*5.)-.5, vn(p*4.+11.7)-.5, vn(p*4.+21.3)-.5);
    vec3 v=voro(w*3.4+uSeed*4.);
    if(uSeed<.5){
      // Abraham Pinkerton: sharp-edged angular raspberry & cream-yellow shards
      float pick=step(.48, v.z);
      return mix(uA, uB, pick);
    } else {
      // Stained-glass puzzle blocks separated by crisp white grout lines
      float id=v.z;
      vec3 col=id<.20?uA:id<.40?uB:id<.60?uC:id<.80?vec3(.11,.55,.23):vec3(.90,.44,.12);
      float grout=smoothstep(.065,.028,v.y);
      return mix(col, vec3(.95,.94,.91), grout);
    }
  }
  if(uType==22){
    // Folded Marble (Aescylus, Lil Wayne, Dr. Simi, The Universe)
    float s=uSeed*17.;
    vec3 q=p;
    q+=.35*vec3(vn(p*2.6+s)-.5, vn(p*2.6+s+7.1)-.5, vn(p*2.6+s+13.4)-.5);
    q+=.22*vec3(vn(q*5.2-s)-.5, vn(q*5.2+3.7)-.5, vn(q*5.2+19.2)-.5);
    if(uSeed>.70){
      // The Universe: rich multi-band cosmic Jupiter strata
      float b=q.y*2.4+.55*sin(q.x*3.2+s);
      float t=fract(b);
      vec3 c=t<.24?uA:t<.48?uB:t<.70?uC:t<.86?vec3(.91,.89,.78):vec3(.72,.19,.22);
      return c;
    }
    float f=vn(q*2.5+s);
    float k1=smoothstep(.42,.47,f);
    float ribbon=smoothstep(.055,.020,abs(f-.45));
    return mix(mix(uA,uB,k1), uC, ribbon);
  }
  if(uType==23){
    // Green Tennis Ball: chalk-white figure-8 hourglass loop on matte kelly green
    vec2 sm=saddleSeam(p);
    float band=smoothstep(.072,.048,sm.x);
    float grain=.92+.14*vn(p*55.);
    return mix(uA*grain, uB, band);
  }
  return uA;
}

void main(){
  vec3 V=normalize(vW-cameraPosition), N=normalize(vN), P=normalize(vL);
  float seam=1.-smoothstep(.008,.02,abs(P.y));
  float sc=0.;
  for(int i=0;i<24;i++){
    float r=uSc[i].w; if(r<=0.) continue;
    vec3 d=P-uSc[i].xyz; float l=length(d)/r;
    if(l<1.7){
      float n=vn(P*26.+float(i)*3.1), n2=vn(P*vec3(70.,18.,44.)+float(i));
      float k=1.-smoothstep(.5,1.05,l+(n-.5)*.9);
      sc=max(sc, k*(.35+.65*smoothstep(.38,.62,n2)));
    }
  }
  bool matte=(uType==10||uType==19||uType==20||uType==23);
  vec3 Nn=normalize(N+(vec3(vn(P*60.),vn(P*60.+9.),vn(P*60.+21.))-.5)*((matte?.06:.015)+.5*sc));
  float ci=clamp(dot(-V,Nn),0.,1.), F=.04+.96*pow(1.-ci,5.);
  vec3 R=reflect(V,Nn), body, ls=normalize(uInv*uSun), S=uSunC*uVis;
  bool op=(uType==5||uType==6||uType==7||uType==10||uType==11||uType==12||uType==13||uType==14||uType==15||uType==16||uType==17||uType==19||uType==22||uType==23);
  if(!op){
    vec3 rl=normalize(uInv*refract(V,N,1./1.48));
    float len=max(-2.*dot(P,rl),.001);
    const int NS=22; float dt=len/float(NS);
    vec3 acc=vec3(0.), am=env(N,5.)*.55+env(vec3(0.,1.,0.),6.)*.45;
    float T=1., j=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5);
    for(int i=0;i<NS;i++){
      vec3 p=P+rl*(float(i)+j)*dt;
      vec4 m=inside(p);
      if(m.a>.01){
        float a=1.-exp(-m.a*dt), sh=.45+.55*dot(normalize(p+1e-4),ls);
        acc+=T*a*m.rgb*(max(sh,.08)*S*.95+am);
        T*=1.-a; if(T<.02) break;
      }
    }
    if(uType==2) for(int k=0;k<5;k++){
      float rs=.93-.15*float(k), b=dot(P,rl), di=b*b-(1.-rs*rs); if(di<0.) break;
      vec3 p=P+rl*(-b-sqrt(di)), g=p*(15.+3.*float(k)), c=floor(g);
      float h=h13(c+float(k)*11.);
      vec3 f=fract(g)-.5, fn=normalize(vec3(h13(c+1.),h13(c+2.),h13(c+3.))-.5);
      float sp=pow(abs(dot(fn,normalize(ls-rl))),22.)*9.;
      float a=step(.48,h)*step(length(f),.40)*.85;
      vec3 fc=h<.66?uB:h<.86?uC:vec3(1.,.95,.8);
      acc+=T*a*fc*(sp*S+am); T*=1.-a*.85;
    }
    vec3 ex=normalize(P+rl*len), od=refract(rl,-ex,1.48);
    if(dot(od,od)<.01) od=reflect(rl,-ex);
    vec3 tint=(uType==2||uType==9||uType==21)?uA:uType==20?mix(vec3(1.),uB,.55):mix(vec3(1.),uC,.7);
    float absK=(uType==2?1.6:uType==9||uType==21?.55:uType==20?1.35:.9);
    vec3 ab=pow(max(tint,.02),vec3(len*absK));
    body=acc+T*env(normalize(transpose(uInv)*od),uType==20?3.2:.6)*ab;
    body+=pow(max(dot(ex,-ls),0.),16.)*T*tint*S*(uType==20?.5:1.3);
    if(uType==18){
      // Crisp thick frosted-white heart outline stamped onto front & back of translucent heart ball
      vec2 q=vec2(P.x,P.y)/(abs(P.z)+.55)*1.55+vec2(0.,.52);
      float hd=sdHeart(q);
      float ring=smoothstep(.15,.08,abs(hd+.08))*smoothstep(.25,.55,abs(P.z));
      vec3 stamp=uB*(S*max(dot(N,uSun)*.9+.1,0.)+env(N,5.)*1.05);
      body=mix(body, stamp, ring*.94);
    }
  } else {
    vec3 c=paint(P);
    body=c*(S*max(dot(N,uSun)*.92+.08,0.)+env(N,5.)*1.05);
  }
  body*=1.-seam*.22;
  vec3 chalk=vec3(.62,.58,.52)*(S*max(dot(N,uSun),0.)*.8+env(N,5.));
  body=mix(body,chalk,sc*.78);
  body=mix(body,body*vec3(.72,.68,.62),uDamp);
  float rf=matte?.35:1.;
  vec3 c=mix(body,env(R,(matte?3.2:.4)+4.5*sc),F*(1.-.8*sc)*rf);
  float s2=pow(max(dot(Nn,normalize(uSun-V)),0.),mix(matte?90.:1400.,40.,sc));
  c+=S*s2*mix(matte?.35:14.,.10,sc);
  o=vec4(c,1.);
}`;

const C = (h) => new THREE.Color().setRGB(...hex01(h), THREE.SRGBColorSpace);
let GEO;
export class BallMesh extends THREE.Mesh {
  constructor(R, d) {
    super(
      (GEO ||= new THREE.IcosahedronGeometry(1, 12)),
      new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: vert,
        fragmentShader: frag,
        uniforms: {
          uEnv: { value: R.cube.texture },
          uA: { value: new THREE.Color() },
          uB: { value: new THREE.Color() },
          uC: { value: new THREE.Color() },
          uSun: G.sun,
          uSunC: G.sunCol,
          uInv: { value: new THREE.Matrix3() },
          uType: { value: 0 },
          uSeed: { value: 0 },
          uVis: { value: 1 },
          uDamp: { value: 0 },
          uSq: { value: new THREE.Vector4(0, 1, 0, 0) },
          uGrow: { value: 1 },
          uSc: { value: Array.from({ length: 24 }, () => new THREE.Vector4()) },
        },
      }),
    );
    this.castShadow = true;
    this.frustumCulled = false;
    this.sq = 0;
    this.sqv = 0;
    if (d) this.dress(d);
  }
  dress(d) {
    this.data = d;
    const u = this.material.uniforms;
    u.uA.value.copy(C(d.col[0]));
    u.uB.value.copy(C(d.col[1]));
    u.uC.value.copy(C(d.col[2]));
    u.uType.value = kindOf(d).n;
    u.uSeed.value = (d.seed % 997) / 997;
    this.scale.setScalar(traitOf(d).r);
    this.scars();
  }
  scars() {
    const a = this.data.scuffs,
      u = this.material.uniforms.uSc.value;
    for (let i = 0; i < 24; i++) {
      const s = a[a.length - 1 - i];
      if (s) u[i].set(s.p[0], s.p[1], s.p[2], s.r);
      else u[i].set(0, 0, 0, 0);
    }
  }
  squash(n, k) {
    this.material.uniforms.uSq.value.set(...n, k);
    this.sq = k;
  }
  frame(dt, cam, H) {
    const u = this.material.uniforms;
    this.sq *= Math.exp(-26 * dt);
    u.uSq.value.w = this.sq * Math.cos(this.sq * 9);
    this.updateMatrixWorld();
    const m = new THREE.Matrix3()
      .setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(this.quaternion))
      .transpose();
    u.uInv.value.copy(m);
    const d = this.position.distanceTo(cam.position),
      px = (this.scale.x / (d * Math.tan((cam.fov * Math.PI) / 360))) * H * 0.5;
    u.uGrow.value = this.noGrow ? 1 : Math.max(1, Math.min(2.6, 5.2 / Math.max(px * (1440 / H), 0.5)));
  }
  spin(b, dt) {
    const w = Math.hypot(b.wx, b.wy, b.wz);
    if (w > 0.01)
      this.quaternion.premultiply(
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(b.wx / w, b.wy / w, b.wz / w), w * dt),
      );
  }
}
