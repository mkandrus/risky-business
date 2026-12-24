// The one way we shout. Every letter is its own cut-out: lifted by turns, a little twisted, bigger towards the end, two colours by
// turns, lit from above, standing on one thick solid side in the deep colour. It comes from close to your nose, hits, squashes and
// settles, one letter at a time. The big words over play, the pull's ball names and the effect words all use this.
//
//   shout('Clean', 'good')      HTML. moods: good, big (a level, a record), bad (it sags instead, and nothing shines)
//   shout(name, [six colours])  the same order as RECIPE.good
//   shout(name, { color, deep })     a rarity from the catalogue: one letter in three takes its colour
//   shout(name, mood, { still: true })   no arrival: every <i> waits for you to move it. --y is its lift, --r its twist, --k its size
//   callout(name, colour, { enter, secs })     over somebody's head: .put(x, y, h) every frame, in pixels: middle, foot, letter height.
//                             It only ever sets the transform of .root. enter: 'none' leaves the letters to you, 'slam' is the usual
//   lines(name)                 how a long name breaks: up to three lines of about the same length
//   RECIPE                      the numbers, for whoever draws letters on a canvas
// Looks: .shout in style.css. Size it with font-size.
import { esc } from './el.js';
export const RECIPE = {
  font: 'Risky', // game/data/ui/risky.ttf
  lift: 0.07, // of the letter's height, up and down by turns
  twist: 5, // degrees, at most
  grow: [0.9, 1.14], // first letter, last letter
  lean: -4, // degrees, the whole word
  gap: 0.045, // seconds between letters
  side: [0.085, 0.185], // the thick side, right and down, of the letter's height
  back: 0.085, // the backing around each letter
  // face lit, face shade: the odd letters, then the even ones. Then the backing, and the thick side
  good: ['#fff8e8', '#ffd9b8', '#ffd56b', '#f7a63f', '#f2552c', '#b3203f'],
  big: ['#ffe28a', '#f7a63f', '#fff8e8', '#f6c9e0', '#3f4bd1', '#241f86'],
  bad: ['#d9ccf5', '#a893dc', '#8fd0ee', '#5f8fd6', '#1e1b45', '#4a2747'],
};
/** the way of breaking it into lines that keeps the longest one shortest */
export function lines(text) {
  text = String(text);
  const w = text.split(' '),
    n = text.length > 21 && w.length > 3 ? 3 : text.length > 11 && w.length > 1 ? 2 : 1;
  let best = null;
  const cut = (i, out) => {
    if (out.length === n - 1) {
      const l = [...out, w.slice(i).join(' ')],
        m = Math.max(...l.map((q) => q.length));
      if (l[n - 1] && (!best || m < best.m)) best = { m, l };
      return;
    }
    for (let j = i + 1; j < w.length; j++) cut(j, [...out, w.slice(i, j).join(' ')]);
  };
  cut(0, []);
  return best?.l || [text];
}
export function shout(text, mood = 'good', o = {}) {
  const L = lines(text),
    rare = !Array.isArray(mood) && typeof mood === 'object',
    [a, b, c, d, s, f] = Array.isArray(mood)
      ? mood
      : rare
        ? ['#fff8e8', '#ffe3c4', mood.color, `color-mix(in srgb,${mood.color} 72%,${mood.deep})`, mood.deep, `color-mix(in srgb,${mood.deep} 68%,#1e1b45)`] // prettier-ignore
        : RECIPE[mood] || RECIPE.good,
    soft = mood === 'bad',
    longest = Math.max(4, ...L.map((q) => q.length));
  let i = -1;
  const letter = (t, m) => {
    i++;
    const [g0, g1] = RECIPE.grow,
      k = soft ? 1.06 - 0.16 * Math.abs(m - 0.4) : L.length > 1 ? 1 : g0 + (g1 - g0) * m,
      y = soft ? (m - 0.3) * 0.14 + (i % 3 ? 0 : 0.05) : i % 2 ? RECIPE.lift : -RECIPE.lift,
      r = ((((i * 37) % 11) - 5) / 5) * RECIPE.twist * (soft ? 1.7 : 1),
      odd = rare ? i % 3 === 1 : i % 2;
    return `<i data-t="${esc(t)}" style="--a:${odd ? c : a};--b:${odd ? d : b};--k:${k.toFixed(3)};--y:${y.toFixed(3)}em;--r:${r.toFixed(1)}deg;--i:${i}">${esc(t)}</i>`;
  };
  return `<b class="shout${o.still ? ' still' : ''}" role="img" aria-label="${esc(text)}" style="--n:${longest};--l:${L.length};--s1:${s};--s2:${f}">${L.map(
    (q) =>
      `<span aria-hidden="true">${[...q].map((t, j) => (t === ' ' ? '&nbsp;' : letter(t, j / Math.max(1, q.length - 1)))).join('')}</span>`,
  ).join('')}</b>`;
}
/** the same colour in shadow: darker, and a little towards the navy everything here is shaded with */
export const deep = (c) => `color-mix(in srgb, ${c} 58%, #1e1b45)`;
/** big letters over a head. They follow it, stay on the screen, and go by themselves */
export function callout(
  text,
  colour = '#f2552c',
  { enter = 'slam', secs = 1.2, host = document.querySelector('#ui') } = {},
) {
  const root = document.createElement('div');
  root.className = 'callout';
  root.innerHTML = shout(text, { color: colour, deep: deep(colour) }, { still: enter === 'none' });
  root.style.visibility = 'hidden'; // until it is told where
  host.append(root);
  let gone = false;
  const L = lines(text),
    wide = Math.max(...L.map((q) => q.length)) * 0.72, // of the letter height, so nothing has to be measured
    end = () => {
      if (gone) return;
      gone = true;
      root.classList.add('off');
      setTimeout(() => root.remove(), 220);
    };
  setTimeout(end, secs * 1000);
  return {
    root,
    end,
    put(x, y, h) {
      if (gone) return;
      h = Math.max(20, Math.min(h, innerHeight * 0.16, (innerWidth * 0.92) / wide));
      const half = (h * wide) / 2;
      x = Math.max(half + 8, Math.min(innerWidth - half - 8, x));
      y = Math.max(h * 1.3 * L.length + 8, Math.min(innerHeight - 8, y));
      root.style.visibility = '';
      root.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${(h / 100).toFixed(3)}) translate(-50%,-100%)`;
    },
  };
}
