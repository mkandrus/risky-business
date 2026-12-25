// What the passengers and guards look like and how they sit, made up from who they are (cities.js), always the same for the same person.
const hash = (s) => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
const HER = /Señora|Tía|Yasna|Profesora|Amanda|Ying|Bow|Nok|bride|Granny|Fon|Pranee|Nonna|Ginevra|Contessa|Chiara|Volpi|Lek/,
  OLD = /Hernán|Eugenio|Gladys|Fuentes|Granny|Nonna|Umberto|Contessa|Aldo|Pippo|Baldelli|Tarquini|Ying/;
const SKIN = { valparaiso: ['#c98f66', '#d9a585', '#b98058', '#e0b08c'], bangkok: ['#c68a62', '#a8704a', '#d9a585', '#b57a52'], perugia: ['#e0b08c', '#d9a585', '#e8c0a0', '#c98f66'] },
  TOP = ['#e4572e', '#f2b134', '#2a9d8f', '#355c7d', '#c06c84', '#6c8f5a', '#8f5aa8', '#e07a5f', '#4a6fa5', '#d9b25c'],
  LEG = ['#3d4a63', '#5a4a3c', '#2b2e33', '#6a5a72', '#4a5a4a'],
  HAIR = ['#2a1d18', '#1d1814', '#4a2f1f', '#6a3a24'],
  HATS = { beret: ['beanie', '#8c2f39'], captain: ['captain', '#f4efe2'], sunhat: ['straw', '#e2c98f'], strawhat: ['straw', '#e2c98f'], fedora: ['flat', '#4a4038'], bobble: ['beanie', '#e4572e'] };
/** p: somebody from makeRide. Gives the look part of an entry in LOCALS */
export function lookOf(p, city) {
  const h = hash(p.name), of = (l, k) => l[(h >>> k) % l.length], her = HER.test(p.name), old = OLD.test(p.name), child = p.tags.includes('child');
  if (/mascot/.test(p.name)) return { head: 'you', skin: '#ff8f6a', wide: 1.3, belly: 1, hat: { kind: 'beanie', col: '#ff6a4a' }, top: { col: '#ff7a5a', pat: 'stripes', col2: '#ffb49a' }, legs: { kind: 'trousers', col: '#ff7a5a' }, shoes: '#ff6a4a' };
  if (/bride/.test(p.name)) return { head: 'juno', fem: 1, skin: of(SKIN[city], 3), hair: { kind: 'bun', col: '#1d1814' }, top: { col: '#fbf8f0' }, legs: { kind: 'skirt', col: '#fbf8f0', hem: 0.12 }, shoes: '#f4efe2' };
  const hat = HATS[p.has];
  return {
    head: her ? 'juno' : of(['you', 'guard', 'you'], 5),
    fem: her ? 1 : 0,
    wide: 1 + ((h >>> 7) % 20) / 100,
    belly: old ? 0.4 : 0.1,
    skin: of(SKIN[city], 3),
    hair: { kind: her ? of(['curls', 'bun', 'long', 'braid'], 9) : 'short', col: old ? '#cfc9c0' : of(HAIR, 11) },
    hat: hat ? { kind: hat[0], col: hat[1] } : null,
    top: { col: of(TOP, 2), pat: of(['plain', 'stripes', 'check', 'dots', 'knit'], 13), col2: '#f4efe2' },
    legs: { kind: child ? 'shorts' : her && h % 2 ? 'skirt' : 'trousers', col: of(LEG, 15) },
    glasses: /Anan|Leiva|Avvocato|Aldo|Fon/.test(p.name) ? '#2b2e33' : null,
    shoes: of(['#5a4030', '#2b2e33', '#8c2f28'], 17),
  };
}
export const faceOf = (p) => ({ brow: OLD.test(p.name) ? '#cfc9c0' : '#2a1d18', old: OLD.test(p.name) ? 1 : 0.1, sleepy: p.tags.includes('asleep') ? 1 : 0.05, mood: p.tags.includes('stern') ? 'stern' : 'calm' });
export const GUARD = { head: 'guard', skin: '#c98f66', hair: { kind: 'short', col: '#2a2320' }, hat: { kind: 'cap', col: '#2f4a6a', peak: 0.055 }, top: { col: '#4a6a8a', sleeve: 'long', collar: '#e8e4da' }, legs: { kind: 'trousers', col: '#2b3340' }, shoes: '#1d1a18' };
/** what they do with themselves: [clip, seconds] */
export const doesOf = (p, sits) => {
  const T = p.tags, l = T.includes('asleep') ? ['sit'] : T.includes('phone') ? ['phone', 'call'] : T.includes('talker') ? ['talk', 'listen'] : T.includes('music') ? (/Yasna/.test(p.name) ? ['guitar'] : ['sing', 'listen']) : ['listen', 'talk'];
  return sits ? [['sit', 14], ...(T.includes('talker') || T.includes('phone') ? [['sittalk', 6]] : [])] : l.map((c, i) => [T.includes('asleep') ? 'listen' : c, 7 + i * 4]);
};
