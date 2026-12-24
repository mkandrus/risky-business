// 50 swaps as fast as a key can go and 50 with a look in between: does everybody really stand there, is a blank picture ever shown,
// does WebGL complain, and what stays behind in memory once the screen is closed.
//   node tools/look.mjs tools/scenes/ui-swaps.mjs --out previews/look/swaps
export default async ({ page, shot, wait, log }) => {
  await page.until('!!window.game && document.querySelector("#load")?.classList.contains("gone")');
  // after every picture: did WebGL complain, and is the canvas empty in nine places at once? A size that changes empties it too
  await page.eval(`(()=>{ game.persist=()=>{}; game.save.who=undefined;
    const R=game.R, gl=R.r.getContext(), was=R.render.bind(R), size=R.size.bind(R), px=new Uint8Array(4); let drawing=0;
    window.W={pictures:0,blank:0,sizes:0,sizesBetweenPictures:0,lost:0,errors:0};
    while(gl.getError());
    R.size=()=>{ W.sizes++; if(!drawing) W.sizesBetweenPictures++; return size() };
    R.r.domElement.addEventListener('webglcontextlost',()=>W.lost++);
    R.render=(...a)=>{ drawing=1; was(...a); drawing=0; W.pictures++; let e; while((e=gl.getError())) if(game.stage) W.errors++, W.what=e;
      let sum=0; for(const x of [.1,.5,.62]) for(const y of [.04,.5,.96]){ gl.readPixels(gl.drawingBufferWidth*x|0,gl.drawingBufferHeight*y|0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px); sum+=px[0]+px[1]+px[2] }
      if(sum<40) W.blank++; };
    window.mem=()=>{ const i=R.r.info; return JSON.stringify({geometries:i.memory.geometries,textures:i.memory.textures,programs:i.programs.length,heapMB:Math.round(performance.memory.usedJSHeapSize/1e6),...W}) };
    window.flick=(n,ms)=>(async()=>{ let ok=0; for(let i=0;i<n;i++){ const was=document.querySelector('.names [aria-current=true]').dataset.who;
      document.querySelector('.pick').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true,cancelable:true})); await new Promise(r=>setTimeout(r,ms));
      const now=document.querySelector('.names [aria-current=true]').dataset.who; if(now!==was && (ms<100 || game.stage.figure?.person.id===now)) ok++; } return ok })() })()`);
  log('before    ' + (await page.eval('mem()')));
  await page.eval(`document.querySelector('#go').click()`);
  let bad = 0;
  const run = async (n, ms, what) => {
    const ok = await page.eval(`flick(${n},${ms})`);
    if (ok !== n) bad++;
    log(`${ok} of ${n} ${what}  ${await page.eval('mem()')}`);
  };
  await run(50, 16, 'swaps at once, nobody built yet');
  await run(50, 16, 'fast swaps');
  await run(50, 250, 'swaps with a look: the right person stands there');
  await shot('after-150');
  await page.until('document.querySelectorAll(".face.drawn").length===12', 20000);
  log('everybody ' + (await page.eval('mem()')));
  await page.eval(`document.querySelector('.pickme').click()`);
  await wait(3500);
  log('closed    ' + (await page.eval('mem()')));
  const w = await page.eval('W');
  if (w.blank || w.sizesBetweenPictures || w.lost || w.errors || page.errors.length) bad++;
  log(bad ? 'WRONG' : 'every check passed');
  if (bad) process.exitCode = 1;
};
