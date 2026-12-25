// Do the pull's own colours reach the screen as asked for, is there any grain, and is the whole street back afterwards?
// Patches made with the pull's shader are held in front of the camera on the name card's screen and read back.
const HEX = ['#fff1d6','#fff6e0','#ffd08a','#ffd56b','#ff7a59','#e8431f','#e8447a','#8fe3cf','#1fa3b4','#15508c','#3a5fcd','#6793e6','#5b3a92','#2f2769','#1e1b45']; // prettier-ignore
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(`(()=>{ game.scouting=()=>false; const p=game.pull.w(-.6,0,.9); game.you.a.pos.copy(p); game.place1(game.you);
    const F=game.frame.bind(game); game.frame=()=>{}; window.draw=()=>game.R.render(1/60, game.focusBall); window.P=game.pull;
    window.go=(f,m=40)=>{ let t=0; do { F(1/60); t+=1/60; if(Math.round(t*60)%8===0) draw(); } while(!f(t)&&t<m); draw(); };
    window.seen=()=>{ const s=new Set(); game.R.scene.traverseVisible(o=>s.add(o)); return s; }; go(t=>t>1); window.was=seen(); })()`);
  await page.eval(`(()=>{ game.save.coins=9; P.force=['koi']; game.buy(); go(()=>P.phase==='coins'); P.push=.1; go(()=>P.phase==='crank'); game.keys.KeyE=1; go(()=>P.phase==='show'); game.keys={};
    go(()=>P.phase==='squeeze'); game.keys.KeyE=1; go(()=>P.phase==='show'); game.keys={}; go(()=>P.phase==='calm'); go(t=>t>2); })()`);
  const rows =
    await page.eval(`(async()=>{ const {THREE}=await import('/js/render.js'), {flat}=await import('/js/ceremony/cabinet.js'), R=game.R, G=new THREE.Group(), H=${JSON.stringify(HEX)}, out=[];
    const px=(x,y,w=1,h=1)=>{ const gl=R.r.getContext(), W=gl.drawingBufferWidth, Q=gl.drawingBufferHeight, a=new Uint8Array(4*w*h); gl.readPixels(x*W|0,(1-y)*Q|0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a); return a; };
    H.forEach((h,i)=>{ const c=new THREE.Color().setRGB(...[1,3,5].map(k=>parseInt(h.slice(k,k+2),16)/255)), m=new THREE.Mesh(new THREE.PlaneGeometry(.2,.2), flat('uniform vec3 uC; void main(){ o=vec4(li(uC),1.); }',{uC:{value:c}},{depthTest:false})); m.renderOrder=1e6; m.frustumCulled=false; m.position.set((i%5-2)*.22,((i/5|0)-1)*-.22,0); G.add(m); });
    R.scene.add(G); R.cam.updateMatrixWorld(); G.position.set(0,0,-1.6).applyMatrix4(R.cam.matrixWorld); G.quaternion.copy(R.cam.quaternion); G.updateMatrixWorld(true); draw();
    const v=new THREE.Vector3(); H.forEach((h,i)=>{ R.project(G.children[i].getWorldPosition(v),v); const a=px(v.x,v.y,16,16), to=[1,3,5].map(k=>parseInt(h.slice(k,k+2),16)); let lo=[255,255,255],hi=[0,0,0]; for(let n=0;n<a.length;n+=4) for(let k=0;k<3;k++){ lo[k]=Math.min(lo[k],a[n+k]); hi[k]=Math.max(hi[k],a[n+k]); }
      out.push([h,'asked',to.join(),'seen',[...a].slice(0,3).join(),'off by',Math.max(...to.map((t,k)=>Math.abs(t-a[k]))),'spread in the patch',Math.max(...hi.map((q,k)=>q-lo[k]))]); });
    window.patch=G; return out })()`);
  await shot('ink');
  for (const r of rows) log(r.join('  '));
  log(
    'street hidden at the card:',
    await page.eval(`(()=>{ game.R.scene.remove(patch); return P.off?.length ?? 'no' })()`),
  );
  await page.eval(
    `(()=>{ document.querySelector('#nm').value='Test ball'; document.querySelector('#nm').form.requestSubmit(); go(()=>!P.on); go(t=>t>2.5); })()`,
  );
  log(
    'gone from the street after the pull:',
    await page.eval(
      `(()=>{ const now=seen(); return JSON.stringify([...was].filter(o=>!now.has(o)).map(o=>(o.name||o.type)+'<'+(o.parent?.name||o.parent?.type)).slice(0,20)) })()`,
    ),
  );
  log('draws 2.5 s after:', await page.eval(`(()=>{ draw(); return game.R.r.info.render.calls })()`));
  await shot('after');
};
