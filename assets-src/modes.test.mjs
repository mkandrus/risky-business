// The table of rules: every way to play answers every rule, and the game only asks for rules that exist
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { RULES, rulesOf } from '../game/js/modes.js';
const names = Object.keys(RULES.adventure).sort(),
  js = new URL('../game/js/', import.meta.url);
for (const [mode, r] of Object.entries(RULES)) {
  assert.deepEqual(Object.keys(r).sort(), names, mode);
  for (const n of names) assert.equal(typeof r[n], 'boolean', `${mode}.${n}`);
}
assert.equal(rulesOf({}), RULES.adventure);
assert.equal(rulesOf({ net: {} }), RULES.freeplay);
assert.equal(rulesOf({ save: { free: true } }), RULES.freeplay);
const asked = new Set();
for (const f of fs.readdirSync(js, { recursive: true }).filter((f) => f.endsWith('.js') && !f.startsWith('net'))) {
  const s = fs.readFileSync(new URL(f, js), 'utf8');
  /* R: how a function that asks more than once calls it */
  const own = /\bR = this\.rules\b/.test(s) ? '|(?<![\\w.])R' : '';
  for (const [, n] of s.matchAll(new RegExp(`(?:\\b(?:this|g)\\.rules${own})\\.([a-z]+)\\b(?!\\()`, 'g')))
    if (names.includes(n)) asked.add(n);
    else assert(!s.includes(`rules.${n}`), `${f} asks for a rule that isn't there: ${n}`);
}
assert.deepEqual([...asked].sort(), names, 'every rule is asked somewhere');
console.log('MODES OK', names.join(', '));
