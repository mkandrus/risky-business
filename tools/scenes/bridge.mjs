// The rules still work on top of the simulation: solver-aimed called shots, throws with real buttons, a match with a kid.
export default async ({ page, shot, log }) => {
  await page.play();
  const j = async (n, c) => log(n + ': ' + JSON.stringify(await page.eval(c)));
  await j('called shots', `(()=>{ const o=[]; for(let i=0;i<4;i++){ const r=toss1({hits:['mural']}); fly(7); o.push([r, game.you.st, game.you.judge?.i, document.querySelector('#stamp').innerText.replace(/\\n/g,' / ')]); run(1.2);} return o })()`);
  await j('by buttons', `(()=>{ const o=[]; for(let i=0;i<4;i++){ game.yaw=Math.PI-.1; game.pitch=.02; run(.3); const r=human({wobble:.05}); o.push([r.green,r.rel,r.pw,r.st,r.ev,r.stamp]); run(1.5) } return o })()`);
  await shot('bridge-play');
};
