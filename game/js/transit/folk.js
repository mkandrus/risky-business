// What the passengers and guards look like and how they sit, made up from who they are (cities.js), always the same for the same person.
const hash = (s) => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
const HER = /Señora|Tía|Yasna|Profesora|Amanda|Ying|Bow|Nok|bride|Granny|Fon|Pranee|Nonna|Ginevra|Contessa|Chiara|Volpi|Lek/,
  OLD = /Hernán|Eugenio|Gladys|Fuentes|Granny|Nonna|Umberto|Contessa|Aldo|Pippo|Baldelli|Tarquini|Ying/;
const SKIN = {
    valparaiso: ['#e8b288', '#d9a677', '#cf9468', '#f6d0b2'],
    bangkok: ['#dca97c', '#c68a62', '#ecbd98', '#cf9a6a'],
    perugia: ['#f0c09c', '#ecbd98', '#fbd6bc', '#d9a677'],
  },
  TINT = ['#e2553a', '#ffc928', '#1f9d8f', '#5b8cc4', '#e07a9a', '#6f9f4f', '#8a3fa0', '#dd7d64', '#24478a', '#c98f4c'],
  LEG = ['#2b3a5c', '#5a4638', '#3a2f3a', '#4a2747', '#41504a'],
  HAIR = ['#2a1d18', '#33201f', '#5a3a2a', '#8a4030'],
  GREY = ['#cfc8cc', '#8f8a98', '#dcd7d4'],
  TIE = '#e2413a',
  HATS = {
    beret: { id: 'woolly', colors: { main: '#8c2f39', cuff: '#7a2732' } },
    captain: { id: 'stiffcap', colors: { main: '#f4efe2', band: '#24478a', brim: '#24478a' } },
    sunhat: { id: 'kerchief', colors: { main: '#ffd56b', dot: '#fff6e0' } },
    strawhat: { id: 'flatcap', colors: { main: '#e2c98f', stripe: '#d8bb7c', brim: '#c9a868' } },
    fedora: { id: 'flatcap', colors: { main: '#4a4038', stripe: '#5a4e44', brim: '#38302a' } },
    bobble: { id: 'woolly' },
  };
/** p: somebody from makeRide. Gives a look as in cast/locals.js, in the townsfolk's own clothes (body/town.js) */
export function wearOf(p, city) {
  const h = hash(p.name),
    of = (l, k) => l[(h >>> k) % l.length],
    her = HER.test(p.name),
    old = OLD.test(p.name),
    child = p.tags.includes('child'),
    stern = p.tags.includes('stern'),
    c = of(TINT, 2),
    look = {
      face: {
        shape: old ? of(['soft', 'long', 'square'], 4) : of(['oval', 'round', 'heart', 'soft'], 4),
        chub: ((h >>> 9) % 7) / 10,
        jowl: old ? 1.1 : 0,
        rest: stern ? 'level' : of(['kind', 'easy', 'warm', 'smile'], 6),
        eyes: old ? 'hooded' : of(['round', 'almond', 'natural', 'tall'], 8),
        eyeSize: old ? 0.85 : 1,
        lid: old ? 0.9 : undefined,
        brows: her ? of(['soft', 'arch', 'thin'], 10) : of(['thick', 'straight', 'soft'], 10),
        nose: of(['soft', 'button', 'long', 'broad', 'straight'], 12),
        mouth: of(['plain', 'small', 'wide'], 14),
        lashes: her ? 1 : 0.6,
        blush: 0.8,
      },
      hair: { style: her ? of(['cloud', 'bun', 'lob', 'braid', 'lowbun'], 9) : 'crew', color: old ? of(GREY, 11) : of(HAIR, 11), tie: TIE },
      body: {
        light: 1,
        skin: of(SKIN[city], 3),
        height: child ? 1.16 : old ? 1.6 + ((h >>> 5) % 8) / 100 : (her ? 1.62 : 1.7) + ((h >>> 5) % 10) / 100,
        weight: ((h >>> 7) % 9) / 10 - 0.2,
        shoulders: her ? 0.1 : 0.8,
        age: child ? 7 : old ? 72 : 24 + ((h >>> 13) % 26),
      },
      wear: {
        hat: HATS[p.has] || null,
        top: her
          ? of([{ id: 'buttoned', colors: { main: c } }, { id: 'breton', colors: { stripe: c, trim: c } }, { id: 'cardigan', colors: { main: c } }, { id: 'pushed', colors: { stripe: c } }], 15)
          : of([{ id: 'rollneck', colors: { main: c, trim: c } }, { id: 'breton', colors: { stripe: c, trim: c } }, { id: 'pushed', colors: { stripe: c } }], 15),
        bottom: child ? { id: 'thin' } : her && h % 2 ? of([{ id: 'longskirt' }, { id: 'checkskirt' }], 16) : { id: 'slacks', colors: { main: of(LEG, 16) } },
        shoes: { id: 'ankleshoe', colors: { main: of(['#6b3a28', '#3a2f3a', '#e2413a', '#fff4e4'], 17) } },
        extra: /Nico|Benja/.test(p.name) ? ['backpack'] : [],
      },
    };
  if (/Anan|Leiva|Avvocato|Aldo|Fon/.test(p.name)) look.face.glasses = { shape: 'round', color: '#2b2430' };
  if (/bride/.test(p.name)) {
    look.hair.style = 'bun';
    look.wear.top = { id: 'buttoned', colors: { main: '#fff6ea', button: '#ffffff', trim: '#ffffff' } };
    look.wear.bottom = { id: 'longskirt', colors: { main: '#fff6ea' } };
  }
  if (/mascot/.test(p.name)) {
    look.body.skin = '#ff8f6a';
    look.body.weight = 1;
    look.wear = { hat: { id: 'woolly', colors: { main: '#ff6a4a', cuff: '#ff8f6a' } }, top: { id: 'rollneck', colors: { main: '#ff7a5a', trim: '#ff7a5a' } }, bottom: { id: 'slacks', colors: { main: '#ff7a5a' } }, shoes: { id: 'ankleshoe', colors: { main: '#ff6a4a' } }, extra: [] };
  }
  return look;
}
export const moodOf = (p) => (p.tags.includes('stern') ? 'stern' : 'calm');
export const GUARD = {
  face: { shape: 'square', jaw: 0.4, rest: 'level', eyes: 'hooded', brows: 'thick', nose: 'broad', mouth: 'plain', lid: 0.92, stache: { color: '#241c26', up: 1 } },
  hair: { style: 'crew', color: '#2a2430', color2: '#5a5262' },
  body: { light: 1, skin: '#cf9a6a', height: 1.77, weight: 0.4, shoulders: 1.8, neck: 0.4, age: 48 },
  wear: { hat: { id: 'stiffcap' }, top: { id: 'driver' }, bottom: { id: 'slacks', colors: { main: '#2b3a5c' } }, shoes: { id: 'ankleshoe', colors: { main: '#3a2f3a' } }, extra: [] },
  does: { girth: [0.145, 0.111, 0.194], arms: 8 },
};
/** what they do with themselves: [clip, seconds] */
export const doesOf = (p, sits) => {
  const T = p.tags, l = T.includes('asleep') ? ['sit'] : T.includes('phone') ? ['phone', 'call'] : T.includes('talker') ? ['talk', 'listen'] : T.includes('music') ? (/Yasna/.test(p.name) ? ['guitar'] : ['sing', 'listen']) : ['listen', 'talk'];
  return sits ? [['sit', 14], ...(T.includes('talker') || T.includes('phone') ? [['sittalk', 6]] : [])] : l.map((c, i) => [T.includes('asleep') ? 'listen' : c, 7 + i * 4]);
};
