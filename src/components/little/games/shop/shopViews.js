// What can be seen through the window of each shop, painted once: W wide and H high.
export const VIEW = Object.freeze({ w: 512, h: 512 });
const TAU = Math.PI * 2;
const odd = (n) => {
  const x = Math.sin(n * 91.7 + 4.3) * 24634.63;
  return x - Math.floor(x);
};
const sky = (g, list) => {
  const fill = g.createLinearGradient(0, 0, 0, VIEW.h);
  list.forEach((colour, i) => fill.addColorStop(i / (list.length - 1), colour));
  g.fillStyle = fill;
  g.fillRect(0, 0, VIEW.w, VIEW.h);
};
const round = (g, x, y, r, colour, lift = 0.35) => {
  const fill = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  fill.addColorStop(0, `rgba(255,255,255,${lift})`);
  fill.addColorStop(0.55, 'rgba(255,255,255,0)');
  fill.addColorStop(1, 'rgba(20,30,70,.2)');
  for (const paint of [colour, fill]) {
    g.fillStyle = paint;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  }
};
const cloud = (g, x, y, s) => {
  g.fillStyle = 'rgba(255,255,255,.94)';
  for (const [dx, dy, r] of [
    [-42, 6, 26],
    [-12, -10, 36],
    [26, -4, 30],
    [52, 8, 22],
  ]) {
    g.beginPath();
    g.arc(x + dx * s, y + dy * s, r * s, 0, TAU);
    g.fill();
  }
};
const hill = (g, y, high, colour, shift = 0) => {
  const fill = g.createLinearGradient(0, y - high, 0, VIEW.h);
  fill.addColorStop(0, colour[0]);
  fill.addColorStop(1, colour[1]);
  g.fillStyle = fill;
  g.beginPath();
  g.moveTo(0, VIEW.h);
  for (let x = 0; x <= VIEW.w; x += 8) g.lineTo(x, y - Math.sin((x / VIEW.w) * Math.PI * 1.6 + shift) * high);
  g.lineTo(VIEW.w, VIEW.h);
  g.fill();
};
const tree = (g, x, y, s, leaves, fruit) => {
  g.fillStyle = '#9a663a';
  g.fillRect(x - 7 * s, y - 40 * s, 14 * s, 42 * s);
  for (const [dx, dy, r] of [
    [-24, -62, 28],
    [24, -62, 28],
    [0, -88, 34],
  ])
    round(g, x + dx * s, y + dy * s, r * s, leaves);
  if (fruit)
    for (const [dx, dy] of [
      [-30, -58],
      [-6, -96],
      [28, -70],
      [4, -62],
    ])
      round(g, x + dx * s, y + dy * s, 7 * s, fruit, 0.7);
};
const house = (g, x, y, w, h, wall, roof) => {
  g.fillStyle = wall;
  g.fillRect(x, y - h, w, h);
  g.fillStyle = roof;
  g.beginPath();
  g.moveTo(x - 12, y - h);
  g.lineTo(x + w / 2, y - h - w * 0.5);
  g.lineTo(x + w + 12, y - h);
  g.fill();
  for (let row = 0; row < Math.floor(h / 62); row += 1)
    for (const dx of [0.2, 0.6]) {
      g.fillStyle = '#ffffff';
      g.fillRect(x + w * dx - 3, y - h + 16 + row * 60, w * 0.22 + 6, 36);
      g.fillStyle = '#8fd3ff';
      g.fillRect(x + w * dx, y - h + 19 + row * 60, w * 0.22, 30);
    }
};
const bloom = (g, x, y, r, colour) => {
  g.strokeStyle = '#3f9a3c';
  g.lineWidth = r * 0.3;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x, y + r * 4);
  g.stroke();
  for (let i = 0; i < 6; i += 1) round(g, x + Math.cos((i / 6) * TAU) * r, y + Math.sin((i / 6) * TAU) * r, r * 0.62, colour);
  round(g, x, y, r * 0.55, '#ffc91f');
};
const DAY = ['#5fbdf6', '#aee2ff', '#e8f8ff'];

export const VIEWS = Object.freeze({
  fruit(g) {
    sky(g, DAY);
    round(g, 420, 84, 40, '#ffd84a', 0.6);
    cloud(g, 130, 100, 1);
    hill(g, 300, 44, ['#9fdc78', '#5fb84f'], 0.4);
    hill(g, 372, 30, ['#7ecb58', '#459c40'], 2.2);
    tree(g, 96, 372, 1.05, '#4fb04a', '#ff4b4b');
    tree(g, 268, 396, 1.25, '#5fbf50', '#ff9a2e');
    tree(g, 436, 380, 1.1, '#4fb04a', '#ff4b4b');
  },
  toys(g) {
    sky(g, DAY);
    cloud(g, 380, 90, 1);
    cloud(g, 110, 60, 0.7);
    [
      ['#ffb0a0', '#e0564f', 200],
      ['#ffe08a', '#3f8fe0', 262],
      ['#b8e6c0', '#8a63d8', 214],
      ['#cfd8ff', '#ff8a3c', 250],
    ].forEach(([wall, roof, h], i) => house(g, 12 + i * 126, 440, 108, h, wall, roof));
    g.fillStyle = '#7f8aa8';
    g.fillRect(0, 440, 512, 72);
    g.fillStyle = '#ffffff';
    for (let x = 14; x < 512; x += 84) g.fillRect(x, 472, 46, 9);
  },
  bakery(g) {
    sky(g, ['#ff9f8a', '#ffc79a', '#ffe9c4']);
    round(g, 256, 300, 74, '#fff0a8', 0.7);
    hill(g, 340, 40, ['#f0c060', '#d99a3a'], 0.2);
    hill(g, 404, 26, ['#e6ad48', '#c4842c'], 2.4);
    // A windmill for the flour.
    g.fillStyle = '#fff4e2';
    g.beginPath();
    g.moveTo(330, 390);
    g.lineTo(350, 210);
    g.lineTo(410, 210);
    g.lineTo(430, 390);
    g.fill();
    g.fillStyle = '#b8574a';
    g.beginPath();
    g.moveTo(338, 212);
    g.lineTo(380, 158);
    g.lineTo(422, 212);
    g.fill();
    g.save();
    g.translate(380, 226);
    g.rotate(0.4);
    for (let i = 0; i < 4; i += 1) {
      g.rotate(Math.PI / 2);
      g.fillStyle = '#ffffff';
      g.fillRect(8, -11, 92, 24);
      g.fillStyle = '#a06a44';
      g.fillRect(0, -13, 100, 6);
    }
    g.restore();
    round(g, 380, 226, 11, '#7a4a30');
  },
  space(g) {
    sky(g, ['#070a2c', '#1b1c5e', '#3a2a86']);
    for (let i = 0; i < 110; i += 1) {
      g.fillStyle = i % 7 ? 'rgba(255,255,255,.85)' : '#ffe08a';
      g.beginPath();
      g.arc(odd(i) * 512, odd(i + 200) * 512, 0.8 + odd(i + 400) * 2.2, 0, TAU);
      g.fill();
    }
    round(g, 330, 210, 112, '#3a8df0', 0.5);
    g.save();
    g.beginPath();
    g.arc(330, 210, 111, 0, TAU);
    g.clip();
    g.fillStyle = '#58c26a';
    for (const [x, y, w, h, t] of [
      [290, 170, 52, 34, 0.5],
      [370, 240, 46, 30, -0.4],
      [300, 270, 34, 20, 0.2],
      [388, 150, 30, 18, 0.7],
    ]) {
      g.beginPath();
      g.ellipse(x, y, w, h, t, 0, TAU);
      g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,.75)';
    for (const [x, y, w] of [
      [270, 226, 44],
      [350, 122, 50],
      [380, 200, 36],
    ]) {
      g.beginPath();
      g.ellipse(x, y, w, 8, -0.2, 0, TAU);
      g.fill();
    }
    g.restore();
    round(g, 98, 380, 50, '#ff9f45', 0.5);
    g.strokeStyle = '#ffe3a8';
    g.lineWidth = 9;
    g.beginPath();
    g.ellipse(98, 380, 84, 20, -0.35, -0.25, Math.PI + 0.25);
    g.stroke();
  },
  dino(g) {
    sky(g, ['#ff9a6b', '#ffc98a', '#fff0c0']);
    g.fillStyle = '#8a5a4c';
    g.beginPath();
    g.moveTo(120, 380);
    g.lineTo(224, 150);
    g.lineTo(292, 150);
    g.lineTo(400, 380);
    g.fill();
    g.fillStyle = '#ff6a2b';
    g.beginPath();
    g.moveTo(222, 150);
    g.lineTo(294, 150);
    g.lineTo(306, 206);
    g.lineTo(276, 188);
    g.lineTo(262, 250);
    g.lineTo(244, 190);
    g.lineTo(214, 214);
    g.fill();
    for (const [x, y, r] of [
      [258, 116, 32],
      [292, 78, 38],
      [246, 60, 26],
    ])
      round(g, x, y, r, 'rgba(255,255,255,.85)');
    hill(g, 372, 30, ['#7fc25a', '#3f8f3c'], 0.8);
    // A long neck looks up behind the trees.
    g.strokeStyle = '#4f9f86';
    g.lineCap = 'round';
    g.lineWidth = 30;
    g.beginPath();
    g.moveTo(430, 420);
    g.quadraticCurveTo(452, 300, 414, 236);
    g.stroke();
    round(g, 400, 228, 24, '#4f9f86');
    round(g, 392, 222, 5, '#1d2a40', 0);
    for (const x of [52, 176, 330, 486]) tree(g, x, 470, 1.15, x % 4 ? '#3f9a48' : '#57b04c');
  },
  ices(g) {
    sky(g, ['#39b4f2', '#93dcff', '#e6f9ff']);
    round(g, 410, 92, 46, '#ffe04a', 0.7);
    cloud(g, 120, 96, 0.95);
    g.fillStyle = '#2f9fe0';
    g.fillRect(0, 270, 512, 130);
    g.strokeStyle = 'rgba(255,255,255,.65)';
    g.lineWidth = 6;
    for (const y of [296, 330, 364]) {
      g.beginPath();
      for (let x = 0; x <= 512; x += 8) g.lineTo(x, y + Math.sin(x / 26 + y) * 5);
      g.stroke();
    }
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.moveTo(180, 266);
    g.lineTo(180, 160);
    g.lineTo(248, 262);
    g.fill();
    g.fillStyle = '#ff5d6c';
    g.beginPath();
    g.moveTo(136, 272);
    g.lineTo(256, 272);
    g.lineTo(232, 304);
    g.lineTo(160, 304);
    g.fill();
    hill(g, 404, 18, ['#ffe3a0', '#f0c26a'], 1);
    ['#ff5d6c', '#ffffff', '#ff5d6c', '#ffffff', '#ff5d6c'].forEach((colour, i) => {
      g.fillStyle = colour;
      g.beginPath();
      g.moveTo(390, 330);
      g.arc(390, 396, 86, Math.PI + (i / 5) * Math.PI, Math.PI + ((i + 1) / 5) * Math.PI);
      g.fill();
    });
    g.fillStyle = '#8a5a34';
    g.fillRect(386, 392, 8, 76);
  },
  garden(g) {
    sky(g, DAY);
    round(g, 90, 88, 42, '#ffd84a', 0.6);
    cloud(g, 350, 90, 1.05);
    hill(g, 290, 40, ['#a8e08a', '#63b95a'], 1.4);
    house(g, 330, 316, 104, 92, '#fff4e0', '#e0564f');
    hill(g, 356, 24, ['#7ecb58', '#3f9440'], 0.3);
    const colours = ['#ff5d8f', '#ffffff', '#b57bff', '#ff8a3c', '#ff4b5c', '#5aa8ff'];
    for (let i = 0; i < 26; i += 1) {
      const deep = i / 25;
      bloom(g, odd(i + 3) * 512, 372 + deep * 104, 8 + deep * 11, colours[i % 6]);
    }
  },
});
