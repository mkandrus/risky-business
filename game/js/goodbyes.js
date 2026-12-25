// What is said when a ball is gone: how it happened, one or two things that only the two of you did, and a plain last line.
// How to write these: docs/WRITING.md. In short: only facts the game really has, "you" does the throwing and the caring, no jokes to get past
// the moment, no wisdom, no comfort, and nothing about what anybody feels.
// No drawing in here. catching.js shows the page.
import { storyOf } from './bond.js';
import { level } from './ui.js';
import { PLACES } from './places.js';
import { dreamOf } from './secrets.js';
const WORD = ['', 'once', 'twice', 'three times', 'four times', 'five times', 'six times', 'seven times', 'eight times', 'nine times'], // prettier-ignore
  times = (n) => WORD[n] || `${n} times`,
  town = (id) => PLACES[id]?.title || 'town',
  list = (l) => (l.length < 2 ? l[0] : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`),
  thing = (q) => q && q !== 'something';
/** things you two did that can be said now, the ones that matter most first. Two if you were close, and never two of the same kind.
 *  c: { how, place, dream (told and not come true, or null), fav, parent: ball or null } */
export function story(d, c) {
  const s = storyOf(d),
    close = level(d.bond),
    L = [];
  const say = (w, kind, t) => L.push({ w, kind, t });
  if (c.parent && c.parent.lostAt === c.place && c.parent.state === c.how)
    say(11, 'kin', `${c.parent.name} was lost here too. You had come back with its child.`);
  else if (c.parent) say(5, 'kin', `You got it with the token ${c.parent.name} left you.`);
  if (c.how === 'sea' && s.saved >= 2)
    say(10, 'saved', `You had pulled it out of the water ${times(s.saved)}. This time it was too far out.`);
  if (c.how === 'sea' && s.saved === 1) say(6, 'saved', 'Once before, you reached into the water and got it back.');
  if (c.dream && !d.dreamed)
    say(
      9,
      'dream',
      `It had told you what it wanted: ${c.dream}.${s.tries ? ` You tried for it ${times(s.tries)}.` : ''}`,
    );
  if (d.dreamed && dreamOf(d)) say(8, 'dream', `It once told you it wanted ${dreamOf(d).t}. You two did that.`);
  if (!d.dream && s.said && s.secret)
    say(7.5, 'dream', `There was a dream it hadn't told you yet. ${s.hint || ''}`.trim());
  if (c.fav) say(7, 'star', 'Of all your balls, this is the one you gave the star.');
  const here = s.shots.find((q) => q.place === c.place && q.danger >= 5);
  if (here) say(5.5, 'shot', `You once landed this in ${town(c.place)}, the two of you: ${here.t}.`);
  if (s.grate) say(6.2, 'care', 'It lay under a grate once. You found a hook and came back for it.');
  if (s.home) say(5.4, 'home', 'You took it back once, to see the machine it came from.');
  if (s.quiet?.mark) say(5.3, 'mark', s.quiet.mark.t);
  if (s.long > 25)
    say(5.2, 'care', `One time it rolled off, and you looked for ${Math.round(s.long)} seconds until you had it.`);
  if (s.waited) say(4.5, 'care', `You left it in ${town(s.waited)} once, and went back for it.`);
  if (s.stroll > 60)
    say(4 + Math.min(3, s.stroll / 100), 'walk', `You walked ${Math.round(s.stroll)} metres with it once, bouncing all the way.`); // prettier-ignore
  if (s.like > 0.8)
    say(4.4, 'met', "When it came out of the machine you couldn't stop pressing. It didn't have a name yet.");
  if (s.like !== undefined && s.like < 0.1 && close >= 2)
    say(6.5, 'met', `You shrugged when it came out of the machine. ${s.days > 1 ? `Then you played with it on ${s.days} different days.` : 'You took it along all the same.'}`); // prettier-ignore
  if (s.days > 1) say(4 + Math.min(3, s.days / 4), 'time', `You had it with you on ${s.days} different days.`);
  const been = Object.entries(s.places)
    .sort((a, b) => (a[1].first || 0) - (b[1].first || 0))
    .map(([id]) => town(id));
  if (been.length > 1) say(4.2, 'towns', `It had been with you in ${list(been)}.`);
  if (s.close?.length)
    say(3.6, 'near', `You nearly lost it once before, in ${town(s.close[s.close.length - 1].place)}.`);
  const marks = [...new Set((d.scuffs || []).map((q) => q.s))].filter(thing).slice(-2);
  if (marks.length) say(3.2, 'marks', `It had marks on it from ${list(marks)}.`);
  if (d.landed > 3) say(2.5, 'shot', `You landed ${d.landed} shots with it.`);
  if (close < 1)
    say(3.5, 'new', s.bounces > 20 ? `You had known it for ${s.bounces} bounces.` : 'You had only just got it.');
  L.sort((a, b) => b.w - a.w);
  const [a] = L,
    b = close >= 2 && L.find((q) => q.kind !== a.kind && q.w >= 4);
  return a ? [a.t, b?.t].filter(Boolean).join(' ') : `You had named it ${d.name}.`;
}
/** what you were doing. k: { kind: 'stroll' | 'dare' | 'match' | 'throw', danger, shot, n, lay } */
export function how(d, k = {}) {
  if (k.lay) return 'It was lying in the road, and you were still looking for it.';
  if (k.kind === 'stroll')
    return `You were walking along together.${k.n > 5 ? ` ${k.n} bounces, and then the next one went wide.` : ''}`;
  if (k.kind === 'dare') return 'You had taken a dare, and it was your throw.';
  if (k.kind === 'match') return 'You were playing for letters, and it was your throw.';
  if (k.shot) return `You said what you were going to do: ${k.shot}. Then you threw it.`;
  return k.danger >= 3
    ? 'It was a dangerous place to throw from, and you threw it.'
    : 'You threw it, and it kept going.';
}
/** the last line: where it began if you were close, or else the last thing it touched. gift: it went where it had wanted to go */
export function last(d, k = {}, gift) {
  if (gift) return level(d.bond) >= 3 ? 'You could have kept it. You took it there.' : 'You took it there yourself.';
  const n = d.got ? Math.floor((Date.now() - d.got) / 864e5) : -1,
    from = d.born ? `, out of the machine in ${town(d.born)}` : '',
    met = n < 0 ? '' : `You got it ${n < 1 ? 'today' : n < 2 ? 'yesterday' : `${n} days ago`}${from}.`;
  const touched = thing(k.touched) ? `The last thing it touched was ${k.touched}.` : '';
  return level(d.bond) >= 2 ? met || touched : touched || met;
}
