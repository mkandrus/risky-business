// A way through the alley that never stops. How to read it: ../cities/kit/line.js. tests/alley.test.mjs runs it.
export const LINES = {
  // from home over the fish cakes and the noodles to the deck, over its rail, down into the yard, back along the garden wall
  'over the noodles': {
    from: [-0.4, 18.6, 0],
    by: ['MANTLE', 'VAULT', 'ROLL', 'MANTLE'],
    go: [
      [1.75, 17.0, 0, 'jump'],
      [2.75, 16.0, 0.8, 'jump'],
      [2.9, 14.4, 2.95],
      [2.3, 12.4, 3.0],
      [2.1, 8.4, 3.1, 'hop'],
      [3.0, 6.6, 2.8],
      [5.6, 5.0, 2.8],
      [7.6, 3.6, 2.9],
      [6.9, 1.6, null],
      [5.4, -0.4, 0],
      [3.7, -0.4, 0, 'jump'],
      [2.28, -0.1, 1.95],
      [2.28, 1.4, 1.95],
      [2.2, 3.6, 0],
      [0.4, 6.6, 0],
      [-0.2, 11, 0],
      [-0.4, 18, 0],
    ],
  },
};
