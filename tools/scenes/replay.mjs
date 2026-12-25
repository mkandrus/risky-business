// A throw, its replay (T), kept on the shelf, watched again from there, and again after a trip to another place.
//   node tools/look.mjs tools/scenes/replay.mjs --out previews/run/replay
export default async ({ page, shot, log, wait }) => {
  let bad = 0;
  const ok = (n, v, x = '') => (log((v ? 'ok   ' : 'FAIL ') + n, x), v || bad++);
  await page.play();
  // a throw into the street, and a good second of what comes after it
  // several throws nearly straight up, until one of them is caught
  const threw =
    await page.eval(`(()=>{const G=game,me=G.me; for(let n=0;n<8;n++){ if(me.st!=='hand')G.sim.give(me.slot,me.spec()); run(.6); G.pitch=1.15+n*.04;
      G.press({code:'Act'}); run(.3+n*.03); G.unpress({code:'Act'}); let i=0; while(me.st!=='fly'&&i++<60)run(1/60);
      for(i=0;i<300&&me.st==='fly';i++){const b=me.b,p=me.p,d=Math.hypot(b.x-p.x,b.z-p.z);G.yaw=Math.atan2(b.x-p.x,b.z-p.z);G.keys={KeyW:d>.35?1:0};
        if(i>20&&i%4===0&&b.vy<0&&b.y-p.y<2.1&&d<1.1){G.press({code:'Act'});run(1/60);G.unpress({code:'Act'})}else run(1/60)}
      G.keys={}; if(me.st==='hand'&&G.rec.length>60)break }
    run(.5); return {st:me.st, rec:G.rec.length, who:G.kids.indexOf(G.recK)}})()`);
  ok('it was caught', threw.st === 'hand');
  ok('the throw was filmed', threw.rec > 60, JSON.stringify(threw));
  const spots = `(()=>{const k=game.you;return [k.a.pos.x,k.a.pos.y,k.a.pos.z].map(v=>+v.toFixed(3)).join()})()`;
  const before = await page.eval(spots);
  const watch = async (name) => {
    const seen = await page.eval(`game.mode`);
    ok(name + ': it plays', seen === 'replay', seen);
    const balls = [];
    for (let i = 0; i < 3; i++) {
      await page.eval(`run(${i ? 0.9 : 0.35})`);
      if ((await page.eval(`game.mode`)) !== 'replay') break;
      balls.push(await page.eval(`game.kids[game.rp.k].ball.position.toArray().map(v=>+v.toFixed(2)).join()`));
      await shot(`${name}-${i}`);
    }
    ok(name + ': the ball moves in it', new Set(balls).size > 1, balls.join(' | '));
    const s = await page.eval(`(()=>{let n=0;while(game.mode==='replay'&&n<60){run(.5);n++}return n/2})()`);
    ok(name + ': it ends by itself', s < 30, s + ' s');
  };
  await page.eval(`(()=>{const k=game.recK||game.you;k.shown={hits:['mural']};game.replay(game.tapeLabel(k, 9.2))})()`);
  await watch('fresh');
  await page.eval(`run(.2)`);
  ok('afterwards you play on', (await page.eval(`game.mode`)) === 'play', before + ' -> ' + (await page.eval(spots)));
  await wait(600);
  const again = async (name) => {
    await page.eval(`game.shelf()`);
    await wait(500);
    const li = await page.eval(`document.querySelectorAll('.shelf li[data-id]').length`);
    ok(name + ': on the shelf', li > 0, li + ' tapes');
    await shot(name + '-shelf');
    await page.eval(`document.querySelector('.shelf [data-watch]').click()`);
    for (let i = 0; i < 90 && (await page.eval(`window.game?.mode`)) !== 'replay'; i++) await wait(500);
    await watch(name);
    await page.eval(`game.closeSheet?.()`);
  };
  await again('again');
  await page.eval(`game.travel('snowhouse')`);
  for (let i = 0; i < 90 && (await page.eval(`window.game?.place?.name`)) !== 'snowhouse'; i++) await wait(500);
  await wait(1500);
  await again('from-the-snow');
  ok('back in the town it was filmed in', (await page.eval(`game.place.name`)) === 'valparaiso');
  log(bad ? 'REPLAY BROKEN' : 'REPLAY OK');
  if (bad) process.exitCode = 1;
};
