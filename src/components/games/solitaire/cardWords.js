// What the owl says while the little ones play cards. One line, one recording.
export const SAY = Object.freeze({
  menu: 'Let’s play cards!',
  begin: 'Bring every card home, from one to six! Red goes on black, and black goes on red.',
  home: 'This card can go home!',
  on: 'Put this card over here!',
  turn: 'Turn some new cards!',
  back: 'We are stuck! Take a few moves back.',
  won: 'You did it! Every card is home!',
});
export const CARD_LINES = Object.freeze(Object.values(SAY));
export const sayHint = (hint) => (hint.turn ? SAY.turn : hint.back ? SAY.back : hint.to === 'home' ? SAY.home : SAY.on);
