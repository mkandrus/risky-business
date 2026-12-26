// The small prints on the photo line (parts/lawn.js): no photos and no faces, little pictures in the game's own manner. Each draws into a card of
// white paper; the picture itself is a square of 100 by 100.
import { sin, cos } from '../../js/sim/dmath.js';
const oval = (x, c, a, b, r, q = r, t = 0) => ((x.fillStyle = c), x.beginPath(), x.ellipse(a, b, r, q, t, 0, 7), x.fill()), // prettier-ignore
  box = (x, c, a, b, w, h) => ((x.fillStyle = c), x.fillRect(a, b, w, h)),
  shape = (x, c, ...P) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i < P.length; i += 2) x.lineTo(P[i], P[i + 1]); x.fill(); }, // prettier-ignore
  line = (x, c, w, ...P) => { x.strokeStyle = c; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); for (let i = 0; i < P.length; i += 2) x.lineTo(P[i], P[i + 1]); x.stroke(); }, // prettier-ignore
  bow = (x, c, w, a, b, r, from, to) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.arc(a, b, r, from, to); x.stroke(); }; // prettier-ignore
const sky = (x, top = '#8fd0f0', ground = '#7ab85a', at = 72) => (box(x, top, 0, 0, 100, 100), box(x, ground, 0, at, 100, 100 - at)); // prettier-ignore
/** a bouncy ball out of the machine: round, shiny, with a band */
function ball(x, a, b, r, c, c2) {
  oval(x, '#0003', a, b + r * 1.02, r * 0.9, r * 0.2);
  oval(x, c, a, b, r);
  if (c2) (bow(x, c2, r * 0.3, a, b - r * 0.7, r * 1.1, 0.75, 2.4), bow(x, c2, r * 0.14, a, b + r * 1.2, r * 1.2, 4.1, 5.3)); // prettier-ignore
  oval(x, '#fffc', a - r * 0.34, b - r * 0.38, r * 0.24, r * 0.16, -0.7);
}
const eyes = (x, a, b, d, r = 2.4) => { for (const q of [-d, d]) (oval(x, '#222', a + q, b, r), oval(x, '#fff', a + q - 0.7, b - 0.8, r * 0.35)); }; // prettier-ignore
function dog(x, a, b, s, c, c2) {
  oval(x, c, a, b + s * 0.55, s * 0.42, s * 0.48);
  for (const q of [-1, 1]) (oval(x, c2, a + q * s * 0.36, b - s * 0.04, s * 0.14, s * 0.3, q * 0.45), oval(x, c, a + q * s * 0.2, b + s, s * 0.13, s * 0.1)); // prettier-ignore
  oval(x, c, a, b, s * 0.34);
  oval(x, '#f6ead8', a, b + s * 0.13, s * 0.2, s * 0.15);
  oval(x, '#e8607a', a, b + s * 0.26, s * 0.06, s * 0.09);
  oval(x, '#222', a, b + s * 0.07, s * 0.07, s * 0.05);
  eyes(x, a, b - s * 0.07, s * 0.13, s * 0.05);
}
function cat(x, a, b, s, c) {
  oval(x, c, a, b + s * 0.55, s * 0.34, s * 0.46);
  line(x, c, s * 0.14, a + s * 0.25, b + s * 0.9, a + s * 0.6, b + s * 0.8, a + s * 0.56, b + s * 0.35);
  oval(x, c, a, b, s * 0.33, s * 0.3);
  for (const q of [-1, 1]) shape(x, c, a + q * s * 0.32, b - s * 0.08, a + q * s * 0.26, b - s * 0.46, a + q * s * 0.05, b - s * 0.26); // prettier-ignore
  eyes(x, a, b - s * 0.03, s * 0.13, s * 0.055);
  oval(x, '#e8809a', a, b + s * 0.1, s * 0.045, s * 0.035);
  for (const q of [-1, 1]) for (const d of [0.08, 0.17]) line(x, '#fff9', 1, a + q * s * 0.1, b + s * 0.12, a + q * s * 0.44, b + s * d); // prettier-ignore
}
const petals = (x, a, b, r, c, c2, n = 8) => { for (let i = 0; i < n; i++) oval(x, c, a + cos((i / n) * 6.283) * r * 0.6, b + sin((i / n) * 6.283) * r * 0.6, r * 0.48, r * 0.26, (i / n) * 6.283); oval(x, c2, a, b, r * 0.34); }; // prettier-ignore
const houses = (x, L) => L.forEach(([a, b, w, h, c]) => { box(x, c, a, b, w, h); shape(x, '#8a4a42', a - 2, b, a + w / 2, b - 7, a + w + 2, b); for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) box(x, '#fdf0c0', a + 3 + i * (w / 2 - 1), b + 4 + j * 9, w / 2 - 7, 5); }); // prettier-ignore
const hills = (x, c) => (shape(x, c, -5, 75, 25, 35, 45, 58, 68, 22, 105, 75), shape(x, '#fff', 57, 37, 68, 22, 80, 38, 73, 35, 68, 40, 63, 34)); // prettier-ignore
const shoe = (x, a, b, c, q = 1) => { shape(x, c, a, b, a + 9 * q, b - 1, a + 12 * q, b + 6, a + 24 * q, b + 10, a + 24 * q, b + 15, a, b + 15); box(x, '#fff', Math.min(a, a + 24 * q), b + 14, 24, 3.5); line(x, '#fff', 1.4, a + 8 * q, b + 3, a + 13 * q, b + 2); line(x, '#fff', 1.4, a + 10 * q, b + 7, a + 15 * q, b + 6); }; // prettier-ignore
const tree = (x, a, b, r, c = '#3f8a45') => (
  box(x, '#7a5a42', a - 2, b, 4, r), oval(x, c, a, b - r * 0.3, r, r * 1.05)
);
const PICTURES = [
  // the balls
  (x) => (sky(x, '#ffe2a8', '#c98a5a'), ball(x, 33, 58, 19, '#e8447a', '#ffd56b'), ball(x, 70, 63, 15, '#2f8fd0', '#fff')), // prettier-ignore
  (x) => (box(x, '#3a2f5a', 0, 0, 100, 100), ball(x, 50, 50, 34, '#35c7a0', '#f6f17a')), // prettier-ignore
  (x) => { sky(x); ball(x, 50, 28, 12, '#f2761f', '#fff1'); line(x, '#fff', 2, 24, 72, 32, 44, 42, 72); line(x, '#fff', 2, 58, 72, 66, 44, 78, 72); line(x, '#fff', 2, 42, 46, 45, 38); }, // prettier-ignore
  (x) => { sky(x, '#f7d9e6', '#e6b8cc', 80); box(x, '#d8362f', 28, 52, 44, 34); box(x, '#b0231f', 24, 48, 52, 7); oval(x, '#dff2f6', 50, 30, 25); [['#f4b41e', 40, 36], ['#2f62b8', 53, 39], ['#3f9a55', 63, 33], ['#e8609a', 46, 25], ['#8f6fd0', 58, 22]].forEach(([c, a, b]) => oval(x, c, a, b, 7)); oval(x, '#fffa', 37, 19, 7, 4, -0.7); box(x, '#ddd', 43, 62, 14, 10); box(x, '#333', 47, 74, 6, 8); }, // prettier-ignore
  (x) => { sky(x, '#cfeeff', '#8a8a96', 74); for (let i = 0; i < 5; i++) ball(x, 14 + i * 18, 64 - [40, 6, 26, 2, 16][i], 8, ['#e8447a', '#f2761f', '#3f9a55', '#2f62b8', '#8f6fd0'][i]); }, // prettier-ignore
  // the dogs
  (x) => (sky(x, '#bfe4f4'), dog(x, 50, 36, 46, '#d9a05a', '#a86a34')), // prettier-ignore
  (x) => (sky(x, '#f6e0c0', '#c8704a', 76), dog(x, 34, 42, 34, '#4a3e3a', '#2a2220'), dog(x, 72, 50, 26, '#f4ead8', '#c89a6a')), // prettier-ignore
  (x) => { sky(x); oval(x, '#c88a48', 47, 56, 24, 14); for (const [a, b] of [[30, 82], [40, 74], [62, 82], [68, 70]]) line(x, '#c88a48', 7, a < 50 ? 34 : 60, 60, a, b); dog(x, 72, 38, 24, '#c88a48', '#8a5a2a'); line(x, '#c88a48', 6, 24, 52, 14, 34); ball(x, 92, 58, 6, '#e8447a'); }, // prettier-ignore
  (x) => (sky(x, '#dff0ff', '#f2f2f8', 68), dog(x, 50, 42, 40, '#f4ead8', '#b87a4a'), box(x, '#d8362f', 36, 57, 28, 7), oval(x, '#f2c32a', 50, 66, 4)), // prettier-ignore
  // the mountain, the bridges, the cable car
  (x) => (sky(x, '#8fc8f0', '#5f9a4a', 74), hills(x, '#6a7aa8'), tree(x, 16, 80, 9), tree(x, 28, 84, 7)), // prettier-ignore
  (x) => (sky(x, '#f8a878', '#4a3a6a', 70), oval(x, '#ffe27a', 30, 40, 16), hills(x, '#8a4a6a'), box(x, '#4a3a6a', 0, 70, 100, 30), box(x, '#ffd27a88', 18, 76, 24, 3), box(x, '#ffd27a66', 23, 84, 14, 3)), // prettier-ignore
  (x) => { sky(x, '#bfe0f4', '#3a7ab0', 68); for (const a of [28, 72]) (box(x, '#d8502a', a - 4, 20, 8, 60), box(x, '#f2c32a', a - 6, 18, 12, 4)); line(x, '#d8502a', 3, 28, 22, 40, 46, 50, 52, 60, 46, 72, 22); line(x, '#d8502a', 3, 0, 55, 28, 22); line(x, '#d8502a', 3, 72, 22, 100, 55); box(x, '#d8502a', 0, 60, 100, 6); }, // prettier-ignore
  (x) => { sky(x, '#ffd8b0', '#4a90b8', 66); box(x, '#c8b8a0', 0, 48, 100, 12); for (const a of [20, 50, 80]) oval(x, '#4a90b8', a, 66, 11, 13); box(x, '#4a90b8', 0, 66, 100, 34); for (let a = 6; a < 100; a += 12) line(x, '#8a7a68', 2, a, 48, a, 41); line(x, '#8a7a68', 2.4, 0, 41, 100, 41); }, // prettier-ignore
  (x) => { sky(x, '#a8d8f0', '#7a9a5a', 86); line(x, '#333', 2, 0, 16, 100, 34); line(x, '#333', 3, 50, 25, 50, 36); box(x, '#d8352f', 24, 36, 52, 40); box(x, '#f2e6c8', 24, 36, 52, 7); for (let i = 0; i < 3; i++) box(x, '#bfe4ff', 29 + i * 15, 47, 12, 14); box(x, '#8a2020', 24, 68, 52, 8); }, // prettier-ignore
  // the places of the game
  (x) => { sky(x, '#9fd4f4', '#3a78a8', 84); shape(x, '#8faa6a', 0, 85, 0, 50, 45, 22, 100, 46, 100, 85); houses(x, [[6, 58, 20, 24, '#f2c32a'], [28, 46, 20, 26, '#e8605a'], [52, 52, 18, 30, '#3fb0b0'], [72, 62, 22, 20, '#8f6fd0']]); }, // prettier-ignore
  (x) => { sky(x, '#f8c8d8', '#d0a878', 84); box(x, '#c8a080', 4, 78, 92, 8); shape(x, '#f2c32a', 50, 6, 57, 40, 68, 78, 32, 78, 43, 40); for (const [y, w] of [[36, 16], [50, 24], [64, 34]]) box(x, '#d8502a', 50 - w / 2, y, w, 5); oval(x, '#f8e27a', 50, 10, 3, 9); for (const a of [16, 84]) shape(x, '#e8a02a', a, 36, a + 8, 78, a - 8, 78); }, // prettier-ignore
  (x) => { sky(x, '#c8e8f8', '#8a8a90', 76); box(x, '#2f8f5a', 14, 46, 66, 26); box(x, '#f2c32a', 14, 30, 62, 9); line(x, '#555', 3, 18, 40, 18, 50); line(x, '#555', 3, 72, 40, 72, 50); box(x, '#bfe4ff', 58, 49, 18, 11); for (const a of [28, 68]) (oval(x, '#222', a, 76, 10), oval(x, '#ccc', a, 76, 4)); oval(x, '#ffe27a', 82, 62, 4); }, // prettier-ignore
  (x) => { sky(x, '#f8d8a8', '#b08a68', 80); box(x, '#d8b888', 8, 34, 58, 48); box(x, '#c8a070', 68, 18, 22, 64); for (let a = 8; a < 66; a += 12) box(x, '#d8b888', a, 28, 7, 7); for (let a = 68; a < 88; a += 9) box(x, '#c8a070', a, 12, 5, 7); for (const a of [20, 40]) (oval(x, '#5a3a32', a + 5, 60, 8), box(x, '#5a3a32', a - 3, 60, 16, 22)); box(x, '#5a3a32', 75, 30, 8, 12); }, // prettier-ignore
  (x) => { box(x, '#f8d8a0', 0, 0, 100, 100); shape(x, '#d87a5a', 0, 0, 34, 22, 34, 68, 0, 100); shape(x, '#c8605a', 100, 0, 66, 22, 66, 68, 100, 100); shape(x, '#a89a90', 0, 100, 34, 68, 66, 68, 100, 100); line(x, '#333', 1.2, 22, 26, 50, 34, 78, 24); [['#fff', 30, 29], ['#3f7fc4', 44, 33], ['#f2c32a', 57, 32], ['#e8609a', 68, 28]].forEach(([c, a, b]) => box(x, c, a, b, 9, 13)); ball(x, 50, 80, 6, '#e8447a'); }, // prettier-ignore
  (x) => { sky(x, '#2a3a6a', '#eef2ff', 72); for (let i = 0; i < 22; i++) oval(x, '#fff', (i * 37) % 100, (i * 23) % 66, 1.2); box(x, '#c87a6a', 22, 48, 56, 28); shape(x, '#fff', 16, 50, 50, 22, 84, 50, 76, 50, 50, 31, 24, 50); shape(x, '#c87a6a', 26, 49, 50, 30, 74, 49); for (const a of [30, 60]) box(x, '#ffd86a', a, 54, 11, 11); box(x, '#4a6a4a', 45, 60, 11, 16); }, // prettier-ignore
  (x) => { sky(x, '#cfe8ff', '#f4f6ff', 70); oval(x, '#fff', 50, 68, 22); oval(x, '#fff', 50, 36, 15); eyes(x, 50, 32, 5); shape(x, '#f2761f', 50, 37, 66, 40, 50, 42); box(x, '#d8362f', 36, 47, 28, 6); box(x, '#333', 38, 14, 24, 10); box(x, '#333', 32, 22, 36, 4); for (const b of [60, 72]) oval(x, '#333', 50, b, 2.6); }, // prettier-ignore
  // by the feet, and what there was to eat
  (x) => { box(x, '#c8c0b4', 0, 0, 100, 100); line(x, '#a89f93', 2, 0, 50, 100, 50); shoe(x, 14, 22, '#d8362f'); shoe(x, 12, 46, '#d8362f'); shoe(x, 86, 36, '#2f62b8', -1); shoe(x, 88, 62, '#2f62b8', -1); }, // prettier-ignore
  (x) => { box(x, '#7ab85a', 0, 0, 100, 100); shoe(x, 20, 30, '#fff1d6'); shoe(x, 56, 32, '#333'); shoe(x, 22, 66, '#e8609a'); shoe(x, 80, 66, '#f2a21e', -1); }, // prettier-ignore
  (x) => { sky(x, '#fbe0e8', '#d8b0a0', 80); box(x, '#dfe8ee', 46, 74, 8, 12); box(x, '#dfe8ee', 22, 72, 56, 5); box(x, '#fdfbf6', 26, 46, 48, 26); box(x, '#d8362f', 26, 66, 48, 5); box(x, '#fdfbf6', 36, 30, 28, 16); box(x, '#d8362f', 36, 42, 28, 4); for (const [a, b] of [[40, 28], [50, 26], [60, 28]]) oval(x, '#d8304a', a, b, 4.5); }, // prettier-ignore
  (x) => { sky(x, '#3a2f5a', '#6a4a6a', 78); box(x, '#b8d88a', 24, 50, 52, 30); oval(x, '#d8f0b0', 50, 50, 26, 7); for (let i = 0; i < 5; i++) (box(x, '#fff1d6', 31 + i * 9, 34, 3, 15), oval(x, '#ffb03a', 32.5 + i * 9, 30, 2.6, 5)); for (let i = 0; i < 6; i++) oval(x, '#d8304a', 30 + i * 8, 50 + (i % 2) * 3, 3.4); }, // prettier-ignore
  (x) => { box(x, '#2f8f96', 0, 0, 100, 100); oval(x, '#f4f1ea', 50, 52, 40); for (const [a, b] of [[36, 44], [56, 40], [48, 60], [66, 58], [34, 62]]) (oval(x, '#8a5236', a, b, 11, 9), oval(x, '#fff1d6', a - 2, b - 3, 3), oval(x, '#fff1d6', a + 4, b + 2, 2.4)); }, // prettier-ignore
  (x) => { sky(x, '#fff1c8', '#e8a878', 76); for (const [a, c, m] of [[32, '#f08a4a', 0], [66, '#d81e3c', 1]]) { box(x, '#7a4a2a', a - 14, 70, 28, 14); box(x, c, a - 12, 30, 24, 40); box(x, '#eef8fa99', a - 12, 20, 24, 12); box(x, '#c9a06a', a - 13, 16, 26, 5); box(x, '#ccc', a - 2, 64, 4, 9); if (m) oval(x, '#4f9a45', a + 3, 33, 5, 3, 0.6); } }, // prettier-ignore
  // the garden
  (x) => (box(x, '#4a7a3a', 0, 0, 100, 100), petals(x, 50, 50, 36, '#f2b41e', '#6a3a22', 13)), // prettier-ignore
  (x) => { box(x, '#2f5a32', 0, 0, 100, 100); for (const [a, b, r] of [[28, 66, 18], [70, 74, 16], [74, 26, 14]]) (oval(x, '#7fb85a', a, b, r), line(x, '#bfe090', 1, a - r, b, a + r, b), line(x, '#bfe090', 1, a, b - r, a, b + r)); petals(x, 42, 36, 24, '#f2761f', '#c8372f', 5); petals(x, 64, 56, 17, '#f4c41e', '#c8372f', 5); }, // prettier-ignore
  (x) => { box(x, '#cfe8c8', 0, 0, 100, 100); line(x, '#4f8040', 3, 48, 96, 50, 50); oval(x, '#4f8040', 36, 74, 12, 5, -0.5); oval(x, '#4f8040', 63, 66, 12, 5, 0.5); for (const [r, c] of [[26, '#a81e34'], [20, '#d8304a'], [13, '#a81e34'], [7, '#e8506a']]) petals(x, 50, 38, r, c, c, 6); }, // prettier-ignore
  (x) => { box(x, '#e8dcc8', 0, 0, 100, 100); line(x, '#7a8a4a', 3, 10, 20, 90, 34); for (const [a, b] of [[30, 56], [66, 66]]) { line(x, '#7a8a4a', 2, a, 26, a, b - 22); shape(x, '#c8d88a', a, b - 24, a + 17, b - 2, a, b + 24, a - 17, b - 2); line(x, '#98a85a', 1.2, a, b - 24, a - 7, b, a, b + 24); line(x, '#98a85a', 1.2, a, b - 24, a + 7, b, a, b + 24); oval(x, '#f2a21e', a, b + 4, 7); } }, // prettier-ignore
  (x) => (box(x, '#6a9a4a', 0, 0, 100, 100), petals(x, 34, 36, 22, '#8f6fd0', '#f2c32a', 12), petals(x, 70, 56, 20, '#fbf4ea', '#f2c32a', 12), petals(x, 36, 76, 17, '#e8609a', '#f2c32a', 12)), // prettier-ignore
  // the mushroom, the camp, the pavilion
  (x) => { sky(x, '#bfe4f4', '#6fa84a', 78); oval(x, '#d8302a', 50, 46, 38, 30); box(x, '#bfe4f4', 8, 47, 84, 30); box(x, '#f6ead8', 36, 48, 28, 36); box(x, '#d8302a', 12, 44, 76, 5); for (const [a, b, r] of [[34, 30, 6], [54, 22, 5], [70, 34, 6], [48, 38, 4]]) oval(x, '#fff', a, b, r); oval(x, '#5a3a32', 50, 80, 8, 12); }, // prettier-ignore
  (x) => { sky(x, '#1f2a52', '#243a2a', 74); oval(x, '#fdf0c0', 72, 22, 11); oval(x, '#1f2a52', 67, 19, 10); shape(x, '#e8762f', 22, 80, 45, 46, 68, 80); shape(x, '#5a2f22', 38, 80, 45, 62, 52, 80); shape(x, '#ffb03a', 78, 84, 83, 70, 86, 78, 90, 72, 92, 84); for (let i = 0; i < 9; i++) oval(x, '#fff', (i * 29) % 60, (i * 17) % 40, 1.1); }, // prettier-ignore
  (x) => { sky(x, '#cfe8ff', '#c8b890', 80); line(x, '#7a5a42', 3, 50, 30, 50, 86); shape(x, '#e8d4a8', 8, 42, 20, 26, 50, 16, 80, 26, 92, 42); for (let a = 14; a < 90; a += 12) oval(x, '#ffe27a', a, 45, 2.6); box(x, '#6a3f26', 30, 68, 40, 4); line(x, '#6a3f26', 3, 34, 70, 34, 86); line(x, '#6a3f26', 3, 66, 70, 66, 86); }, // prettier-ignore
  // going places
  (x) => { sky(x, '#dff0c8', '#8a8a90', 78); for (const a of [26, 74]) bow(x, '#2a2a3a', 4, a, 68, 16, 0, 6.3); line(x, '#d8362f', 4, 26, 68, 44, 46, 68, 46, 74, 68); line(x, '#d8362f', 4, 26, 68, 52, 68, 44, 46); line(x, '#d8362f', 4, 52, 68, 68, 46, 66, 36, 74, 36); line(x, '#333', 5, 38, 42, 50, 42); }, // prettier-ignore
  (x) => { sky(x, '#bfe4f4', '#7a7a80', 82); box(x, '#f2a21e', 8, 30, 84, 46); box(x, '#fff1d6', 8, 30, 84, 8); for (let i = 0; i < 4; i++) box(x, '#bfe4ff', 14 + i * 19, 42, 14, 16); box(x, '#c87a1e', 8, 64, 84, 5); for (const a of [26, 74]) (oval(x, '#222', a, 78, 9), oval(x, '#ccc', a, 78, 3.6)); }, // prettier-ignore
  (x) => { sky(x, '#8fd0f0', '#2f7ab0', 68); shape(x, '#a8503a', 20, 66, 82, 66, 70, 80, 30, 80); line(x, '#7a5a42', 2.4, 50, 66, 50, 18); shape(x, '#fff1d6', 53, 20, 80, 58, 53, 58); shape(x, '#e8609a', 47, 28, 24, 58, 47, 58); oval(x, '#ffd23c', 14, 18, 9); }, // prettier-ignore
  (x) => { sky(x, '#a8dcf8', '#6fa84a', 86); oval(x, '#e8447a', 50, 38, 27, 30); oval(x, '#f2c32a', 50, 38, 16, 30); oval(x, '#2f8fd0', 50, 38, 5, 30); line(x, '#555', 1, 32, 60, 44, 76); line(x, '#555', 1, 68, 60, 56, 76); box(x, '#8a5a38', 43, 74, 14, 10); }, // prettier-ignore
  (x) => { sky(x, '#bfe4f4', '#6fa84a', 76); shape(x, '#e8452c', 62, 8, 82, 28, 62, 56, 44, 28); line(x, '#fff', 1.6, 62, 8, 62, 56); line(x, '#fff', 1.6, 44, 28, 82, 28); line(x, '#555', 1.2, 62, 56, 46, 66, 36, 62, 24, 82); for (const [a, b] of [[50, 63], [38, 63], [30, 72]]) shape(x, '#f2c32a', a - 4, b - 3, a + 4, b + 3, a + 4, b - 3, a - 4, b + 3); }, // prettier-ignore
  // the cats, and the music
  (x) => (sky(x, '#f8d8b0', '#a86a4a', 80), cat(x, 48, 34, 48, '#e8943a')), // prettier-ignore
  (x) => { box(x, '#5a6a9a', 0, 0, 100, 100); box(x, '#c8485a', 0, 70, 100, 30); oval(x, '#8a8490', 52, 66, 33, 19); oval(x, '#8a8490', 30, 58, 15, 13); for (const q of [-1, 1]) shape(x, '#8a8490', 30 + q * 14, 54, 30 + q * 11, 39, 30 + q * 3, 47); for (const q of [-6, 6]) bow(x, '#222', 1.6, 30 + q, 56, 3.6, 0.3, 2.8); line(x, '#8a8490', 6, 82, 72, 70, 82, 46, 82); x.fillStyle = '#fff'; x.font = '18px serif'; x.fillText('z z', 56, 32); }, // prettier-ignore
  (x) => { box(x, '#e8609a', 0, 0, 100, 100); box(x, '#f4f1ea', 10, 24, 80, 52); oval(x, '#222', 42, 50, 22); oval(x, '#e8452c', 42, 50, 7); oval(x, '#fff', 42, 50, 2); line(x, '#888', 3, 76, 32, 76, 52, 60, 62); for (const b of [62, 70]) oval(x, '#2f62b8', 80, b, 3); }, // prettier-ignore
  (x) => { sky(x, '#f8c878', '#8a5a6a', 80); oval(x, '#c8702a', 40, 66, 20, 18); oval(x, '#c8702a', 50, 50, 14, 13); oval(x, '#3a2218', 43, 61, 6.5); line(x, '#5a3420', 6, 52, 50, 78, 20); box(x, '#5a3420', 74, 12, 10, 12); line(x, '#fff1d6', 0.8, 34, 74, 78, 20); x.fillStyle = '#3a2218'; x.font = '18px serif'; x.fillText('♪', 16, 30); x.fillText('♫', 70, 62); }, // prettier-ignore
];
export const PRINTS_DRAWN = PICTURES.map((draw, i) => (x, W, H) => {
  box(x, '#fdfbf4', 0, 0, W, H);
  x.save();
  const m = W * 0.07,
    s = (W - m * 2) / 100;
  x.translate(m, m);
  x.scale(s, s);
  x.beginPath();
  x.rect(0, 0, 100, (H - m - W * 0.17) / s);
  x.clip();
  draw(x);
  x.restore();
  // a few have a little heart under them
  if (i % 4 === 1) {
    for (const q of [-1, 1]) oval(x, '#e8447a', W / 2 + q * W * 0.022, H - W * 0.09, W * 0.028);
    shape(x, '#e8447a', W / 2 - W * 0.047, H - W * 0.08, W / 2 + W * 0.047, H - W * 0.08, W / 2, H - W * 0.03);
  }
});
