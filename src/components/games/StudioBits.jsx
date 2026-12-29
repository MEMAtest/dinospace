import { memo, useId, useRef } from 'react';
import ColouringPicture from './ColouringPicture.jsx';
import { stampPath, TEXTURES } from '../../data/colouringEffects.js';
import { isSticker, STICKER_HALF } from '../../data/artStickers.js';
import { stickerUrl } from './art/stickerArt.js';

// Answers on lift as well as on click. A tablet can swallow the click for the
// tap that follows a drawing stroke, and long presses never send one.
export function Tap({ onTap, children, ...props }) {
  const press = useRef(null);
  return <button type="button" {...props}
    onPointerDown={(e) => { press.current = e.button === 0 ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null; }}
    onPointerCancel={() => { press.current = null; }}
    onPointerUp={(e) => {
      const from = press.current;
      press.current = null;
      if (from?.id === e.pointerId && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 24 && !e.currentTarget.disabled) onTap();
    }}
    onClick={(e) => { if (e.detail === 0) onTap(); }}
    onContextMenu={(e) => e.preventDefault()}>{children}</button>;
}

function Fill({ id, texture }) {
  return <pattern id={id} width={texture.width} height={texture.height} patternUnits="userSpaceOnUse" patternTransform="scale(.9)">
    {texture.dark && <path d={texture.dark} fill="none" stroke="#121c34" strokeOpacity=".5" strokeWidth={texture.line || 2.3} strokeLinecap="round"/>}
    {texture.light && <path d={texture.light} fill="none" stroke="#fffaee" strokeOpacity=".75" strokeWidth={texture.line || 2.3} strokeLinecap="round"/>}
    {texture.blobs && <path d={texture.blobs} fill="#121c34" fillOpacity=".45"/>}
    {texture.glints && <path d={texture.glints} fill="#fff"/>}
  </pattern>;
}

const ROUND = 'M32 4C49 4 60 16 60 32C60 49 49 60 32 60C15 60 4 49 4 32C4 16 15 4 32 4Z';
const HAIRY = `M${Array.from({ length: 40 }, (_, i) => {
  const angle = i * Math.PI / 20, radius = i % 2 ? 25 : 32;
  return `${(32 + radius * Math.cos(angle)).toFixed(1)} ${(32 + radius * Math.sin(angle)).toFixed(1)}`;
}).join('L')}Z`;

// A live sample of what the paint will really look like, in the chosen colour.
export function Sample({ colour, material, path, viewBox = '0 0 64 64', zoom = 1 }) {
  const id = useId().replaceAll(':', '');
  const texture = TEXTURES.find((item) => item.id === material && item.width);
  const shape = path || (material === 'fur' ? HAIRY : ROUND);
  return <svg viewBox={viewBox} aria-hidden="true">
    <defs>
      {texture && <Fill id={`${id}-m`} texture={texture}/>}
      <radialGradient id={`${id}-g`} cx="32%" cy="24%" r="75%">
        <stop offset="0" stopColor="#fff" stopOpacity={material === 'shiny' || material === 'metal' ? .85 : .25}/>
        <stop offset=".55" stopColor="#fff" stopOpacity="0"/>
        <stop offset="1" stopColor="#000" stopOpacity=".18"/>
      </radialGradient>
    </defs>
    <path d={shape} fill={colour}/>
    {texture && <g transform={`scale(${zoom})`}><path d={shape} transform={`scale(${1 / zoom})`} fill={`url(#${id}-m)`}/></g>}
    <path d={shape} fill={`url(#${id}-g)`} stroke="#302459" strokeWidth="2.5" strokeLinejoin="round"/>
  </svg>;
}
// The thumbnail shows the child's own work: colours, lines and stamps.
export const Thumb = memo(function Thumb({ picture, sheet }) {
  const marks = sheet && <g>
    {sheet.stamps.map((s, i) => isSticker(s.kind) ? <image key={'s' + i} href={stickerUrl(s.kind)} x={s.point[0] - STICKER_HALF * (s.scale || 1)} y={s.point[1] - STICKER_HALF * (s.scale || 1)}
      width={2 * STICKER_HALF * (s.scale || 1)} height={2 * STICKER_HALF * (s.scale || 1)}/> : <path key={'s' + i} d={stampPath(s.kind)} fill={s.colour}
      transform={`translate(${s.point[0]} ${s.point[1]}) scale(${1.7 * (s.scale || 1)})`}/>)}
    {sheet.strokes.map((mark, i) => <polyline key={i} fill="none" strokeLinecap="round" strokeLinejoin="round"
      stroke={mark.erasing ? '#fff' : mark.colour} strokeWidth={mark.size * 1.7}
      points={(mark.points.length === 1 ? [mark.points[0], mark.points[0]] : mark.points.filter((_, n) => n % 3 === 0 || n === mark.points.length - 1)).join(' ')}/>)}
  </g>;
  if (!picture) return <svg viewBox="0 0 1000 700" aria-hidden="true" style={{ background: sheet?.fill }}>{marks}</svg>;
  return <ColouringPicture picture={picture} colours={sheet?.colours} textures={sheet?.textures}>{marks}</ColouringPicture>;
});
