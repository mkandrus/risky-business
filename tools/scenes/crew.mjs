// The original crew, front, side and back, close: the clothes any new character has to live up to.
export default async ({ page, shot }) => {
  await page.play();
  for (const [n, k] of [['you', 'you'], ['juno', 'juno'], ['teo', 'teo']]) {
    await page.eval(`(()=>{ const k=game.${k}; k.a.pos.set(0,0,2); for (const o of game.kids) if(o!==k) o.a.pos.set(30,0,30); film({ n: 4, cols: 4, w: 320, h: 560, kid: k, dist: 2.6, dt: .1, world: false, each(){ } }); return 1 })()`);
    for (const c of ['front', 'side', 'back', 'face']) {
      await page.eval(`(()=>{ const k=game.${k}; film({ n: 1, cols: 1, w: 540, h: 720, kid: k, dist: 2.5, cam: '${c}', dt: .05 }); return 1 })()`);
      await shot('crew-' + n + '-' + c);
    }
  }
};
