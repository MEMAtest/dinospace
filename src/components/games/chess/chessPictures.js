// The little pictures of the chess pieces and of who plays, made beforehand by scripts/chess/pictures.js.
const files = import.meta.glob('../../../assets/chess/*.webp', { eager: true, import: 'default', query: '?url' }),
  of = (name) => files[`../../../assets/chess/${name}.webp`],
  set = (look) =>
    Object.fromEntries([...'wb'].flatMap((side) => [...'pnbrqk'].map((type) => [side + type, of(`${look}-${side}${type}`)])));

const SETS = Object.freeze({ toy: set('toy'), classic: set('classic') });
export const chessPictures = (me) => ({
  ...SETS.toy,
  star: of('star'),
  gate: of('gate'),
  dino: of('dino'),
  owl: of('owl'),
  me: of(me),
  friend: of(me === 'askia' ? 'amari' : 'askia'),
  sets: SETS,
});
