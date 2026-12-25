// https for the home network. An iPhone or a Safari treats a plain http page as unsafe and runs its program without the compiler: this game then
// runs some 50 times slower (WebKit's "Enhanced Security", bugs.webkit.org 324968; measured here on 25 December 2026). Over https it doesn't.
// Nobody gives out certificates for a home address, so this computer makes its own. A phone has never heard of it and asks once whether to go on.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const DAY = 864e5;
/** is this certificate still good for a while, for all these addresses? */
export const fits = (cert, ips) => {
  try {
    const c = new crypto.X509Certificate(cert);
    return Date.parse(c.validTo) > Date.now() + 7 * DAY && ips.every((a) => c.checkIP(a));
  } catch {
    return false;
  }
};
/** { key, cert } for these addresses, or null when this computer can't make one. Kept in dir, so a phone that said yes isn't asked again */
export function certificate(dir, ips) {
  const k = path.join(dir, 'key.pem'),
    c = path.join(dir, 'cert.pem');
  try {
    if (!(fs.existsSync(k) && fs.existsSync(c) && fits(fs.readFileSync(c), ips))) {
      fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
      execFileSync(
        fs.existsSync('/usr/bin/openssl') ? '/usr/bin/openssl' : 'openssl',
        [
          ...['req', '-x509', '-newkey', 'rsa:2048', '-sha256', '-nodes', '-days', '390', '-keyout', k, '-out', c],
          ...['-subj', '/CN=Risky Business at home'],
          ...['-addext', `subjectAltName=${ips.map((a) => 'IP:' + a).join(',')}`],
          ...['-addext', 'extendedKeyUsage=serverAuth'],
        ],
        { stdio: 'ignore', timeout: 20000 },
      );
      fs.chmodSync(k, 0o600);
    }
    return { key: fs.readFileSync(k), cert: fs.readFileSync(c) };
  } catch {
    return null;
  }
}
/** does this browser need https to be fast? Everything on an iPhone or iPad, and Safari on a Mac. Chrome and Android don't, and are spared the question */
export const slowOnHttp = (agent = '') =>
  /iPhone|iPad|iPod/.test(agent) ||
  (/Macintosh/.test(agent) && /Version\/\S+ .*Safari/.test(agent) && !/Chrom/.test(agent));
