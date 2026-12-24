// The balls and the machine outside the ceremony: every rarity in the street at 4 m and 8 m, the bag, no coins, a full bag, learning
// a trick, a goodbye, a pull that was cut off by a reload, and one press hurrying the show. TOWN=bangkok changes the place.
export default async ({ page, shot, log }) => {
  await page.play();
  if (process.env.TOWN) {
    await page.eval(`(async()=>{ const s=game.save; s.town='${process.env.TOWN}'; })()`);
    log('town', await page.eval('game.town?.id||game.save.town'));
  }
  await page.eval(`(async()=>{ window.O=await import('/js/balls/odds.js'); window.B=await import('/js/ball.js'); game.scouting=()=>false;
    window.F=game.frame.bind(game); game.frame=()=>{}; window.go=(s)=>{ for(let i=0;i<s*60;i++){ F(1/60); } game.R.render(1/60,game.focusBall); };
    window.until=(f,m=40)=>{ let t=0; while(!f()&&t<m){ F(1/60); t+=1/60 } game.R.render(1/60,game.focusBall); return +t.toFixed(2) }; })()`);
  // five in a row, commons at the left, legendaries at the right, in front of the camera
  await page.eval(`(()=>{ const ids=['onigiri','slice','puffer','eyeball','kitsune','koi','dragon','summer'], c=game.R.cam; window.row=ids.map(id=>{ const m=new B.BallMesh(game.R, O.makeBall(id,{seed:9})); game.R.scene.add(m); m.aura&&(m.aura.on=true); return m });
    window.place=(D)=>{ const V=c.position.constructor, f=new V(), r=new V(1,0,0).applyQuaternion(c.quaternion); c.getWorldDirection(f); for(let i=0;i<40;i++){ row.forEach((m,k)=>{ m.position.copy(c.position).addScaledVector(f,D).addScaledVector(r,(k-3.5)*D*.1); m.frame(1/60,c,720) }); } game.R.render(1/60); }; })()`);
  for (const D of [4, 8]) {
    await page.eval(`place(${D})`);
    await shot(`play-${D}m`);
  }
  await page.eval('row.forEach(m=>m.parent.remove(m))');
  log(
    'no coins',
    await page.eval(
      `(()=>{ game.save.coins=0; const p=game.pull.w(-.6,0,.9); game.you.a.pos.copy(p); game.place1(game.you); game.buy(); return game.pull.on })()`,
    ),
  );
  log(
    'full bag',
    await page.eval(
      `(()=>{ const s=game.save; s.coins=9; while(game.pull.room()>0) s.balls.push(O.makeBall('slice',{seed:s.balls.length})); game.buy(); const on=game.pull.on; s.balls.length=1; return on })()`,
    ),
  );
  log(
    'skipped legendary, seconds',
    await page.eval(
      `(()=>{ const P=game.pull; P.force=['koi']; game.keys={}; game.buy(); until(()=>P.phase==='coins'); P.push=.1; until(()=>P.phase==='crank'); game.keys.KeyE=1; until(()=>P.phase==='show'); game.keys={}; let t=0; while(P.phase!=='calm'&&t<60){ if(P.phase==='squeeze') game.keys.KeyE=1; else { game.keys={}; if(Math.round(t*60)%20===0) P.press('KeyE'); } F(1/60); t+=1/60 } return +t.toFixed(2) })()`,
    ),
  );
  // nobody names a ball but the player. First everything that must not keep it, then the names to tap
  const card = () =>
    page.eval(
      `(()=>{ const i=document.querySelector('#nm'), k=document.querySelector('.gift .hot'), a=document.activeElement; return JSON.stringify({ kept:game.save.balls.length-n0, pending:game.save.pending?.map(b=>b.name), box:i?.value, grey:i?.placeholder, dim:k?.getAttribute('aria-disabled'), shake:i?.classList.contains('shake'), at:a.id||a.textContent }) })()`,
    );
  const say = async (what, code) => {
    await page.eval(code);
    log(what, await card());
  };
  await say('card opens', `(()=>{ window.n0=game.save.balls.length; until(()=>document.querySelector('#nm')); })()`);
  // the other pages paint paper under themselves, and strokes under their buttons. On the card that hides the ball
  const over = await page.eval(
    `JSON.stringify(['#sheet','#sheet .hot','#sheet [data-n]'].filter(q=>getComputedStyle(document.querySelector(q),'::before').display!=='none'))`,
  );
  if (over !== '[]') throw new Error('painted over the ball or the buttons: ' + over);
  await page.eval(`(()=>{ go(1.5); document.getAnimations().forEach(a=>a.finish()); })()`);
  await shot('play-card');
  await say('Keep, empty', `document.querySelector('.gift .hot').click()`);
  await say(
    'Keep, spaces',
    `(()=>{ const i=document.querySelector('#nm'); i.value='   '; i.oninput(); i.form.requestSubmit(); i.value=''; i.oninput(); })()`,
  );
  // a controller and nothing else: the page is given one, and the game reads it as it always does
  await page.eval(`(async()=>{ const {poll}=await import('/js/pads.js'); window.pad={connected:true,mapping:'standard',id:'test',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
    navigator.getGamepads=()=>[pad]; window.poke=(b)=>{ for(const v of [true,false]){ pad.buttons[b].pressed=v; poll(game,game.ui,1/60,()=>game.ui.el.querySelector('[data-a="close"]')?.click()); } }; document.querySelector('#nm').focus(); })()`);
  await say('pad: A on the empty box', 'poke(0)');
  await say('pad: B', 'poke(1)');
  await say('pad: down', 'poke(13)');
  await say('pad: right', 'poke(15)');
  await say('pad: A on a name', 'poke(0)');
  await shot('play-named');
  await say('pad: down to Keep', '(()=>{ for(let i=0;i<4;i++) poke(13) })()');
  await page.eval('poke(0); navigator.getGamepads=()=>[]; until(()=>!game.pull.on)');
  log(
    'kept with a name from the player',
    await page.eval(
      `(()=>{ const b=game.save.balls.at(-1); return JSON.stringify([game.mode,b.kind,b.name,game.save.coins,game.save.pending]) })()`,
    ),
  );
  // two at once, the game closed at the first card: both must wait, without a name, and only the named one is kept
  log(
    'closed in the middle of two',
    await page.eval(
      `(()=>{ const P=game.pull, S=game.save; S.coins=9; S.balls.length=1; P.force=['slice','onigiri']; game.keys={}; game.buy(); until(()=>P.phase==='coins'); P.press('KeyE'); go(.1); until(()=>P.phase==='coins'); P.push=.1; until(()=>P.phase==='crank'); game.keys.KeyE=1; until(()=>P.phase==='show'); game.keys={};
        const card=()=>{ let t=0; while(!(game.ui.open&&P.phase==='calm')&&t++<4000){ game.keys=P.phase==='squeeze'?{KeyE:1}:{}; F(1/60); } game.keys={}; }; card(); const saved=JSON.parse(JSON.stringify(S.pending)), out=[S.balls.length, saved.map(b=>b.name)];
        game.closeSheet(); P.end(); S.pending=saved; game.mode='play'; go(.5); out.push(S.balls.length); game.buy();
        for(const n of ['One','Two']){ card(); const i=document.querySelector('#nm'); i.form.requestSubmit(); out.push(S.balls.length); i.value=n; i.form.requestSubmit(); i.form.requestSubmit(); go(.2); } until(()=>!P.on); out.push(S.balls.slice(1).map(b=>b.name), S.pending||'none waiting'); return JSON.stringify(out) })()`,
    ),
  );
  log(
    'names to tap for the very first ball',
    await page.eval(
      `(()=>{ const S=game.save, b=S.balls.splice(0); game.pull.tag(O.makeBall('slice'),0); const n=[...document.querySelectorAll('[data-n]')].map(q=>q.dataset.n); game.closeSheet(); S.balls.push(...b); return JSON.stringify([n, document.querySelector('#nm')?.value]) })()`,
    ),
  );
  await page.eval('game.journal()');
  await new Promise((r) => setTimeout(r, 900));
  await shot('play-bag');
  log(
    'goodbye',
    await page.eval(
      `(()=>{ game.ui.sheet(''); const b=O.makeBall('koi'); b.name='Gone'; b.thumb=game.thumb(b); game.save.balls.push(b); b.state='lost'; b.left=1; return game.missed(b) })()`,
    ),
  );
  await page.eval(`(()=>{ game.pull.photos(); game.mode='play'; game.pull.force=['slice']; game.buy(); go(1.4) })()`);
  await shot('play-photo');
};
