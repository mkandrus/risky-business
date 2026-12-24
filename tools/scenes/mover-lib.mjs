// Shared by the mover scenes: put the player somewhere, press real keys, take a few pictures in a row.
export const setup = async ({ page, shot, log }) => {
  await page.play();
  await page.eval(
    `for (const k of [game.juno, game.teo]) k.a.pos.x += 0; game.ui.say = () => {}; document.querySelector('#say').className = ''`,
  );
  // time stands still between pictures: only run() moves the game on, so rows of pictures are evenly spaced
  await page.eval(
    `(()=>{const f=game.frame,r=run;let on=0;game.frame=function(dt){if(on)f.call(this,dt)};window.run=(...a)=>{on++;try{return r(...a)}finally{on--}}})()`,
  );
  await page.eval(`window.at=(x,y,z,yaw)=>{Object.assign(game.me.p,{x,y,z,vx:0,vy:0,vz:0,yaw,look:yaw});game.me.a.pos.set(x,y,z);game.yaw=yaw;game.pitch=0;game.keys={};game.session.cut(0);game.rig?.snap();run(.1)};
    window.go=(s,k,f)=>run(s,(i)=>{game.keys={...k};f?.(i)})`);
  const say = async (n) =>
    log(
      n +
        ' ' +
        JSON.stringify(
          await page.eval(
            `({mode:game.me.p.mode,p:[game.me.p.x,game.me.p.y,game.me.p.z].map(v=>+v.toFixed(2)),v:+Math.hypot(game.me.p.vx,game.me.p.vz).toFixed(1),len:+game.rig.len.x.toFixed(2)})`,
          ),
        ),
    );
  const seq = async (n, k, step, count) => {
    for (let i = 0; i < count; i++) {
      await page.eval(`go(${step}, ${JSON.stringify(k)})`);
      await shot(`${n}-${i}`);
      await say(`${n}-${i}`);
    }
  };
  // run from a place until just before something happens (tick n; a jump at tick j), then a row of pictures
  const from = async (n, [x, z, yaw, tick, jump], step = 0.12, count = 4) => {
    await page.eval(
      `at(${x},0,${z},${yaw}); game.keys={KeyW:1}; go(${Math.max(0.1, tick / 60 - 0.2)},{KeyW:1},(i)=>{game.keys.sprint=i>12?1:0;game.keys.jump=i>=${jump}&&i<${jump + 20}?1:0})`,
    );
    await seq(n, { KeyW: 1, sprint: 1 }, step, count);
  };
  return { seq, from, say };
};
