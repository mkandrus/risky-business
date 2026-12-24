// What is drawn right after a pull, thing by thing: draw calls by part of the scene and by pass.
export default async ({ page, log, shot }) => {
  await page.play();
  await page.eval(`(()=>{ game.scouting=()=>false; const p=game.pull.w(-.6,0,.9); game.you.a.pos.copy(p); game.place1(game.you);
    const F=game.frame.bind(game); game.frame=()=>{}; const R=game.R; window.draw=()=>{ R.render(1/60, game.focusBall); return R.r.info.render.calls };
    window.go=(f,m=40)=>{ let t=0; while(!f(t)&&t<m){ F(1/60); t+=1/60; if(Math.round(t*60)%10===0) draw(); } return draw(); }; window.P=game.pull; })()`);
  log('before', await page.eval('go(t=>t>1)'));
  await page.eval(
    `(()=>{ game.save.coins=9; P.force=['koi']; game.buy(); go(()=>P.phase==='coins'); P.push=.1; go(()=>P.phase==='crank'); game.keys.KeyE=1; go(()=>P.phase==='show'); game.keys={}; go(()=>P.phase==='squeeze'); game.keys.KeyE=1; go(()=>P.phase==='show'); game.keys={}; })()`,
  );
  let most = 0;
  for (let i = 0; i < 8; i++) most = Math.max(most, await page.eval('go(t=>t>1)'));
  log('most in the entrance', most);
  await page.eval(
    `(()=>{ go(()=>document.querySelector('#nm')); document.querySelector('#nm').value='Test ball'; document.querySelector('#nm').form.requestSubmit(); go(()=>!P.on); })()`,
  );
  for (const t of [0.1, 0.5, 1, 2]) log('after', t, await page.eval(`go(t=>t>${t})`));
  await shot('calls');
  const rows = await page.eval(`(()=>{ const P=game.R.r, F=P.renderBufferDirect, T={}; draw();
    P.renderBufferDirect=function(cam,sc,g,m,o,gr){ const up=[]; for(let q=o;q&&q!==game.R.scene;q=q.parent) up.unshift(q.name||q.type); g.boundingSphere||g.computeBoundingSphere(); const k=up.slice(0,3).join('/')+(up.length>3?'/..'+up.length:'')+(true?' r '+g.boundingSphere.radius.toFixed(2)+' '+(m.name||m.userData?.kind||m.type):''), pass=cam.isPerspectiveCamera?0:cam.right>50?2:cam.far>100?1:3, e=T[k]||=[0,0,0,0]; e[pass]++; return F.apply(this,arguments); };
    draw(); draw(); P.renderBufferDirect=F; return Object.entries(T).sort((a,b)=>b[1].reduce((x,y)=>x+y)-a[1].reduce((x,y)=>x+y)).map(([k,v])=>[v.reduce((x,y)=>x+y)/2, 'eye,sun,far sun,above', v.map(n=>n/2).join(), k]); })()`);
  for (const r of rows.slice(0, 45)) log(r.join('  '));
};
