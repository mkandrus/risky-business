// Which address on the home network to hand to a phone. A computer often has several: Wi-Fi, a cable, and made-up ones for virtual
// machines, VPNs or sharing its connection, which no phone in the room can reach.
/** an address that only exists inside a home, office or school */
export const homely = (a) => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)\d/.test(a);
const MADE_UP =
  /^(utun|tun|tap|ppp|bridge|vmnet|vboxnet|veth|docker|br-|awdl|llw|lo|zt|wg|vethernet|virtualbox|vmware|tailscale)/i;
/** the best first. nets: what os.networkInterfaces() says */
export function addresses(nets) {
  const found = [];
  for (const [name, list] of Object.entries(nets || {}))
    for (const a of list || []) {
      if ((a.family !== 'IPv4' && a.family !== 4) || a.internal || !homely(a.address) || MADE_UP.test(name)) continue;
      // en0 is a Mac's Wi-Fi (or a desktop's cable). 192.168 is what home routers hand out; 10 and 172 are more often something else
      const card = /^(en|eth|wl|wi-?fi|ethernet)/i.test(name) ? 0 : 1,
        nr = +(/\d+$/.exec(name)?.[0] ?? 9),
        range = a.address.startsWith('192.168.') ? 0 : a.address.startsWith('10.') ? 1 : 2;
      found.push({ a: a.address, rank: card * 1000 + range * 100 + nr });
    }
  return [...new Set(found.sort((x, y) => x.rank - y.rank).map((q) => q.a))];
}
