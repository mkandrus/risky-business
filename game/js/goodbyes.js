// What is said when a ball is gone. The game knows how it happened and what you two went through, and picks the truest thing it can say.
// No drawing in here. catching.js shows the page.
import { storyOf } from './bond.js';
import { level } from './ui.js';
import { PLACES } from './places.js';
const n1 = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`,
  WORD = [
    '',
    'once',
    'twice',
    'three times',
    'four times',
    'five times',
    'six times',
    'seven times',
    'eight times',
    'nine times',
  ],
  times = (n) => WORD[n] || `${n} times`,
  TH = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'],
  town = (id) => PLACES[id]?.title || 'town';
/** the one thing worth saying about you two, truest first.
 *  c: { how, place, dream (told, or null), hints heard, fav, parent: ball or null, marks } */
export function story(d, c) {
  const s = storyOf(d),
    N = d.name,
    close = level(d.bond),
    L = [];
  const say = (w, t) => L.push([w, t]);
  if (c.how === 'sea' && s.saved >= 2)
    say(10, `You pulled it out of the water ${times(s.saved)}. Not the ${TH[s.saved] || 'last'} time.`);
  if (c.how === 'sea' && s.saved === 1)
    say(6, 'You had your arm in the water for it once before. This time it was too far.');
  if (c.dream && !d.dreamed)
    say(
      9,
      `It told you what it dreamed of: ${c.dream}. ${s.tries ? `You two tried ${times(s.tries)}.` : 'You never got round to it.'}`,
    );
  if (d.dreamed) say(8, 'Its dream had already come true. Not everybody can say that.');
  if (c.parent && c.parent.lostAt === c.place && c.parent.state === c.how)
    say(11, `${c.parent.name} went the same way, in the same place. It runs in the family.`);
  else if (c.parent) say(5, `It was all you had left of ${c.parent.name}.`);
  if (!d.dream && s.said && s.secret)
    say(7.5, `It had a dream. It never told you. You only know this much: ${s.hint || ''}`.trim());
  if (c.fav) say(7, 'It was your favorite, and it knew.');
  const here = s.shots.find((q) => q.place === c.place && q.danger >= 5);
  if (here) say(5.5, `This is the town where you two did it: ${here.t}. Nobody can take that one back.`);
  if (s.stroll > 60)
    say(
      4 + Math.min(3, s.stroll / 100),
      `You once walked ${Math.round(s.stroll)} metres together without letting it get away.`,
    );
  if (s.long > 25)
    say(5.2, `You once looked for it for ${Math.round(s.long)} seconds. You could have bought another. You didn't.`);
  if (s.waited) say(4.5, `You left it behind in ${town(s.waited)} once, and it waited.`);
  if (s.like > 0.8) say(4.4, 'You loved it before it had a name.');
  if (s.like !== undefined && s.like < 0.1 && close >= 2)
    say(6.5, 'You shrugged when you met it. Nobody is shrugging now.');
  if (s.days > 1) say(4 + Math.min(3, s.days / 4), `You played together on ${s.days} different days.`);
  if (s.grate)
    say(6.2, 'You had already hooked it out from under a grate once. The streets wanted it more than you knew.');
  if (s.secs > 180) say(2.8, `You had it with you for ${Math.round(s.secs / 60)} minutes, all told. It felt longer.`);
  if (close >= 1) say(1, 'Nobody else will notice that it is gone. You did, at once.');
  if (s.bounces > 60) say(3, `It bounced ${s.bounces} times beside you.`);
  if (d.landed > 3) say(2.5, `Together you landed ${n1(d.landed, 'shot')}.`);
  if (close < 1)
    say(
      3.5,
      s.bounces > 20
        ? `You hardly knew each other, but it did bounce ${s.bounces} times beside you.`
        : 'You had only just met.',
    );
  L.sort((a, b) => b[0] - a[0]);
  return L[0]?.[1] || `It was called ${N}.`;
}
/** how it happened. k: { kind: 'stroll' | 'dare' | 'match' | 'throw', danger, shot, n } */
export function how(d, k = {}) {
  if (k.lay) return 'It was only lying in the road, waiting for you to find it.';
  if (k.kind === 'stroll')
    return k.n > 5
      ? `You were only walking. ${k.n} bounces, and then one that went its own way.`
      : 'You were only walking.';
  if (k.kind === 'dare') return 'It was a dare. Somebody said you would not.';
  if (k.kind === 'match') return 'You played for letters, and it paid.';
  if (k.shot && k.danger >= 3) return `You said it out loud first: ${k.shot}.`;
  if (k.shot) return `It was an ordinary throw: ${k.shot}. It is always an ordinary throw.`;
  return k.danger >= 3 ? 'You threw it anyway.' : 'It was not even a dangerous throw.';
}
/** the last word. "You knew the risk" is only for when you did */
export function last(d, k = {}, gift) {
  const c = level(d.bond);
  if (gift)
    return c >= 3 ? 'You could have kept it. That is why it matters.' : 'It got what it wanted, and you let it.';
  if (k.kind === 'stroll') return 'Nobody did anything wrong. It is a ball. They go.';
  if ((k.danger ?? 0) >= 3)
    return c >= 3
      ? 'You knew the risk. So did it. That was the point of you two.'
      : 'You knew the risk. That was the point of it.';
  return c >= 2 ? 'There will be other balls. Not today.' : 'Balls come and go. This one went.';
}
/** one line for the passport */
export const epitaph = (d, k, c, gift) => `${gift ? '' : `${how(d, k)} `}${story(d, c)}`;
