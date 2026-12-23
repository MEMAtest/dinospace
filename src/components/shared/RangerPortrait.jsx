export default function RangerPortrait({look,scarf}) {
  return <svg viewBox="0 0 80 80" aria-hidden="true">
    <circle cx="40" cy="41" r="37" fill="#ffda7b"/>
    <ellipse cx="40" cy="69" rx="23" ry="10" fill="#1a7662"/>
    <ellipse cx="40" cy="39" rx="26" ry="26" fill={['#9f5737','#633629','#ffcb97'][look%3]}/>
    <path d="M13 39Q6 0 42 8Q71 7 67 37L58 25Q34 32 19 25Z" fill="#372434"/>
    <path d="M12 26Q14 -2 43 3Q65 3 69 26Z" fill={look<3?'#ffd546':'#49ceaa'}/>
    <path d="M4 26H75" stroke={look<3?'#e99d32':'#07988e'} strokeWidth="7" strokeLinecap="round"/>
    {[29,51].map(x=><g key={x}><ellipse cx={x} cy="40" rx="4" ry="6" fill="#211927"/><circle cx={x+1} cy="38" r="1.6" fill="white"/></g>)}
    <path d="M34 51Q40 57 46 51" stroke="#471f28" strokeWidth="3" strokeLinecap="round" fill="none"/>
    <path d="M19 59Q40 66 61 59L57 69L68 77L53 79L49 71Q28 76 19 67Z" fill={scarf} stroke="#fff" strokeWidth="1.5"/>
  </svg>;
}
