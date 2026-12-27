import { factsOf, kindOf } from './garagePlan.js';

// The pictures on the cards and on the race gates. The same picture is on both.
const INK = '#24305c';
const PAINT = { star: '#ffd21f', heart: '#ef3b45', circle: '#2f86ff', triangle: '#ff8a1f', square: '#2fb457' };

export function drawShape(p, shape, x, y, r, sticker = false) {
  p.save();
  p.translate(x, y);
  p.beginPath();
  if (shape === 'circle') p.arc(0, 0, r, 0, Math.PI * 2);
  else if (shape === 'square') p.roundRect(-r * 0.86, -r * 0.86, r * 1.72, r * 1.72, r * 0.12);
  else if (shape === 'triangle') {
    p.moveTo(0, -r);
    p.lineTo(r * 1.02, r * 0.8);
    p.lineTo(-r * 1.02, r * 0.8);
    p.closePath();
  } else if (shape === 'star')
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2,
        far = i % 2 ? r * 0.46 : r * 1.04;
      p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * far, Math.sin(a) * far + r * 0.06);
      if (i === 9) p.closePath();
    }
  else {
    p.moveTo(0, r * 0.95);
    p.bezierCurveTo(-r * 1.7, -r * 0.2, -r * 0.8, -r * 1.25, 0, -r * 0.42);
    p.bezierCurveTo(r * 0.8, -r * 1.25, r * 1.7, -r * 0.2, 0, r * 0.95);
    p.closePath();
  }
  p.lineJoin = 'round';
  if (sticker) {
    p.lineWidth = r * 0.5;
    p.strokeStyle = '#ffffff';
    p.stroke();
  }
  p.fillStyle = PAINT[shape];
  p.fill();
  p.lineWidth = r * 0.11;
  p.strokeStyle = INK;
  p.stroke();
  p.restore();
}
// A big splash of paint.
function splash(p, x, y, r, hex) {
  p.beginPath();
  for (let i = 0; i <= 60; i += 1) {
    const a = (i / 60) * Math.PI * 2,
      far = r * (0.86 + 0.14 * Math.sin(a * 7 + 1) + 0.05 * Math.sin(a * 3));
    p[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * far, y + Math.sin(a) * far);
  }
  p.closePath();
  p.fillStyle = hex;
  p.fill();
  p.lineWidth = r * 0.09;
  p.strokeStyle = INK;
  p.stroke();
  p.fillStyle = '#ffffff66';
  p.beginPath();
  p.ellipse(x - r * 0.3, y - r * 0.36, r * 0.24, r * 0.14, -0.6, 0, Math.PI * 2);
  p.fill();
}
function arrow(p, m, r, turn) {
  p.save();
  p.translate(m, m);
  p.rotate(turn);
  p.beginPath();
  p.moveTo(0, -r);
  p.lineTo(r * 0.95, 0);
  p.lineTo(r * 0.38, 0);
  p.lineTo(r * 0.38, r * 0.95);
  p.lineTo(-r * 0.38, r * 0.95);
  p.lineTo(-r * 0.38, 0);
  p.lineTo(-r * 0.95, 0);
  p.closePath();
  p.lineJoin = 'round';
  p.fillStyle = '#2f86ff';
  p.fill();
  p.lineWidth = r * 0.12;
  p.strokeStyle = INK;
  p.stroke();
  p.restore();
}

// `pictures` holds a loaded picture of each animal.
export function wordFace(word, pictures, px = 192) {
  const c = document.createElement('canvas'),
    kind = kindOf(word),
    facts = factsOf(word),
    m = px / 2;
  c.width = c.height = px;
  const p = c.getContext('2d');
  p.fillStyle = kind === 'friend' ? '#cdeccf' : '#ffffff'; // green behind the animals, because some are white
  p.strokeStyle = INK;
  p.lineWidth = px * 0.045;
  p.beginPath();
  p.roundRect(px * 0.03, px * 0.03, px * 0.94, px * 0.94, px * 0.2);
  p.fill();
  p.stroke();
  if (kind === 'colour') splash(p, m, m, px * 0.36, facts.hex);
  else if (kind === 'shape') drawShape(p, facts.shape, m, m, px * 0.32);
  else if (kind === 'way') arrow(p, m, px * 0.32, { Links: -Math.PI / 2, Geradeaus: 0, Rechts: Math.PI / 2 }[word]);
  else if (kind === 'friend') {
    // The fish bowl is small, so it comes closer.
    const edge = word === 'Fisch' ? 0.02 : 0.09;
    if (pictures[word]) p.drawImage(pictures[word], px * edge, px * edge, px * (1 - edge * 2), px * (1 - edge * 2));
  } else {
    p.fillStyle = INK;
    p.textAlign = 'center';
    p.textBaseline = 'middle';
    if (facts.pic) {
      p.font = `${px * 0.62}px system-ui, sans-serif`;
      p.fillText(facts.pic, m, m * 1.08);
      return c;
    }
    p.font = `900 ${px * (facts.n > 9 ? 0.56 : 0.68)}px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif`;
    p.fillText(facts.n, m, m * 1.05);
  }
  return c;
}
