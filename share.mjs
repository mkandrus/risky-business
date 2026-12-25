// Play with somebody far away, in private places too: gives them a link that leads straight to this computer.
//   node share.mjs        start sharing (needs Tailscale with Funnel allowed)
//   node share.mjs off    stop
// Nothing is uploaded: friends load the game from here while serve.mjs runs. A private place opens only with the key in the link
import fs from 'node:fs';
import crypto from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
const port = process.env.PORT || '5218',
  file = 'game/local/share.json';
if (process.argv[2] === 'off') {
  spawnSync('tailscale', ['funnel', '--https=443', 'off'], { stdio: 'inherit' });
  fs.rmSync(file, { force: true });
  console.log('Sharing is off. Old links no longer open anything.');
  process.exit();
}
const run = spawnSync('tailscale', ['funnel', '--bg', port], { stdio: 'inherit' });
if (run.status) process.exit(run.status || 1);
const name = JSON.parse(execFileSync('tailscale', ['status', '--json'], { maxBuffer: 1e8 })).Self.DNSName.replace(
  /\.$/,
  '',
);
fs.mkdirSync('game/local', { recursive: true });
fs.writeFileSync(file, JSON.stringify({ url: `https://${name}`, key: crypto.randomBytes(18).toString('base64url') }), {
  mode: 0o600,
});
console.log('Sharing. The link is on the page of your room: in the living room "Copy link for far away", otherwise "Copy link".');
console.log('Stop with: node share.mjs off');
