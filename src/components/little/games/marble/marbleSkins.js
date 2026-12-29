import { CanvasTexture, SRGBColorSpace } from 'three';

// Every marble is a picture wrapped round a ball, twice as wide as it is high.
const W = 512,
  H = 256,
  TAU = Math.PI * 2;
const odd = (n) => {
  const x = Math.sin(n * 53.3 + 9.1) * 43758.5453;
  return x - Math.floor(x);
};
const fill = (g, colour) => {
  g.fillStyle = colour;
  g.fillRect(0, 0, W, H);
};
const dot = (g, colour, x, y, r, tall = 1) => {
  g.fillStyle = colour;
  // Near the top and the bottom the picture is pulled together, so a round dot has to be painted wider there.
  const wide = 1 / Math.max(0.35, Math.sin((y / H) * Math.PI));
  for (const shift of [-W, 0, W]) {
    g.beginPath();
    g.ellipse(x + shift, y, r * wide, r * tall, 0, 0, TAU);
    g.fill();
  }
};
// Ribbons that wind round the ball, like those in a glass marble.
const ribbons = (g, colours, many, lean) =>
  colours.forEach((colour, i) => {
    g.strokeStyle = colour;
    g.lineWidth = 20 - i * 3;
    for (let n = 0; n < many; n += 1)
      for (const shift of [-W, 0, W]) {
        g.beginPath();
        for (let y = -10; y <= H + 10; y += 6)
          g.lineTo(shift + (n * W) / many + i * 26 + lean * y + Math.sin(y / 34 + i) * 13, y);
        g.stroke();
      }
  });
const stripes = (g, colours) => colours.forEach((colour, i) => { g.fillStyle = colour; g.fillRect((i * W) / colours.length, 0, W / colours.length + 1, H); }); // prettier-ignore

const PAINT = {
  swirl(g) {
    fill(g, '#ff3d63');
    ribbons(g, ['#ffd84a', '#ffffff', '#ff9a3d'], 3, 0.7);
  },
  sea(g) {
    fill(g, '#1f8dff');
    ribbons(g, ['#a5f3ff', '#ffffff', '#0b5fd0'], 3, 0.7);
  },
  leaf(g) {
    fill(g, '#1fae58');
    ribbons(g, ['#eaff7a', '#ffffff', '#0f7f3f'], 3, 0.7);
  },
  ladybird(g) {
    fill(g, '#ef2f3c');
    g.fillStyle = '#25243a';
    g.fillRect(0, 0, W, 34);
    g.fillRect(0, H - 34, W, 34);
    for (const x of [0, W / 2]) g.fillRect(x - 5, 0, 10, H);
    g.fillRect(W - 5, 0, 5, H);
    for (let i = 0; i < 8; i += 1) dot(g, '#25243a', 46 + (i % 4) * 128 + (i > 3 ? 40 : 0), i > 3 ? 166 : 92, 19);
  },
  football(g) {
    fill(g, '#ffffff');
    for (let row = 0; row < 3; row += 1)
      for (let i = 0; i < 5; i += 1) {
        const x = (i + (row % 2) / 2) * (W / 5) + 26,
          y = 52 + row * 76,
          wide = 1 / Math.sin((y / H) * Math.PI);
        g.fillStyle = '#22283f';
        g.beginPath();
        for (let k = 0; k < 5; k += 1) g.lineTo(x + Math.sin((k / 5) * TAU) * 25 * wide, y - Math.cos((k / 5) * TAU) * 25);
        g.fill();
        g.strokeStyle = '#b9c2d6';
        g.lineWidth = 4;
        for (let k = 0; k < 5; k += 1) {
          g.beginPath();
          g.moveTo(x + Math.sin((k / 5) * TAU) * 25 * wide, y - Math.cos((k / 5) * TAU) * 25);
          g.lineTo(x + Math.sin((k / 5) * TAU) * 46 * wide, y - Math.cos((k / 5) * TAU) * 46);
          g.stroke();
        }
      }
  },
  beach(g) {
    stripes(g, ['#ff4d5e', '#ffffff', '#ffc928', '#ffffff', '#2fa8ff', '#ffffff', '#3ccf6e', '#ffffff']);
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, W, 26);
    g.fillRect(0, H - 26, W, 26);
  },
  melon(g) {
    fill(g, '#46b84f');
    for (let i = 0; i < 9; i += 1) {
      g.strokeStyle = i % 2 ? '#1d7a35' : '#8fe07a';
      g.lineWidth = i % 2 ? 22 : 9;
      g.beginPath();
      for (let y = 0; y <= H; y += 5) g.lineTo((i + 0.5) * (W / 9) + Math.sin(y / 11 + i * 2) * 7, y);
      g.stroke();
    }
  },
  tiger(g) {
    fill(g, '#ff9f1f');
    for (let i = 0; i < 22; i += 1) {
      const x = odd(i) * W,
        y = 24 + ((i * 41) % 210);
      g.fillStyle = '#33233a';
      g.beginPath();
      g.moveTo(x - 46, y);
      g.quadraticCurveTo(x, y - 24, x + 46, y + 5);
      g.quadraticCurveTo(x, y + 4, x - 46, y);
      g.fill();
    }
  },
  earth(g) {
    fill(g, '#1e88e5');
    for (const [x, y, r, tall] of [
      [90, 84, 40, 0.9],
      [122, 118, 20, 1],
      [142, 172, 24, 1.6],
      [270, 80, 30, 0.8],
      [282, 146, 30, 1.5],
      [360, 80, 56, 0.8],
      [392, 112, 26, 1],
      [448, 178, 24, 0.8],
    ]) {
      // prettier-ignore
      dot(g, '#46bd5b', x, y, r, tall);
      dot(g, '#7dd36a', x - r * 0.2, y - r * 0.2, r * 0.5, tall);
    }
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, W, 24);
    g.fillRect(0, H - 26, W, 26);
    for (let i = 0; i < 7; i += 1) dot(g, 'rgba(255,255,255,.8)', odd(i + 3) * W, 50 + odd(i) * 150, 22, 0.3);
  },
  egg(g) {
    // A dinosaur egg.
    fill(g, '#fff0cf');
    for (let i = 0; i < 26; i += 1)
      dot(g, ['#8b5cf6', '#22b573', '#ff7a4f'][i % 3], ((i * 137) % W) + odd(i) * 20, 26 + ((i * 59) % 205), 9 + odd(i + 5) * 13);
  },
  galaxy(g) {
    fill(g, '#2a1a6b');
    ribbons(g, ['#7b3ff2', '#ff5fc4', '#3fc8ff'], 2, 1.1);
    for (let i = 0; i < 70; i += 1) dot(g, '#ffffff', odd(i) * W, 14 + odd(i + 90) * 228, 1.6 + odd(i + 40) * 3);
  },
  gold(g) {
    fill(g, '#ffc21f');
    for (let i = 0; i < 6; i += 1) {
      const x = (i + 0.5) * (W / 6),
        y = i % 2 ? 158 : 98;
      g.fillStyle = '#fff3b0';
      g.beginPath();
      for (let k = 0; k < 10; k += 1)
        g.lineTo(x + Math.sin((k / 10) * TAU) * (k % 2 ? 13 : 30), y - Math.cos((k / 10) * TAU) * (k % 2 ? 13 : 30));
      g.fill();
    }
  },
};

export function skinPicture(id) {
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
  PAINT[id](c.getContext('2d'));
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
