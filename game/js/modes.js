// The rules of each way to play, in one table. Freeplay is also what holds online and among several people at one computer. Code that depends on them asks game.rules, never which mode it is.
//
//   lose      a ball can be gone for good: the sea, a gutter, a tire, somebody's pocket. Otherwise it comes home
//   search    a ball you miss lies where it stopped until you find it. Otherwise it is thrown back to you
//   journeys  other towns are a trip: the line, the baggage hall, a stranger with your ball. Otherwise you are simply there
//   luck      the world may give a lost ball back
//   story     what you do together counts: getting to know each other, dreams, chalk, tokens, balls that wait in a town
//   coins     you earn them
//   fares     other towns have to be paid for, once (fares.js)
//   shy       a ball that hardly knows you stays behind when you travel
//   sigs      character signature moves (R) are on
//
// A rule says what holds, not who works it out. `if (this.net)` stays where the reason is technical: online every body and ball belongs to
// the shared simulation (net/), so whatever moves one from outside must keep away. Before a rule can be on online, its code has to live in there.
// What a single ball may do is on the ball: `house` is one of the family's, which is never lost and has no story in any mode.
export const RULES = {
  adventure: {
    lose: true,
    search: true,
    journeys: true,
    luck: true,
    story: true,
    coins: true,
    fares: true,
    shy: true,
    sigs: false,
  },
  freeplay: {
    lose: false,
    search: false,
    journeys: false,
    luck: false,
    story: false,
    coins: false,
    fares: false,
    shy: false,
    sigs: true,
  },
};
export const rulesOf = (game) => RULES[game.net || game.save?.free ? 'freeplay' : 'adventure'];
