// What fades in front of the camera: a friend half way, a friend nearly gone, two at once, and the post you stand behind.
import { setup } from './mover-lib.mjs';
export default async (o) => {
  await setup(o);
  const { page, shot, log } = o;
  await page.eval(
    `window.put=(k,x,z,yaw=0)=>{Object.assign(k.p,{x,y:0,z,vx:0,vz:0,yaw,look:yaw});k.a.pos.set(x,0,z);game.session.cut(k.slot)}`,
  );
  // hold them there, as far gone as we like, whatever the rules say
  const hold = async (n, a, t) => {
    await page.eval(`at(${a});run(.5)`);
    await page.eval(`(()=>{const c=game.rig.own,m=game.me.p,f=(k,u,s)=>{const dx=m.x-c.x,dz=m.z-c.z;put(k,c.x+dx*u-dz*s,c.z+dz*u+dx*s,Math.atan2(-dx,-dz))};
      f(game.juno,${t[0]},${t[1]});f(game.teo,${t[2]},${t[3]});run(${t[4]})})()`);
    await shot('veil-' + n);
    log(
      n +
        ' ' +
        JSON.stringify(
          await page.eval(
            `({gone:game.kids.filter(k=>k!==game.me).map(k=>+(k.gone||0).toFixed(2)),posts:game.posts.filter(p=>p.w>.05).map(p=>[+p.w.toFixed(2),+p.x.toFixed(1),+p.z.toFixed(1),p.parts?.map(q=>q.from.name+' '+q.tris.length)])})`,
          ),
        ),
    );
  };
  await hold('open', '0,0,1,2.6', [2.2, 0.3, 2.4, -0.5, 0.05]);
  await hold('half', '0,0,1,2.6', [0.62, 0.02, 2.4, -0.5, 0.05]);
  await hold('most', '0,0,1,2.6', [0.62, 0.02, 2.4, -0.5, 0.1]);
  await hold('two', '0,0,1,2.6', [0.62, 0.05, 0.4, -0.05, 0.05]);
  await hold('after', '0,0,1,2.6', [2.2, 0.3, 2.4, -0.5, 0.8]);
  // the moment a post is half way
  await hold('pole-half', '8.2,0,5.6,-2.4', [2.6, 0.5, 2.8, -0.5, 1]);
  await page.eval('for(const p of game.posts)p.w=0; run(.1)');
  await shot('veil-pole-half');
  await hold('pole', '-7.4,0,5.4,2.1', [2.6, 0.5, 2.8, -0.5, 1]);
  await hold('pole2', '8.2,0,5.6,-2.4', [2.6, 0.5, 2.8, -0.5, 1]);
};
