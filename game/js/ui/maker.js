// Make your own person. The same place as the select screen: they stand in the street, what they are made of on the left, who they are on
// the right. This file is only the page; standing them up and taking the pictures is stage.js.
//
//   const M = maker({
//     me,                      as cast/mine.js keeps it. It is copied
//     moves: [id],             the signature moves you have seen thrown
//     onChange(me, part)       draw them again. part: 'shape', 'top' ... or 'move', 'name', 'stats', 'hand'
//     onTurn(radians), onDone(me), onBack()
//     sketch(me)               what demo.js draws them from
//     wants(part)              a tab was opened: its pictures are needed next
//   })
//   M.root  M.start()  M.picture(part, id, canvas)  M.me
import { el } from './el.js';
import { STATS, SIGS } from '../cast/index.js';
import { HAVE, SKINS, HAIR_COLS, CLOTH, WAYS, LEAST, MOST, person, spare, roll, own, second } from '../cast/mine.js';
import { WARDROBE } from '../body/wardrobe.js';
import { demo } from './demo.js';
import { deep } from './shout.js';
/** the pages on the left: what hangs there, and which colours go with it */
const PARTS = [
  ['shape', 'Face', [['skin', 'Skin', SKINS]]],
  ['hair', 'Hair', [['hairCol', 'Hair colour', HAIR_COLS]]],
  ['top', 'Top', [['topA', 'Colour', CLOTH], ['topB', 'Second colour', CLOTH]]],
  ['bottom', 'Legs', [['botA', 'Colour', CLOTH], ['botB', 'Second colour', CLOTH]]],
  ['shoes', 'Shoes', []],
  ['me', 'You', []], // on a phone: what stands on the right of a wide screen
]; // prettier-ignore
const SHAPE = { soft: 'Soft', oval: 'Oval', long: 'Long', round: 'Round', square: 'Square', heart: 'Heart' },
  FIRST = { top: ['topA', 'topB'], bottom: ['botA', 'botB'] };
const nameOf = (part, id) => (part === 'shape' ? SHAPE[id] : WARDROBE[part].find((q) => q.id === id)?.name || id);
export function maker(o) {
  let me = structuredClone(o.me),
    at = 'shape',
    chan = 0,
    film = null;
  const pics = new Map(),
    left = el('div.make'),
    side = el('div.side'),
    stage = el('div.stage');
  const change = (part, v) => {
    me = { ...me, ...v };
    paint();
    o.onChange?.(me, part);
  };
  // ---- left: tabs, pegs, colours ----
  const tab = PARTS.map(([id, t]) =>
      el('button', { type: 'button', role: 'tab', data: { tab: id }, onclick: () => open(id) }, t),
    ),
    pegs = el('div.pegs', { role: 'radiogroup' }),
    dyes = el('div.dyes');
  left.append(el('div.tabs', { role: 'tablist', 'aria-label': 'Parts' }, tab), pegs, dyes);
  function open(id) {
    at = id;
    chan = 0;
    pegs.dataset.part = id;
    pegs.setAttribute('aria-label', PARTS.find((p) => p[0] === id)[1]);
    root.classList.toggle('you', id === 'me');
    pegs.replaceChildren(
      ...(HAVE[id] || []).map((v) => {
        const b = el('button.peg', {
          type: 'button',
          role: 'radio',
          title: nameOf(id, v),
          'aria-label': nameOf(id, v),
          data: { v },
          onclick: () => {
            // a piece comes in its own colours, as on its picture
            const [a, b] = FIRST[id] ? own(id, v) : [];
            change(id, { [id]: v, ...(a && { [FIRST[id][0]]: a }), ...(b && { [FIRST[id][1]]: b }) });
          },
        });
        if (pics.get(id + v)) b.append(pics.get(id + v));
        return b;
      }),
    );
    paint();
    o.wants?.(id);
  }
  function colours() {
    if (at === 'me') return [];
    if (at === 'shoes')
      return [
        el(
          'div.dots',
          { role: 'radiogroup', 'aria-label': 'Colours' },
          WAYS.map(([a, b], i) =>
            el('button.dot', {
              type: 'button',
              role: 'radio',
              'aria-label': `Colours ${i + 1}`,
              'aria-checked': String(me.shoeA === a && me.shoeB === b),
              data: { way: i },
              style: { '--c': a, '--d': b },
              onclick: () => change('shoes', { shoeA: a, shoeB: b }),
            }),
          ),
        ),
      ];
    const sets = PARTS.find((p) => p[0] === at)[2].filter(([k]) => !/B$/.test(k) || second(at, me[at]));
    chan = Math.min(chan, sets.length - 1);
    const [key, title, list] = sets[chan];
    return [
      sets.length > 1 &&
        el(
          'div.chan',
          { role: 'radiogroup', 'aria-label': 'Which colour' },
          sets.map(([k, t], i) =>
            el('button.dot', {
              type: 'button',
              role: 'radio',
              'aria-label': t,
              'aria-checked': String(i === chan),
              style: { '--c': me[k], '--d': me[k] },
              onclick: () => ((chan = i), paint()),
            }),
          ),
        ),
      el(
        'div.dots',
        { role: 'radiogroup', 'aria-label': title },
        list.map(([t, c]) =>
          el('button.dot', {
            type: 'button',
            role: 'radio',
            title: t,
            'aria-label': t,
            'aria-checked': String(me[key] === c),
            data: { c },
            style: { '--c': c, '--d': c },
            onclick: () => change(at, { [key]: c }),
          }),
        ),
      ),
    ].filter(Boolean);
  }
  // ---- right: the name, the numbers, the move ----
  const name = el('input.who', {
    type: 'text',
    maxlength: 12,
    placeholder: 'Name',
    'aria-label': 'Name',
    autocomplete: 'off',
    spellcheck: 'false',
    value: me.name,
    oninput: () => ((me = { ...me, name: name.value }), o.onChange?.(me, 'name')),
  });
  const points = el('p.points', { role: 'status' }),
    bars = STATS.map(([k, t]) => {
      const n = el('b'),
        r = el('input', { type: 'range', min: 0, max: MOST, step: 1, 'aria-label': t }),
        m = el('span.ten', {}, el('i'));
      r.oninput = () => {
        // as far as the points go
        const v = Math.max(LEAST, Math.min(+r.value, me.stats[k] + spare(me)));
        change('stats', { stats: { ...me.stats, [k]: v } });
        r.value = me.stats[k];
      };
      return [k, m, n, r, el('div.st', { data: { k } }, el('span', {}, t), el('span.pull', {}, m, r), n)];
    }),
    hand = el('button.txt.hand', {
      type: 'button',
      onclick: () => change('hand', { hand: me.hand === 'left' ? 'right' : 'left' }),
    }),
    sig = el('h3'),
    canvas = el('canvas', { 'aria-hidden': 'true' }),
    count = el('p.count'),
    step = (d) => {
      const i = o.moves.indexOf(me.sig);
      change('move', { sig: o.moves[(i + d + o.moves.length) % o.moves.length] });
      film?.show(me.sig, person(me).colour, o.sketch?.(me));
    },
    arrow = (d, t) => el('button.step', { type: 'button', 'aria-label': t, onclick: () => step(d) }, d < 0 ? '‹' : '›');
  side.append(
    name,
    points,
    ...bars.map((b) => b[4]),
    hand,
    el('div.mv', {}, sig, canvas, o.moves.length > 1 && [arrow(-1, 'Move before'), arrow(1, 'Next move')]),
    count,
  );
  function paint() {
    const p = person(me);
    root.style.setProperty('--c', p.colour);
    root.style.setProperty('--d', deep(p.colour));
    for (const b of tab) b.setAttribute('aria-selected', String(b.dataset.tab === at));
    for (const b of pegs.children) b.setAttribute('aria-checked', String(b.dataset.v === me[at]));
    // the focus stays on the same dot
    const f = dyes.contains(document.activeElement) && [...dyes.querySelectorAll('button')].indexOf(document.activeElement); // prettier-ignore
    dyes.replaceChildren(...colours());
    if (f !== false) dyes.querySelectorAll('button')[f]?.focus({ preventScroll: true });
    const n = spare(me);
    points.textContent = n ? `${n} ${n === 1 ? 'point' : 'points'} left` : 'No points left';
    points.classList.toggle('some', n > 0);
    for (const [k, m, b, r] of bars) {
      m.style.setProperty('--v', me.stats[k]);
      b.textContent = me.stats[k];
      if (+r.value !== me.stats[k]) r.value = me.stats[k];
    }
    hand.textContent = me.hand === 'left' ? 'Left hand' : 'Right hand';
    sig.textContent = SIGS[me.sig];
    count.textContent = o.moves.length < Object.keys(SIGS).length ? `${o.moves.length} of ${Object.keys(SIGS).length}. See a move to use it.` : ''; // prettier-ignore
  }
  const root = el(
    'div.pick.maker',
    {},
    left,
    stage,
    side,
    el(
      'div.go',
      {},
      el(
        'button.hot.big',
        {
          type: 'button',
          onclick: () => (me.name.trim() ? o.onDone?.(me) : name.focus()),
        },
        'Done',
      ),
      el(
        'button',
        {
          type: 'button',
          data: { shuffle: '' },
          onclick: () => change('all', roll(Math.random, { name: me.name, stats: me.stats, sig: me.sig, hand: me.hand })), // prettier-ignore
        },
        'Shuffle',
      ),
      el('button.txt', { type: 'button', data: { back: '' }, onclick: () => o.onBack?.() }, 'Back'),
    ),
  );
  let x = null;
  stage.onpointerdown = (e) => ((x = e.clientX), stage.setPointerCapture(e.pointerId));
  stage.onpointermove = (e) => {
    if (x === null) return;
    o.onTurn?.((e.clientX - x) * 0.011);
    x = e.clientX;
  };
  stage.onpointerup = stage.onpointercancel = () => (x = null);
  open(at);
  return {
    root,
    start() {
      film = demo(canvas, me.sig, person(me).colour, o.sketch?.(me));
      tab[0].focus({ preventScroll: true });
    },
    /** the move again, with their body as it is now */
    refilm: () => film?.show(me.sig, person(me).colour, o.sketch?.(me)),
    picture(part, id, c) {
      pics.set(part + id, c);
      if (part === at) pegs.querySelector(`[data-v="${id}"]`)?.replaceChildren(c);
    },
    get me() {
      return me;
    },
  };
}
