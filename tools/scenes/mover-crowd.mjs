// Friends in the way: you wind up in a corner with two of them on top of the camera. Then a high throw.
import { setup } from './mover-lib.mjs';
export default async (o) => {
  await setup(o);
  const { page, shot, log } = o;
  const near = (n) =>
    page
      .eval(
        `(()=>{const c=game.R.cam.position;return game.kids.filter(k=>k!==game.me).map(k=>[k.name,+Math.hypot(k.a.pos.x-c.x,k.a.pos.z-c.z).toFixed(2),+(k.gone||0).toFixed(2),!!k.out])})()`,
      )
      .then((r) => log(n + ' ' + JSON.stringify(r)));
  await page.eval(
    `window.put=(k,x,z)=>{Object.assign(k.p,{x,y:0,z,vx:0,vz:0});k.a.pos.set(x,0,z);game.session.cut(k.slot)};at(8.2,0,5.9,-2.4);run(.5)`,
  );
  await page.eval(
    `(()=>{const c=game.rig.own;put(game.juno,c.x+.1,c.z);put(game.teo,(c.x+game.me.p.x)/2,(c.z+game.me.p.z)/2);run(.034)})()`,
  );
  await shot('crowd-0');
  await near('put there');
  await page.eval(
    `(()=>{const c=game.rig.own;put(game.juno,c.x+.1,c.z);put(game.teo,(c.x+game.me.p.x)/2,(c.z+game.me.p.z)/2);game.press({code:'Act'});run(.3)})()`,
  );
  await shot('crowd-1');
  await near('winding up, 0.3 s');
  await page.eval(`run(.7)`);
  await shot('crowd-2');
  await near('winding up, 1 s');
  await page.eval(`game.press({code:'KeyX'});run(.3);at(0,0,1,2.6);game.lob=true;game.press({code:'Act'});run(.8)`);
  await shot('crowd-lob');
  // where the highest point is in the picture: 0 the middle, 1 the top edge
  const top = () =>
    page.eval(
      `(()=>{const a=game.apex(),v=game.R.cam.position.clone().set(a.x,a.y,a.z).project(game.R.cam);return [+v.x.toFixed(2),+v.y.toFixed(2),+a.y.toFixed(2),Math.round(game.rig.own.fov)]})()`,
    );
  log('lob, 0.8 s: top at ' + (await top()));
  await page.eval('run(1)');
  await shot('crowd-lob2');
  log('lob, 1.8 s: top at ' + (await top()));
};
