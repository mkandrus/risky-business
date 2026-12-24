// Shared by the throwfx scenes: hold the game still between pictures, stand somewhere, aim at something, wind up to a power.
export const setup = async (page) => {
  await page.play();
  await page.eval(`(() => {
    const G = game, f = Object.getPrototypeOf(G).frame;
    window.still = true;
    // the page's own loop only repaints: time moves when a scene says so
    G.frame = function (dt) { if (!window.still) f.call(this, dt); };
    const draw = G.R.render;
    G.R.render = function (dt, b) { draw.call(this, window.still ? 0 : dt, b); };
    window.go = (s, each) => { window.still = false; run(s, each); window.still = true; };
    const S = document.createElement('style'); S.textContent = '#say,#hint,#task{display:none!important}'; document.head.append(S);
    G.ui.say = () => {}; G.noReplay = 1; G.tut = 0; G.save.tut = 1;
    window.stand = (x, z, y = 0) => { const k = G.you; G.keys = {}; if (G.charge >= 0) { G.cancel(); G.unpress({ code: 'Act' }); go(.1); }
      k.st = 'hand'; k.a.hold = 1; k.done = true; k.judge = null; k.a.pos.set(x, y, z); go(.3); };
    // turn until the reticle is on a point
    window.aimAt = (x, y, z) => { for (let n = 0; n < 5; n++) { const c = G.R.cam.position, dx = x - c.x, dy = y - c.y, dz = z - c.z;
      G.yaw = Math.atan2(dx, dz); G.pitch = Math.atan2(dy, Math.hypot(dx, dz)); go(.12); } };
    // hold the button until the power is there, keeping the aim on the point as the camera settles
    window.wind = (p, at, o = {}) => { G.lob = !!o.lob; G.press({ code: 'Act' }); let n = 0;
      const ai = () => { if (!at) return; const c = G.R.cam.position, dx = at[0] - c.x, dy = at[1] - c.y, dz = at[2] - c.z; G.yaw = Math.atan2(dx, dz); G.pitch = Math.atan2(dy, Math.hypot(dx, dz)); };
      window.still = false; while (G.pw < p && n++ < 200) { ai(); G.frame(1 / 60); } 
      if (o.hold) for (let i = 0; i < o.hold * 60; i++) { ai(); G.frame(1 / 60); }
      window.still = true; G.R.render(1 / 60, G.focusBall); return G.pw; };
    window.letgo = () => { G.unpress({ code: 'Act' }); };
    // a throw that is known to do the call, going through the same event as one by hand
    window.fire = (c) => { const v = toss1(c); if (v === 'none') return v; const k = G.you; G.tfx.begin({ slot: k.slot, type: 'throw', tick: G.sim.tick }); G.thrown(k); return v; };
    window.call = (hits, more = {}) => { const c = hits && { hits, back: false, spin: false, air: false, jump: false, into: null, sac: false, free: false, ...more }; G.call = G.you.call = c; G.zone = null; };
  })()`);
};
