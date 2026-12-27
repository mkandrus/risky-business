// From a look (plain JSON) to four finished meshes: skin, cloth, hair, face. No three.js here: the picture tools share it.
import { Face, blendHex, rgb } from './face.js';
import { weigh, shape, mould, calm, figure, boardOf, hangs, build } from './rig.js';
import { settle } from '../anim/skeleton.js';
import { HAIR, find, skinOf, fill } from './wardrobe.js';
import { PRINTS, uvOf } from './prints.js';
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v),
  DIVE = 0.005;
/** skinning for a piece, worked out once and kept */
function follow(p) {
  if (p.J) return p;
  p.J = new Uint8Array(p.n * 4);
  p.K = new Float32Array(p.n * 4);
  for (let i = 0; i < p.n; i++) weigh(p.P[i * 3], p.P[i * 3 + 1], p.P[i * 3 + 2], p.bind, p.J, p.K, i * 4);
  return p;
}
/** which corners lie under something, one byte each. Skin: a lone corner that slipped through among covered ones is covered too */
function covered(p, cut) {
  if (!cut.length) return null;
  const on = Uint8Array.from({ length: p.n }, (_, i) => (cut.some((b) => b[i >> 3] & (1 << (i & 7))) ? 1 : 0)),
    all = new Uint16Array(p.n),
    dark = new Uint16Array(p.n);
  if (p.bind.kind !== 'skin') return on;
  for (let i = 0; i < p.F.length; i += 3)
    for (let k = 0; k < 3; k++) {
      const a = p.F[i + k];
      all[a] += 2;
      dark[a] += on[p.F[i + ((k + 1) % 3)]] + on[p.F[i + ((k + 2) % 3)]];
    }
  for (let i = 0; i < p.n; i++) if (dark[i] > all[i] * 0.82) on[i] = 1;
  return on;
}
class Heap {
  constructor(uv) {
    this.list = [];
    this.n = this.t = 0;
    this.uv = uv;
  }
  /** colour: (area, warmth 0..1, piece, corner, out) => void. fix(P, i): last word on where a corner goes */
  add(p, colour, o = {}) {
    if (!p) return;
    follow(p);
    const cut = (o.under || []).map((n) => p.hidden[n]).filter(Boolean);
    this.list.push({ p, colour, cut, ...o });
    this.n += p.n;
    this.t += p.F.length;
  }
  build(look) {
    const { n, t, uv } = this,
      m = {
        P: new Float32Array(n * 3),
        N: new Float32Array(n * 3),
        C: new Float32Array(n * 3),
        AO: new Float32Array(n),
        J: new Uint8Array(n * 4),
        K: new Float32Array(n * 4),
      },
      F = n > 65535 ? new Uint32Array(t) : new Uint16Array(t),
      c = [0, 0, 0],
      own = build(look);
    if (uv) m.UV = new Float32Array(n * 2);
    let v = 0,
      f = 0;
    for (const { p, colour, cut, fix, drop } of this.list) {
      m.P.set(p.P, v * 3);
      m.N.set(p.N, v * 3);
      m.J.set(p.J, v * 4);
      m.K.set(p.K, v * 4);
      const dark = covered(p, cut),
        over = (i) => dark?.[i],
        gone = (i) => over(i) || drop?.(p, i),
        dive = p.bind.kind === 'skin';
      for (let i = 0; i < p.n; i++) {
        const k = v + i;
        // skin that goes on for one more triangle under a sleeve or a hem dives away from it, so that no bend can bring it out
        if (dive && over(i)) for (let q = 0; q < 3; q++) m.P[k * 3 + q] -= m.N[k * 3 + q] * DIVE;
        colour(p.parts[p.A[i]], p.T[i] / 255, p, i, c, m, k);
        m.C[k * 3] = c[0];
        m.C[k * 3 + 1] = c[1];
        m.C[k * 3 + 2] = c[2];
        m.AO[k] = p.AO[i] / 255;
        const long = p.bind.long ? hangs(m.P[k * 3 + 1]) : 0,
          at = long > 0 && boardOf(m.P.subarray(k * 3, k * 3 + 3));
        fix?.(m.P, k * 3, m, k);
        if (p.bind.kind !== 'head') shape(m.P, k * 3, look);
        settle(
          m.P,
          k * 3,
          p.bind.kind === 'head' ? 1 : p.name === 'head' || p.name === 'head~' || p.name.startsWith('nose-') ? 2 : 0,
        );
        if (at) {
          // wide shoulders push the hair lying on them out as well
          const was = [...at];
          shape(at, 0, look);
          for (let q = 0; q < 3; q++) m.P[k * 3 + q] += (at[q] - was[q]) * long;
        }
        own?.warp(m, k, p.bind.kind === 'skin');
      }
      const bad = cut.length || drop ? Uint8Array.from({ length: p.n }, (_, i) => (gone(i) ? 1 : 0)) : null;
      for (let i = 0; i < p.F.length; i += 3) {
        const a = p.F[i],
          b = p.F[i + 1],
          d = p.F[i + 2];
        if (bad && bad[a] && bad[b] && bad[d]) continue;
        F[f++] = v + a;
        F[f++] = v + b;
        F[f++] = v + d;
      }
      v += p.n;
    }
    m.F = F.slice(0, f);
    return m;
  }
}
/** what the hat does to the hair: everything above its band is pressed to the skull, below it the hair eases back out */
const press = (h) =>
  h &&
  ((P, i) => {
    const y = P[i + 1] - h.y - (P[i + 2] - h.z) * (h.tilt || 0),
      k = clamp((y + h.ease) / h.ease) * (h.band ? clamp((h.band - y) / h.ease) : 1);
    if (k <= 0) return;
    const x = P[i] / h.r[0],
      Y = (P[i + 1] - h.y) / h.r[1],
      z = (P[i + 2] - h.z) / h.r[2],
      l = Math.sqrt(x * x + (y > 0 ? Y * Y : 0) + z * z);
    if (l <= 1) return;
    const s = 1 + (1 / l - 1) * k * k * (3 - 2 * k);
    P[i] *= s;
    P[i + 2] = h.z + (P[i + 2] - h.z) * s;
    if (y > 0) P[i + 1] = h.y + (P[i + 1] - h.y) * s;
  });
/** S: what store.open() returned */
export function assemble(S, given) {
  const look = fill(given),
    get = (n) => S.pieces[n],
    part = (n) => (look.light && get(n + '~')) || get(n),
    tone = skinOf(look.skin),
    top = find('top', look.top.id),
    bottom = find('bottom', look.bottom.id),
    shoes = find('shoes', look.shoes.id),
    hat = look.hat && find('hat', look.hat.id),
    hair = find('hair', look.hair.style),
    extra = look.extra.map((e) => ({ ...find('extra', e.id), use: e })).filter((e) => e.pieces);
  const worn = extra.flatMap((e) => e.pieces),
    over = [top.piece, bottom.piece, shoes.piece, ...worn],
    print = look.top.print ?? top.print,
    art = !!(PRINTS[print]?.front && get(top.piece)?.print);
  // ---- skin
  const skin = new Heap(),
    base = rgb(tone.base),
    red = rgb(tone.blush),
    nail = rgb(tone.nail),
    warm = look.face.blush ?? 1,
    paintNail = look.nails && rgb(look.nails),
    beard = look.face.beard,
    // a shaved beard is one flat shape a step darker than the skin
    shadow =
      beard &&
      beard.style !== 'sideburns' &&
      rgb(
        blendHex(tone.base, beard.color || look.hair.color, beard.amount ?? (beard.style === 'shadow' ? 0.16 : 0.34)),
      );
  const flesh = (a, t, p, i, c) => {
    const b = a === 'nail' ? paintNail || nail : shadow && (a === 'jawshade' || a === 'lipshade') ? shadow : base,
      k =
        a === 'nail' && paintNail
          ? 0
          : a === 'ear'
            ? 0.22
            : a === 'earin'
              ? 0.62
              : a === 'side'
                ? 0.17
                : a === 'under'
                  ? 0.42
                  : clamp(t * warm);
    for (let q = 0; q < 3; q++) c[q] = b[q] + (red[q] - b[q]) * k;
  };
  const face = look.face,
    g = figure(face),
    form = (P, i) => mould(P, i, g);
  // under hair that falls over the ears they lie flat
  const flat = HAIR[look.hair.style]?.ear === 'under';
  skin.add(part('head'), flesh, {
    under: over,
    fix: flat
      ? (P, i, m) => {
          if (g.babe) calm(P, m.N, i);
          if (P[i + 2] < 0.03 && P[i + 1] > 1.38 && P[i + 1] < 1.52)
            P[i] = Math.sign(P[i]) * Math.min(Math.abs(P[i]), 0.1);
          form(P, i);
        }
      : (P, i, m) => {
          if (g.babe) calm(P, m.N, i);
          form(P, i);
        },
  });
  skin.add(get('nose-' + face.nose) || get('nose-button'), flesh, { fix: form });
  skin.add(part('body'), flesh, { under: over });
  skin.add(part('hand'), flesh, { under: over });
  // ---- cloth: colours by area, drawings by panel
  const cloth = new Heap(true);
  const dress = (item, use) => {
    const col = {};
    for (const k in item.colors) {
      const c = use.colors?.[k] || item.colors[k];
      if (c) col[k] = rgb(c);
    }
    // a long sleeve without stripes is one colour
    if (!col.stripe && col.under) col.stripe = col.under;
    const first = Object.values(col)[0];
    return (a, t, p, i, c, m, k) => {
      const pr = p.print?.[a];
      let q = col[item.areas?.[a] || a] || first;
      m.UV[k * 2] = m.UV[k * 2 + 1] = 0.004;
      if (pr) {
        // without a drawing a panel is the cloth it lies on, pocket and strings too
        q = col[a] || (p.name.endsWith('-in') && col.tee) || col.main;
        if (art) {
          const back = a === 'back',
            u = (p.P[i * 3] - pr[0]) / (pr[1] - pr[0]),
            uv = uvOf(back, back ? 1 - u : u, (pr[3] - p.P[i * 3 + 1]) / (pr[3] - pr[2]));
          m.UV[k * 2] = uv[0];
          m.UV[k * 2 + 1] = uv[1];
          q = WHITE;
        }
      }
      // the painted foot of a fold: darker and a step cooler, never grey
      c[0] = q[0] * (1 - t * 0.36);
      c[1] = q[1] * (1 - t * 0.46);
      c[2] = q[2] * (1 - t * 0.28);
    };
  };
  cloth.add(get(bottom.piece), dress(bottom, look.bottom), { under: [top.piece] });
  cloth.add(get(shoes.piece), dress(shoes, look.shoes), { under: [bottom.piece] });
  cloth.add(get(top.piece), dress(top, look.top));
  // a jacket: its collar, its buttons, the shirt in it
  for (const n of top.more || []) cloth.add(get(n), dress(top, look.top));
  if (hat) cloth.add(get(hat.piece), dress(hat, look.hat), { fix: form });
  if (face.glasses) {
    const own = face.glasses,
      item = find('glasses', own.shape);
    cloth.add(get(item.piece), dress(item, { colors: { ...(own.color && { main: own.color }), ...own.colors } }), {
      fix: form,
    });
  }
  for (const e of extra)
    if (!e.hair)
      for (const n of e.pieces) {
        const p = get(n),
          slack = p?.meta?.slack && (top.slack ?? 0);
        // a strap lies closer on a thin shirt than on a thick jacket
        cloth.add(p, dress(e, e.use), {
          under: [top.piece, bottom.piece, shoes.piece],
          fix: p?.bind.kind === 'head' ? form : slack ? (P, i) => tuck(P, i, slack) : null,
        });
      }
  // ---- hair
  const tress = new Heap(),
    h1 = rgb(look.hair.color),
    h2 = rgb(look.hair.tip || look.hair.color),
    dyed = look.hair.ends && {
      ends: rgb(look.hair.ends),
      endplum: rgb(blendHex(look.hair.ends, look.hair.color, 0.55)),
      endtip: rgb(blendHex(look.hair.ends, '#e6b8ff', 0.3)),
    },
    half = rgb(blendHex(look.hair.color, look.hair.tip || look.hair.color, 0.5)),
    shine = look.hair.color2 ? rgb(look.hair.color2) : h1.map((v, i) => Math.min(1, v * 1.45 + [0.1, 0.035, 0.09][i]));
  // where hair thins out it ends in skin
  const strand = (a, t, p, i, c) => {
    const b =
        a === 'shine'
          ? shine
          : a === 'tie'
            ? rgb(look.hair.tie || '#f2552c')
            : a === 'tip'
              ? h2
              : a === 'mid'
                ? half
                : a === 'root' || a === 'crownroot'
                  ? rgb(look.hair.root || look.hair.color)
                  : (dyed && dyed[a]) || h1,
      k = a === 'tie' ? 0 : t;
    const to = p.meta?.bare ? base : h2;
    for (let q = 0; q < 3; q++) c[q] = b[q] + (to[q] - b[q]) * k;
  };
  const squash = hat && press(get(hat.piece)?.meta?.press);
  // beard and moustache are hair too, in their own colour
  const cut = (n, o) => get(n) && tress.add(get(n), solid(rgb(o.color || look.hair.color)), { fix: form });
  if (beard && !['stubble', 'shadow'].includes(beard.style))
    cut(beard.style === 'goatee' ? 'goatee' : 'beard-' + beard.style, beard);
  if (face.stache) cut(face.stache.up ? 'stache-up' : 'stache', face.stache);
  if (hair.piece)
    tress.add(get(hair.piece), strand, {
      fix: (P, i) => {
        squash?.(P, i);
        form(P, i);
      },
      drop: hat && get(hat.piece)?.meta?.press?.crown !== false && ((p, i) => p.parts[p.A[i]].startsWith('crown')),
    });
  for (const e of extra) if (e.hair) for (const n of e.pieces) tress.add(get(n), strand);
  return {
    boxes: get(top.piece)?.print,
    look,
    skin: skin.build(look),
    cloth: cloth.build(look),
    hair: tress.n ? tress.build(look) : null,
    print: { top, look },
  };
}
const WHITE = [1, 1, 1],
  solid = (q) => (a, t, p, i, c) => {
    for (let k = 0; k < 3; k++) c[k] = q[k] * (1 - t * 0.3);
  };
function tuck(P, i, by) {
  const x = P[i],
    z = P[i + 2],
    l = Math.sqrt(x * x + z * z) || 1,
    k = by * clamp((1.4 - P[i + 1]) / 0.08);
  P[i] -= (x / l) * k;
  P[i + 2] -= (z / l) * k;
  P[i + 1] -= by * (1 - clamp((1.4 - P[i + 1]) / 0.08));
}
export function makeFace(S, look) {
  const f = look.face,
    g = figure(f),
    t = skinOf(look.skin),
    relief = S.relief.wearing(f.nose);
  return new Face(relief, relief.normal.bind(relief), { lash: t.lash, ...f, brow: f.brow || look.hair.color }, t, (p) =>
    mould(p, 0, g),
  );
}
