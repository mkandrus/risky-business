// Six moments of play, always the same, to see how much the screen says at once. It also counts what is on show.
//   NAME=after node tools/look.mjs tools/scenes/ui-quiet.mjs --size 1280x720 --out previews/look/quiet
import { setup } from './throwfx-lib.mjs';
export default async ({ page, shot, log }) => {
  const name = process.env.NAME || 'now';
  await setup(page);
  await page.eval(`(async () => {
    [...document.head.querySelectorAll('style')].forEach((s) => /#say,#hint/.test(s.textContent) && s.remove());
    delete game.ui.say; // the scenes of the throw have both switched off
    await demoBall({ name: 'Pickle', bond: 32 });
    game.save.coins = 7;
    game.save.hints = { n: {}, saw: {} };
    (await import('/js/ui/hints.js')).hints.set(game.save, () => {});
    game.juno.a.pos.set(-4, 0, -2.5); game.teo.a.pos.set(4.5, 0, -2.5);
    stand(0, 1); game.yaw = Math.PI - .2; game.pitch = .03; go(1);
  })()`);
  let n = 0,
    bad = 0;
  // what a person sees at once: everything in #hud with something in it. The plate and the score count as one each
  const take = async (t, most = 9) => {
    const on = await page.eval(`(() => {
      const seen = (e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return !e.hidden && s.display !== 'none' && +s.opacity > .3 && r.width > 2 && r.height > 2; };
      const l = [];
      for (const id of ['ball', 'score', 'task', 'chase', 'call', 'say', 'stamp', 'runbox', 'arrow', 'meter', 'power']) { const e = document.getElementById(id); if (e && seen(e) && (e.firstChild || id === 'meter')) l.push(id); }
      for (const e of document.querySelectorAll('#hint > div, #labels > div')) if (seen(e)) l.push(e.parentNode.id + ' "' + e.textContent + '"');
      return l;
    })()`);
    if (on.length > most) bad++;
    log(`${on.length > most ? 'BAD ' : 'ok  '} ${t}: ${on.length} on screen: ${on.join(', ')}`);
    await new Promise((r) => setTimeout(r, 350)); // until everything has finished appearing
    await shot(`${name}-${++n}`);
  };
  await take('standing');
  await page.eval(`wind(.45, [-1.5, 2.2, -8], { hold: .2 })`);
  await take('winding up');
  await page.eval(`letgo(); go(.05); stand(0, 1); call(['mural']); fire({ hits: ['mural'] }); go(.55)`);
  await take('in the air', 3);
  await page.eval(`(() => { for (let i = 0; i < 90 && game.you.st === 'fly'; i++) { go(.04); if (game.ringAt) { game.you.a.pos.x = game.ringAt.x; game.you.a.pos.z = game.ringAt.z; } game.press({ code: 'Act' }); game.unpress({ code: 'Act' }); } go(.35); })()`); // prettier-ignore
  await take('the catch');
  await page.eval(`(() => { go(3); stand(0, 1); game.startMatch([game.juno]); go(3.1); })()`);
  await take('your call');
  await page.eval(`(() => { const m = game.match; go(2.6); m.players[0].letters = 1; m.players[1].letters = 2; m.phase = 'copy';
    m.call = { hits: ['mural', 'lamp'], back: true, spin: false, air: false, jump: false, into: null, sac: false, free: false }; m.spot = { x: 0, y: 0, z: 1 };
    game.turn(m.players[0]); go(.5); })()`);
  await take('copying a shot');
  log(bad ? `${bad} TOO MANY` : 'every moment is quiet');
};
