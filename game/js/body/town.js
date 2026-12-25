// What the townsfolk wear. The players' own wardrobe doesn't list any of it: find() in wardrobe.js looks here second.
// Garments and colours are the ones Mckane gave each of them.
const item = (id, colors, o = {}) => ({ id, piece: id, colors, ...o }),
  hair = (id) => ({ id, piece: id });
export const TOWN = {
  hair: ['cloud', 'set', 'lowbun', 'bun', 'braid', 'crew'].map(hair),
  top: [
    item(
      'blouse',
      { main: '#ffcf3a', dot: '#fff6e0', apron: '#fff6e8', pin: '#2fae9c', trim: '#ffcf3a' },
      { more: ['blouse-neck'] },
    ),
    item('cardigan', { main: '#8a3fa0', blouse: '#fff1dc', trim: '#ef86b4' }, { more: ['scarf'] }),
    item('breton', { main: '#fff1dc', stripe: '#1f9d8f', trim: '#1f9d8f' }, { more: ['breton-neck'] }),
    item('pushed', { main: '#fff1dc', stripe: '#e2413a', trim: '#fff6ea' }, { more: ['pushed-collar'] }),
    item('rollneck', { main: '#24478a', trim: '#1d3a73' }, { more: ['rollneck-neck'] }),
    item(
      'checkshirt',
      { main: '#7fb2de', pale: '#b5d3ec', cream: '#fff6e8', apron: '#1f7a55', trim: '#8fbce2' },
      { more: ['shopapron', 'check-collar'] },
    ),
    item(
      'buttoned',
      { main: '#1fae9d', button: '#fff1d6', trim: '#fff1d6' },
      { more: ['buttoned-row', 'buttoned-collar'] },
    ),
    item('driver', { main: '#b4d6f2', trim: '#24478a' }, { more: ['driver-collar'] }),
    item('tunic', { main: '#d23235', button: '#ffc94a', trim: '#fff1d6' }, { more: ['tunic-row', 'tunic-collar'] }),
  ],
  bottom: [
    item('apronskirt', { main: '#2f6fae', apron: '#fff6e8', pin: '#2fae9c' }),
    item('checkskirt', { main: '#5b8cc4', mid: '#3f6aa3', dark: '#2a4a7c' }),
    item('longskirt', { main: '#41404f' }),
    item('cords', { main: '#ffc928' }),
    item('thin', { main: '#2c3a63' }),
    item('flares', { main: '#6283cf' }),
    item('slacks', { main: '#2f6fae' }),
    item('dotted', { main: '#ffdcc8', dot: '#e8483a' }),
  ],
  shoes: [item('ankleshoe', { main: '#3a2f3a', sole: '#fff4e4' })],
  hat: [
    item('kerchief', { main: '#f4622f', dot: '#fff1d6' }),
    item('trucker', { main: '#e2413a', brim: '#fff1dc' }),
    item('woolly', { main: '#e2413a', cuff: '#e2413a' }),
    item('flatcap', { main: '#a88f7a', stripe: '#8d7462', brim: '#7d6555' }),
    item('stiffcap', { main: '#24478a', band: '#232030', brim: '#343044' }),
  ],
  extra: [
    item('backpack', { main: '#e2553a', pocket: '#f0704f', strap: '#a8371f' }, { pieces: ['backpack'] }),
    item('stocking', { stocking: '#d9cfc6' }, { pieces: ['stocking'] }),
  ],
};
