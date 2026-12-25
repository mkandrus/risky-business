// A ball's trick sleeps until its dream has come true: the bag before, a dream told, the dream done, the bag after. For a common and a
// legendary ball, and for one called Michelangelo, who wants Rome.
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(`(async()=>{ window.O=await import('/js/balls/odds.js'); window.B=await import('/js/ball.js'); game.scouting=()=>false;
    window.F=game.frame.bind(game); game.frame=()=>{}; window.go=(s)=>{ for(let i=0;i<s*60;i++) F(1/60); game.R.render(1/60,game.focusBall) };
    window.said=[]; for (const f of ['stamp','say']) { const was=game.ui[f].bind(game.ui); game.ui[f]=(...a)=>{ said.push(f+': '+a.slice(0,2).join(' | ')); return was(...a) } }
    window.mine=(id,o)=>{ const d=O.makeBall(id,{seed:7}); Object.assign(d,{name:'Pickle',state:'pocket',bond:0},o); game.save.balls.length=0; game.save.balls.push(d); game.you.equip(d); said.length=0; return d };
    window.touch=(n)=>({hits:['mural','lamp','door','wall','blue'].slice(0,n),caught:true}); })()`);
  const wait = (ms) => page.eval(`new Promise(r=>setTimeout(r,${ms}))`);
  const now = () =>
    page.eval(
      `(()=>{ const d=game.you.data, a=B.abilityOf(d); return { dream:d.dream, came:!!d.dreamed, bond:d.bond, can:a.id, later:a.later, inHand:game.you.b.kind||0 } })()`,
    );
  const bad = [];
  const is = (what, ok, more) => (log(ok ? 'ok  ' : 'NO  ', what, JSON.stringify(more ?? '')), ok || bad.push(what));
  const all = [
    ['slice', {}],
    ['koi', {}],
    ['slice', { name: 'Michelangelo' }],
  ];
  for (const [id, more] of all.slice(0, +(process.env.N || 3))) {
    const tag = `${id} ${more.dream || more.name || ''}`.trim();
    await page.eval(`mine('${id}',${JSON.stringify(more)})`);
    let s = await now();
    is(`${tag}: asleep at first`, s.can === 'none' && s.later && !s.inHand, s);
    await page.eval(`game.love(game.you,12,touch(1),false)`);
    await wait(4000);
    s = await now();
    is(
      `${tag}: tells you a dream`,
      (more.name ? ['chapel'] : ['bell', 'steps', 'far', 'funi', 'three', 'sea', 'bus']).includes(s.dream) &&
        !s.came &&
        s.can === 'none',
      s,
    );
    if (tag === 'slice') {
      await page.eval(`game.journal()`);
      await wait(700);
      await shot('dream-before');
      await page.eval(`document.querySelector('[data-a=close]')?.click()`);
    }
    await page.eval(`game.you.data.dream='three'; game.love(game.you,1,touch(5),false)`);
    await wait(6400);
    await page.eval(`go(.2)`);
    s = await now();
    is(`${tag}: awake once it came true`, s.came && s.can !== 'none' && s.inHand > 0, s);
    log('     ', JSON.stringify(await page.eval('said')));
    if (tag === 'slice') await shot('dream-true');
    if (tag !== 'slice') continue;
    await page.eval(`game.journal()`);
    await wait(700);
    await shot('dream-after');
    await page.eval(`document.querySelector('[data-a=close]')?.click()`);
  }
  log(bad.length ? `WRONG: ${bad.join('; ')}` : 'DREAMS OK');
};
