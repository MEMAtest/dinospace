import { memo } from 'react';
import jackDark from '../../../assets/cards/knight-dark.webp';
import jackRed from '../../../assets/cards/knight-red.webp';
import queenDark from '../../../assets/cards/queen-dark.webp';
import queenRed from '../../../assets/cards/queen-red.webp';
import kingDark from '../../../assets/cards/king-dark.webp';
import kingRed from '../../../assets/cards/king-red.webp';
import { INK, PIPS, RANKS, SUIT_PATHS, isUpsideDown, pipSize } from './cardArt.js';
import { isRed, rankOf, suitOf } from './cardRules.js';

const COURT = [
  [jackDark, jackRed],
  [queenDark, queenRed],
  [kingDark, kingRed],
];
const Sign = ({ suit, x, y, size, turned }) => (
  <path
    d={SUIT_PATHS[suit]}
    transform={`translate(${x} ${y}) rotate(${turned ? 180 : 0}) scale(${size / 100}) translate(-50 -50)`}
  />
);
// `plain`: for the little ones an ace is a 1.
const CardFace = memo(function CardFace({ card, plain = false }) {
  const [suit, rank] = [suitOf(card), rankOf(card)],
    red = Number(isRed(card));
  return (
    <svg className="sc-face" viewBox="0 0 250 355" aria-hidden="true" fill={INK[red]}>
      <text x="17" y="72" fontSize="78" letterSpacing={rank === 9 ? '-7' : '0'}>
        {plain && !rank ? '1' : RANKS[rank]}
      </text>
      <Sign suit={suit} x={205} y={47} size={54} />
      {rank < 10 ? (
        PIPS[rank].map(([x, y]) => (
          <Sign key={`${x}-${y}`} suit={suit} x={x} y={y} size={pipSize(rank)} turned={isUpsideDown(rank, y)} />
        ))
      ) : (
        <>
          <rect x="33" y="97" width="184" height="238" rx="12" fill="#e9dcc6" stroke="#b08a4e" strokeWidth="2.4" />
          <image href={COURT[rank - 10][red]} x="38" y="101" width="174" height="230" preserveAspectRatio="xMidYMax meet" />
        </>
      )}
    </svg>
  );
});
export default CardFace;
