// Every signature sound through the game's own output (echo, limiter and all), as wav files, and the loudest sounds the game
// already has, in its folder compare/. Says the true peak of each: the wav itself stops at 1. Then, for loudness and a picture:
//   python assets-src/soundsheet.py <folder>     ONLY=steer,swap for some of them
import fs from 'node:fs';
const RATE = 48000,
  only = process.env.ONLY?.split(','),
  dir = process.env.WAV || 'previews/swarm/throwfx/sounds';
export default async ({ page, log }) => {
  await page.play();
  await page.eval(`(() => { let n = 0;
    // a fresh copy of audio.js whose speaker is a file. Its street noise and its tape loop stay off
    window.record = async (secs, f) => {
      // loaded before the switch is thrown: nothing of the running game may play in between
      const m = await import('/js/audio.js?take=' + ++n);
      const keep = [window.AudioContext, window.setInterval, window.setTimeout, AudioScheduledSourceNode.prototype.start];
      let A; window.AudioContext = function () { return (A = new OfflineAudioContext(2, ${RATE} * secs, ${RATE})); };
      window.setInterval = window.setTimeout = () => 0; AudioScheduledSourceNode.prototype.start = function () {};
      const own = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function () {};
      m.start();
      [window.AudioContext, window.setInterval, window.setTimeout, AudioScheduledSourceNode.prototype.start] = keep; AudioBufferSourceNode.prototype.start = own;
      await f(m); const b = await A.startRendering(), l = b.getChannelData(0), r = b.getChannelData(1), o = new Int16Array(l.length * 2);
      window.peak = 0; for (let i = 0; i < l.length; i++) window.peak = Math.max(window.peak, Math.abs(l[i]), Math.abs(r[i]));
      for (let i = 0; i < l.length; i++) { o[i * 2] = Math.max(-1, Math.min(1, l[i])) * 32767; o[i * 2 + 1] = Math.max(-1, Math.min(1, r[i])) * 32767; }
      let s = ''; const u = new Uint8Array(o.buffer); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
  })()`);
  const ids = [
      'steer',
      'swap',
      'freeze',
      'giant',
      'zip',
      'rewind',
      'volley',
      'ghost',
      'roller',
      'pinball',
      'bubble',
      'wall',
      'portal',
      'anchor',
    ].filter((q) => !only || only.includes(q)),
    takes = [
      ['now-catch', 1.6, `m.sfx.catch(2)`],
      ['now-bounce', 1.6, `m.bounce('plaster', 14, .065, 1, 0)`],
      ['now-tin', 1.6, `m.bounce('tin', 14, .065, 1, 0)`],
      ['now-big-catch', 1.6, `new (await import('/js/throwfx/sound.js')).Sound(m.parts).caught(2, 3, 3)`],
      ['now-hard-throw', 1.6, `new (await import('/js/throwfx/sound.js')).Sound(m.parts).release(17, 3)`],
      ['now-bell', 1.6, `m.bounce('bell', 14, .065, 1, 0)`],
      ['now-gong', 1.6, `m.bounce('gong', 14, .065, 1, 0)`],
      // the worst there can be: the ball rattles against it, and each stroke rings on under the next
      ...['bell', 'gong'].map((q) => [
        `now-${q}-x4`,
        2.4,
        `const A = m.parts().A, hit = () => m.bounce('${q}', 18, .065, 0, 0); hit(); for (const t of [.2, .4, .6]) A.suspend(t).then(() => { hit(); A.resume(); })`,
      ]),
      [
        'now-bell-in-tune',
        1.6,
        `m.bounce('bell', 14, .065, 1, 0); new (await import('/js/throwfx/sound.js')).Sound(m.parts).bounce(3, 14, 2, 1, 0, true)`,
      ],
    ];
  for (const id of ids)
    for (const part of /portal|anchor/.test(id) ? ['ready', 'throw', 'end'] : ['ready', 'throw'])
      takes.push([
        `${id}-${part}`,
        part === 'throw' ? 1.8 : 0.8,
        `(await import('/js/sigsound.js')).sigsound('${id}', '${part}', {}, m.parts())`,
      ]);
  takes.push([
    'three-at-once',
    2,
    `for (const [q, d, p] of [['${ids[0]}', 0, 0], ['${ids[1] || ids[0]}', 6, -.6], ['${ids[2] || ids[0]}', 10, .6]]) (await import('/js/sigsound.js')).sigsound(q, 'throw', { dist: d, pan: p }, m.parts())`,
  ]);
  fs.mkdirSync(dir + '/compare', { recursive: true });
  const over = [];
  for (const [name, secs, code] of takes) {
    const d = Buffer.from(await page.eval(`(record(${secs}, async (m) => { ${code} }))`), 'base64'),
      h = Buffer.alloc(44);
    h.write('RIFF', 0);
    h.writeUInt32LE(36 + d.length, 4);
    h.write('WAVEfmt ', 8);
    h.writeUInt32LE(16, 16);
    h.writeUInt16LE(1, 20);
    h.writeUInt16LE(2, 22);
    h.writeUInt32LE(RATE, 24);
    h.writeUInt32LE(RATE * 4, 28);
    h.writeUInt16LE(4, 32);
    h.writeUInt16LE(16, 34);
    h.write('data', 36);
    h.writeUInt32LE(d.length, 40);
    const peak = await page.eval('window.peak');
    log(name.padEnd(18), 'peak', peak.toFixed(2));
    if (peak >= 1) over.push(name);
    fs.writeFileSync(`${dir}/${/^(now|three)-/.test(name) ? 'compare/' : ''}${name}.wav`, Buffer.concat([h, d]));
  }
  log(over.length ? 'TOO LOUD, peak over 1: ' + over.join(', ') : `all ${takes.length} under 1`);
};
