// The same six moments of a pull for every rarity, to check that you can tell them apart. ONLY=koi,whale picks balls (default: one of
// each rarity). MOMENTS=name takes only those. Put them side by side with any picture tool: rows are balls, columns 0..5 moments.
//   crank, tell (the last thing the machine shows), burst (its first frame), burst5 (half a second in), name, card
const TELL = ['smug', 'oh', 'wow', 'heart', 'star'];
export default async ({ page, shot, log }) => {
  await page.play();
  const want = (process.env.MOMENTS || 'crank,tell,burst,burst5,name,card').split(',');
  await page.eval(`(async()=>{ const {T}=await import('/js/tuning.js'); T.pull.darkEpic=0; game.scouting=()=>false; const p=game.pull.w(-.6,0,.9); game.you.a.pos.copy(p); game.place1(game.you);
    const F=game.frame.bind(game); game.frame=()=>{}; /* only go() moves time: the page would run on while a picture is taken */ window.R_=()=>game.R.render(1/60, game.focusBall); window.go=(until,max=30)=>{ let t=0; do { F(1/60); t+=1/60; if(Math.round(t*60)%8===0) R_(); } while(!until(t)&&t<max); R_(); return t; }; window.P=game.pull; })()`);
  for (const id of (process.env.ONLY || 'onigiri,puffer,eyeball,kitsune,koi').split(',')) {
    const s = await page.eval(
      `(async()=>{ const {BY,rarityIndex}=await import('/js/balls/catalogue.js'); game.save.coins=9; game.save.balls.length=1; P.force=['${id}']; game.keys={}; game.buy(); go(()=>P.phase==='coins'); P.push=.1; go(()=>P.phase==='crank'); game.keys.KeyE=1; go(t=>t>.85); return rarityIndex(BY['${id}'].rarity) })()`,
    );
    const snap = async (i, n) => want.includes(n) && shot(`${id}-${i}-${n}`);
    await snap(0, 'crank');
    await page.eval(
      `(()=>{ go(()=>P.phase==='show'); game.keys={}; ${s === 4 ? 'go(()=>P.cab.wink===1)' : `go(()=>P.cab.moodN==='${TELL[s]}')`}; go(t=>t>.28); })()`,
    );
    await snap(1, 'tell');
    await page.eval(
      `(()=>{ go(()=>P.phase==='squeeze'); go(t=>t>.4); game.keys.KeyE=1; go(()=>P.phase==='show'); game.keys={}; go(t=>t>.07); })()`,
    );
    await snap(2, 'burst');
    await page.eval('go(t=>t>.42)');
    await snap(3, 'burst5');
    await page.eval(`(()=>{ go(()=>P.letters.wt>.3||P.phase==='calm'); ${s === 4 ? 'go(t=>t>1.4)' : ''} })()`);
    await snap(4, 'name');
    await page.eval(
      `(()=>{ go(()=>P.phase==='calm'); go(t=>t>2); document.getAnimations().forEach(a=>a.finish()); R_(); })()`,
    );
    await snap(5, 'card');
    log(
      id,
      await page.eval(
        `(()=>{ const i=document.querySelector('#nm'); i.value='Test ball'; i.form.requestSubmit(); go(()=>!P.on); return game.mode })()`,
      ),
    );
  }
};
