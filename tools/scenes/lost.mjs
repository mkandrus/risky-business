// Which balls are gone for good? Over the houses: yes. Onto a roof you can climb to, or out through the ground: no.
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(`window.put = (x, y, z, v = [0, 0, 0], luck = 1) => {
    const k = game.you, d = k.data || game.save.balls[0]; document.querySelector('#sheet [data-a=close], [data-a=close]')?.click(); run(.2); d.state = 'pocket'; k.equip(d); run(.4);
    const old = Math.random; if (!luck) Math.random = () => 0.5; else Math.random = () => 0.999;
    game.press({ code: 'Act' }); run(.35); game.unpress({ code: 'Act' }); run(.3);
    const s = k.sim; k.st = 'loose'; k.tossed = false; k.judge = null; k.stuck = 0; Object.assign(s, { x, y, z, vx: v[0], vy: v[1], vz: v[2], wet: false });
    let n = 0, was = 0; while (n++ < 60 * 9 && d.state === 'pocket' && !k.gift && !(was ||= k.tossed)) run(1 / 60);
    Math.random = old; return { state: d.state, thrownBack: !!was, luck: !!k.gift, s: +(n / 60).toFixed(1), at: s && [s.x, s.y, s.z].map((v) => +v.toFixed(1)) }; }`);
  const go = async (n, want, code) => {
    const r = await page.eval(code);
    log((want(r) ? 'ok   ' : 'FAIL ') + n + ' ' + JSON.stringify(r));
    return r;
  };
  await go('past the edge of town', (r) => r.state === 'over', `put(-26, 14, -6, [-9, 5, 0])`);
  await shot('gone');
  await go('lying behind the houses', (r) => r.state === 'over', `put(-24, 14, -20)`);
  await go('out through the ground', (r) => r.state === 'pocket' && r.thrownBack, `put(0, -14, 0, [0, -9, 0])`);
  await go('on the mural house', (r) => r.state === 'pocket' && r.thrownBack, `put(1.5, 12, -11)`);
  await go('in the square', (r) => r.state === 'pocket', `put(0, 1, 2)`);
  await page.eval(`(game.you.data || game.save.balls[0]).bond = 9999`);
  await go('over, with luck', (r) => r.state === 'pocket' && r.luck, `put(-26, 14, -6, [-9, 5, 0], 0)`);
};
