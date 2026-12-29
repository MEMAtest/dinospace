// A red bridge over blue water, painted into a square of `size` with its middle at x, y.
export function drawBridge(p, x, y, size) {
  const at = size / 100;
  p.save();
  p.translate(x - size / 2, y - size / 2);
  p.scale(at, at);
  p.lineCap = 'round';
  p.lineJoin = 'round';
  p.fillStyle = '#38a9f0';
  p.beginPath();
  p.roundRect(4, 66, 92, 26, 12);
  p.fill();
  p.strokeStyle = '#d7f1ff';
  p.lineWidth = 4;
  for (const [a, b] of [
    [16, 80],
    [44, 85],
    [70, 79],
  ]) {
    p.beginPath();
    p.moveTo(a, b);
    p.quadraticCurveTo(a + 7, b - 6, a + 14, b);
    p.stroke();
  }
  // The rope between the towers, and what hangs on it.
  p.strokeStyle = '#f0524f';
  p.lineWidth = 4;
  for (let i = 0; i < 5; i += 1) {
    const px = 34 + i * 8,
      sag = 26 + 22 * (1 - ((px - 50) / 24) ** 2);
    p.beginPath();
    p.moveTo(px, sag);
    p.lineTo(px, 58);
    p.stroke();
  }
  p.lineWidth = 6;
  p.beginPath();
  p.moveTo(4, 56);
  p.quadraticCurveTo(18, 48, 26, 20);
  p.quadraticCurveTo(50, 76, 74, 20);
  p.quadraticCurveTo(82, 48, 96, 56);
  p.stroke();
  p.fillStyle = '#c62839';
  for (const px of [21, 69]) {
    p.beginPath();
    p.roundRect(px, 10, 10, 68, 4);
    p.fill();
  }
  p.fillStyle = '#8c1c2e';
  p.beginPath();
  p.roundRect(2, 56, 96, 10, 5);
  p.fill();
  p.restore();
}

let made = null;
export function bridgePic() {
  if (made) return made;
  const c = document.createElement('canvas');
  c.width = c.height = 160;
  drawBridge(c.getContext('2d'), 80, 80, 156);
  made = c.toDataURL('image/png');
  return made;
}
