// Dressing up, as a small streetwear shop's drop: a wall of tagged pieces, colourways, and you in the middle on a turntable. It changes a plain `look`
// object (CONTRACTS.md, "A body") and tells you every time; drawing the person is body/'s work, moving the camera is the game's.
//
//   const W = openWardrobe(ui, {
//     WARDROBE,            { slot: [{ id, name, colors: ['#..', '#..'], ways: [['#..', '#..']],
//                                   options: { print: ['ball', 'cat'], fit: [value, min, max, label] } }] }     ways: colourways, optional
//     look,                the look to start from. It is copied, never changed behind your back
//     onChange(look, done) while dragging a colour done is false
//     onTurn(radians)      the person dragged the turntable, or pressed the arrows by it
//     onView(slot)         look closer: 'hair', 'shoes' ...
//     thumb(slot, item)    a picture for the wall (a URL), or nothing: then ui/drop.js draws it
//     onDone(look), onBack()
//     saves: [look|null x4], onSave(i, look)
//   })
//   W.look  W.set(look)  W.undo()  W.redo()
import { el, from } from './el.js';
import { colour, choice, slider, ICON } from './controls.js';
import { draw as cut, SAMPLE, sampleLook } from './drop.js';
export { SAMPLE, sampleLook };
const clone = (v) => JSON.parse(JSON.stringify(v));
const NAME = {
  skin: 'Skin',
  hair: 'Hair',
  face: 'Face',
  hat: 'Hat',
  top: 'Top',
  bottom: 'Bottom',
  shoes: 'Shoes',
  extra: 'Extras',
  body: 'Build',
};
const SKINS = ['#f9d2b4', '#f3b48e', '#e0956b', '#c67a50', '#a05a3a', '#7b4230', '#5a2f28', '#f7c7c0'];
export function wardrobe(o = {}) {
  const W = o.WARDROBE || SAMPLE,
    root = el('div.dress'),
    slots = Object.keys(W),
    cats = [...slots.filter((k) => k !== 'extra'), ...(slots.includes('extra') ? ['extra'] : []), 'skin', 'body'];
  let look = clone(o.look || sampleLook()),
    cat = cats[0],
    chan = 0,
    past = [],
    next = [],
    slot = -1;
  const saves = [...(o.saves || []), null, null, null, null].slice(0, 4);
  const itemOf = (k = cat) => (k === 'extra' ? null : W[k]?.find((q) => q.id === (look[k]?.id ?? look[k]?.style))),
    // hair keeps its colours as { color, tip }, everything else as a list
    cols = () =>
      cat === 'skin'
        ? [look.skin]
        : cat === 'hair'
          ? [look.hair.color, look.hair.tip].filter(Boolean)
          : cat === 'extra'
            ? extra()?.colors || []
            : look[cat]?.colors || [],
    extra = () => look.extra?.find((q) => q.id === lastX) || look.extra?.[look.extra.length - 1],
    putCol = (i, c) => {
      if (cat === 'skin') look.skin = c;
      else if (cat === 'hair') look.hair[i ? 'tip' : 'color'] = c;
      else if (cat === 'extra') extra().colors[i] = c;
      else look[cat].colors[i] = c;
    };
  let lastX = null,
    held = null;
  /** every change goes through here, so undo always works */
  const change = (f, done = true) => {
    held ||= clone(look);
    f();
    if (done) {
      past.push(held);
      if (past.length > 60) past.shift();
      next = [];
      held = null;
    }
    o.onChange?.(look, done);
    if (done) draw();
  };
  const wear = (k, it) =>
    change(() => {
      if (k === 'extra') {
        look.extra ||= [];
        const i = look.extra.findIndex((q) => q.id === it.id);
        if (i >= 0) look.extra.splice(i, 1);
        else look.extra.push({ id: it.id, colors: [...(it.colors || [])] });
        lastX = it.id;
      } else if (k === 'hair')
        look.hair = {
          ...look.hair,
          style: it.id,
          ...(it.colors?.[0] && !look.hair?.color ? { color: it.colors[0] } : {}),
        };
      else look[k] = { ...firsts(it), id: it.id, colors: [...(it.colors || [])] };
      chan = 0;
    });
  const firsts = (it) => Object.fromEntries(Object.entries(it.options || {}).map(([k, v]) => [k, v[0]]));
  const surprise = () =>
    change(() => {
      const pick = (a) => a[Math.floor(Math.random() * a.length)];
      for (const k of slots)
        if (k === 'extra')
          look.extra = W.extra
            .filter(() => Math.random() < 0.35)
            .map((i) => ({ id: i.id, colors: [...(i.colors || [])] }));
        else if (k === 'hair') look.hair = { ...look.hair, style: pick(W.hair).id };
        else if (k !== 'face') {
          const i = pick(W[k]);
          look[k] = { ...firsts(i), id: i.id, colors: [...(i.colors || [])] };
          for (const [n, v] of Object.entries(i.options || {}))
            if (Array.isArray(v) && typeof v[0] === 'string') look[k][n] = pick(v);
        }
    });
  const step = (a, b) => {
    if (!a.length) return;
    b.push(clone(look));
    look = a.pop();
    o.onChange?.(look, true);
    draw();
  };
  root.undo = () => step(past, next);
  root.redo = () => step(next, past);
  root.set = (l) => ((look = clone(l)), (past = []), (next = []), draw());
  Object.defineProperty(root, 'look', { get: () => clone(look) });

  const L = el('div.l'),
    M = el('div.m', { 'aria-hidden': 'true' }),
    R = el('div.r');
  root.append(
    L,
    el(
      'div.mid',
      {},
      M,
      el(
        'div.spin',
        {},
        el('button', { type: 'button', 'aria-label': 'Turn left', html: ICON.undo, onclick: () => o.onTurn?.(-0.5) }),
        el('button', { type: 'button', 'aria-label': 'Turn right', html: ICON.redo, onclick: () => o.onTurn?.(0.5) }),
      ),
    ),
    R,
  );
  let x = null;
  M.onpointerdown = (e) => ((x = e.clientX), M.setPointerCapture(e.pointerId));
  M.onpointermove = (e) => {
    if (x === null) return;
    o.onTurn?.((e.clientX - x) * 0.011);
    x = e.clientX;
  };
  M.onpointerup = M.onpointercancel = () => (x = null);

  const pick = (k) => {
    cat = k;
    chan = 0;
    o.onView?.(k);
    draw();
  };
  // every piece in the shop has its number, on a hang-tag
  const all = slots.flatMap((k) => W[k].filter((q) => q.id !== 'none').map((q) => k + q.id));
  const tile = (it, on, k) => {
    const src = o.thumb?.(k, it),
      n = all.indexOf(k + it.id) + 1;
    return el(
      'button',
      {
        type: 'button',
        'aria-pressed': String(on),
        'aria-label': it.name + (on ? ', on' : ''),
        onclick: () => wear(k, it),
      },
      el('em', {}, on ? 'On' : n ? 'No. ' + String(n).padStart(2, '0') : ''),
      src ? el('img', { src, alt: '' }) : from(cut(k, it, look)),
      el('span', {}, it.name),
    );
  };
  const pegs = () => {
    if (cat === 'skin')
      return el(
        'div.g',
        {},
        SKINS.map((c, i) =>
          el(
            'button',
            {
              type: 'button',
              'aria-pressed': String(look.skin === c),
              'aria-label': `Skin ${i + 1}`,
              onclick: () => change(() => (look.skin = c)),
            },
            from(cut('skin', null, {}, [c])),
          ),
        ),
      );
    if (cat === 'body')
      return el(
        'div',
        {},
        [
          ['height', 'Height', 0.85, 1.15],
          ['build', 'Build', 0, 1],
        ].map(([k, t, a, b]) =>
          el(
            'div.opt',
            {},
            t,
            slider({
              value: look[k] ?? (k === 'height' ? 1 : 0.5),
              min: a,
              max: b,
              label: t,
              onchange: (v, d) =>
                d ? change(() => (look[k] = v)) : ((held ||= clone(look)), (look[k] = v), o.onChange?.(look, false)),
            }),
          ),
        ),
      );
    const cur = itemOf();
    return el(
      'div.g',
      {},
      W[cat].map((it) => tile(it, cat === 'extra' ? !!look.extra?.some((q) => q.id === it.id) : cur === it, cat)),
    );
  };
  /** the piece a saved outfit has on */
  const itemIn = (q, k) => W[k]?.find((v) => v.id === q[k]?.id);
  const ways = () =>
    (cat === 'extra' ? W.extra?.find((q) => q.id === extra()?.id) : cat === 'hair' ? null : itemOf())?.ways;
  const TITLE = { under: 'Underneath', width: 'Width', fit: 'Fit', print: 'Print' };
  const opts = () => {
    const it = cat === 'extra' ? W.extra?.find((q) => q.id === extra()?.id) : itemOf(),
      tgt = cat === 'extra' ? extra() : look[cat];
    return Object.entries(it?.options || {}).map(([k, v]) =>
      el(
        'div.opt',
        {},
        TITLE[k] || k[0].toUpperCase() + k.slice(1),
        typeof v[1] === 'number'
          ? slider({
              value: tgt[k] ?? v[0],
              min: v[1],
              max: v[2],
              label: v[3] || k,
              onchange: (q, d) =>
                d ? change(() => (tgt[k] = q)) : ((held ||= clone(look)), (tgt[k] = q), o.onChange?.(look, false)),
            })
          : choice({
              value: tgt[k] ?? v[0],
              options: v.map((q) => [q, String(q)[0].toUpperCase() + String(q).slice(1)]),
              label: k,
              onchange: (q) => change(() => (tgt[k] = q)),
            }),
      ),
    );
  };
  function draw() {
    const act = document.activeElement,
      had = root.contains(act),
      where = had && [...root.querySelectorAll('button, input, select')].indexOf(act),
      y = L.querySelector('.pegs')?.scrollTop || 0,
      C = cols();
    chan = Math.min(chan, Math.max(0, C.length - 1));
    L.replaceChildren(
      el('h2', {}, 'Drop'),
      el(
        'div.two',
        {},
        el(
          'div.rail',
          { role: 'tablist', 'aria-label': 'Slot' },
          cats.map((k) =>
            el(
              'button',
              { type: 'button', role: 'tab', 'aria-selected': String(k === cat), onclick: () => pick(k) },
              from(
                cut(
                  k,
                  null,
                  {},
                  k === 'skin'
                    ? [look.skin]
                    : k === cat
                      ? ['#fff1d6', '#1e1b45', '#ffd56b']
                      : ['#f2552c', '#1e1b45', '#fff1d6'],
                ),
              ),
              NAME[k] || k,
            ),
          ),
        ),
        el('div.pegs', {}, pegs()),
      ),
    );
    L.querySelector('.pegs').scrollTop = y;
    const names =
      cat === 'hair' ? ['Hair colour', 'Tips'] : cat === 'skin' ? ['Skin'] : C.map((_, i) => `Colour ${i + 1}`);
    const ys = R.firstChild?.scrollTop || 0;
    R.replaceChildren(
      el(
        'div.set',
        {},
        [
          ways()?.length > 1 && el('h3', {}, 'Colourways'),
          ways()?.length > 1 &&
            el(
              'div.ways',
              { role: 'radiogroup', 'aria-label': 'Colourways' },
              ways().map((w, i) =>
                el('button', {
                  type: 'button',
                  role: 'radio',
                  'aria-checked': String(w.join() === C.join()),
                  'aria-label': `Colourway ${i + 1}`,
                  style: { '--a': w[0], '--b': w[1] || w[0], '--d': w[2] || w[1] || w[0] },
                  onclick: () => change(() => ((cat === 'extra' ? extra() : look[cat]).colors = [...w])),
                }),
              ),
            ),
          ...opts(),
          C.length > 0 && el('h3', {}, ways()?.length > 1 ? 'Colours' : 'Colours'),
          C.length > 1 &&
            el(
              'div.chan',
              { role: 'radiogroup', 'aria-label': 'Which colour' },
              C.map((c, i) =>
                el('button', {
                  type: 'button',
                  role: 'radio',
                  'aria-checked': String(i === chan),
                  'aria-label': names[i],
                  style: { '--c': c },
                  onclick: () => ((chan = i), draw()),
                }),
              ),
            ),
          C.length > 0 &&
            colour({
              value: C[chan],
              label: names[chan],
              swatches: cat === 'skin' ? SKINS : undefined,
              open: true,
              onchange: (c, d) =>
                d
                  ? change(() => putCol(chan, c))
                  : ((held ||= clone(look)), putCol(chan, c), o.onChange?.(look, false)),
            }),
          el('h3', {}, 'Outfits'),
          el(
            'div.saves',
            {},
            saves.map((q, i) =>
              el(
                'button' + (q ? '.has' : ''),
                {
                  type: 'button',
                  'aria-pressed': String(slot === i),
                  'aria-label': `Outfit ${i + 1}${q ? '' : ', empty'}`,
                  onclick: () => {
                    slot = i;
                    if (q) change(() => (look = clone(q)));
                    else draw();
                  },
                },
                q ? from(`<i>${['top', 'bottom'].map((k) => cut(k, itemIn(q, k), q)).join('')}</i>`) : '',
                el('span', {}, String(i + 1)),
              ),
            ),
          ),
          el(
            'div.row',
            { style: { margin: 0 } },
            el(
              'button',
              {
                type: 'button',
                disabled: slot < 0,
                onclick: () => {
                  saves[slot] = clone(look);
                  o.onSave?.(slot, clone(look));
                  draw();
                },
              },
              slot < 0 ? 'Pick a slot' : `Keep as ${slot + 1}`,
            ),
          ),
        ].filter(Boolean),
      ),
      el(
        'div.done',
        {},
        el(
          'div.row',
          {},
          el('button', { type: 'button', onclick: surprise }, 'Shuffle'),
          el('button.ib', {
            type: 'button',
            disabled: !past.length,
            'aria-label': 'Undo',
            html: ICON.undo,
            onclick: root.undo,
          }),
          el('button.ib', {
            type: 'button',
            disabled: !next.length,
            'aria-label': 'Redo',
            html: ICON.redo,
            onclick: root.redo,
          }),
        ),
        el('button.hot.big', { type: 'button', data: { back: '' }, onclick: () => o.onDone?.(clone(look)) }, 'Wear'),
      ),
    );
    R.firstChild.scrollTop = ys;
    if (had) {
      const q = [...root.querySelectorAll('button, input, select')][where];
      (q && !q.disabled ? q : root.querySelector('[aria-selected=true]'))?.focus({ preventScroll: true });
    }
  }
  root.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ' && document.activeElement?.type !== 'text') {
      e.preventDefault();
      e.stopPropagation();
      if (e.shiftKey) root.redo();
      else root.undo();
    }
  });
  draw();
  return root;
}
export function openWardrobe(ui, o) {
  const W = wardrobe(o),
    e = ui.sheet('<div></div>');
  e.className = '';
  e.firstElementChild.replaceWith(W);
  W.querySelector('[aria-selected=true]')?.focus({ preventScroll: true });
  return W;
}
