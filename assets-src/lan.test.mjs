// Which address a phone is given (lan.mjs), with made-up computers.
//   node assets-src/lan.test.mjs
import { addresses, homely } from '../lan.mjs';
let bad = 0;
const ok = (n, v, x = '') => {
  if (!v) bad++;
  console.log((v ? 'ok   ' : 'FAIL ') + n, x);
};
const v4 = (address, internal = false) => ({ family: 'IPv4', address, internal });
const is = (n, nets, want) => {
  const got = addresses(nets).join();
  ok(n, got === want.join(), got);
};
is('nothing but the computer itself', { lo0: [v4('127.0.0.1', true)] }, []);
is('Wi-Fi', { lo0: [v4('127.0.0.1', true)], en0: [{ family: 'IPv6', address: 'fe80::1' }, v4('192.168.1.23')] }, ['192.168.1.23']); // prettier-ignore
is('Wi-Fi comes before a second card', { en7: [v4('192.168.2.5')], en0: [v4('192.168.1.23')] }, ['192.168.1.23', '192.168.2.5']); // prettier-ignore
is('virtual machines, VPNs and sharing are left out', { bridge100: [v4('192.168.64.1')], utun3: [v4('10.8.0.2')], vmnet8: [v4('172.16.99.1')], en0: [v4('10.0.0.12')] }, ['10.0.0.12']); // prettier-ignore
is('an office or a phone hotspot', { en0: [v4('172.20.10.3')] }, ['172.20.10.3']);
is('no network: the address a Mac makes up for itself is no use', { en0: [v4('169.254.10.1')] }, []);
is('a public address is not handed out', { en0: [v4('203.0.113.9')] }, []);
ok('homely', homely('192.168.0.4') && !homely('172.32.0.1') && !homely('100.64.0.1') && !homely('localhost'));
console.log(bad ? `${bad} failed` : 'all fine');
process.exit(bad ? 1 : 0);
