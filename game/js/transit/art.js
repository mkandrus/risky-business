// Everything written or painted on a wall in the trains, the stations and the baggage hall. Drawn like the murals of map/pictures.js: B is a
// painter, x in fractions of the width, y in fractions of the height. Our own maps: names and order are facts, the drawing is ours.
import { ART } from '../map/pictures.js';
import { LINES } from './lines.js';
import { CITIES } from './cities.js';
const CREAM = '#fff1d6',
  INK = '#2b2547',
  { sin, cos, PI } = Math;
const sign = (t, back, ink = CREAM, o = {}) => (B) => {
  B.all(back);
  B.text(t, o.x ?? 0.5, 0.54, o.px || 0.58, ink, { fit: o.fit || 0.88, ...o });
};
const ball = (B, x, y, r, c, d) => {
  B.oval(x, y, r, null, c);
  B.clip((q) => q.arc(x * B.W, y * B.H, r * B.W, 0, 2 * PI), () => {
    B.poly([[x - r, y + r * 0.2 * (B.W / B.H)], [x + r, y - r * 0.5 * (B.W / B.H)], [x + r, y + r * 0.1 * (B.W / B.H)], [x - r, y + r * 0.8 * (B.W / B.H)]], d);
  });
  B.oval(x - r * 0.35, y - r * 0.4 * (B.W / B.H), r * 0.18, null, '#ffffff');
};
/** a tall poster of a line: a name for every stop, a bigger dot where you can get out */
const poster = (city, col, back, title) => (B) => {
  const N = LINES[city],
    S = CITIES[city].stops,
    a = S.indexOf(N.from),
    b = S.indexOf(N.to),
    [lo, hi] = [Math.max(0, Math.min(a, b) - 2), Math.min(S.length - 1, Math.max(a, b) + 2)],
    L = S.slice(lo, hi + 1),
    n = L.length,
    at = (i) => 0.235 + (0.68 * (i + 0.5)) / n;
  B.all(back);
  B.box(0, 0, 1, 0.16, col);
  B.text(title, 0.5, 0.085, 0.075, CREAM, { fit: 0.88 });
  B.box(0.2, at(0) - 0.05, 0.05, at(n - 1) - at(0) + 0.1, col);
  L.forEach((s, i) => {
    const y = at(i),
      big = N.built[s];
    B.oval(0.225, y, big ? 0.062 : 0.042, null, INK);
    B.oval(0.225, y, big ? 0.04 : 0.024, null, big ? '#ffd56b' : CREAM);
    B.text(s, 0.34, y, big ? 0.05 : 0.04, INK, { align: 'left', fit: 0.6 });
  });
  B.text('You are somewhere on this', 0.5, 0.965, 0.028, INK, { fit: 0.8 });
};
const hills = (B, y, c, k = 5, h = 0.1) => B.poly([[0, 1], ...Array.from({ length: 25 }, (_, i) => [i / 24, y - h * sin((i / 24) * k + k)]), [1, 1]], c);
const rays = (B, x, y, c, n = 18) => {
  for (let i = 0; i < n; i += 2) {
    const a = (i / n) * 2 * PI,
      b = ((i + 1) / n) * 2 * PI;
    B.poly([[x, y], [x + cos(a) * 2, y + sin(a) * 2], [x + cos(b) * 2, y + sin(b) * 2]], c);
  }
};
Object.assign(ART, {
  t_lost_v: sign('OBJETOS PERDIDOS', INK, '#ffd56b'),
  t_lost_b: sign('ของหาย  LOST PROPERTY', INK, '#ffd56b'),
  t_lost_p: sign('OGGETTI SMARRITI', INK, '#ffd56b'),
  t_out_v: sign('SALIDA  →', '#1c6b4a'),
  t_out_b: sign('ทางออก  EXIT  →', '#1c6b4a'),
  t_out_p: sign('USCITA  →', '#1c6b4a'),
  t_map_v: poster('valparaiso', '#1f8a6d', '#fff6e4', 'LA 802'),
  t_map_b: poster('bangkok', '#2f9c6e', '#f8fbff', 'SKYTRAIN'),
  t_map_p: poster('perugia', '#c8322c', '#fbf6ec', 'MINIMETRÒ'),
  t_stairs(B) {
    B.all('#3a3364');
    /* steps going up into daylight */
    B.poly([[0.18, 0], [0.82, 0], [0.74, 0.3], [0.26, 0.3]], '#ffe3a0');
    B.oval(0.5, 0.1, 0.13, null, '#fff6da');
    for (let i = 0; i < 9; i++) {
      const t = i / 9,
        u = (i + 1) / 9,
        y = (k) => 0.3 + 0.7 * k ** 1.35,
        w = (k) => 0.24 + 0.27 * k ** 1.35;
      B.poly([[0.5 - w(t), y(t)], [0.5 + w(t), y(t)], [0.5 + w(u), y(u)], [0.5 - w(u), y(u)]], i % 2 ? '#8d86b8' : '#a59ecb');
      B.poly([[0.5 - w(t), y(t)], [0.5 + w(t), y(t)], [0.5 + w(t) * 1.02, y(t) + 0.012], [0.5 - w(t) * 1.02, y(t) + 0.012]], '#ffd56b');
    }
    B.poly([[0, 0.62], [0.2, 0.2], [0.23, 0.2], [0.04, 0.62]], '#ffc93f');
    B.poly([[1, 0.62], [0.8, 0.2], [0.77, 0.2], [0.96, 0.62]], '#ffc93f');
  },
  /* on board, Valparaíso */
  t_rules(B) {
    B.all('#ffd56b');
    B.box(0.03, 0.06, 0.94, 0.88, '#fff6e4');
    B.text('PROHIBIDO', 0.5, 0.24, 0.2, '#d8453c', { fit: 0.8 });
    B.text('hablar con el chofer', 0.5, 0.48, 0.12, INK, { fit: 0.82 });
    B.text('(él habla con usted)', 0.5, 0.67, 0.11, INK, { fit: 0.8 });
    B.text('802', 0.5, 0.85, 0.12, '#1f8a6d');
  },
  t_gull(B) {
    B.all('#3f8fc4');
    hills(B, 0.8, '#2c6fb0', 7, 0.05);
    B.blob([[0.3, 0.5], [0.45, 0.36], [0.66, 0.42], [0.8, 0.56], [0.6, 0.68], [0.38, 0.66]], '#ffffff');
    B.oval(0.32, 0.4, 0.1, null, '#ffffff');
    B.poly([[0.24, 0.38], [0.12, 0.44], [0.24, 0.47]], '#ffb53c');
    B.oval(0.3, 0.37, 0.018, null, INK);
    B.poly([[0.55, 0.46], [0.95, 0.5], [0.62, 0.6]], '#9fb0cc');
  },
  t_empanada(B) {
    B.all('#e8447a');
    rays(B, 0.28, 0.55, '#f2678f');
    B.poly(Array.from({ length: 19 }, (_, i) => [0.28 + cos(PI + (i / 18) * PI) * 0.2, 0.74 + sin(PI + (i / 18) * PI) * 0.48]), '#e8a03c');
    for (let i = 0; i <= 10; i++) B.oval(0.09 + i * 0.038, 0.75, 0.022, null, '#c9782c');
    B.text('¡DE QUESO!', 0.72, 0.4, 0.3, '#fff6e4', { fit: 0.48 });
    B.text('o de queso', 0.72, 0.72, 0.18, '#ffd56b', { fit: 0.4 });
  },
  /* on board, Bangkok. Nothing here is a brand */
  t_ad0(B) {
    B.all('#8fe3cf');
    rays(B, 0.22, 0.6, '#a8ecdb');
    for (const [y, w, c] of [[0.88, 0.2, '#ff9a2e'], [0.66, 0.16, '#ffd23f'], [0.46, 0.12, '#ee5a8b']]) B.poly([[0.22 - w, y], [0.22 + w, y], [0.22 + w * 0.7, y - 0.22], [0.22 - w * 0.7, y - 0.22]], c);
    B.text('MANGO', 0.68, 0.36, 0.36, '#1f6b5c', { fit: 0.52 });
    B.text('it is always the season somewhere', 0.68, 0.72, 0.15, INK, { fit: 0.54 });
  },
  t_ad1(B) {
    B.all('#3f4bd1');
    B.poly([[0, 1], [0.45, 0], [0.62, 0], [0.17, 1]], '#5a66e4');
    B.oval(0.24, 0.5, 0.15, null, '#ffe3a0');
    B.poly([[0.1, 0.42], [0.38, 0.42], [0.36, 0.06], [0.3, 0.26], [0.24, 0.0], [0.18, 0.26], [0.12, 0.06]], INK);
    B.text('SHAMPOO', 0.69, 0.36, 0.34, CREAM, { fit: 0.52 });
    B.text('for people with somewhere to be', 0.69, 0.7, 0.15, '#ffd23f', { fit: 0.54 });
  },
  t_ad2(B) {
    B.all('#ffc93f');
    ball(B, 0.2, 0.55, 0.12, '#ee5a8b', '#3f4bd1');
    for (let i = 0; i < 3; i++) B.poly([[0.36, 0.3 + i * 0.2], [0.46 + i * 0.02, 0.27 + i * 0.2], [0.36, 0.34 + i * 0.2]], INK);
    B.text('NO BALLS ON THE TRAIN', 0.72, 0.38, 0.24, INK, { fit: 0.5 });
    B.text('you know who you are', 0.72, 0.7, 0.17, '#c23b34', { fit: 0.48 });
  },
  t_ad3(B) {
    B.all('#fff1d6');
    B.oval(0.2, 0.52, 0.14, null, '#e2553a');
    B.oval(0.2, 0.5, 0.11, null, '#ffd88a');
    for (let i = 0; i < 7; i++) B.poly([[0.12 + i * 0.024, 0.34], [0.13 + i * 0.024, 0.34], [0.12 + i * 0.026, 0.66], [0.11 + i * 0.026, 0.66]], '#f2b24a');
    B.poly([[0.28, 0.02], [0.3, 0.02], [0.24, 0.56], [0.225, 0.56]], '#7a4630');
    B.poly([[0.33, 0.06], [0.35, 0.07], [0.26, 0.58], [0.245, 0.57]], '#7a4630');
    B.text('NOODLES', 0.68, 0.36, 0.34, '#c23b34', { fit: 0.52 });
    B.text('two stops from now', 0.68, 0.7, 0.18, INK, { fit: 0.46 });
  },
  /* on board, Perugia */
  t_voice(B) {
    B.all('#1c1838');
    B.text('LA VOCE VI ASCOLTA', 0.5, 0.36, 0.34, '#ffb14e', { fit: 0.9 });
    B.text('prossima: vedremo', 0.5, 0.74, 0.24, '#6dff9a', { fit: 0.66 });
  },
  t_arch(B) {
    B.all('#8fc4dc');
    hills(B, 0.62, '#a8b45e', 6, 0.08);
    B.poly([[0.28, 1], [0.28, 0.24], [0.72, 0.24], [0.72, 1]], '#d9b98c');
    for (let i = 0; i < 6; i++) for (let k = 0; k < 7; k++) if ((i + k) % 2) B.box(0.28 + i * 0.0733, 0.24 + k * 0.11, 0.072, 0.1, '#cda97a');
    B.poly([[0.4, 1], [0.4, 0.62], ...Array.from({ length: 11 }, (_, i) => [0.5 + 0.1 * cos(PI - (i / 10) * PI), 0.62 - 0.22 * sin((i / 10) * PI)]), [0.6, 1]], '#5a4668');
    B.box(0.26, 0.2, 0.48, 0.06, '#b98f60');
    B.text('PERUGIA: 2300 YEARS UPHILL', 0.5, 0.11, 0.1, INK, { fit: 0.9 });
  },
  /* what a station has on its wall, by name. The others get an advert */
  'st_Plaza Sotomayor'(B) {
    B.all('#ffc24a');
    B.oval(0.76, 0.3, 0.13, null, '#fff1d6');
    B.poly([[0, 0.8], [1, 0.72], [1, 1], [0, 1]], '#2f7fb0');
    for (const [x, h, c] of [[0.06, 0.4, '#e8447a'], [0.2, 0.52, '#1fae9d'], [0.36, 0.36, '#f2774a']]) {
      B.box(x, 0.8 - h, 0.13, h, c);
      for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) B.box(x + 0.02 + k * 0.055, 0.85 - h + i * 0.11, 0.035, 0.06, INK);
    }
    for (const x of [0.6, 0.84]) B.poly([[x, 0.8], [x + 0.03, 0.3], [x + 0.15, 0.34], [x + 0.15, 0.37], [x + 0.05, 0.36], [x + 0.06, 0.8]], '#d8453c');
    B.text('EL PUERTO', 0.5, 0.91, 0.11, CREAM);
  },
  'st_Avenida Argentina'(B) {
    B.all('#1fae9d');
    for (let i = 0; i < 10; i++) B.poly([[i / 10, 0], [(i + 1) / 10, 0], [(i + 1) / 10, 0.2], [(i + 0.5) / 10, 0.27], [i / 10, 0.2]], i % 2 ? CREAM : '#e2402f');
    for (const [x, y, c] of [[0.14, 0.7, '#ffb53c'], [0.24, 0.72, '#ff7a3c'], [0.19, 0.58, '#ffb53c'], [0.44, 0.7, '#d8453c'], [0.54, 0.7, '#e8553a'], [0.49, 0.58, '#d8453c'], [0.76, 0.7, '#8fbf4a'], [0.86, 0.71, '#a8d05a'], [0.81, 0.58, '#8fbf4a']]) B.oval(x, y, 0.055, null, c);
    B.box(0.04, 0.76, 0.92, 0.09, '#8a5230');
    B.text('FERIA: MIÉRCOLES Y SÁBADO', 0.5, 0.93, 0.08, CREAM, { fit: 0.9 });
  },
  'st_Phloen Chit'(B) {
    B.all('#cfeedd');
    for (const [x, y, r, c] of [[0.2, 0.42, 0.2, '#2f9c6e'], [0.46, 0.34, 0.16, '#5fb87a'], [0.78, 0.44, 0.22, '#1f7f5c']]) B.oval(x, y, r, null, c), B.box(x - 0.015, y, 0.03, 0.5, '#7a4630');
    B.poly([[0, 0.8], [1, 0.8], [1, 1], [0, 1]], '#5a5c74');
    for (const [x, c] of [[0.1, '#ee5a8b'], [0.42, '#ffd23f'], [0.7, '#3f4bd1']]) B.box(x, 0.77, 0.18, 0.09, c), B.box(x + 0.03, 0.71, 0.1, 0.07, INK);
    B.text('PHLOEN CHIT', 0.5, 0.93, 0.09, CREAM);
  },
  st_Siam(B) {
    B.all('#3f2f78');
    const L = (y0, y1, c) => B.poly([[0, y0], [0.4, y0], [0.6, y1], [1, y1], [1, y1 + 0.1], [0.57, y1 + 0.1], [0.37, y0 + 0.1], [0, y0 + 0.1]], c);
    L(0.24, 0.6, '#8fd05a');
    L(0.6, 0.24, '#2f9c6e');
    B.oval(0.49, 0.475, 0.1, null, CREAM);
    B.oval(0.49, 0.475, 0.06, null, '#ee5a8b');
    B.text('SIAM', 0.5, 0.86, 0.18, '#ffd23f');
  },
  'st_Phaya Thai'(B) {
    B.all('#ff9a7a');
    hills(B, 0.86, '#c95f7a', 9, 0.05);
    B.poly([[0.12, 0.62], [0.7, 0.26], [0.86, 0.22], [0.82, 0.32], [0.24, 0.68]], '#ffffff');
    B.poly([[0.42, 0.46], [0.34, 0.12], [0.42, 0.1], [0.6, 0.36]], '#dfe6f4');
    B.poly([[0.5, 0.5], [0.72, 0.72], [0.78, 0.68], [0.64, 0.38]], '#c7d2e8');
    B.poly([[0.14, 0.62], [0.06, 0.4], [0.13, 0.4], [0.24, 0.55]], '#3f4bd1');
    B.text('AIRPORT: CHANGE HERE', 0.5, 0.9, 0.1, CREAM, { fit: 0.86 });
  },
  st_Pincetto(B) {
    B.all('#e6cba4');
    for (let i = 0; i < 4; i++) {
      const x = 0.14 + i * 0.24,
        y = 0.62 - i * 0.1;
      B.poly([[x - 0.09, 1], [x - 0.09, y], ...Array.from({ length: 9 }, (_, k) => [x + 0.09 * cos(PI - (k / 8) * PI), y - 0.13 * sin((k / 8) * PI)]), [x + 0.09, 1]], ['#c8322c', '#8d5a78', '#5a6aa8', '#ffc24a'][i]);
    }
    B.poly([[0, 1], [1, 0.52], [1, 0.62], [0.24, 1]], INK);
    B.text('SU, SU, SU', 0.3, 0.14, 0.15, '#8d1f2a', { fit: 0.5 });
  },
  st_Fontivegge(B) {
    B.all('#a8d0e4');
    hills(B, 0.6, '#9aa85a', 5, 0.08);
    B.box(0.06, 0.42, 0.7, 0.34, '#fff6e4');
    B.poly([[0.76, 0.42], [0.86, 0.42], [0.95, 0.62], [0.95, 0.76], [0.76, 0.76]], '#fff6e4');
    B.box(0.06, 0.62, 0.89, 0.05, '#c8322c');
    for (let i = 0; i < 5; i++) B.box(0.1 + i * 0.13, 0.48, 0.09, 0.1, INK);
    B.poly([[0.78, 0.48], [0.85, 0.48], [0.89, 0.58], [0.78, 0.58]], INK);
    B.box(0, 0.78, 1, 0.03, INK);
    B.text('ROMA, WITH A LITTLE LUCK', 0.5, 0.9, 0.1, INK, { fit: 0.86 });
  },
  t_boat(B) {
    B.all('#ffd98a');
    hills(B, 0.72, '#2f7fb0', 8, 0.03);
    B.poly([[0.2, 0.66], [0.82, 0.66], [0.72, 0.84], [0.3, 0.84]], '#e2402f');
    B.box(0.42, 0.5, 0.18, 0.16, CREAM);
    B.text('BUEN VIAJE', 0.5, 0.24, 0.2, '#e8447a', { fit: 0.8 });
  },
  t_choc(B) {
    B.all('#5a2f38');
    for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) B.box(0.1 + i * 0.13, 0.36 + k * 0.24, 0.12, 0.21, '#8a4a3c'), B.box(0.115 + i * 0.13, 0.38 + k * 0.24, 0.09, 0.05, '#a8604a');
    B.text('CIOCCOLATO', 0.5, 0.18, 0.18, '#ffd56b', { fit: 0.8 });
    B.text('è un pasto', 0.8, 0.62, 0.13, CREAM, { fit: 0.3 });
  },
  /* the baggage hall */
  t_unclaimed: sign('UNCLAIMED BAGGAGE', '#ffc93f', INK),
  t_belt(B) {
    B.all('#2f8f8f');
    B.oval(0.5, 0.5, 0.5, null, '#ffc93f');
    B.text('5', 0.5, 0.54, 0.76, INK);
  },
  t_gate(B) {
    B.all('#ffc93f');
    B.box(0, 0, 0.36, 1, INK);
    B.text('25', 0.18, 0.55, 0.72, '#ffc93f');
    B.text('GATE', 0.68, 0.55, 0.56, INK, { fit: 0.5 });
  },
  t_help: sign('LOST SOMETHING? SO DID WE', '#3f4bd1', CREAM),
  t_customs(B) {
    B.all('#1c6b4a');
    B.text('NOTHING TO DECLARE', 0.5, 0.4, 0.34, CREAM, { fit: 0.86 });
    B.text('(except everything)', 0.5, 0.74, 0.2, '#8fe3cf', { fit: 0.6 });
  },
  /** the big yellow wall: one ball, taking its time across five metres of it */
  t_yellow(B) {
    B.all('#ffc93f');
    const n = 7,
      at = (t) => [0.05 + t * 0.92, 0.86 - Math.abs(sin(t * PI * 3)) * 0.62 * (1 - t * 0.45)];
    for (let i = 0; i <= 60; i++) if (i % 2) B.oval(...at(i / 60), 0.0045, null, '#d9961f');
    B.poly([[0, 0.9], [1, 0.9], [1, 1], [0, 1]], '#f2a42e');
    for (let i = 0; i < n; i++) {
      const [x, y] = at((i + 0.5) / n);
      if (i === n - 2) ball(B, x, y, 0.052, '#ee5a8b', '#fff1d6');
      else B.oval(x, y, 0.012 + i * 0.002, null, '#f2b838');
    }
    B.text('ARRIVALS', 0.2, 0.2, 0.17, INK, { fit: 0.32 });
    B.text('and everything that comes after', 0.2, 0.34, 0.07, INK, { fit: 0.32 });
  },
  t_plane(B) {
    B.all('#ffffff');
    B.box(0, 0.7, 1, 0.3, '#ee5a8b');
    ball(B, 0.5, 0.42, 0.3, '#ffc93f', '#3f4bd1');
  },
});
