// The two hands look as different as they can: the short one is fat and red,
// the long one is thin and blue. Drawn pointing at 12, from the middle (0, 0).
export const ShortHand = (props) => <g {...props}>
  <path data-hand="hour" d="M-8 9V-25H-15L0-45 15-25H8V9Q0 15-8 9Z" fill="#e11d48" stroke="#fff" strokeWidth="2.5" strokeLinejoin="round" />
</g>;
export const LongHand = (props) => <g {...props}>
  <path data-hand="minute" d="M-2.5 14V-54H-8L0-68 8-54H2.5V14Z" fill="#0284c7" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" />
</g>;
// One hand by itself, for a card or a label.
export const HandPicture = ({ hand }) => <svg className="tt-hand" viewBox="-20 -72 40 90" aria-hidden="true">{hand === 'hour' ? <ShortHand /> : <LongHand />}</svg>;
