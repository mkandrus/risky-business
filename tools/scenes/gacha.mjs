// The pull, as a series of pictures. Balls are forced, so every rarity can be looked at.
//   ONLY=maniki,koi    these balls (default: one of each rarity)     MANY=1  three at once
//   EVERY=0.5          a picture every so many seconds of entrance   PART=coin,ladder,drop,squeeze,show,calm
//   TOWN=bangkok
const DEF = ['onigiri', 'puffer', 'eyeball', 'kitsune', 'koi'];
export default async ({ page, shot, log }) => {
  if (process.env.TOWN)
    await page
      .until('!!window.game')
      .then(() =>
        page.eval(
          `(()=>{ localStorage.setItem('risky-business', JSON.stringify({v:1,at:'${process.env.TOWN}',coins:9,balls:[]})); })()`,
        ),
      )
      .then(() => page.goto('/'));
  await page.play();
  const part = (process.env.PART || 'coin,ladder,drop,squeeze,show,calm').split(','),
    every = +process.env.EVERY || 0.5,
    want = (n) => part.includes(n);
  await page.eval(`(()=>{ game.scouting=()=>false; game.pull.repeatOff=1; const D=game.world.disp.position; const p=game.pull.w(-.6,0,.9); game.you.a.pos.copy(p); game.place1(game.you); run(.4);
    window.sim=(s)=>{ const n=Math.round(s*60); for(let i=0;i<n;i++){ game.frame(1/60); if(i%6===5) R_(); } R_(); }; window.R_=()=>game.R.render(1/60, game.focusBall);
    window.phase=()=>game.pull.phase; window.till=(p,max=30)=>{ let t=0; while(game.pull.phase!==p&&t<max){ game.frame(1/60); t+=1/60; } R_(); return t; }; })()`);
  const go = async (ids, tag) => {
    await page.eval(
      `(()=>{ game.save.coins=9; game.save.balls.length=1; game.pull.force=${JSON.stringify(ids)}; game.keys={}; game.buy(); })()`,
    );
    if (want('coin')) {
      for (const [i, t] of [0.35, 0.3].entries()) {
        await page.eval(`sim(${t})`);
        await shot(`${tag}-a${i}-coin`);
      }
    }
    await page.eval(`(()=>{ till('coins'); })()`);
    for (let i = 1; i < ids.length; i++)
      await page.eval(`(()=>{ game.press({code:'KeyE'}); sim(.1); till('coins'); })()`);
    await page.eval(`(()=>{ game.pull.push=.1; till('crank'); game.keys.KeyE=1; sim(.9); })()`);
    if (want('coin')) await shot(`${tag}-b-crank`);
    await page.eval(`(()=>{ till('show'); game.keys={}; })()`);
    if (want('ladder')) {
      let n = 0;
      for (let t = 0; t < 20; t += every) {
        const p = await page.eval(
          `(()=>{ sim(${every}); return game.pull.phase + (game.pull.stage.caps[0].visible&&${ids.length}===1?'+':'') })()`,
        );
        if (p !== 'show') break;
        await shot(`${tag}-c${String(n++).padStart(2, '0')}-ladder`);
      }
    }
    for (let i = 0; i < ids.length; i++) {
      const q = ids.length > 1 ? tag + (i + 1) : tag;
      if (want('drop') && !i && ids.length === 1) {
        await page.eval(
          `(()=>{ let t=0; while(!game.pull.stage.caps[0].visible&&t<20){ game.frame(1/60); t+=1/60 } sim(.3); })()`,
        );
        await shot(`${q}-d0-drop`);
      }
      await page.eval(`(()=>{ till('squeeze'); sim(.8); })()`);
      if (want('squeeze')) await shot(`${q}-e0-capsule`);
      await page.eval(`(()=>{ game.keys.KeyE=1; sim(.42); })()`);
      if (want('squeeze')) await shot(`${q}-e1-squeeze`);
      await page.eval(`(()=>{ till('show'); game.keys={}; })()`);
      if (want('burst')) {
        await page.eval('sim(.4)');
        await shot(`${q}-e2-burst`);
      }
      let n = 0;
      for (let t = 0; t < 12; t += every) {
        const p = await page.eval(`(()=>{ sim(${every}); return game.pull.phase })()`);
        if (p !== 'show') break;
        if (want('show')) await shot(`${q}-f${String(n++).padStart(2, '0')}-show`);
      }
      await page.eval(`(()=>{ till('calm'); sim(2.4); document.getAnimations().forEach(a=>a.finish()); })()`);
      if (want('calm')) await shot(`${q}-g-calm`);
      log(
        await page.eval(
          `(()=>{ const i=document.querySelector('#nm'); i.value='Test ball'; i.form.requestSubmit(); sim(.9); return JSON.stringify([game.mode, game.pull.phase, game.save.balls.length, game.save.pending?.length, game.save.coins, game.R.r.info.render.calls]) })()`,
        ),
      );
    }
    await page.eval(`(()=>{ sim(1); })()`);
    if (want('calm')) await shot(`${tag}-h-after`);
  };
  if (process.env.TIME)
    log(
      'a repeat common, button held, seconds until its card:',
      await page.eval(
        `(()=>{ const s=game.save; s.coins=9; const b=s.balls[0]; while(s.balls.length<5) s.balls.push({...b,name:'Extra '+s.balls.length}); game.pull.force=['onigiri']; game.keys={}; game.buy(); let t=0; while(game.pull.phase!=='calm'&&t<20){ game.keys.KeyE=1; if(game.pull.phase==='coins') game.pull.push=Math.max(game.pull.push||0,.06); game.frame(1/60); t+=1/60; } game.keys={}; sim(.6); const i=document.querySelector('#nm'); i.value='Quick'; i.form.requestSubmit(); sim(1.5); s.balls.length=1; return t.toFixed(2) })()`,
      ),
    );
  const ids = (process.env.ONLY || DEF.join(',')).split(',');
  if (process.env.MANY) await go(ids, 'many');
  else for (const id of ids) await go([id], id);
};
