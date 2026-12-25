// Ways over the beach that never stop. How to read them: kit/line.js. tests/city-malibu.test.mjs runs every one of them.
export const LINES = {
  // the one everybody wants to do: up the trail, along the ledge, over the arch with the sea on both sides, and across to the roof of Tower 11
  'over the arch to Tower 11': {
    from: [-18.1, 11.4, 0],
    by: ['ROLL', 'SLIDE'],
    go: [
      [-18.1, 9.6, 0],
      [-18.1, 3.0, 3.2],
      [-17.2, -2.0, 3.2],
      [-16.6, -5.5, 3.2],
      [-14.9, -8.6, null],
      [-14.0, -8.6, null, 'jump'],
      [-8.6, -7.8, 4.2],
      [-6.6, -8.4, 4.4],
      [-3.6, -6.2, null],
      [0.6, -4.6, 0],
      [4.4, -5.4, 0],
      [6.6, -6.6, 0, 'slide'],
      [9.6, -6.4, 0],
      [11.6, -3.4, 0],
      [13.6, -0.2, 0],
    ],
  },
  // from the car park to the bowl without touching the sand: the van, the hut, the sails of the shade
  'the roofs at noon': {
    from: [13.6, 17.0, 1.75],
    by: ['MANTLE', 'ROLL'],
    go: [
      [11.0, 17.4, 1.75, 'jump'],
      [9.6, 17.5, null],
      [6.4, 17.3, 3.75],
      [5.2, 16.6, 3.75, 'jump'],
      [4.3, 13.4, null],
      [4.3, 11.4, 2.8, 'jump'],
      [3.4, 8.4, 2.8],
      [-3.2, 7.2, 2.8, 'jump'],
      [-5.4, 5.2, 0],
      [-4.6, 1.2, 0],
    ],
  },
  // the one that takes practice: catch the edge of the boat shed above the whale, along its roof, far down into the sand and under the net
  'over the whale': {
    from: [13.4, 12.2, 0],
    by: ['HANG', 'MANTLE', 'ROLL', 'SLIDE'],
    go: [
      [14.3, 9.2, 0],
      [14.7, 7.6, 0, 'jump'],
      [15.0, 1.4, null],
      [13.2, -3.0, null],
      [11.4, -6.0, 0, 'slide'],
      [6.0, -7.0, 0],
      [0.6, -5.2, 0],
      [-6.6, -4.3, 0],
      [-11.0, -3.6, 0],
    ],
  },
};
