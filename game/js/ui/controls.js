// Parts you set a value with: slider, number, switch, choice, colour, text, lists, groups. Built for the in-game editor (calm and
// dense, class "tool" from editor.css) and used by the character screen too. Every part is a function that returns an element with:
//   .value              read it
//   .set(v)             change it from outside. Never calls onchange
// and takes onchange(v, done): `done` is false while a slider is still being dragged, true when it is let go.
import { el } from './el.js';
import { stops } from './nav.js';
let ids = 0;
const uid = () => 'u' + ++ids,
  clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** steps that suit a range: 0..1 moves in hundredths, 0..5000 in tens */
const stepOf = (a, b) => 10 ** Math.floor(Math.log10((b - a) / 100 || 0.01));
const show = (v, st) => {
  const d = Math.max(0, -Math.floor(Math.log10(st) + 1e-9));
  return String(+v.toFixed(Math.min(6, d + 1)));
};
/** one line of a panel: a label, a part, and a dot that puts it back */
export function field(label, part, o = {}) {
  const id = uid(),
    inp = part.input || part;
  inp.id ||= id;
  const dot =
      o.def !== undefined &&
      el('button.back', { title: `Back to ${o.def}`, 'aria-label': `Put ${label} back`, type: 'button' }),
    row = el(
      'div.fld',
      { data: { label: label.toLowerCase() } },
      el('label', { htmlFor: inp.id }, label, o.unit && el('small', {}, o.unit)),
      part,
      dot,
    );
  const mark = () => dot && dot.classList.toggle('moved', JSON.stringify(part.value) !== JSON.stringify(o.def));
  if (dot)
    dot.onclick = () => {
      part.set(o.def);
      mark();
      o.onchange?.(o.def, true);
    };
  row.ctl = part; // not "part": elements already have one of those
  row.mark = mark;
  mark();
  return row;
}
/** drag the slab, type the number, or use the arrows. Values past the ends can be typed when o.loose */
export function slider({ value = 0, min = 0, max = 1, step, label = '', onchange, loose } = {}) {
  const st = step || stepOf(min, max),
    r = el('input', { type: 'range', min, max, step: st, 'aria-label': label || undefined }),
    n = el('input.num', {
      type: 'text',
      inputMode: 'decimal',
      'aria-label': label ? label + ', number' : 'Number',
      autocomplete: 'off',
    }),
    w = el('div.sld', {}, el('div.trk', {}, r), n);
  let v = value;
  const paint = (typing) => {
    r.value = v;
    if (!typing) n.value = show(v, st);
    w.style.setProperty('--p', clamp((v - min) / (max - min), 0, 1));
  };
  const go = (x, done, typing) => {
    v = x;
    paint(typing);
    onchange?.(v, done);
  };
  r.oninput = () => go(+r.value, false);
  r.onchange = () => go(+r.value, true);
  number(
    n,
    () => v,
    (x, done) => go(loose ? x : clamp(x, min, max), done, !done),
    st,
  );
  paint();
  w.input = r;
  Object.defineProperty(w, 'value', { get: () => v });
  w.set = (x) => ((v = +x), paint());
  return w;
}
/** typing, arrow keys (Shift: ten times), and dragging sideways, on a text box */
function number(n, get, put, st) {
  let from = null;
  const end = () => {
    const x = parseFloat(n.value.replace(',', '.'));
    if (Number.isFinite(x) && show(x, st) !== show(get(), st))
      put(x, true); // leaving the box is not a change
    else n.value = show(get(), st);
  };
  n.onfocus = () => n.select();
  n.onblur = end;
  n.onkeydown = (e) => {
    e.stopPropagation(); // the game must not hear someone typing
    if (e.key === 'Enter') return n.blur();
    if (e.key === 'Escape') return void ((n.value = show(get(), st)), n.blur());
    const d = { ArrowUp: 1, ArrowDown: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    put(+(get() + d * st * (e.shiftKey ? 10 : 1)).toFixed(8), true);
  };
  n.onpointerdown = (e) => {
    if (document.activeElement === n) return;
    from = { x: e.clientX, v: get(), moved: false };
    n.setPointerCapture(e.pointerId);
    e.preventDefault();
  };
  n.onpointermove = (e) => {
    if (!from) return;
    const d = Math.round((e.clientX - from.x) / 3);
    if (!from.moved && Math.abs(d) < 1) return;
    from.moved = true;
    put(+(from.v + d * st * (e.shiftKey ? 10 : 1)).toFixed(8), false);
  };
  n.onpointerup = () => {
    if (from && !from.moved) n.focus();
    else if (from) put(get(), true);
    from = null;
  };
}
export function numberField({ value = 0, min = -1e9, max = 1e9, step = 0.1, label = 'Number', onchange } = {}) {
  let v = value;
  const n = el('input.num.wide', {
      type: 'text',
      inputMode: 'decimal',
      'aria-label': label,
      autocomplete: 'off',
      value: show(value, step),
    }),
    w = el('div.numf', {}, n);
  number(
    n,
    () => v,
    (x, done) => {
      v = clamp(x, min, max);
      if (done) n.value = show(v, step);
      else n.value = show(v, step);
      onchange?.(v, done);
    },
    step,
  );
  w.input = n;
  Object.defineProperty(w, 'value', { get: () => v });
  w.set = (x) => (n.value = show((v = +x), step));
  return w;
}
/** three numbers side by side: a position or a size */
export function vector({ value = [0, 0, 0], step = 0.1, names = ['x', 'y', 'z'], onchange } = {}) {
  const v = [...value],
    parts = names.map((k, i) =>
      numberField({ value: v[i], step, label: k, onchange: (x, d) => ((v[i] = x), onchange?.([...v], d)) }),
    ),
    w = el(
      'div.vec',
      {},
      parts.map((p, i) => el('span', { data: { axis: names[i] } }, p)),
    );
  w.input = parts[0].input;
  Object.defineProperty(w, 'value', { get: () => [...v] });
  w.set = (x) => parts.forEach((p, i) => p.set((v[i] = x[i])));
  return w;
}
/** the capsule: shut is on */
export function toggle({ value = false, label = '', onchange } = {}) {
  let v = !!value;
  const b = el(
    'button.tgl',
    { type: 'button', role: 'switch', 'aria-checked': String(v), 'aria-label': label || undefined },
    v ? 'On' : 'Off',
  );
  const paint = () => {
    b.setAttribute('aria-checked', v);
    b.textContent = v ? 'On' : 'Off';
  };
  b.onclick = () => {
    v = !v;
    paint();
    onchange?.(v, true);
  };
  Object.defineProperty(b, 'value', { get: () => v });
  b.set = (x) => ((v = !!x), paint());
  return b;
}
/** up to four short choices sit side by side; more become a list */
export function choice({ value, options = [], label = '', onchange, list } = {}) {
  const O = options.map((o) => (Array.isArray(o) ? o : [o, String(o)]));
  let v = value;
  if (list || O.length > 4 || O.reduce((n, o) => n + o[1].length, 0) > 26) {
    const s = el(
      'select',
      { 'aria-label': label || undefined },
      O.map(([k, t]) => el('option', { value: k }, t)),
    );
    s.value = v;
    s.onchange = () => {
      v = O[s.selectedIndex][0];
      onchange?.(v, true);
    };
    const w = el('div.sel', {}, s);
    w.input = s;
    Object.defineProperty(w, 'value', { get: () => v });
    w.set = (x) => (s.value = v = x);
    return w;
  }
  const w = el('div.seg', { role: 'radiogroup', 'aria-label': label || undefined }),
    paint = () => [...w.children].forEach((b, i) => b.setAttribute('aria-checked', O[i][0] === v));
  w.append(
    ...O.map(([k, t]) =>
      el('button', { type: 'button', role: 'radio', onclick: () => ((v = k), paint(), onchange?.(v, true)) }, t),
    ),
  );
  paint();
  w.input = w.firstChild;
  Object.defineProperty(w, 'value', { get: () => v });
  w.set = (x) => ((v = x), paint());
  return w;
}
// ---- colour ----
const hex2 = (h) => {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  },
  toHex = (r, g, b) =>
    '#' +
    [r, g, b]
      .map((v) =>
        Math.round(clamp(v, 0, 255))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('');
export function toHsv(hex) {
  const [r, g, b] = hex2(hex).map((v) => v / 255),
    M = Math.max(r, g, b),
    d = M - Math.min(r, g, b);
  let h = 0;
  if (d) h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, M ? d / M : 0, M];
}
export function fromHsv(h, s, v) {
  const f = (n) => {
    const k = (n + h / 60) % 6;
    return (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255;
  };
  return toHex(f(5), f(3), f(1));
}
/** the paint box: the bible's colours, then lights and darks that belong with them */
export const PAINTBOX = [
  '#f2552c', '#ff7a59', '#e8447a', '#ff9fb8', '#ffd56b', '#f7a63f', '#fff1d6', '#f6dcb4',
  '#8fe3cf', '#3f9f8f', '#8fd0ee', '#3f7fc4', '#3f4bd1', '#b9a5e8', '#7a52c0', '#4a2747',
  '#6b6428', '#a8a04a', '#1f3330', '#4f7a4a', '#1e1b45', '#7d7894', '#c9a07a', '#8a4a34',
]; // prettier-ignore
/** a swatch that opens into a paint box with three strips: colour, strength, light */
export function colour({ value = '#f2552c', label = 'Colour', swatches = PAINTBOX, open = false, onchange } = {}) {
  let v = value.toLowerCase(),
    [h, s, l] = toHsv(v);
  const chip = el(
      'button.chip',
      { type: 'button', 'aria-label': label, 'aria-expanded': String(!!open) },
      el('i'),
      el('span'),
    ),
    box = el('div.box', { hidden: !open }),
    strip = (name, max) =>
      el('input.strip', { type: 'range', min: 0, max, step: 1, 'aria-label': `${label}: ${name}` }),
    H = strip('colour', 359),
    S = strip('strength', 100),
    L = strip('light', 100),
    pots = swatches.map((c) => el('button.pot', { type: 'button', style: { '--c': c }, 'aria-label': c, title: c })),
    hexi = el('input.num.wide', {
      type: 'text',
      maxLength: 7,
      'aria-label': `${label}: code`,
      autocomplete: 'off',
      spellcheck: false,
    }),
    w = el('div.col', {}, chip, box);
  box.append(el('div.pots', {}, pots), H, S, L, el('div.hx', {}, hexi));
  const paint = () => {
    w.style.setProperty('--c', v);
    w.style.setProperty('--h', fromHsv(h, 1, 1));
    w.style.setProperty('--full', fromHsv(h, s, 1));
    w.style.setProperty('--grey', fromHsv(h, 0, l));
    w.style.setProperty('--sat', fromHsv(h, 1, l));
    chip.lastChild.textContent = v;
    H.value = h;
    S.value = s * 100;
    L.value = l * 100;
    if (document.activeElement !== hexi) hexi.value = v;
    pots.forEach((p, i) => p.setAttribute('aria-pressed', swatches[i].toLowerCase() === v));
  };
  const put = (x, done, keep) => {
    v = x.toLowerCase();
    if (!keep) [h, s, l] = toHsv(v);
    paint();
    onchange?.(v, done);
  };
  for (const q of [H, S, L]) {
    const f = (done) => () => (
      (h = +H.value), (s = S.value / 100), (l = L.value / 100), put(fromHsv(h, s, l), done, true)
    );
    q.oninput = f(false);
    q.onchange = f(true);
  }
  pots.forEach((p, i) => (p.onclick = () => put(swatches[i], true)));
  hexi.onkeydown = (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') hexi.blur();
  };
  hexi.onblur = () => {
    const q = hexi.value.trim().replace(/^#?/, '#');
    if (/^#[0-9a-f]{6}$/i.test(q) && q.toLowerCase() !== v) put(q, true);
    else hexi.value = v;
  };
  chip.onclick = () => {
    box.hidden = !box.hidden;
    chip.setAttribute('aria-expanded', !box.hidden);
  };
  if (open) chip.hidden = true;
  paint();
  w.input = open ? pots[0] : chip;
  Object.defineProperty(w, 'value', { get: () => v });
  w.set = (x) => {
    v = x.toLowerCase();
    [h, s, l] = toHsv(v);
    paint();
  };
  return w;
}
// ---- holding things together ----
/** a group that folds. Its two halves close when it does */
export function group(title, kids = [], { open = true, note = '', badge = '' } = {}) {
  const body = el('div.in', {}, note && el('p.note', {}, note), kids),
    head = el(
      'button.head',
      { type: 'button', 'aria-expanded': String(open) },
      el('span', {}, title),
      badge && el('em', {}, badge),
    ),
    g = el('section.grp', { data: { label: title.toLowerCase() } }, head, body);
  body.hidden = !open;
  g.fold = (o) => {
    body.hidden = !o;
    head.setAttribute('aria-expanded', o);
  };
  head.onclick = () => g.fold(body.hidden);
  g.body = body;
  return g;
}
/** search over .grp and .fld inside `root`: hides what does not match, opens what does */
export function search(root, { label = 'Search' } = {}) {
  const i = el('input', { type: 'search', placeholder: label, 'aria-label': label, autocomplete: 'off' }),
    none = el('p.none', { hidden: true }, 'No match');
  i.onkeydown = (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') {
      i.value = '';
      i.oninput();
      i.blur();
    }
  };
  let was = null;
  i.oninput = () => {
    const q = i.value.trim().toLowerCase(),
      G = [...root.querySelectorAll('.grp')];
    if (q && !was) was = G.map((g) => !g.body.hidden);
    let n = 0;
    G.forEach((g, k) => {
      const all = q && g.dataset.label.includes(q);
      let hit = 0;
      for (const f of g.querySelectorAll('.fld')) if (!(f.hidden = !!q && !all && !f.dataset.label.includes(q))) hit++;
      g.hidden = !!q && !hit && !all;
      if (!g.hidden) n++;
      g.fold(q ? true : (was?.[k] ?? !g.body.hidden));
    });
    if (!q) was = null;
    none.hidden = !!n;
  };
  return el('div.find', {}, i, none);
}
/** tools in a row. items: { id, label, icon, key, group } or '|'. o.pick: one stays chosen (radio), otherwise they are plain buttons */
export function toolbar(items, { pick, value, onpick, label = 'Tools' } = {}) {
  let v = value;
  const T = el('div.bartools', { role: pick ? 'radiogroup' : 'toolbar', 'aria-label': label }),
    B = {};
  for (const t of items) {
    if (t === '|') {
      T.append(el('span.gap'));
      continue;
    }
    const b = (B[t.id] = el('button', {
      type: 'button',
      title: t.label + (t.key ? ` (${t.key})` : ''),
      'aria-label': t.label,
      disabled: !!t.disabled,
      html: `${t.icon || ''}${t.icon && !t.words ? '' : `<span>${t.label}</span>`}${t.key ? `<kbd>${t.key}</kbd>` : ''}`,
    }));
    if (pick) b.setAttribute('role', 'radio');
    b.onclick = () => {
      if (pick) T.set(t.id);
      onpick?.(t.id);
    };
    T.append(b);
  }
  T.set = (id) => {
    v = id;
    for (const [k, b] of Object.entries(B)) if (pick) b.setAttribute('aria-checked', k === id);
  };
  T.enable = (id, on) => (B[id].disabled = !on);
  Object.defineProperty(T, 'value', { get: () => v });
  T.set(v);
  return T;
}
/** a list with branches. nodes: [{ id, label, icon, kids, hidden }]. Up and Down move, Left and Right fold, Enter picks, Delete removes */
export function tree(nodes, { value, onpick, onsee, onremove, label = 'Things' } = {}) {
  const T = el('div.tree', { role: 'tree', 'aria-label': label });
  let v = value,
    N = nodes;
  const shut = new Set();
  const make = (n, d) => {
    const kids = n.kids?.length;
    const row = el(
      'div.node',
      {
        role: 'treeitem',
        tabIndex: n.id === v ? 0 : -1,
        'aria-selected': String(n.id === v),
        'aria-expanded': kids ? String(!shut.has(n.id)) : undefined,
        'aria-level': d + 1,
        style: { '--d': d },
        data: { id: n.id },
      },
      el('i.fold', { onclick: (e) => (e.stopPropagation(), turn(n.id)) }),
      n.icon && el('span.ic', { html: n.icon }),
      el('span.nm', {}, n.label),
      kids ? el('em', {}, String(n.kids.length)) : '',
      onsee &&
        el('button.eye', {
          type: 'button',
          tabIndex: -1,
          'aria-label': `${n.hidden ? 'Show' : 'Hide'} ${n.label}`,
          'aria-pressed': String(!n.hidden),
          onclick: (e) => (e.stopPropagation(), (n.hidden = !n.hidden), onsee(n.id, !n.hidden), draw()),
        }),
    );
    row.classList.toggle('off', !!n.hidden);
    row.onclick = () => T.pick(n.id);
    return [row, kids && !shut.has(n.id) ? n.kids.map((k) => make(k, d + 1)) : []];
  };
  const turn = (id) => (shut.has(id) ? shut.delete(id) : shut.add(id), draw());
  const draw = () => {
    const f = T.contains(document.activeElement),
      y = T.scrollTop;
    T.replaceChildren(...N.map((n) => make(n, 0)).flat(20));
    if (!T.querySelector('[tabindex="0"]')) T.firstChild?.setAttribute('tabindex', 0);
    T.scrollTop = y;
    if (f) T.querySelector('[tabindex="0"]')?.focus({ preventScroll: true });
  };
  T.pick = (id, quiet) => {
    v = id;
    draw();
    T.querySelector(`[data-id="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'nearest' });
    if (!quiet) onpick?.(id);
  };
  T.set = (n, id = v) => ((N = n), (v = id), draw());
  T.onkeydown = (e) => {
    const L = [...T.children],
      i = L.indexOf(document.activeElement),
      id = L[i]?.dataset.id;
    if (i < 0) return;
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step) {
      const n = L[clamp(i + step, 0, L.length - 1)];
      T.pick(n.dataset.id);
      T.querySelector('[tabindex="0"]').focus({ preventScroll: true });
    } else if (e.key === 'ArrowRight' && shut.has(id)) turn(id);
    else if (e.key === 'ArrowLeft' && L[i].getAttribute('aria-expanded') === 'true') turn(id);
    else if (e.key === 'Enter' || e.key === ' ') T.pick(id);
    else if ((e.key === 'Delete' || e.key === 'Backspace') && onremove) onremove(id);
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  Object.defineProperty(T, 'value', { get: () => v });
  draw();
  return T;
}
/** a panel: a title, room for tools, and a body that scrolls. side: 'left', 'right' or nothing (it goes where you put it) */
export function panel(title, kids = [], { side = '', tools, onclose, foot } = {}) {
  const body = el('div.scroll', {}, kids),
    p = el(
      'aside.tool.pnl' + (side ? '.' + side : ''),
      { 'aria-label': title },
      el(
        'header',
        {},
        el('h2', {}, title),
        tools,
        onclose && el('button.x', { type: 'button', 'aria-label': `Close ${title}`, onclick: onclose }),
      ),
      body,
      foot && el('footer', {}, foot),
    );
  p.body = body;
  p.stops = () => stops(p);
  return p;
}
/**
 * The whole tuning panel, made from tuning.js. Pass the module's own things so nothing here has to know them:
 *   import * as Tune from '../tuning.js';   document.body.append(tuning(Tune, { side: 'right' }))
 * It follows changes made elsewhere (onTune), marks what is not at its default, and says which groups an online game shares.
 */
export function tuning({ T, GROUPS, set, reset, onTune, keep }, o = {}) {
  const rows = {},
    make = (gid, k, f) => {
      const path = `${gid}.${k}`,
        value = T[gid][k],
        onchange = (v, done) => {
          set(path, v);
          rows[path].mark();
          if (done) keep?.();
        },
        a = { value, label: f.label, onchange },
        part =
          f.type === 'number'
            ? slider({ ...a, min: f.min, max: f.max, loose: true })
            : f.type === 'color'
              ? colour(a)
              : f.type === 'bool'
                ? toggle(a)
                : choice({ ...a, options: f.options });
      return (rows[path] = field(f.label, part, { unit: f.unit, def: f.def, onchange }));
    };
  const list = el('div'),
    draw = () =>
      list.replaceChildren(
        ...Object.values(GROUPS).map((g, i) =>
          group(
            g.title,
            [
              Object.entries(g.fields).map(([k, f]) => make(g.id, k, f)),
              el(
                'button.txt',
                { type: 'button', onclick: () => (reset(g.id), keep?.()) },
                `Put all of ${g.title} back`,
              ),
            ],
            { open: i < (o.open ?? 1), note: g.note, badge: g.sim ? 'Shared online' : '' },
          ),
        ),
      );
  draw();
  const off = onTune?.((path, v) => {
      const r = rows[path];
      if (r && JSON.stringify(r.ctl.value) !== JSON.stringify(v)) r.ctl.set(v);
      r?.mark();
    }),
    p = panel(o.title || 'Tuning', [list], { side: o.side, onclose: o.onclose, tools: null });
  p.querySelector('header').after(search(list, { label: 'Find a number' }));
  p.redraw = draw; // after new groups were defined
  p.dispose = () => (off?.(), p.remove());
  return p;
}
/** small pictures for toolbars and trees, in the same flat cut-out hand. currentColor plus one accent */
const ic = (d) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const ICON = {
  pick: ic('<path d="M5 2 20 13 13 14.5 17 21 13.5 22.5 10 16 5 21Z" fill="currentColor"/>'),
  move: ic(
    '<path d="M12 1 16 6H13.5V10.5H18V8L23 12 18 16V13.5H13.5V18H16L12 23 8 18H10.5V13.5H6V16L1 12 6 8V10.5H10.5V6H8Z" fill="currentColor"/>',
  ),
  turn: ic('<path d="M12 3A9 9 0 1 1 3.2 14L6.6 13A5.5 5.5 0 1 0 12 6.5V10L5.5 5 12 0Z" fill="currentColor"/>'),
  size: ic('<path d="M2 2H11L8 5 19 16 22 13V22H13L16 19 5 8 2 11Z" fill="currentColor"/>'),
  add: ic('<path d="M9.5 2H14.5V9.5H22V14.5H14.5V22H9.5V14.5H2V9.5H9.5Z" fill="currentColor"/>'),
  copy: ic(
    '<path d="M2 2H15V6H6V15H2Z" fill="currentColor" opacity=".6"/><path d="M8 8H22V22H8Z" fill="currentColor"/>',
  ),
  bin: ic('<path d="M3 5H9V2H15V5H21V8H3Z" fill="currentColor"/><path d="M5 10H19L17.5 22H6.5Z" fill="currentColor"/>'),
  undo: ic('<path d="M9 2V7H14A7 7 0 0 1 14 21H6V17H14A3 3 0 0 0 14 11H9V16L1 9Z" fill="currentColor"/>'),
  redo: ic('<path d="M15 2V7H10A7 7 0 0 0 10 21H18V17H10A3 3 0 0 1 10 11H15V16L23 9Z" fill="currentColor"/>'),
  play: ic('<path d="M4 2 21 12 4 22Z" fill="currentColor"/>'),
  save: ic(
    '<path d="M2 2H18L22 6V22H2Z" fill="currentColor"/><path d="M7 2H16V8H7ZM6 13H18V22H6Z" fill="var(--in,#1e1b45)"/>',
  ),
  dice: ic(
    '<path d="M3 5 19 2 22 18 6 22Z" fill="currentColor"/><circle cx="8.5" cy="8.5" r="2" fill="var(--in,#1e1b45)"/><circle cx="16" cy="15.5" r="2" fill="var(--in,#1e1b45)"/><circle cx="12.3" cy="12" r="2" fill="var(--in,#1e1b45)"/>',
  ),
  box: ic(
    '<path d="M2 7 13 2 22 6V17L11 22 2 18Z" fill="currentColor"/><path d="M11 11 22 6V17L11 22Z" fill="var(--in,#1e1b45)" opacity=".45"/>',
  ),
  light: ic(
    '<path d="M6 9A6 6 0 0 1 18 9C18 13 15 14 15 17H9C9 14 6 13 6 9Z" fill="currentColor"/><path d="M9 19H15V22H9Z" fill="currentColor"/>',
  ),
  tree: ic('<path d="M12 1 20 11H16L22 18H14V23H10V18H2L8 11H4Z" fill="currentColor"/>'),
};
