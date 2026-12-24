// The three ways to play, through the same events a person causes: keys and mouse, a gamepad, thumbs. Logs what each one did.
import { setup } from './mover-lib.mjs';
export default async (o) => {
  await setup(o);
  const { page, shot, log, wait } = o;
  const j = async (n, c) => log(n + ' ' + JSON.stringify(await page.eval(c)));
  // everything below: events in, state out. top: the highest and fastest seen since
  await page.eval(`window.key=(t,c)=>dispatchEvent(new KeyboardEvent('key'+t,{code:c,key:c,bubbles:true,cancelable:true}));
    window.watch=(s)=>{const r={y:0,v:0,modes:[],wind:0};run(s,()=>{const p=game.me.p;r.y=Math.max(r.y,+p.y.toFixed(2));r.v=Math.max(r.v,+Math.hypot(p.vx,p.vz).toFixed(1));r.wind=Math.max(r.wind,p.wind);if(!r.modes.includes(p.mode))r.modes.push(p.mode)});return r};
    window.fresh=()=>{at(0,0,1,1.2)}`);
  await j('keys: Space held', `(()=>{fresh();key('down','Space');const r=watch(1);key('up','Space');return r})()`);
  await j('keys: Space tapped', `(()=>{fresh();key('down','Space');run(.05);key('up','Space');return watch(1)})()`);
  await j('keys: W', `(()=>{fresh();key('down','KeyW');return watch(.7)})()`);
  await j('keys: W and Shift', `(()=>{fresh();key('down','KeyW');key('down','ShiftLeft');return watch(.9)})()`);
  await j(
    'keys: then Q',
    `(()=>{key('down','KeyQ');const r=watch(.3);for(const c of ['KeyQ','KeyW','ShiftLeft'])key('up',c);return r})()`,
  );
  await j(
    'view turned by 100 mouse counts, twice as many for 200',
    `(()=>{fresh();const a=game.yaw;game.turnCam(100,0);const b=game.yaw;game.turnCam(200,0);return [a-b,b-game.yaw]})()`,
  );
  // a gamepad that is not there
  await page.eval(`window.P={axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0})),mapping:'standard',connected:true,id:'stand-in',index:0};
    navigator.getGamepads=()=>[P]; import('/js/pads.js').then((m)=>{window.pads=m;window.padrun=(s,ax,on=[])=>{P.axes=ax;P.buttons.forEach((b,i)=>{b.pressed=on.includes(i);b.value=b.pressed?1:0});const r={y:0,v:0,modes:[],wind:0,yaw:game.yaw};run(s,()=>{pads.poll(game,game.ui,1/60,()=>{});const p=game.me.p;r.y=Math.max(r.y,+p.y.toFixed(2));r.v=Math.max(r.v,+Math.hypot(p.vx,p.vz).toFixed(1));r.wind=Math.max(r.wind,p.wind);if(!r.modes.includes(p.mode))r.modes.push(p.mode)});r.yaw=+(game.yaw-r.yaw).toFixed(2);return r}})`);
  await wait(100);
  await j('pad: resting, a little off centre', `(()=>{fresh();return padrun(.5,[.07,-.06,.05,.08])})()`);
  await j('pad: half forward', `padrun(.6,[0,-.55,0,0])`);
  await j('pad: full forward', `(()=>{fresh();return padrun(.7,[0,-1,0,0])})()`);
  await j('pad: full forward and ZL', `(()=>{fresh();return padrun(.9,[0,-1,0,0],[6])})()`);
  await j('pad: jump held', `(()=>{padrun(.3,[0,0,0,0]);fresh();return padrun(1,[0,0,0,0],[0])})()`);
  await j('pad: look right for half a second', `(()=>{fresh();return padrun(.5,[0,0,1,0])})()`);
  await j('pad: ZR', `(()=>{const r=padrun(.4,[0,0,0,0],[7]);return r})()`);
  await j(
    'pad: B lets go of it',
    `(()=>{padrun(.05,[0,0,0,0],[7,1]);const w=game.charge;padrun(.05,[0,0,0,0]);return [w,game.you.st]})()`,
  );
  // the ball's trick: a ball that has one, thrown, then L held
  await page.eval(`window.trick = (on, off) => { fresh(); if (game.me.st !== 'hand') { game.sim.give(game.me.slot, game.me.spec()); } game.me.b.kind = 5; game.me.b.lvl = 1; game.pitch = .3; game.press({ code: 'Act' }); run(.5); game.unpress({ code: 'Act' }); run(.45);
    const seen = []; const h = game.session.on?.((e) => e.type === 'ability' && seen.push(e.what)); const st = game.me.st; on(); run(.2); off(); run(.1); return { st, kind: game.me.b.kind, seen } }`);
  await j('pad: L in flight', `trick(() => { padrun(.2, [0,0,0,0], [4]) }, () => { padrun(.05, [0,0,0,0]) })`);
  // the signature move: a full meter, ready it, take it back, ready it, throw, set it off in the air. press(true) and press(false)
  await page.eval(`import('/js/sim/signature.js').then((S)=>{window.sigtest=(press)=>{fresh();const G=game;if(G.me.st!=='hand')G.sim.give(G.me.slot,G.me.spec());run(.2);
      S.setPlayer(G.sim,G.me.slot,{sig:'freeze'});const ev=[],off=G.session.on((e)=>e.slot===G.me.slot&&/^sig/.test(e.type)&&ev.push(e.type)),tap=()=>{press(true);run(.05);press(false);run(.05)};
      tap();const empty=ev.length;G.me.p.meter=1;run(.05);const hint=document.querySelector('#hint').textContent.includes('Freeze');tap();const on=G.me.p.sigOn;tap();const back=G.me.p.sigOn;
      press(true);press(false);run(.05);const short=G.me.p.sigOn;if(!short)tap();
      G.pitch=.3;G.press({code:'Act'});run(.5);G.unpress({code:'Act'});run(.35);tap();run(.1);off();G.me.p.meter=0;return {empty,hint,on,back,'on by a tap between two steps':short,ev:ev.join(' ')}}})`);
  await wait(100);
  await j('keys: R', `sigtest((d)=>key(d?'down':'up','KeyR'))`);
  await j(
    'pad: R',
    `sigtest((d)=>{P.buttons.forEach((b,i)=>{b.pressed=d&&i===5;b.value=b.pressed?1:0});pads.poll(game,game.ui,1/60,()=>{})})`,
  );
  await shot('pad');
  await page.eval(
    `P.connected=false;navigator.getGamepads=()=>[];run(.1,()=>pads.poll(game,game.ui,1/60,()=>{}));game.pad=null;game.keys={}`,
  );
  // thumbs
  await page.eval(`import('/js/touch.js').then((m)=>{window.thumbs=m.touchControls(()=>game,game.ui,()=>{});thumbs();
    window.tp=(e,t,x,y,id)=>{const el=typeof e==='string'?document.querySelector(e):e;el.setPointerCapture=()=>{};el.dispatchEvent(new PointerEvent('pointer'+t,{clientX:x,clientY:y,pointerId:id,pointerType:'touch',bubbles:true,cancelable:true}))}})`);
  await wait(100);
  await j(
    'touch: thumb up',
    `(()=>{fresh();tp('#touch','down',200,500,1);tp('#touch','move',200,440,1);return watch(.6)})()`,
  );
  await j('touch: past the rim', `(()=>{tp('#touch','move',200,400,1);return watch(.6)})()`);
  await j(
    'touch: other thumb looks',
    `(()=>{const a=game.yaw;tp('#touch','down',900,300,2);tp('#touch','move',1000,300,2);run(.05);return +(a-game.yaw).toFixed(2)})()`,
  );
  await j(
    'touch: jump while running',
    `(()=>{tp('#touch .jump','down',1100,650,3);const r=watch(.5);tp('#touch .jump','up',1100,650,3);return r})()`,
  );
  await shot('touch');
  await j(
    'touch: let go',
    `(()=>{tp('#touch','up',200,400,1);run(1);return +Math.hypot(game.me.p.vx,game.me.p.vz).toFixed(2)})()`,
  );
  await j(
    'touch: hold and let go of the ball',
    `(()=>{fresh();game.sim.give(game.me.slot,game.me.spec());run(.3);tp('#touch .act','down',1200,620,4);const r=watch(.5);tp('#touch .act','up',1200,620,4);run(.3);return [r.wind,game.you.st]})()`,
  );
  await j(
    'touch: the trick',
    `(()=>{const vis=()=>[!document.querySelector('#touch .trick').hidden,document.querySelector('#touch .trick').textContent];thumbs();const before=vis();const r=trick(()=>{thumbs();r0=vis();tp('#touch .trick','down',1100,600,5)},()=>tp('#touch .trick','up',1100,600,5));return {before,during:r0,...r}})()`,
  );
  await shot('touch-trick');
  await j(
    'touch: the star',
    `(()=>{const vis=()=>!document.querySelector('#touch .sig').hidden;thumbs();const without=vis();fresh();game.sim.give(game.me.slot,game.me.spec());run(.2);const r=sigtest((d)=>{thumbs();tp('#touch .sig',d?'down':'up',1200,460,6)});game.sim.give(game.me.slot,game.me.spec());run(.2);game.me.p.meter=1;run(.05);thumbs();const full=vis();tp('#touch .sig','down',1200,460,6);run(.05);tp('#touch .sig','up',1200,460,6);run(.05);thumbs();return {without,full,lit:document.querySelector('#touch .sig').classList.contains('lit'),...r}})()`,
  );
  await shot('touch-sig');
};
