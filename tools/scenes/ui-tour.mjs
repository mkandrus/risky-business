// Every screen of the interface, on top of the real game.
//   node tools/look.mjs tools/scenes/ui-tour.mjs --size 1920x1080 --out previews/look/ui
// ONLY=bag,title in the environment takes just those pictures.
const only = (process.env.ONLY || '').split(',').filter(Boolean);
export default async ({ page, shot, wait, log }) => {
  const want = (n) => !only.length || only.some((q) => n.startsWith(q));
  const snap = async (n, ms = 380) => {
    if (!want(n)) return;
    await wait(ms);
    await shot(n);
  };
  await page.until('!!window.game && document.querySelector("#load")?.classList.contains("gone")');
  await wait(700);
  await snap('01-title');
  if (want('00')) {
    await page.eval(
      `game.ui.progress(.42,'Painting the houses'); document.querySelector('#load').classList.remove('gone')`,
    );
    await snap('00-loading', 700);
    await page.eval(`game.ui.progress(1)`);
    await wait(600);
  }
  // first steps: no ball yet
  await page.eval(
    `(async()=>{ await import('/autoplay.js'); game.persist=()=>{}; game.quietUnlock=1; document.querySelector('#go').click(); run(.4) })()`,
  );
  await snap('02-first-steps', 900);
  await page.eval(
    `(async()=>{ const D=game.world.disp.position; game.save.coins=3; game.you.a.pos.set(D.x-1.1,0,D.z); run(.2); })()`,
  );
  await snap('03-machine');
  if (want('04')) {
    await page.eval(
      `(async()=>{ game.press({code:'KeyE'}); const P=game.pull; game.keys={}; for(let t=0;t<900 && !document.querySelector('#nm');t++){ if(P.phase==='coins') P.push||=.1; game.keys=/crank|squeeze/.test(P.phase)?{KeyE:1}:{}; run(.1) } game.keys={}; run(.5) })()`,
    );
    await snap('04-name', 600);
    await page.eval(
      `(()=>{ const i=document.querySelector('#nm'); if(i){ i.value='Pickle'; i.form.requestSubmit(); } for(let t=0;t<60 && game.pull.on;t++) run(.1) })()`,
    );
    await snap('05-met', 300);
  }
  await page.eval(`(async()=>{ game.save.tut=1; game.tut=0; game.ui.sheet(''); game.mode='play'; if(game.show) game.show.visible=false;
    await demoBall({name:'Pickle',bond:32,landed:14,best:6.4,bestT:'off the mural, off the lamp post, and catch it behind the back',dream:'bell',scuffs:[{p:[0,1,0],r:.1,s:'the mural'},{p:[1,0,0],r:.1,s:'the kerb'}]});
    const {rollBall}=await import('/js/ball.js');
    for (const [s,n,st,b] of [[21,'Señor Rebote','pocket',74],[37,'Contessa','sea',12],[55,'Moon Two','pocket',3]]) { const q={...rollBall(s,'Valparaíso, Chile'),id:'q'+s,name:n,bond:b,state:st,landed:st==='sea'?4:0,bestT:'off the kerb and catch it',lostAt:'valparaiso'}; q.thumb=game.thumb(q); game.save.balls.push(q) }
    game.save.coins=7; game.save.stats={landed:23,bails:9,wins:2,run:140}; game.save.dares={[game.cf.dares[0][0]]:1};
    game.you.a.pos.set(0,0,1); game.yaw=Math.PI-.35; game.pitch=.02; game.ui.tick(20); game.ui.tick(20); run(1.2) })()`);
  await snap('06-play', 1300);
  // the same street once you know the moves: nothing but your ball. Then H, which brings every hint back
  if (want('06')) {
    await page.eval(
      `(async()=>{ const {hints:H}=await import('/js/ui/hints.js'); window.H=H; for(const k of 'wind green back cancel call dare arc switch bag catch jump ask sprint slide'.split(' ')) for(let i=0;i<5;i++) H.did(k); game.juno.a.pos.set(-5,0,-3); game.teo.a.pos.set(4,0,-5); H.till={}; run(.2) })()`,
    );
    await snap('06-play-known', 700);
    await page.eval(`H.recall(); run(.2)`);
    await snap('06-play-recalled', 500);
    await page.eval(`H.s.n={}; H.all=0; run(.1)`);
  }
  if (want('07')) {
    await page.eval(`game.press({code:'Act'}); run(.42)`);
    await snap('07-aim', 60);
    await page.eval(`game.press({code:'KeyX'}); game.unpress({code:'Act'}); run(.4)`);
  }
  if (want('08')) {
    await page.eval(`game.press({code:'KeyC'}); game.call.hits.push('mural','lamp'); game.call.back=true; run(.2)`);
    await snap('08-call');
    await page.eval(`game.press({code:'KeyC'}); run(.3)`);
  }
  if (want('09')) {
    await page.eval(`(()=>{ game.call=game.you.call=null; run(.1); toss1({hits:['mural']}); run(.3); })()`);
    await snap('09-fly', 60);
    await page.eval(`fly(7)`);
    await snap('10-clean', 700);
    await page.eval(`game.ui.stamp('Getting to know each other','You can see further into its bounces now','big',9)`);
    await snap('10-level', 1600);
    await page.eval(`run(1); game.ui.stamp('Bail','Never hit the lamp post','bad',9)`);
    await snap('11-bail', 200);
    await page.eval(
      `game.ui.stampT=.01; run(.2); if(game.you.st!=='hand'){game.you.st='hand';game.you.sim=null;game.you.a.hold=1}`,
    );
  }
  if (want('12')) {
    await page.eval(
      `game.ui.stampT=.01; game.you.a.pos.set(0,0,1); game.call=game.you.call=null; game.startMatch([game.juno,game.teo]); run(.4)`,
    );
    await snap('12-match-start', 260);
    await page.eval(
      `game.match.players[0].letters=2; game.match.players[1].letters=4; game.match.players[2].letters=1; run(2.8)`,
    );
    await snap('13-match', 700);
    await page.eval(`game.dropMatch(); game.ui.stampT=.01; run(.3)`);
  }
  if (want('14')) {
    await page.eval(`(()=>{ game.startRun(); game.run.score=140; game.streak=3; run(3.2); })()`);
    await snap('14-dare-run', 500);
    await page.eval(`game.endRun(); run(.2)`);
    await snap('15-run-over', 260);
    await page.eval(`game.ui.stampT=.01; run(.2)`);
  }
  if (want('16')) {
    // until the machine's own catalogue is in: four made-up balls of different kinds
    await page.eval(
      `(async()=>{ const B=await import('/js/ui/balls.js'); const D={Pickle:['rare',84,38,61,72,55,44,'boomerang'],'Señor Rebote':['common',46,81,58,24,37,88,'none'],Contessa:['epic',70,50,66,90,74,40,'feather'],'Moon Two':['legendary',91,22,48,66,95,30,'comet']};
      B.catalogue((b)=>{ const q=D[b.name]; return q&&{rarity:q[0],stats:{bounce:q[1],weight:q[2],grip:q[3],curve:q[4],speed:q[5],size:q[6]},ability:q[7],level:1} }); game.journal() })()`,
    );
    await snap('16-bag', 450);
    if (await page.eval(`!!document.querySelector('[role=tab]')`))
      for (const t of ['places', 'dares', 'settings', 'controls']) {
        await page.eval((t) => document.querySelector(`[data-tab=${t}]`).click(), t);
        await snap('16-bag-' + t, 220);
      }
    await page.eval(`game.closeSheet()`);
  }
  if (want('17')) {
    await page.eval(`game.askMatch(game.juno)`);
    await snap('17-letters');
    await page.eval(`game.lineUp()`);
    await snap('18-lineup');
    await page.eval(`game.closeSheet()`);
  }
  if (want('19')) {
    await page.eval(`(async()=>{ const F=[]; for(let i=0;i<60;i++) F.push(game.rec[Math.min(i,game.rec.length-1)]); const k=game.you; k.shown={hits:['mural','lamp'],back:true};
      game.rec=F; const L=game.tapeLabel(k,9.2), snapIt=()=>{ game.R.render(0,game.focusBall); return game.grab() }; const A=snapIt(); game.yaw+=2; game.closeSheet(); run(.5); const B=snapIt(); await game.keepTape(L, A); await new Promise(r=>setTimeout(r,20)); k.shown={hits:['mural']}; await game.keepTape(game.tapeLabel(k,12.4), B); await game.shelf(); })()`);
    await snap('19-tapes', 700);
    await page.eval(`game.closeSheet()`);
  }
  if (want('20')) {
    await page.eval(`game.ui.tape(true,'23 DEC 2026  0:04:12')`);
    await snap('20-replay');
    await page.eval(`game.ui.tape(false)`);
  }
  if (want('21')) {
    await page.eval(`(()=>{ const b=game.you.data; game.farewell(b,'sea',false) })()`);
    await snap('21-goodbye');
    await page.eval(`game.ui.sheet('')`);
  }
  if (want('22')) {
    await page.eval(`game.ui.usePad(true); run(.2)`);
    await snap('22-pad');
    await page.eval(`game.ui.usePad(false); run(.1)`);
  }
};
