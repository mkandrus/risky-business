// The rest of the game's life: a dare run, a scout's shot, a ball lost to the sea and to luck.
export default async ({ page, log }) => {
  await page.play();
  const j = async (n, c) => log(n + ': ' + JSON.stringify(await page.eval(c)).slice(0, 900));
  await j('gift', `(()=>{ const k=game.you; toss1({hits:['mural']}); run(.2); game.hurl(k,{x:3,y:0,z:9},1.2); const a=k.st; run(1.6); return [a,k.st,!!k.gift] })()`);
  await j('sea', `(()=>{ const k=game.you; toss1({hits:['mural']}); run(.2); Object.assign(k.b,{x:6,y:-8,z:38,vx:0,vy:-3,vz:2}); const s=[]; run(3,i=>{ if(i%30===0) s.push(k.st)}); return [s, game.ui.open] })()`);
  await j('dare run', `(()=>{ game.closeSheet?.(); if(!game.you.data) game.you.equip(game.save.balls.at(-1)); game.you.a.pos.set(0,0,1); run(.5); const r=dareRun({max:3}); return r })()`);
};
