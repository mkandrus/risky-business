// Every word of the café quarter, as shops in Mexico write them, and as sign painters there paint them: fat letters with a coloured side.
//   Panadería bakery · Pan dulce sweet bread · Recién horneado fresh from the oven · Librería bookshop · Café coffee, café
//   Nevería ice cream parlour · Nieves y paletas ice cream and ice lollies · Flores flowers · Camotes sweet potatoes · Juguetes toys
//   Trompos tops · Jugos y licuados juices and shakes · Tortillería · Papelería stationer's · Peluquería barber's · Parada bus stop
//   Centro downtown · No estacionarse no parking · Cuidado con el perro beware of the dog · Torneo de trompos a contest of tops
//   Se compran y venden libros books bought and sold · Abierto open
import { word, bow, oval, poly, line, fill, plate, border, rays, PIC, SERIF } from '../kit/signs.js';
import { signer } from '../kit/draw.js';
const INK = '#1e1b45',
  CREAM = '#fff1d6',
  RED = '#d8402f',
  BUTTER = '#ffd56b',
  PINK = '#e8447a',
  BLUE = '#2f4f9f',
  GREEN = '#2f7a62',
  LILAC = '#b9a5e8';
/** a list of things to buy, as it hangs beside a counter. No prices: they change too often */
const menu =
  (title, L, back, ink, head = ink) =>
  (x, W, H) => {
    fill(x, W, H, back);
    border(x, W, H, ink, W * 0.012);
    word(x, title, W / 2, H * 0.12, H * 0.11, head, { max: W * 0.8, fat: 0.05 });
    L.forEach(([t, c], i) => {
      const y = H * (0.27 + (i * 0.68) / L.length);
      oval(x, W * 0.15, y, W * 0.05, W * 0.05, c);
      word(x, t, W * 0.25, y, H * 0.085, ink, { align: 'left', max: W * 0.68 });
    });
  };
export const SIGNS = {
  panaderia: { w: 3.3, h: 0.72, k: 230, draw: (x, W, H) => word(x, 'Panadería', W / 2, H * 0.53, H * 0.78, CREAM, { side: '#a83a52', fat: 0.06, max: W * 0.92 }) },
  pandulce: { w: 1.5, h: 0.3, k: 220, draw: (x, W, H) => word(x, 'Pan dulce', W / 2, H * 0.52, H * 0.78, RED, { max: W * 0.95, face: SERIF, style: 'italic', weight: 700 }) },
  horneado: { w: 0.62, h: 0.44, k: 240, draw(x, W, H) {
    plate(x, W, H, CREAM, 0.12, RED);
    word(x, 'Recién', W / 2, H * 0.3, H * 0.3, RED, { max: W * 0.8 });
    word(x, 'horneado', W / 2, H * 0.68, H * 0.3, RED, { max: W * 0.8 });
  } },
  cafe: { w: 1.9, h: 0.72, k: 230, draw: (x, W, H) => word(x, 'Café', W / 2, H * 0.52, H * 0.86, CREAM, { side: '#8a3f3a', fat: 0.07, max: W * 0.94 }) },
  cafemenu: { w: 0.56, h: 0.8, k: 260, draw: menu('Hoy', [['Café de olla', '#8a4f3e'], ['Chocolate', '#5e2f3a'], ['Chilaquiles', '#7fae4a'], ['Pan dulce', PINK], ['Fruta', '#ff9f4a']], '#2f3a4f', CREAM, BUTTER) },
  libreria: { w: 2.7, h: 0.6, k: 230, draw: (x, W, H) => word(x, 'Librería', W / 2, H * 0.52, H * 0.82, BUTTER, { side: '#1f2f63', fat: 0.05, max: W * 0.94 }) },
  libreria2: { w: 0.9, h: 0.9, k: 200, draw(x, W, H) {
    fill(x, W, H, '#1f2f63');
    oval(x, W / 2, H / 2, W * 0.445, H * 0.445, CREAM);
    PIC.book(x, W * 0.5, H * 0.38, W * 0.5, RED, '#ffd56b');
    word(x, 'y café', W / 2, H * 0.72, H * 0.17, '#1f2f63', { max: W * 0.56 });
  } },
  libros: { w: 0.95, h: 0.34, k: 230, draw(x, W, H) {
    plate(x, W, H, BUTTER, 0.1, INK);
    word(x, 'Se compran y', W / 2, H * 0.3, H * 0.27, INK, { max: W * 0.84 });
    word(x, 'venden libros', W / 2, H * 0.68, H * 0.27, INK, { max: W * 0.84 });
  } },
  neveria: { w: 2.3, h: 0.62, k: 230, draw: (x, W, H) => word(x, 'Nevería', W / 2, H * 0.52, H * 0.84, RED, { edge: CREAM, rim: 0.14, fat: 0.04, max: W * 0.9 }) },
  nieves: { w: 0.62, h: 0.86, k: 250, draw: menu('Nieves', [['Limón', '#d5e86a'], ['Mango', '#ffb23e'], ['Mamey', '#f0785a'], ['Guanábana', '#ffffff'], ['Tamarindo', '#a8643a'], ['Zapote', '#4a2f3a']], '#2f8583', CREAM, BUTTER) },
  flores: { w: 1.7, h: 0.5, k: 230, draw(x, W, H) {
    word(x, 'Flores', W / 2, H * 0.52, H * 0.86, CREAM, { side: '#1f5a48', fat: 0.06, max: W * 0.66 });
    PIC.flower(x, W * 0.1, H * 0.5, H * 0.62, PINK);
    PIC.flower(x, W * 0.9, H * 0.5, H * 0.62, '#ff8f4a', CREAM);
  } },
  camotes: { w: 1.05, h: 0.34, k: 260, draw(x, W, H) {
    plate(x, W, H, BUTTER, 0.16, RED);
    word(x, 'Camotes', W / 2, H * 0.52, H * 0.62, RED, { max: W * 0.86, fat: 0.05 });
  } },
  juguetes: { w: 1.9, h: 0.46, k: 230, draw(x, W, H) {
    const K = [CREAM, BUTTER, '#8fe3cf', '#ffb0a0', CREAM, BUTTER, '#8fe3cf', '#ffb0a0'], T = [...'Juguetes'];
    x.font = `${H * 0.9}px "Risky Split",Risky,sans-serif`;
    const w = T.map((t) => x.measureText(t).width), k = Math.min(1, (W * 0.92) / w.reduce((a, b) => a + b, 0));
    let a = (W - w.reduce((p, q) => p + q, 0) * k) / 2;
    T.forEach((t, i) => (word(x, t, a + (w[i] * k) / 2, H * (i % 2 ? 0.48 : 0.56), H * 0.88 * k, K[i], { side: '#7a2440', fat: 0.05 }), (a += w[i] * k)));
  } },
  trompos: { w: 0.85, h: 0.4, k: 240, draw(x, W, H) {
    plate(x, W, H, CREAM, 0.14, PINK);
    PIC.top(x, W * 0.17, H * 0.46, H * 0.66, RED, BUTTER);
    word(x, 'Trompos', W * 0.62, H * 0.52, H * 0.44, PINK, { max: W * 0.62, fat: 0.04 });
  } },
  papeleria: { w: 2.5, h: 0.5, k: 230, draw: (x, W, H) => word(x, 'Papelería', W / 2, H * 0.52, H * 0.86, '#ffffff', { side: BLUE, fat: 0.05, max: W * 0.94 }) },
  jugos: { w: 2.9, h: 0.46, k: 230, draw: (x, W, H) => word(x, 'Jugos y licuados', W / 2, H * 0.52, H * 0.84, CREAM, { side: '#a83a2f', fat: 0.05, max: W * 0.95 }) },
  tortilleria: { w: 2.7, h: 0.5, k: 230, draw: (x, W, H) => word(x, 'Tortillería', W / 2, H * 0.52, H * 0.86, BLUE, { fat: 0.05, max: W * 0.94, edge: CREAM, rim: 0.12 }) },
  peluqueria: { w: 2.1, h: 0.44, k: 230, draw: (x, W, H) => word(x, 'Peluquería', W / 2, H * 0.52, H * 0.86, CREAM, { max: W * 0.94, face: SERIF, weight: 700 }) },
  centro: { w: 1.5, h: 0.3, k: 200, draw(x, W, H) {
    fill(x, W, H, INK);
    word(x, 'Centro', W / 2, H * 0.52, H * 0.8, BUTTER, { max: W * 0.8 });
  } },
  parada: { w: 0.5, h: 0.62, k: 240, draw(x, W, H) {
    plate(x, W, H, BLUE, 0.12, CREAM, 0.03);
    x.fillStyle = CREAM;
    x.beginPath();
    x.roundRect(W * 0.24, H * 0.16, W * 0.52, H * 0.4, W * 0.07);
    x.fill();
    fill(x, 0, 0, BLUE);
    x.fillRect(W * 0.3, H * 0.22, W * 0.4, H * 0.15);
    oval(x, W * 0.35, H * 0.58, W * 0.06, W * 0.06, CREAM);
    oval(x, W * 0.65, H * 0.58, W * 0.06, W * 0.06, CREAM);
    word(x, 'Parada', W / 2, H * 0.8, H * 0.18, CREAM, { max: W * 0.8 });
  } },
  noestacionarse: { w: 1.05, h: 0.4, k: 220, draw(x, W, H) {
    plate(x, W, H, CREAM, 0.08, RED);
    word(x, 'No estacionarse', W / 2, H * 0.52, H * 0.34, RED, { max: W * 0.86 });
  } },
  perro: { w: 0.5, h: 0.46, k: 260, draw(x, W, H) {
    plate(x, W, H, BUTTER, 0.1, INK);
    // the dog it is about: two ears and a glad face
    oval(x, W / 2, H * 0.36, W * 0.17, H * 0.17, '#b9703f');
    oval(x, W * 0.33, H * 0.36, W * 0.055, H * 0.13, '#7a4433');
    oval(x, W * 0.67, H * 0.36, W * 0.055, H * 0.13, '#7a4433');
    oval(x, W / 2, H * 0.43, W * 0.085, H * 0.075, CREAM);
    oval(x, W * 0.44, H * 0.33, W * 0.02, W * 0.026, INK);
    oval(x, W * 0.56, H * 0.33, W * 0.02, W * 0.026, INK);
    oval(x, W / 2, H * 0.4, W * 0.028, W * 0.02, INK);
    word(x, 'Cuidado', W / 2, H * 0.66, H * 0.15, INK, { max: W * 0.8 });
    word(x, 'con el perro', W / 2, H * 0.82, H * 0.13, INK, { max: W * 0.8 });
  } },
  torneo: { w: 0.55, h: 0.78, k: 250, draw(x, W, H) {
    fill(x, W, H, PINK);
    rays(x, W / 2, H * 0.5, 14, '#f0608f', H);
    word(x, 'Torneo', W / 2, H * 0.12, H * 0.13, CREAM, { max: W * 0.85, fat: 0.05 });
    word(x, 'de trompos', W / 2, H * 0.24, H * 0.1, CREAM, { max: W * 0.8 });
    PIC.top(x, W * 0.34, H * 0.5, W * 0.56, '#2f8583', CREAM);
    PIC.top(x, W * 0.66, H * 0.62, W * 0.56, BUTTER, RED);
    word(x, 'en el parque', W / 2, H * 0.9, H * 0.085, CREAM, { max: W * 0.8 });
  } },
  gatito: { w: 0.3, h: 0.4, k: 250, draw(x, W, H) {
    fill(x, W, H, CREAM);
    oval(x, W / 2, H * 0.4, W * 0.24, H * 0.15, '#f0924a');
    for (const s of [-1, 1]) poly(x, [[W / 2 + s * W * 0.22, H * 0.36], [W / 2 + s * W * 0.2, H * 0.2], [W / 2 + s * W * 0.07, H * 0.28]], '#f0924a'), oval(x, W / 2 + s * W * 0.1, H * 0.39, W * 0.026, W * 0.036, INK);
    word(x, 'Miau', W / 2, H * 0.72, H * 0.14, INK);
    x.fillStyle = LILAC;
    for (let i = 0; i < 2; i++) x.fillRect(W * 0.16, H * (0.84 + i * 0.06), W * 0.68, H * 0.03);
  } },
  guitarra: { w: 0.42, h: 0.3, k: 250, draw(x, W, H) {
    fill(x, W, H, '#8fe3cf');
    word(x, 'Clases de', W / 2, H * 0.28, H * 0.24, INK, { max: W * 0.8 });
    word(x, 'guitarra', W / 2, H * 0.6, H * 0.3, INK, { max: W * 0.8 });
  } },
  abierto: { w: 0.4, h: 0.2, k: 260, draw(x, W, H) {
    plate(x, W, H, GREEN, 0.2, CREAM);
    word(x, 'Abierto', W / 2, H * 0.52, H * 0.5, CREAM, { max: W * 0.8 });
  } },
  plaza: { w: 0.8, h: 0.26, k: 250, draw(x, W, H) {
    plate(x, W, H, '#26548f', 0.1, CREAM, 0.05);
    word(x, 'Plaza del Trompo', W / 2, H * 0.52, H * 0.42, CREAM, { max: W * 0.86 });
  } },
  calle: { w: 0.8, h: 0.26, k: 250, draw(x, W, H) {
    plate(x, W, H, '#26548f', 0.1, CREAM, 0.05);
    word(x, 'Calle Jacaranda', W / 2, H * 0.52, H * 0.42, CREAM, { max: W * 0.86 });
  } },
  no12: { w: 0.2, h: 0.2, k: 220, draw: (x, W, H) => (plate(x, W, H, CREAM, 0.2, BLUE, 0.07), word(x, '12', W / 2, H * 0.52, H * 0.56, BLUE)) },
  no24: { w: 0.2, h: 0.2, k: 220, draw: (x, W, H) => (plate(x, W, H, CREAM, 0.2, BLUE, 0.07), word(x, '24', W / 2, H * 0.52, H * 0.56, BLUE)) },
  // the painted shutter in the western street: a hummingbird at a flower. It is what people here see every morning
  colibri: { w: 2.3, h: 2.0, k: 170, draw(x, W, H) {
    fill(x, W, H, '#f3c25a');
    oval(x, W * 0.76, H * 0.3, W * 0.17, W * 0.17, '#fff1d6');
    for (const [a, b, s, t] of [[0.1, 0.8, 0.5, 0.6], [0.24, 0.92, 0.5, -0.4], [0.5, 0.94, 0.5, 1.1], [0.72, 0.9, 0.5, -0.8], [0.92, 0.86, 0.5, 0.3]]) PIC.leaf(x, W * a, H * b, H * s, a > 0.4 ? '#3f8f7a' : '#2f7a62', t);
    line(x, [[W * 0.2, H], [W * 0.21, H * 0.7], [W * 0.27, H * 0.47]], '#2f7a62', H * 0.028);
    for (let i = 0; i < 5; i++) { const t = -0.5 + i * 0.55; oval(x, W * 0.29 + Math.cos(t) * H * 0.1, H * 0.42 + Math.sin(t) * H * 0.1, H * 0.13, H * 0.055, i % 2 ? '#e8447a' : '#f0608f', t); }
    oval(x, W * 0.29, H * 0.42, H * 0.05, H * 0.05, '#ffd56b');
    // the bird: a green back, a red throat, wings too fast to see
    poly(x, [[W * 0.62, H * 0.4], [W * 0.74, H * 0.05], [W * 0.84, H * 0.1], [W * 0.72, H * 0.45]], '#8fe3cf');
    poly(x, [[W * 0.6, H * 0.42], [W * 0.62, H * 0.06], [W * 0.73, H * 0.07], [W * 0.7, H * 0.45]], '#59bdbb');
    poly(x, [[W * 0.74, H * 0.62], [W * 0.95, H * 0.84], [W * 0.88, H * 0.88], [W * 0.8, H * 0.8], [W * 0.78, H * 0.9], [W * 0.66, H * 0.66]], '#2f8583');
    oval(x, W * 0.655, H * 0.5, W * 0.13, H * 0.115, '#2f9a6f', 0.55);
    oval(x, W * 0.63, H * 0.56, W * 0.09, H * 0.07, CREAM, 0.55);
    oval(x, W * 0.535, H * 0.375, H * 0.085, H * 0.08, '#2f9a6f');
    oval(x, W * 0.55, H * 0.445, H * 0.075, H * 0.05, '#d8306a', 0.4);
    line(x, [[W * 0.5, H * 0.385], [W * 0.36, H * 0.42]], INK, H * 0.018);
    oval(x, W * 0.527, H * 0.36, H * 0.02, H * 0.022, INK);
    oval(x, W * 0.524, H * 0.353, H * 0.007, H * 0.007, '#ffffff');
  } },
  // the long wall in the lane: what lived in the lakes here before there was a city, and still does
  mural: { w: 5.4, h: 2.6, k: 130, draw(x, W, H) {
    fill(x, W, H, '#2f8f9a');
    poly(x, [[0, 0], [W, 0], [W, H * 0.3], [W * 0.7, H * 0.36], [W * 0.35, H * 0.27], [0, H * 0.34]], '#f6c66a');
    oval(x, W * 0.8, H * 0.2, H * 0.17, H * 0.17, '#f0784f');
    poly(x, [[0, H * 0.34], [W * 0.12, H * 0.17], [W * 0.2, H * 0.24], [W * 0.31, H * 0.1], [W * 0.46, H * 0.3], [W * 0.35, H * 0.27]], '#8f86c8');
    poly(x, [[W * 0.262, H * 0.15], [W * 0.31, H * 0.1], [W * 0.36, H * 0.165], [W * 0.33, H * 0.18], [W * 0.31, H * 0.16], [W * 0.285, H * 0.185]], '#fff1d6');
    for (const [a, b, l] of [[0.06, 0.52, 0.2], [0.3, 0.92, 0.24], [0.62, 0.5, 0.18], [0.84, 0.62, 0.22], [0.72, 0.93, 0.2]]) line(x, [[W * (a - l / 2), H * b], [W * a, H * (b - 0.02)], [W * (a + l / 2), H * b]], '#59bdbb', H * 0.022);
    // the water animal with its feathers, as large as a door is high
    const cx = W * 0.47, cy = H * 0.64, r = H * 0.23;
    poly(x, [[cx + r * 0.8, cy - r * 0.5], [cx + r * 3.0, cy - r * 0.35], [cx + r * 4.3, cy - r * 1.1], [cx + r * 4.0, cy + r * 0.3], [cx + r * 2.6, cy + r * 0.75], [cx + r * 0.6, cy + r * 0.8]], '#f08aa8');
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const t = -0.75 + i * 0.5, e = [cx + s * Math.cos(t) * r * 2.0, cy + Math.sin(t) * r * 1.9]; line(x, [[cx + s * r * 0.8, cy - r * 0.2], e], '#d8306a', r * 0.17); for (let k = 0; k < 4; k++) oval(x, cx + s * r * 0.8 + (e[0] - cx - s * r * 0.8) * (0.4 + k * 0.2), cy - r * 0.2 + (e[1] - cy + r * 0.2) * (0.4 + k * 0.2), r * 0.17, r * 0.17, k % 2 ? '#e8447a' : '#f0608f'); }
    oval(x, cx, cy, r * 1.3, r, '#ffb0c4');
    oval(x, cx, cy + r * 0.35, r * 0.95, r * 0.5, '#ffd0da');
    for (const s of [-1, 1]) oval(x, cx + s * r * 0.72, cy - r * 0.1, r * 0.14, r * 0.17, INK), oval(x, cx + s * r * 0.68, cy - r * 0.16, r * 0.05, r * 0.05, '#ffffff'), oval(x, cx + s * r * 0.9, cy + r * 0.24, r * 0.16, r * 0.1, '#ff8fa8');
    line(x, [[cx - r * 0.5, cy + r * 0.2], [cx - r * 0.25, cy + r * 0.36], [cx, cy + r * 0.41], [cx + r * 0.25, cy + r * 0.36], [cx + r * 0.5, cy + r * 0.2]], '#a8305a', r * 0.09);
    // lilies and reeds
    for (const [a, b, q] of [[0.1, 0.8, 0.12], [0.2, 0.93, 0.1], [0.88, 0.86, 0.13], [0.6, 0.95, 0.1]]) oval(x, W * a, H * b, H * q * 1.5, H * q * 0.5, '#5f9a4c'), [0, 1, 2, 3, 4].forEach((i) => oval(x, W * a + (i - 2) * H * 0.035, H * (b - 0.05) - (2 - Math.abs(i - 2)) * H * 0.018, H * 0.026, H * 0.06, i % 2 ? '#ffd0e0' : '#ff8fb8', (i - 2) * 0.4));
    for (let i = 0; i < 7; i++) line(x, [[W * (0.015 + i * 0.011), H], [W * (0.01 + i * 0.013), H * (0.42 + (i % 3) * 0.09)]], i % 2 ? '#2f7a62' : '#6fa04a', H * 0.022), line(x, [[W * (0.985 - i * 0.009), H], [W * (0.99 - i * 0.011), H * (0.5 + (i % 3) * 0.08)]], i % 2 ? '#2f7a62' : '#6fa04a', H * 0.022);
  } },
}; // prettier-ignore
export const sign = signer(SIGNS);
export { bow };
