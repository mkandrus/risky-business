// Every number you might want to change while the game runs, in one place.
//
//   import { T } from './tuning.js';   ...   T.move.run          read it live, every time: never copy it at load
//   define('move', 'Movement', { run: [6.2, 2, 14, 'Run speed', 'm/s'] })
//
// Each entry is [value, min, max, label, unit?]. A colour is ['#ff5a1f', 'color', label]. A switch is [true, 'bool', label].
// A choice is ['a', ['a', 'b'], label]. The editor builds its panels from these definitions, so a number that is defined here is
// editable in the game, saveable, and sent to other players when you host. A number that is not, isn't. So define it.
//
// `sim: true` groups change what happens, not only how it looks. In an online game the host's values are used by everybody.
export const T = {},
  GROUPS = {};
const listeners = new Set();
export function define(id, title, fields, o = {}) {
  const g = (GROUPS[id] ||= { id, title, sim: !!o.sim, note: o.note || '', fields: {} }),
    v = (T[id] ||= {});
  for (const [k, d] of Object.entries(fields)) {
    let f;
    if (d[1] === 'color' || d[1] === 'bool') f = { type: d[1], label: d[2] || k, unit: '' };
    else if (Array.isArray(d[1])) f = { type: 'choice', options: d[1], label: d[2] || k, unit: '' };
    else f = { type: 'number', min: d[1], max: d[2], label: d[3] || k, unit: d[4] || '' };
    f.def = d[0];
    g.fields[k] = f;
    if (!(k in v)) v[k] = saved?.[id]?.[k] ?? d[0];
  }
  return v;
}
/** change one number, live. path: 'move.run' */
export function set(path, v, quiet) {
  const [g, k] = path.split('.'),
    f = GROUPS[g]?.fields[k];
  if (!f) throw new Error('no such tuning: ' + path);
  if (f.type === 'number') {
    v = +v;
    if (!Number.isFinite(v)) return T[g][k];
  }
  T[g][k] = v;
  if (!quiet) for (const l of listeners) l(path, v);
  return v;
}
export const reset = (path) => {
  const [g, k] = path.split('.');
  if (k) return set(path, GROUPS[g].fields[k].def);
  for (const q of Object.keys(GROUPS[g].fields)) set(g + '.' + q, GROUPS[g].fields[q].def);
};
export const onTune = (f) => (listeners.add(f), () => listeners.delete(f));
/** only what differs from the defaults. simOnly: only what other players must agree on */
export function changes(simOnly) {
  const o = {};
  for (const [g, G] of Object.entries(GROUPS))
    if (!simOnly || G.sim)
      for (const [k, f] of Object.entries(G.fields)) if (T[g][k] !== f.def) (o[g] ||= {})[k] = T[g][k];
  return o;
}
export function apply(o, simOnly) {
  for (const [g, q] of Object.entries(o || {}))
    if (GROUPS[g] && (!simOnly || GROUPS[g].sim))
      for (const [k, v] of Object.entries(q)) if (GROUPS[g].fields[k]) set(g + '.' + k, v);
}
let saved = null;
try {
  saved = JSON.parse(globalThis.localStorage?.getItem('risky-tuning') || 'null');
} catch {}
export const keep = () => globalThis.localStorage?.setItem('risky-tuning', JSON.stringify(changes()));
