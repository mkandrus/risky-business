// A small box of brushes: flat shapes as SVG text. Every colour is written #rrggbb, so a picture can be repainted afterwards.
//
//   poly(colour, x, y, x, y, ...)  path(colour, d)  rect(colour, x, y, w, h, r)  ball(colour, x, y, rx, ry)  line(colour, width, d)
//   put(x, y, turn, scale, ...shapes)     clip(shape as path data, ...shapes)
//   svg(w, h, shapes, cls)                a whole picture
//   recolour(text, f)                     f('#rrggbb') -> '#rrggbb'
//   pencil(text)                          the same picture as somebody would sketch it who has not been there yet
//   picture(text, w, h) -> Promise<img>   to draw on a canvas
const n = (v) => Math.round(v * 10) / 10;
export const path = (c, d, more = '') => `<path fill="${c}" d="${d}"${more}/>`,
  poly = (c, ...p) => path(c, 'M' + p.map(n).join(' ') + 'Z'),
  rect = (c, x, y, w, h, r = 0) =>
    `<rect fill="${c}" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${r ? ` rx="${r}"` : ''}/>`,
  ball = (c, x, y, rx, ry = rx) => `<ellipse fill="${c}" cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}"/>`,
  line = (c, w, d) => `<path fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`, // prettier-ignore
  put = (x, y, turn, k, ...s) =>
    `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(turn)}) scale(${Array.isArray(k) ? k.join(' ') : k})">${s.flat(9).join('')}</g>`;
let ids = 0;
export const clip = (d, ...s) => {
  const id = 'tc' + ++ids;
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${s.flat(9).join('')}</g>`;
};
export const svg = (w, h, s, cls = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" class="${cls}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${[s].flat(9).join('')}</svg>`;
export const recolour = (text, f) => text.replace(/#[0-9a-f]{6}(?=["'])/gi, f);
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)),
  hex = (c) =>
    '#' +
    c
      .map((v) =>
        Math.max(0, Math.min(255, Math.round(v)))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('');
export const mix = (a, b, k) => {
  const p = rgb(a),
    q = rgb(b);
  return hex(p.map((v, i) => v + (q[i] - v) * k));
};
const light = (h) => {
  const [r, g, b] = rgb(h);
  return (r * 0.3 + g * 0.59 + b * 0.11) / 255;
};
/** paper, soft tones of one pencil, and its line round everything */
export function pencil(text) {
  const tone = (h) => mix('#cdbccb', '#fbeed4', Math.min(1, Math.max(0, light(h) * 1.5 - 0.42))),
    LINE = '#6a5f8a';
  return text
    .replace(
      /fill="(#[0-9a-f]{6})"/gi,
      (_, h) => `fill="${tone(h)}" stroke="${LINE}" stroke-width="1.6" stroke-linejoin="round"`,
    ) // prettier-ignore
    .replace(/fill="none" stroke="#[0-9a-f]{6}"/gi, `fill="none" stroke="${LINE}"`);
}
export const picture = (text) =>
  new Promise((ok, no) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = () => no(new Error('a picture could not be drawn'));
    im.src = 'data:image/svg+xml,' + encodeURIComponent(text);
  });
/** the same numbers for the same seed */
export const dice = (s) => () => ((s = (s * 48271) % 2147483647) & 0xfffff) / 0x100000;
