// The two dogs of the snow house. Their bodies are in dogs.json, what they do in ../js/dogs.js
export const looks = {i:{size:1.1,base:'#a67d57',one:'#efe8dc',two:'#332d2a',coat:[24,6.5,0,.74],lay:.7,ears:'up',lid:0,swing:1.78,shut:-.25,tip:.2,gape:.05,deep:.78,long:1,back:.5},
 l:{size:.74,base:'#f1e2cc',one:'#c98f5c',two:'#75502f',bare:'#5a3230',coat:[15,19,.8,.80],curl:.006,lay:.45,ears:'drop',soft:1,head:1.16,deep:.74,long:1.35}};
export const dogs = {
  file: new URL('./dogs.json', import.meta.url).href,
  /* where they may go, [x0, x1, z0, z1]: lawn, patio and terrace, lower yard with the stairs and the ramp, but not over the steep bank at the corner of its slab */
  yard: [[12, 19.4, -4.4, 15.8], [19, 25, -0.6, 15.4], [24.6, 30.2, 2.6, 13.4], [11.5, 20, -7.4, -4], [3.4, 13, 4.6, 16.3], [-12, -5.2, 4.7, 16.3], [-3.4, 4, 4.7, 16.3], [-12, 4, 8.9, 16.3]],
  seed: [18, 0, 4],
  /* where to run and bark, where a bird may land, and what to hide behind besides people */
  barks: [[29.6, 0, 5], [21.5, 0, -1], [16, 0, 12.6], [26, 0, 6]],
  perches: [[24, 1.95, 16.6], [31.3, 1.95, 9.5], [19, 0.05, 6], [15, 0.05, 1]],
  hides: [[19.2, 0, 8.6], [16.6, 0, -2]],
  list: [
    { id: 'ichi', name: 'Ichi', kind: 'bold', mesh: 'i', at: [17, 4], voice: 1, look: looks.i,
      gives: ['Woof!', 'Wuff. (It is a bit wet now.)', '...Fine.', 'Again! Again! In a minute.'] },
    { id: 'luna', name: 'Luna', kind: 'shy', mesh: 'l', at: [20, 5], voice: 1.25, look: looks.l,
      gives: ['*very softly* Wuf.', '*puts it in your hand, just so*', '*leans on you*'], wins: ['Grrr! *(tiny one)*', '*wins. Knew it.*'] },
  ],
};
export const dogDares = [
  ['s17', 'Throw it for Ichi and get it back', { hits: [], from: 'dog', dog: 'fetch1' }, 2],
  ['s18', 'Hold on to the rope and let Luna win', { hits: [], from: 'dog', dog: 'tug' }, 1],
];
