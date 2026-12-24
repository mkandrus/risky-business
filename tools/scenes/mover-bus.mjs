// The 802 stands and waits for somebody in its lane, goes on when they step aside, and the ride on the roof of the cable car up to its station.
//   node tools/look.mjs tools/scenes/mover-bus.mjs --out previews/mover/bus --size 1280x720
import { setup } from './mover-lib.mjs';
export default async (o) => {
  const { page, shot, log } = o;
  await setup(o);
  const how = async (n) =>
    log(
      n +
        ' ' +
        JSON.stringify(
          await page.eval(
            `(()=>{const w=game.world,t=game.sim.t,b=w.poses.bus(t),c=w.poses.ascensor(t),p=game.me.p,f=(v)=>+v.toFixed(2);return{t:f(t),bus:b&&f(b.z),go:f(w.lane.go),held:w.lane.held,drawn:[w.bus.visible,f(w.bus.position.z)],car:[f(c.y),f(c.z)],p:[f(p.x),f(p.y),f(p.z)],mode:p.mode}})()`,
          ),
        ),
    );
  // in the lane, looking at it, until it stands
  await page.eval(
    `at(-11,-0.15,4,0); for(let i=0;i<400&&!(game.world.lane.go===0);i++) go(.1,{}); game.pitch=-.03; go(.6,{})`,
  );
  await how('waits');
  await shot('waits');
  await page.eval(
    `(()=>{const R=game.R;game.world.lane;window.side=(e,t,f)=>{const g=game.frame;game.frame=()=>{};R.cam.position.set(...e);R.cam.up.set(0,1,0);R.cam.lookAt(...t);R.setLens(f,0);R.render(.016,null);game.frame=g}})()`,
  );
  await page.eval(`side([-4.6,1.9,4.4],[-11,1.2,8],62)`);
  await shot('waits-side');
  await page.eval(`game.yaw=-1.57; go(1.2,{KeyD:0,KeyW:1}); go(1.5,{})`);
  await how('goes on');
  // on the roof of the car
  await page.eval(
    `for(let i=0;i<900;i++){const c=game.world.poses.ascensor(game.sim.t);if(c.vz<0&&c.z<2)break;go(.1,{})} (()=>{const c=game.world.poses.ascensor(game.sim.t);at(c.x,c.y+3.1,c.z,Math.PI)})(); for(let i=0;i<400&&game.world.poses.ascensor(game.sim.t).vz;i++)go(.1,{}); go(1,{})`,
  );
  await how('top');
  await shot('top');
  await page.eval(`side([8.6,9.6,-6.4],[13.2,7.4,-15.4],58)`);
  await shot('top-side');
  log('page errors: ' + (page.errors.length ? page.errors.join(' | ') : 'none'));
};
