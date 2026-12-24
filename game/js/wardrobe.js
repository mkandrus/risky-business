// Character creator & base character roster: 8 streetwear presets, procedural headwear/hair/glasses,
// 8 customizable front+back graphic tees, live 3D turntable studio UI, and instant Actor re-dressing.
// Mixed into Game.prototype by game.js, so `this` is the game.
import { THREE } from './render.js';
import { clamp, lerp, smooth, TAU } from './util.js';
import { Sew, B } from './sew.js';
import { Actor } from './people.js';
import * as Snd from './audio.js';
import { esc } from './ui.js';

const HEAD = [0, 1.645, -0.004];
const lin = (h) => new THREE.Color(h).toArray();

// ---------- Curated Japanese-streetwear & skate palettes ----------

export const SKINS = [
  ['Porcelain', '#f2cfb6'],
  ['Peach', '#e8b591'],
  ['Warm Tan', '#d79c74'],
  ['Honey', '#c9875c'],
  ['Caramel', '#b9794f'],
  ['Chestnut', '#965c3b'],
  ['Cocoa', '#74442b'],
  ['Espresso', '#522f1f'],
];

export const EYES = [
  ['Warm Brown', '#5b3a22'],
  ['Espresso', '#2a1a12'],
  ['Teal', '#2f7f86'],
  ['Hazel', '#7d6b2e'],
  ['Amber', '#c47b2b'],
  ['Sky', '#4b86c6'],
  ['Emerald', '#3a8c5c'],
  ['Violet', '#7952a8'],
];

export const BROWS = [
  ['classic', 'Classic'],
  ['thick', 'Bold'],
  ['winged', 'Winged'],
  ['chill', 'Sleepy'],
];

export const FLAIRS = [
  ['none', 'None'],
  ['plaster', 'Bandage'],
  ['freckles', 'Freckles'],
  ['mole', 'Beauty mark'],
  ['gap', 'Gap grin'],
  ['tash', 'Peach fuzz'],
  ['stache', 'Mustache'],
];

export const HAIRS = [
  ['shaggy', 'Shaggy'],
  ['bob', 'Street Bob'],
  ['bowl', 'Fluffy Bowl'],
  ['curls', 'Curly Puff'],
  ['bun', 'Top Bun'],
  ['long', 'Long Flow'],
  ['braid', 'Back Braid'],
  ['buzz', 'Buzz Cut'],
];

export const HAIR_COLS = [
  ['Ink Black', '#1e1918'],
  ['Espresso', '#2d1f18'],
  ['Chestnut', '#663c24'],
  ['Honey', '#c9934c'],
  ['Bleach', '#ebd59b'],
  ['Copper', '#c4522a'],
  ['Bubble Pink', '#e878a3'],
  ['Mint Dye', '#6ac9ad'],
  ['Cobalt', '#3863b8'],
  ['Silver', '#c8ccd4'],
];

export const HATS = [
  ['none', 'No hat'],
  ['beanie', 'Beanie'],
  ['bucket', 'Bucket'],
  ['cap', 'Ball Cap'],
  ['pom', 'Pom Beanie'],
  ['straw', 'Sun Hat'],
  ['bandana', 'Bandana'],
];

export const GLASSES = [
  ['none', 'None'],
  ['round', 'Wire Round'],
  ['shades', 'Shades'],
  ['bold', 'Bold Frames'],
];

export const FITS = [
  ['you', 'Layered + Bag'],
  ['juno', 'Relaxed + Bag'],
  ['teo', 'Jersey'],
];

export const TEES = [
  ['risky', 'Risky Business'],
  ['bounce', 'Bounce Club'],
  ['fc', 'Capsule F.C.'],
  ['cat', 'Valpo Cat'],
  ['checker', 'Skate Checker'],
  ['ringer', 'Superball 98'],
  ['wave', 'Kanagawa'],
  ['clean', 'Blank Heavy'],
];

export const PANTS_MATS = [
  ['cord', 'Corduroy'],
  ['denim', 'Skate Denim'],
  ['chino', 'Chino'],
];

export const CLOTH_COLS = [
  ['Cream', '#ece6d8'],
  ['Charcoal', '#26242b'],
  ['Tangerine', '#e4572e'],
  ['Mustard', '#eab338'],
  ['Olive', '#5d6b4a'],
  ['Sage', '#88ab91'],
  ['Sky Denim', '#86a6d8'],
  ['Indigo', '#2f456e'],
  ['Sakura', '#f082a9'],
  ['Terracotta', '#b85c42'],
  ['Slate', '#555d6e'],
  ['Butter', '#f4d36e'],
];

export const INK_COLS = [
  ['Ink', '#1d1c22'],
  ['Cream', '#f7f3ea'],
  ['Hot Orange', '#ef5a2a'],
  ['Hot Pink', '#ff5d8f'],
  ['Gold', '#ffd23f'],
  ['Mint', '#6edec0'],
  ['Navy', '#22305a'],
  ['Crimson', '#c92e3b'],
];

export const SHOE_WAYS = [
  ['Cream / Orange', '#ece6d8', '#ef5a2a'],
  ['Panda', '#25242b', '#f4f0e8'],
  ['Navy / Gold', '#24355a', '#eab338'],
  ['Sakura / Mint', '#f09bb7', '#35bfa8'],
  ['Crimson / Sail', '#c4373c', '#f5e7c8'],
  ['Forest / Cream', '#355c42', '#f0e8d5'],
  ['Cobalt / Gold', '#2e5eb8', '#ffd23f'],
  ['Lilac / Peach', '#8c72b8', '#f59c72'],
];

// ---------- 8 Playable Base Characters ----------

export const PRESETS = [
  {
    id: 'milo',
    name: 'Milo',
    vibe: 'Hillside classic',
    fit: 'you',
    skin: '#d79c74',
    eye: '#5b3a22',
    brows: 'chill',
    flair: 'plaster',
    hair: 'shaggy',
    hairCol: '#241a16',
    hat: 'beanie',
    hatCol: '#eab338',
    glasses: 'none',
    glassCol: '#c9a64c',
    teeStyle: 'risky',
    teeCol: '#ece6d8',
    teeInk: '#1d1c22',
    teeAcc: '#ef5a2a',
    sleeveCol: '#b4b9c4',
    pantsMat: 'cord',
    pantsCol: '#5d6b4a',
    shoeCol: '#ece6d8',
    shoeAcc: '#ef5a2a',
    bagCol: '#ef6b35',
    strapCol: '#4d5a3c',
  },
  {
    id: 'juno',
    name: 'Juno',
    vibe: 'Bounce Club',
    fit: 'juno',
    skin: '#e8b591',
    eye: '#2f7f86',
    brows: 'winged',
    flair: 'mole',
    hair: 'bob',
    hairCol: '#e878a3',
    hat: 'bucket',
    hatCol: '#ece6d8',
    glasses: 'none',
    glassCol: '#26242b',
    teeStyle: 'bounce',
    teeCol: '#26242b',
    teeInk: '#f7f3ea',
    teeAcc: '#ff5d8f',
    sleeveCol: '#26242b',
    pantsMat: 'denim',
    pantsCol: '#86a6d8',
    shoeCol: '#f09bb7',
    shoeAcc: '#35bfa8',
    bagCol: '#ece6d8',
    strapCol: '#26242b',
  },
  {
    id: 'teo',
    name: 'Teo',
    vibe: 'Capsule F.C.',
    fit: 'teo',
    skin: '#b9794f',
    eye: '#4a2d16',
    brows: 'thick',
    flair: 'gap',
    hair: 'bowl',
    hairCol: '#1e1918',
    hat: 'none',
    hatCol: '#2f456e',
    glasses: 'round',
    glassCol: '#d4ac47',
    teeStyle: 'fc',
    teeCol: '#e4572e',
    teeInk: '#f7f3ea',
    teeAcc: '#22305a',
    sleeveCol: '#22305a',
    pantsMat: 'cord',
    pantsCol: '#d9cfb8',
    shoeCol: '#24355a',
    shoeAcc: '#eab338',
    bagCol: '#22305a',
    strapCol: '#22305a',
  },
  {
    id: 'sora',
    name: 'Sora',
    vibe: 'Harajuku skater',
    fit: 'juno',
    skin: '#f2cfb6',
    eye: '#7952a8',
    brows: 'winged',
    flair: 'freckles',
    hair: 'curls',
    hairCol: '#e878a3',
    hat: 'cap',
    hatCol: '#2f456e',
    glasses: 'none',
    glassCol: '#1d1c22',
    teeStyle: 'cat',
    teeCol: '#26242b',
    teeInk: '#f7f3ea',
    teeAcc: '#6edec0',
    sleeveCol: '#ece6d8',
    pantsMat: 'denim',
    pantsCol: '#363942',
    shoeCol: '#f09bb7',
    shoeAcc: '#35bfa8',
    bagCol: '#6edec0',
    strapCol: '#26242b',
  },
  {
    id: 'kenji',
    name: 'Kenji',
    vibe: 'Night cruiser',
    fit: 'you',
    skin: '#c9875c',
    eye: '#2a1a12',
    brows: 'chill',
    flair: 'none',
    hair: 'long',
    hairCol: '#1e1918',
    hat: 'pom',
    hatCol: '#b85c42',
    glasses: 'shades',
    glassCol: '#1d1c22',
    teeStyle: 'wave',
    teeCol: '#88ab91',
    teeInk: '#1d1c22',
    teeAcc: '#f7f3ea',
    sleeveCol: '#26242b',
    pantsMat: 'chino',
    pantsCol: '#26242b',
    shoeCol: '#355c42',
    shoeAcc: '#f0e8d5',
    bagCol: '#eab338',
    strapCol: '#26242b',
  },
  {
    id: 'maya',
    name: 'Maya',
    vibe: 'Plaza trickster',
    fit: 'juno',
    skin: '#74442b',
    eye: '#c47b2b',
    brows: 'classic',
    flair: 'none',
    hair: 'bun',
    hairCol: '#1e1918',
    hat: 'none',
    hatCol: '#eab338',
    glasses: 'bold',
    glassCol: '#5c341d',
    teeStyle: 'checker',
    teeCol: '#f4d36e',
    teeInk: '#1d1c22',
    teeAcc: '#c92e3b',
    sleeveCol: '#ece6d8',
    pantsMat: 'denim',
    pantsCol: '#2f456e',
    shoeCol: '#c4373c',
    shoeAcc: '#f5e7c8',
    bagCol: '#c92e3b',
    strapCol: '#1d1c22',
  },
  {
    id: 'rico',
    name: 'Rico',
    vibe: '25¢ arcade kid',
    fit: 'teo',
    skin: '#965c3b',
    eye: '#5b3a22',
    brows: 'thick',
    flair: 'plaster',
    hair: 'buzz',
    hairCol: '#1e1918',
    hat: 'bandana',
    hatCol: '#c92e3b',
    glasses: 'none',
    glassCol: '#1d1c22',
    teeStyle: 'ringer',
    teeCol: '#2f456e',
    teeInk: '#f7f3ea',
    teeAcc: '#ffd23f',
    sleeveCol: '#ece6d8',
    pantsMat: 'cord',
    pantsCol: '#b85c42',
    shoeCol: '#25242b',
    shoeAcc: '#ffd23f',
    bagCol: '#ffd23f',
    strapCol: '#2f456e',
  },
  {
    id: 'nori',
    name: 'Nori',
    vibe: 'Rooftop climber',
    fit: 'you',
    skin: '#e8b591',
    eye: '#7d6b2e',
    brows: 'classic',
    flair: 'freckles',
    hair: 'braid',
    hairCol: '#663c24',
    hat: 'straw',
    hatCol: '#dfd0a8',
    glasses: 'none',
    glassCol: '#c9a64c',
    teeStyle: 'clean',
    teeCol: '#ece6d8',
    teeInk: '#22305a',
    teeAcc: '#ef5a2a',
    sleeveCol: '#555d6e',
    pantsMat: 'cord',
    pantsCol: '#555d6e',
    shoeCol: '#2e5eb8',
    shoeAcc: '#ffd23f',
    bagCol: '#2e5eb8',
    strapCol: '#555d6e',
  },
];

export const presetOf = (id) => PRESETS.find((p) => p.id === id) || PRESETS[0];

/** Validate and fill defaults on any saved/partial look object. */
export function normalizeLook(raw) {
  const base = presetOf(raw?.id || raw?.preset || 'milo');
  const out = { ...base, ...(raw || {}) };
  if (!FITS.some(([k]) => k === out.fit)) out.fit = base.fit;
  if (!HAIRS.some(([k]) => k === out.hair)) out.hair = base.hair;
  if (!HATS.some(([k]) => k === out.hat)) out.hat = base.hat;
  if (!GLASSES.some(([k]) => k === out.glasses)) out.glasses = base.glasses;
  if (!TEES.some(([k]) => k === out.teeStyle)) out.teeStyle = base.teeStyle;
  if (!PANTS_MATS.some(([k]) => k === out.pantsMat)) out.pantsMat = base.pantsMat;
  if (!BROWS.some(([k]) => k === out.brows)) out.brows = base.brows;
  if (!FLAIRS.some(([k]) => k === out.flair)) out.flair = base.flair;
  out.name = String(out.name || base.name).slice(0, 14);
  return out;
}

/** Roll a cohesive, stylish streetwear look in one click. */
export function randomLook() {
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const base = pick(PRESETS);
  const teeC = pick(CLOTH_COLS)[1];
  const darkTee = new THREE.Color(teeC).getHSL({ h: 0, s: 0, l: 0 }).l < 0.35;
  const ink = darkTee ? pick(['#f7f3ea', '#ffd23f', '#6edec0']) : pick(['#1d1c22', '#22305a', '#c92e3b']);
  const acc = pick(INK_COLS.filter(([, c]) => c !== teeC && c !== ink))[1];
  const shoe = pick(SHOE_WAYS);
  return normalizeLook({
    id: 'custom',
    name: base.name,
    vibe: 'Custom fit',
    fit: pick(FITS)[0],
    skin: pick(SKINS)[1],
    eye: pick(EYES)[1],
    brows: pick(BROWS)[0],
    flair: pick(FLAIRS)[0],
    hair: pick(HAIRS)[0],
    hairCol: pick(HAIR_COLS)[1],
    hat: pick(HATS)[0],
    hatCol: pick(CLOTH_COLS)[1],
    glasses: Math.random() < 0.45 ? pick(GLASSES.slice(1))[0] : 'none',
    glassCol: pick(['#1d1c22', '#d4ac47', '#5c341d', '#ece6d8']),
    teeStyle: pick(TEES)[0],
    teeCol: teeC,
    teeInk: ink,
    teeAcc: acc,
    sleeveCol: pick(['#ece6d8', '#b4b9c4', '#26242b', '#22305a', '#5d6b4a']),
    pantsMat: pick(PANTS_MATS)[0],
    pantsCol: pick(CLOTH_COLS)[1],
    shoeCol: shoe[1],
    shoeAcc: shoe[2],
    bagCol: pick(CLOTH_COLS)[1],
    strapCol: pick(['#26242b', '#4d5a3c', '#22305a', '#ece6d8']),
  });
}

/** Convert a look object into a Face constructor description object. */
export function faceConfig(look) {
  const L = normalizeLook(look);
  const darkHair = new THREE.Color(L.hairCol).getHSL({ h: 0, s: 0, l: 0 }).l < 0.25;
  const browCol = darkHair ? '#221815' : new THREE.Color(L.hairCol).multiplyScalar(0.75).getStyle();
  const skinL = new THREE.Color(L.skin).getHSL({ h: 0, s: 0, l: 0 }).l;
  const lip = skinL < 0.35 ? '#52251d' : skinL < 0.55 ? '#6e342a' : '#964546';
  return {
    iris: L.eye,
    lash: '#1b1313',
    brow: browCol,
    lip,
    bw: L.brows === 'thick' ? 15 : L.brows === 'winged' ? 9 : 12,
    sleepy: L.brows === 'chill' ? 0.16 : 0,
    liner: L.brows === 'winged' ? L.teeAcc || '#ff5d9a' : null,
    wing: L.brows === 'winged' ? 1 : 0,
    big: L.brows === 'winged' ? 1.08 : 1.0,
    skin: L.skin,
    plaster: L.flair === 'plaster' ? 1 : 0,
    freckles: L.flair === 'freckles' ? 1 : 0,
    mole: L.flair === 'mole' ? 1 : 0,
    gap: L.flair === 'gap' ? 1 : 0,
    tash: L.flair === 'tash' ? 1 : 0,
    stache: L.flair === 'stache' ? browCol : 0,
  };
}

// ---------- 8 Customizable Front+Back Graphic Tee Templates ----------

export function drawTeeArt(look) {
  const L = normalizeLook(look);
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 1024;
  const x = c.getContext('2d');
  const bg = L.teeCol,
    ink = L.teeInk,
    acc = L.teeAcc;
  x.fillStyle = bg;
  x.fillRect(0, 0, 2048, 1024);

  const T = (t, px, X, Y, col, font = 'Dela Gothic One', rot = 0) => {
    x.save();
    x.translate(X, Y);
    x.rotate(rot);
    x.font = `${px}px "${font}", sans-serif`;
    x.fillStyle = col;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(t, 0, 0);
    x.restore();
  };
  const ball = (X, Y, r, a, b) => {
    x.fillStyle = a;
    x.beginPath();
    x.arc(X, Y, r, 0, TAU);
    x.fill();
    x.save();
    x.clip();
    x.strokeStyle = b;
    x.lineWidth = r * 0.26;
    for (let i = -2; i < 3; i++) {
      x.beginPath();
      for (let k = -20; k <= 20; k++)
        x.lineTo(X + (k / 20) * r * 1.1, Y + i * r * 0.52 + Math.sin(k * 0.22 + i) * r * 0.22);
      x.stroke();
    }
    x.restore();
  };

  if (L.teeStyle === 'risky') {
    T('弾', 60, 640, 330, acc);
    ball(1536, 470, 126, acc, '#ffd166');
    T('RISKY', 78, 1488, 296, ink);
    T('BUSINESS', 52, 1530, 648, ink);
    T('ボールに命を', 37, 1536, 720, acc);
  } else if (L.teeStyle === 'bounce') {
    T('ばうんど', 70, 512, 415, ink);
    T('BOUNCE CLUB', 26, 512, 474, acc);
    x.fillStyle = acc;
    x.beginPath();
    x.arc(1536, 450, 200, 0, TAU);
    x.fill();
    T('跳', 270, 1536, 455, bg);
    T('NEVER LET IT ROLL', 28, 1536, 700, ink);
  } else if (L.teeStyle === 'fc') {
    const st = new THREE.Color(bg).offsetHSL(0, 0.04, 0.07).getStyle();
    for (let i = 0; i < 2; i++)
      for (let k = 0; k < 9; k++)
        if (k % 2) {
          x.fillStyle = st;
          x.fillRect(i * 1024 + k * 114, 0, 114, 1024);
        }
    x.fillStyle = acc;
    for (const X of [0, 1024]) x.fillRect(X, 930, 1024, 26);
    T('カプセル', 74, 512, 470, ink);
    T('F.C.', 38, 512, 540, ink);
    ball(650, 320, 36, acc, '#ffd23f');
    const O = (t, p, X, Y) => {
      x.save();
      x.font = `${p}px "Dela Gothic One"`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.lineJoin = 'round';
      x.lineWidth = p * 0.14;
      x.strokeStyle = acc;
      x.strokeText(t, X, Y);
      x.fillStyle = ink;
      x.fillText(t, X, Y);
      x.restore();
    };
    O((L.name || 'KEVIN').toUpperCase().slice(0, 8), 82, 1536, 285);
    O('8', 340, 1536, 555);
  } else if (L.teeStyle === 'cat') {
    // Valparaiso street cat mural print!
    T('ねこ', 64, 640, 330, acc);
    x.save();
    x.translate(1536, 470);
    x.fillStyle = acc;
    x.beginPath();
    x.arc(0, 0, 215, 0, TAU);
    x.fill();
    x.fillStyle = '#1e2138';
    x.beginPath();
    x.moveTo(-135, 160);
    x.lineTo(-105, -140);
    x.lineTo(-35, -62);
    x.lineTo(35, -62);
    x.lineTo(105, -140);
    x.lineTo(135, 160);
    x.closePath();
    x.fill();
    for (const s of [-1, 1]) {
      x.fillStyle = '#ffe07a';
      x.beginPath();
      x.ellipse(s * 52, -10, 38, 34, 0, 0, TAU);
      x.fill();
      x.fillStyle = '#ef3e5b';
      x.beginPath();
      x.arc(s * 52 + 8, -14, 17, 0, TAU);
      x.fill();
      x.fillStyle = '#fff';
      x.beginPath();
      x.arc(s * 52 + 2, -20, 6, 0, TAU);
      x.fill();
    }
    x.fillStyle = '#f59ab5';
    x.beginPath();
    x.moveTo(-18, 42);
    x.lineTo(18, 42);
    x.lineTo(0, 68);
    x.closePath();
    x.fill();
    x.strokeStyle = '#f4e9d0';
    x.lineWidth = 6;
    for (const s of [-1, 1])
      for (const dy of [-10, 8, 26]) {
        x.beginPath();
        x.moveTo(s * 42, 46 + dy);
        x.lineTo(s * 124, 38 + dy * 1.2);
        x.stroke();
      }
    x.restore();
    T('VALPO CAT', 50, 1536, 735, ink);
  } else if (L.teeStyle === 'checker') {
    // Classic skate checkerboard band front & back + 25c back crest
    const sq = 42;
    for (const ox of [0, 1024])
      for (let r = 0; r < 3; r++)
        for (let col = 0; col < 25; col++)
          if ((r + col) % 2 === 0) {
            x.fillStyle = ink;
            x.fillRect(ox + col * sq, 380 + r * sq, sq, sq);
          }
    x.fillStyle = acc;
    x.fillRect(0, 368, 2048, 12);
    x.fillRect(0, 380 + 3 * sq, 2048, 12);
    x.fillStyle = acc;
    x.beginPath();
    x.arc(1536, 445, 118, 0, TAU);
    x.fill();
    x.strokeStyle = bg;
    x.lineWidth = 10;
    x.stroke();
    T('25¢', 88, 1536, 448, bg);
    T('PLAY FOR KEEPS', 36, 1536, 650, ink);
  } else if (L.teeStyle === 'ringer') {
    // Retro athletic ringer + stacked varsity typography
    x.fillStyle = acc;
    x.fillRect(0, 910, 2048, 34);
    T('SUPERBALL', 62, 512, 390, ink);
    T("'98", 54, 512, 468, acc);
    x.strokeStyle = acc;
    x.lineWidth = 12;
    x.strokeRect(1316, 260, 440, 420);
    T('SUPER', 78, 1536, 355, ink);
    T('BALL', 88, 1536, 455, acc);
    T('スーパーボール', 34, 1536, 555, ink);
    ball(1536, 628, 34, acc, '#fff');
  } else if (L.teeStyle === 'wave') {
    // Layered streetwear wave stripes + bold Kanji badge
    for (let k = 0; k < 4; k++) {
      x.strokeStyle = k % 2 ? acc : ink;
      x.lineWidth = 22;
      x.beginPath();
      for (let i = 0; i <= 40; i++) {
        const px = 1240 + (i / 40) * 592,
          py = 440 + k * 42 + Math.sin(i * 0.45 + k * 0.6) * 26;
        if (i === 0) x.moveTo(px, py);
        else x.lineTo(px, py);
      }
      x.stroke();
    }
    ball(1536, 330, 82, acc, bg);
    T('ボイン', 70, 512, 400, ink);
    T('STREET BOUNCE', 26, 512, 462, acc);
    T('RISKY WAVE', 46, 1536, 685, ink);
  } else {
    // Clean heavyweight minimalist tee with subtle embroidered mini-ball on chest
    ball(645, 340, 32, acc, ink);
    T('R·B', 26, 1536, 250, ink);
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------- Vertex-color recoloring helpers (preserve baked AO & shading!) ----------

export function recolorSkin(geo, hex, isLimbs = false, sockHex = '#efe6d0') {
  const C = geo.attributes.color,
    P = geo.attributes.position;
  if (!C) return;
  const target = new THREE.Color(hex),
    sock = new THREE.Color(sockHex);
  let sum = 0,
    cnt = 0;
  for (let i = 0; i < C.count; i++) {
    const x = P.getX(i),
      y = P.getY(i);
    if (isLimbs && Math.abs(x) < 0.24 && y > 0.07 && y < 0.62) continue;
    sum += C.getX(i) + C.getY(i) + C.getZ(i);
    cnt++;
  }
  const mean = sum / Math.max(1, cnt) || 1;
  for (let i = 0; i < C.count; i++) {
    const x = P.getX(i),
      y = P.getY(i);
    if (isLimbs && Math.abs(x) < 0.24 && y > 0.07 && y < 0.62) {
      C.setXYZW(i, sock.r, sock.g, sock.b, 1);
      continue;
    }
    const l = clamp((C.getX(i) + C.getY(i) + C.getZ(i)) / mean, 0.58, 1.16);
    C.setXYZW(i, clamp(target.r * l, 0, 1), clamp(target.g * l, 0, 1), clamp(target.b * l, 0, 1), 1);
  }
  C.needsUpdate = true;
}

export function recolorSolid(geo, hex, minL = 0.62, maxL = 1.16) {
  const C = geo.attributes.color;
  if (!C) return;
  const target = new THREE.Color(hex);
  let sum = 0;
  for (let i = 0; i < C.count; i++) sum += C.getX(i) + C.getY(i) + C.getZ(i);
  const mean = sum / Math.max(1, C.count) || 1;
  for (let i = 0; i < C.count; i++) {
    const l = clamp((C.getX(i) + C.getY(i) + C.getZ(i)) / mean, minL, maxL);
    C.setXYZW(i, clamp(target.r * l, 0, 1), clamp(target.g * l, 0, 1), clamp(target.b * l, 0, 1), 1);
  }
  C.needsUpdate = true;
}

/** Recolor Teo's 3-zone sneaker mesh (dark navy upper + white midsole/panels + gold accent) into any skate colorway! */
export function recolorShoes(geo, upperHex, accHex) {
  const C = geo.attributes.color;
  if (!C) return;
  const up = new THREE.Color(upperHex),
    ac = new THREE.Color(accHex);
  for (let i = 0; i < C.count; i++) {
    const r = C.getX(i),
      g = C.getY(i),
      b = C.getZ(i);
    // Teo's shoes are linear-decoded: white midsole/panels are bright (r,g,b > 0.45); navy upper is dark; gold accent has high r-b!
    const lum = (r + g + b) / 3;
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    if (lum < 0.28) {
      const k = clamp(lum / 0.053, 0.78, 1.05);
      C.setXYZW(i, clamp(up.r * k, 0, 1), clamp(up.g * k, 0, 1), clamp(up.b * k, 0, 1), 1);
    } else if (sat > 0.25 && r > b) {
      const k = clamp(lum / 0.43, 0.82, 1.08);
      C.setXYZW(i, clamp(ac.r * k, 0, 1), clamp(ac.g * k, 0, 1), clamp(ac.b * k, 0, 1), 1);
    }
  }
  C.needsUpdate = true;
}

// ---------- Procedural Sew Hair, Hats & Glasses (rigged to crew bones 0..4!) ----------

const sewToCrewGeo = (S) => {
  const g = S.geometry();
  // Ensure clean RGBA color attribute + UVs matching standard crew materials
  const c = g.attributes.color,
    p = g.attributes.position;
  const rgba = new Float32Array(c.count * 4),
    uv = new Float32Array(c.count * 2);
  for (let i = 0; i < c.count; i++) {
    rgba[i * 4] = c.getX(i);
    rgba[i * 4 + 1] = c.getY(i);
    rgba[i * 4 + 2] = c.getZ(i);
    rgba[i * 4 + 3] = 1;
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    uv[i * 2] = (z < -0.008 ? -x : x) + z * 0.6;
    uv[i * 2 + 1] = y;
  }
  g.setAttribute('color', new THREE.BufferAttribute(rgba, 4));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
};

/** Build procedural hairstyles ('curls','bun','long','braid','buzz') using Sew, tucked cleanly if a snug hat is worn. */
export function buildSewHair(look, headGeo) {
  const L = normalizeLook(look);
  if (!['curls', 'bun', 'long', 'braid', 'buzz'].includes(L.hair)) return null;
  const S = new Sew(),
    hc = lin(L.hairCol),
    hc2 = hc.map((v) => v * 0.65),
    hasHat = L.hat !== 'none' && L.hat !== 'bandana';
  const dir = (p) => {
    const dx = p[0] - HEAD[0],
      dy = p[1] - HEAD[1],
      dz = p[2] - HEAD[2],
      l = Math.hypot(dx, dy, dz) || 1;
    return [dx / l, dy / l, dz / l];
  };
  const line = (d) => {
    const a = Math.abs(Math.atan2(d[0], d[2]));
    return (
      lerp(lerp(L.hair === 'buzz' ? 0.56 : 0.48, 0.04, smooth(0.5, 1.25, a)), -0.44, smooth(1.45, 2.1, a)) +
      0.04 * Math.sin(a * 13) * smooth(1.2, 0.3, a)
    );
  };
  const thick = L.hair === 'buzz' ? 0.011 : hasHat ? 0.014 : 0.022;
  S.part(headGeo, (p) => {
    if (p[1] < 1.5) return null;
    const d = dir(p),
      v = d[1] - line(d);
    if (v < -0.09) return null;
    const t = smooth(-0.09, 0.12, v),
      a = Math.atan2(d[0], d[2]),
      o = thick * t * (1 + 0.16 * Math.sin(a * 9 + d[1] * 4) * Math.cos(d[1] * 7)) - 0.002 * (1 - t);
    return {
      p: [p[0] + d[0] * o, p[1] + d[1] * o, p[2] + d[2] * o],
      c: hc.map((u) => u * lerp(0.72, 1, t)),
      c2: hc2,
      w: [[B.head, 1]],
    };
  });
  if (L.hair === 'bun') {
    const by = hasHat ? 1.66 : 1.755,
      bz = hasHat ? -0.125 : -0.085;
    S.egg([0, by, bz], [0.056, 0.052, 0.052], [[B.head, 1]], { col: L.hairCol, seg: 12, rows: 8 });
  }
  if (L.hair === 'curls') {
    for (let i = 0; i < 48; i++) {
      const y = 0.92 - (1.35 * (i + 0.5)) / 48,
        a = i * 2.39996,
        r = Math.sqrt(Math.max(0, 1 - y * y)),
        d = [r * Math.cos(a), y, r * Math.sin(a)];
      if (d[2] > 0.15 && y < 0.52) continue;
      if (hasHat && (y > 0.22 || (d[2] > 0 && y > 0.05))) continue;
      const q = [HEAD[0] + d[0] * 0.104, HEAD[1] + d[1] * 0.122, HEAD[2] + d[2] * 0.114 - 0.006],
        z = (hasHat ? 0.024 : 0.033) + 0.007 * Math.sin(i * 5);
      S.egg(q, [z, z, z], [[B.head, 1]], { col: L.hairCol, seg: 8, rows: 5 });
    }
  }
  if (L.hair === 'long') {
    const pt = [1.7, 1.63, 1.55, 1.47, 1.39, 1.31, 1.24];
    S.loft(
      pt.length,
      16,
      (j, i) => {
        const a = Math.PI * 0.92 + (i / 16) * Math.PI * 1.16,
          r = [0.088, 0.098, 0.104, 0.108, 0.108, 0.098, 0.08][j];
        return [Math.cos(a) * r, pt[j] + 0.012 * Math.sin(i * 2.3), Math.sin(a) * r * 1.06 + 0.008];
      },
      (p) => [
        [B.head, smooth(1.36, 1.52, p[1])],
        [B.chest, 1 - smooth(1.36, 1.52, p[1])],
      ],
      { col: L.hairCol, open: 1 },
    );
  }
  if (L.hair === 'braid') {
    const pt = [];
    for (let i = 0; i < 13; i++) {
      const u = i / 12;
      pt.push([
        0.015 * Math.sin(i),
        1.6 - i * 0.033,
        -0.128 - 0.052 * smooth(0.15, 0.8, u) - 0.008 * Math.sin(i * 0.5),
      ]);
    }
    S.tube(
      pt,
      pt.map((_, i) => (i > 11 ? 0.012 : 0.024 + 0.006 * Math.abs(Math.sin(i * 1.57)))),
      8,
      (p) => [
        [B.head, smooth(1.32, 1.52, p[1])],
        [B.chest, 1 - smooth(1.32, 1.52, p[1])],
      ],
      { col: L.hairCol },
    );
  }
  return sewToCrewGeo(S);
}

/** Build procedural headwear ('cap','pom','straw','bandana') using Sew, rigged cleanly to B.head. */
export function buildSewHat(look, headGeo) {
  const L = normalizeLook(look);
  if (!['cap', 'pom', 'straw', 'bandana'].includes(L.hat)) return null;
  const S = new Sew(),
    col = L.hatCol,
    band = L.teeAcc || '#1d1c22';
  if (L.hat === 'cap') {
    S.hat(
      [
        [0.108, -0.006],
        [0.109, 0.034],
        [0.101, 0.066],
        [0.074, 0.092],
        [0.032, 0.104],
        [0.004, 0.106],
      ],
      { col, tilt: -0.14 },
    );
    S.loft(
      3,
      14,
      (j, i) => {
        const a = Math.PI * (0.1 + 0.8 * (i / 14)),
          r = 0.096 + j * 0.042;
        return [
          Math.cos(a) * (0.104 + j * 0.007),
          1.714 - j * 0.008 - 0.005 * Math.cos(a * 2 - Math.PI),
          Math.sin(a) * r * 1.14 - 0.004,
        ];
      },
      () => [[B.head, 1]],
      { col: new THREE.Color(col).multiplyScalar(0.86).getStyle(), open: 1 },
    );
  } else if (L.hat === 'pom') {
    S.hat(
      [
        [0.11, -0.022],
        [0.114, 0.012],
        [0.112, 0.034],
        [0.108, 0.036],
        [0.104, 0.068],
        [0.084, 0.1],
        [0.048, 0.12],
        [0.004, 0.126],
      ],
      { col, tilt: -0.2 },
    );
    S.egg([0, 1.825, -0.045], [0.03, 0.03, 0.03], [[B.head, 1]], { col: L.teeCol || '#f7f3ea', seg: 10, rows: 7 });
  } else if (L.hat === 'straw') {
    S.hat(
      [
        [0.195, -0.012],
        [0.19, -0.002],
        [0.112, 0.008],
        [0.109, 0.032],
        [0.103, 0.072],
        [0.074, 0.094],
        [0.004, 0.098],
      ],
      { col, tilt: -0.14 },
    );
    S.hat(
      [
        [0.112, 0.01],
        [0.11, 0.036],
      ],
      { col: band, tilt: -0.14 },
    );
  } else if (L.hat === 'bandana') {
    const dir = (p) => {
      const dx = p[0] - HEAD[0],
        dy = p[1] - HEAD[1],
        dz = p[2] - HEAD[2],
        l = Math.hypot(dx, dy, dz) || 1;
      return [dx / l, dy / l, dz / l];
    };
    const c = lin(col);
    S.part(headGeo, (p) => {
      const d = dir(p);
      if (p[1] < 1.55 || d[1] < 0.14 || d[1] > 0.68) return null;
      return { p: [p[0] + d[0] * 0.027, p[1] + d[1] * 0.027, p[2] + d[2] * 0.027], c, w: [[B.head, 1]] };
    });
    for (const s of [1, -1])
      S.egg([s * 0.026, 1.65, -0.132], [0.032, 0.022, 0.014], [[B.head, 1]], { col, seg: 8, rows: 5 });
  }
  return sewToCrewGeo(S);
}

/** Build bold thick-rimmed streetwear acetate glasses using Sew. */
export function buildSewGlasses(look) {
  const L = normalizeLook(look);
  if (L.glasses !== 'bold') return null;
  const S = new Sew(),
    col = L.glassCol || '#26242b';
  for (const s of [1, -1]) {
    const ring = [];
    for (let i = 0; i <= 14; i++)
      ring.push([s * 0.035 + 0.027 * Math.cos((i / 14) * TAU), 1.628 + 0.022 * Math.sin((i / 14) * TAU), 0.109]);
    S.tube(
      ring,
      ring.map(() => 0.0044),
      6,
      () => [[B.head, 1]],
      { col },
    );
    S.tube(
      [
        [s * 0.062, 1.63, 0.105],
        [s * 0.088, 1.63, 0.05],
        [s * 0.09, 1.63, -0.012],
      ],
      [0.0038, 0.0038, 0.0038],
      5,
      () => [[B.head, 1]],
      { col, up: [0, 1, 0.01] },
    );
  }
  S.tube(
    [
      [-0.012, 1.632, 0.11],
      [0.012, 1.632, 0.11],
    ],
    [0.0038, 0.0038],
    5,
    () => [[B.head, 1]],
    { col, up: [0, 1, 0] },
  );
  return sewToCrewGeo(S);
}

// ---------- Game Mixin: Live Look Swapping & 3D Turntable Studio ----------

export const Wardrobe = {
  /** Apply a character look to `this.you` live in-place, preserving position, animation, and night lighting. */
  applyLook(look, saveIt = true) {
    const L = normalizeLook(look);
    const k = this.you,
      old = k.a;
    if (saveIt) {
      this.save.look = L;
      this.persist();
    }
    const baseData = this.crew[L.fit] || this.crew.you;
    const next = new Actor(baseData, 'you', L, this.crew);
    next.wallAhead = old.wallAhead;
    next.nearAt = old.nearAt;
    next.rayAt = old.rayAt;
    next.groundAt = old.groundAt;
    next.pos.copy(old.pos);
    next.vel.copy(old.vel);
    next.yaw = old.yaw;
    next.face = old.face;
    next.heading = old.heading;
    next.gy = old.gy;
    next.hold = old.hold;
    next.speed = old.speed;
    /* a ball may be on its way into this hand while the turn changes */
    next.meet = old.meet;
    next.look = old.look;
    if (this.cf?.night && this.R.env?.texture) {
      next.root.traverse((o) => {
        const m = o.material;
        if (m) {
          m.envMap = this.R.env.texture;
          m.envMapIntensity = 2.1;
          m.needsUpdate = true;
        }
      });
    }
    this.R.scene.remove(old.root);
    old.dispose?.();
    this.R.scene.add(next.root);
    k.a = next;
    k.a.update(0.016, k.a.gy ?? 0);
    k.a.update(0.016, k.a.gy ?? 0);
    return L;
  },

  /** Open the live 3D Character Studio (turntable camera on the left, editor panel on the right). */
  openStudio(from = 'bag', tab = 'presets') {
    const prevMode = this.studio?.from ? this.studio.prevMode : this.mode;
    const prevLook = this.studio?.prevLook || normalizeLook(this.save.look);
    const cur = normalizeLook(this.save.look);
    if (!this.studio) {
      this.studio = {
        from,
        prevMode,
        prevLook,
        view: 'front',
        yaw: 0.28,
        targetYaw: 0.28,
        tab,
        drag: false,
        dragX: 0,
        ballVis: this.you.ball.visible,
      };
      this.mode = 'studio';
      this.ui.hud(false);
      this.you.a.vel.set(0, 0, 0);
      this.you.a.speed = 0;
      this.you.a.look = null;
      this.you.a.hold = 0;
      this.you.ball.visible = false;
      this.applyLook(cur, false);
      this.bindStudioDrag(true);
    } else {
      this.studio.tab = tab;
    }
    this.renderStudio(cur);
  },

  closeStudio(revert = false) {
    const st = this.studio;
    if (!st) return;
    this.bindStudioDrag(false);
    const from = st.from,
      prevMode = st.prevMode,
      prevLook = st.prevLook;
    this.studio = null;
    if (revert) {
      this.applyLook(prevLook, true);
    } else {
      this.save.look = normalizeLook(this.save.look);
      this.persist();
    }
    this.you.a.hold = this.you.data && this.you.st === 'hand' ? 1 : 0;
    this.you.ball.visible = st.ballVis;
    this.mode = prevMode === 'title' ? 'title' : 'play';
    if (from === 'title' && this.showTitle) {
      this.showTitle();
    } else if (from === 'bag') {
      this.ui.hud(true);
      this.journal();
    } else {
      this.ui.hud(true);
      this.closeSheet();
    }
  },

  bindStudioDrag(on) {
    if (this._stDown) {
      removeEventListener('mousedown', this._stDown);
      removeEventListener('mousemove', this._stMove);
      removeEventListener('mouseup', this._stUp);
      this._stDown = this._stMove = this._stUp = null;
    }
    if (!on) return;
    this._stDown = (e) => {
      if (!this.studio || e.target.closest?.('#sheet > div')) return;
      this.studio.drag = true;
      this.studio.dragX = e.clientX;
    };
    this._stMove = (e) => {
      if (!this.studio?.drag) return;
      const dx = e.clientX - this.studio.dragX;
      this.studio.dragX = e.clientX;
      this.studio.targetYaw += dx * 0.012;
    };
    this._stUp = () => {
      if (this.studio) this.studio.drag = false;
    };
    addEventListener('mousedown', this._stDown);
    addEventListener('mousemove', this._stMove);
    addEventListener('mouseup', this._stUp);
  },

  renderStudio(L) {
    const st = this.studio;
    if (!st) return;
    const prevBody = this.ui.el.querySelector('.st-body'),
      keepScroll = prevBody && st._lastTab === st.tab ? prevBody.scrollTop : 0;
    st._lastTab = st.tab;
    const swatches = (list, field, curVal, isPair = false) =>
      `<div class="swatches">${list
        .map((item) => {
          const [label, col, acc] = item;
          const active = isPair
            ? L.shoeCol.toLowerCase() === col.toLowerCase() && L.shoeAcc.toLowerCase() === acc.toLowerCase()
            : String(curVal || '').toLowerCase() === col.toLowerCase();
          const bg = isPair ? `linear-gradient(135deg,${col} 55%,${acc} 55%)` : col;
          return `<button type="button" class="sw${active ? ' on' : ''}" data-set="${field}" data-v="${col}"${acc ? ` data-v2="${acc}"` : ''} title="${esc(label)}" aria-label="${esc(label)}" aria-pressed="${active}" style="background:${bg}"></button>`;
        })
        .join('')}</div>`;
    const pills = (list, field, curVal) =>
      `<div class="chips">${list
        .map(
          ([k, label]) =>
            `<button type="button" data-set="${field}" data-v="${k}" aria-pressed="${curVal === k}">${esc(label)}</button>`,
        )
        .join('')}</div>`;

    let body = '';
    if (st.tab === 'presets') {
      body = `
        <div class="pgrid">${PRESETS.map(
          (p) =>
            `<button type="button" class="pcard${L.id === p.id ? ' on' : ''}" data-preset="${p.id}">
              <span class="dots"><i style="background:${p.skin}"></i><i style="background:${p.teeCol}"></i><i style="background:${p.teeAcc}"></i><i style="background:${p.pantsCol}"></i></span>
              <b>${esc(p.name)}</b><small>${esc(p.vibe)}</small>
            </button>`,
        ).join('')}</div>
        <div class="field"><label for="char-name">Name</label><input id="char-name" maxlength="14" value="${esc(L.name)}" autocomplete="off" placeholder="Your name"></div>
        <div class="row"><button type="button" data-rand>Surprise me</button></div>`;
    } else if (st.tab === 'face') {
      body = `
        <div class="field"><b>Skin tone</b>${swatches(SKINS, 'skin', L.skin)}</div>
        <div class="field"><b>Eye color</b>${swatches(EYES, 'eye', L.eye)}</div>
        <div class="field"><b>Brows & lashes</b>${pills(BROWS, 'brows', L.brows)}</div>
        <div class="field"><b>Face detail</b>${pills(FLAIRS, 'flair', L.flair)}</div>
        <div class="field"><b>Hairstyle</b>${pills(HAIRS, 'hair', L.hair)}</div>
        <div class="field"><b>Hair color</b>${swatches(HAIR_COLS, 'hairCol', L.hairCol)}</div>
        <div class="field"><b>Headwear</b>${pills(HATS, 'hat', L.hat)}</div>
        ${L.hat !== 'none' ? `<div class="field"><b>Hat color</b>${swatches(CLOTH_COLS, 'hatCol', L.hatCol)}</div>` : ''}
        <div class="field"><b>Eyewear</b>${pills(GLASSES, 'glasses', L.glasses)}</div>
        ${L.glasses !== 'none' ? `<div class="field"><b>Frame color</b>${swatches(INK_COLS, 'glassCol', L.glassCol)}</div>` : ''}`;
    } else if (st.tab === 'outfit') {
      body = `
        <div class="field"><b>Fit & silhouette</b>${pills(FITS, 'fit', L.fit)}</div>
        <div class="field"><b>Tee graphic</b>${pills(TEES, 'teeStyle', L.teeStyle)}</div>
        <div class="field"><b>Tee base</b>${swatches(CLOTH_COLS, 'teeCol', L.teeCol)}</div>
        <div class="field"><b>Graphic ink</b>${swatches(INK_COLS, 'teeInk', L.teeInk)}</div>
        <div class="field"><b>Graphic accent</b>${swatches(INK_COLS, 'teeAcc', L.teeAcc)}</div>
        ${L.fit !== 'juno' ? `<div class="field"><b>Under-sleeves</b>${swatches(CLOTH_COLS, 'sleeveCol', L.sleeveCol)}</div>` : ''}
        <div class="field"><b>Pants fabric</b>${pills(PANTS_MATS, 'pantsMat', L.pantsMat)}</div>
        <div class="field"><b>Pants color</b>${swatches(CLOTH_COLS, 'pantsCol', L.pantsCol)}</div>`;
    } else {
      body = `
        <div class="field"><b>Sneaker colorways</b>${swatches(SHOE_WAYS, 'shoePair', null, true)}</div>
        <div class="field"><b>Shoe upper</b>${swatches(CLOTH_COLS, 'shoeCol', L.shoeCol)}</div>
        <div class="field"><b>Shoe accent</b>${swatches(INK_COLS, 'shoeAcc', L.shoeAcc)}</div>
        ${
          L.fit !== 'teo'
            ? `<div class="field"><b>Sling bag color</b>${swatches(CLOTH_COLS, 'bagCol', L.bagCol)}</div>
               <div class="field"><b>Bag strap</b>${swatches(INK_COLS, 'strapCol', L.strapCol)}</div>`
            : `<p class="note">Switch fit to Layered + Bag or Relaxed + Bag in Outfit to wear a sling bag.</p>`
        }`;
    }

    const tabs = [
      ['presets', 'Base crew'],
      ['face', 'Face & Hair'],
      ['outfit', 'Outfit'],
      ['kicks', 'Kicks & Bag'],
    ];
    const views = [
      ['front', 'Front'],
      ['back', 'Back'],
      ['face', 'Face'],
    ];

    const e = this.openSheet(
      `<div class="studio">
        <div class="st-head">
          <div><h2>Character studio</h2><p class="st-sub">Drag on the left to spin. Pick a base character or mix your own streetwear fit.</p></div>
        </div>
        <div class="chips st-cam">${views
          .map(
            ([k, label]) => `<button type="button" data-view="${k}" aria-pressed="${st.view === k}">${label}</button>`,
          )
          .join('')}<button type="button" data-spin>↻ Turn</button></div>
        <div class="st-tabs">${tabs
          .map(([k, label]) => `<button type="button" data-tab="${k}" aria-pressed="${st.tab === k}">${label}</button>`)
          .join('')}</div>
        <div class="st-body">${body}</div>
        <div class="row st-foot">
          <button type="button" class="hot" data-done>${st.from === 'title' ? 'Looks good' : 'Wear this'}</button>
          <button type="button" class="txt" data-cancel>Cancel</button>
        </div>
      </div>`,
      {},
      'right',
    );
    const newBody = e.querySelector('.st-body');
    if (newBody && keepScroll) newBody.scrollTop = keepScroll;

    const update = (patch, cheer = false) => {
      const next = normalizeLook({ ...L, ...patch, id: patch.id ?? 'custom' });
      this.save.look = next;
      this.applyLook(next, false);
      if (cheer) this.you.a.emote('big', 0.9);
      Snd.sfx.tick();
      this.renderStudio(next);
    };

    e.querySelectorAll('[data-tab]').forEach(
      (b) =>
        (b.onclick = () => {
          st.tab = b.dataset.tab;
          if (st.tab === 'face' && st.view === 'back') (st.view = 'face'), (st.targetYaw = 0.22);
          Snd.sfx.tick();
          this.renderStudio(L);
        }),
    );
    e.querySelectorAll('[data-view]').forEach(
      (b) =>
        (b.onclick = () => {
          st.view = b.dataset.view;
          st.targetYaw = st.view === 'back' ? Math.PI + 0.22 : 0.24;
          Snd.sfx.tick();
          this.renderStudio(L);
        }),
    );
    const spinBtn = e.querySelector('[data-spin]');
    if (spinBtn)
      spinBtn.onclick = () => {
        st.targetYaw += Math.PI * 0.5;
        Snd.sfx.tick();
      };
    e.querySelectorAll('[data-preset]').forEach(
      (b) =>
        (b.onclick = () => {
          const p = presetOf(b.dataset.preset);
          update({ ...p }, true);
        }),
    );
    const rand = e.querySelector('[data-rand]');
    if (rand)
      rand.onclick = () => {
        const r = randomLook();
        update(r, true);
      };
    const nm = e.querySelector('#char-name');
    if (nm)
      nm.oninput = (ev) => {
        L.name = ev.target.value.slice(0, 14);
        this.save.look = L;
      };
    e.querySelectorAll('[data-set]').forEach(
      (b) =>
        (b.onclick = () => {
          const f = b.dataset.set,
            v = b.dataset.v,
            v2 = b.dataset.v2;
          if (f === 'shoePair') update({ shoeCol: v, shoeAcc: v2 });
          else update({ [f]: v });
        }),
    );
    e.querySelector('[data-done]').onclick = () => {
      Snd.sfx.tick();
      this.closeStudio(false);
    };
    e.querySelector('[data-cancel]').onclick = () => {
      Snd.sfx.tick();
      this.closeStudio(true);
    };
  },
};
