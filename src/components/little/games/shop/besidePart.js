// Where the words go: above or below the part, whichever has room; on a short screen
// beside it; and only if there is no room anywhere, on its edge.
const ROOM = 142;
export function besidePart({ x, y, w, h }, wide, tall) {
  const above = y, below = tall - y - h, left = x, right = wide - x - w;
  if (Math.max(above, below) < ROOM && Math.max(left, right) >= 236) {
    const width = Math.min(Math.max(left, right) - 34, 330), start = left >= right ? left - width - 20 : x + w + 20;
    return { side: true, style: { left: start, '--w': `${width}px`, top: Math.max(12, Math.min(y + h / 2 - 80, tall - 190)) } };
  }
  const low = above >= ROOM && (y + h / 2 > tall / 2 || below < ROOM) ? true : below < ROOM && y + h / 2 > tall / 2;
  const fits = (low ? above : below) >= ROOM, gap = Math.max(12, Math.min((low ? below + h : y + h) + 20, tall - (fits ? 120 : 190)));
  return { low, style: { '--x': `${x + w / 2}px`, ...(low ? { bottom: gap } : { top: gap }) } };
}
