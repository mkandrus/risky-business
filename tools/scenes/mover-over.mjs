// Over things: a vault, a mantle and a wall run, a row of pictures each.
import { setup } from './mover-lib.mjs';
export default async (o) => {
  const { from } = await setup(o);
  await from('vault', [0, 1.2, 0, 42, 999], 0.13, 3);
  await from('mantle', [-4.6, -2.2, 3.884, 40, 63], 0.13, 3);
  await from('wallrun', [-4.6, -2.2, 2.491, 58, 39], 0.13, 3);
};
