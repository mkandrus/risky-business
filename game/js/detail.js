// How much is drawn. A phone has a small fast screen, little memory and a slow graphics chip: it gets the same look with less under it.
// Only ever what is DRAWN. Nothing the simulation reads may depend on this, or two devices would play two different games.
//
//   import { D } from './detail.js';   D.light, D.dpr, ...   Chosen once, as the page loads
const FULL = {
  light: false,
  dpr: 2, // most screen pixels per CSS pixel
  close: 3, // the same while somebody stands close, to be looked at
  least: 0.75, // how far the picture may shrink on a slow computer
  samples: 4, // edge smoothing while drawing
  smooth: true, // and the pass after it
  near: 1536, // the three shadow pictures
  far: 3072,
  over: 1024,
  pictures: 1, // murals and signs
  people: 95, // townspeople further away than this are not drawn
  mirror: 7, // metres a ball travels before what it mirrors is taken again
  fps: 0, // 0: as fast as the screen
  tries: false, // finds out by itself how sharp it can be (sharp.js), instead of only shrinking when it is slow
  out: 0, // canvas pixels per CSS pixel, when the screen gets more than the scene is drawn with. 0: the same
  crisp: 0, // and how much the step from one to the other sharpens
  stagger: false, // the near shadow picture only every other frame, and the one from above every sixth, in between
  plain: false, // plants from lumps with fewer corners, in the picture and in their shadows: the leaves round the rim hide it
};
const LIGHT = {
  light: true,
  dpr: 1.5,
  close: 2,
  least: 0.75,
  samples: 2,
  smooth: false,
  near: 1024,
  far: 1536,
  over: 512,
  pictures: 0.5,
  people: 38,
  mirror: 25,
  fps: 60,
  tries: true,
  out: 2,
  crisp: 0.3,
  stagger: true,
  plain: true,
};
/** 'light' or 'full'. chosen: what somebody asked for. coarse: a finger is the pointer. short: the shorter side of the screen */
export function pick({ chosen, coarse, short } = {}) {
  if (chosen === 'light' || chosen === 'full') return chosen;
  // phones and tablets. A laptop that also has a touch screen has a mouse as its pointer
  return coarse && !(short > 1100) ? 'light' : 'full';
}
const KEY = 'risky-detail';
const read = () => {
  try {
    const asked = new URLSearchParams(globalThis.location?.search).get('detail');
    return asked || globalThis.localStorage?.getItem(KEY);
  } catch {
    return null;
  }
};
export const D =
  pick({
    chosen: read(),
    coarse: globalThis.matchMedia?.('(pointer:coarse)').matches,
    short: Math.min(globalThis.screen?.width || 9999, globalThis.screen?.height || 9999),
  }) === 'light'
    ? LIGHT
    : FULL;
/** choose the other one. It takes hold when the page is loaded again */
export function choose(v) {
  try {
    globalThis.localStorage?.setItem(KEY, v);
  } catch {}
}
