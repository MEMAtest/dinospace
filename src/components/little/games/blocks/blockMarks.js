// Little things that float up from his friends: hearts, stars, music, drops and a sleepy z.
import * as THREE from 'three';

const PICTURES = {
  heart(p) {
    p.fillStyle = '#ff4d6d';
    p.moveTo(32, 54);
    p.bezierCurveTo(-6, 28, 10, 2, 32, 20);
    p.bezierCurveTo(54, 2, 70, 28, 32, 54);
  },
  star(p) {
    p.fillStyle = '#ffd12e';
    for (let n = 0; n < 10; n += 1) {
      const a = (n * Math.PI) / 5 - Math.PI / 2,
        r = n % 2 ? 12 : 27;
      p.lineTo(32 + Math.cos(a) * r, 34 + Math.sin(a) * r);
    }
    p.closePath();
  },
  note(p) {
    p.fillStyle = '#7c3aed';
    p.ellipse(22, 46, 11, 8, -0.3, 0, 7);
    p.rect(28, 10, 6, 36);
    p.rect(28, 10, 20, 9);
  },
  zzz(p) {
    p.fillStyle = '#3b82f6';
    for (const [x, y] of [[14, 14], [50, 14], [50, 23], [29, 42], [50, 42], [50, 51], [14, 51], [14, 42], [35, 23], [14, 23]]) p.lineTo(x, y); // prettier-ignore
    p.closePath();
  },
  drop(p) {
    p.fillStyle = '#7dd3fc';
    p.arc(32, 34, 20, 0, 7);
  },
};
const MANY = 24;

export function createMarks(parent, half) {
  const looks = {};
  for (const [name, draw] of Object.entries(PICTURES)) {
    const card = document.createElement('canvas');
    card.width = card.height = 64;
    const p = card.getContext('2d');
    p.lineWidth = 7;
    p.lineJoin = 'round';
    p.strokeStyle = '#fff';
    p.beginPath();
    draw(p);
    p.stroke();
    p.fill();
    looks[name] = new THREE.CanvasTexture(card);
    looks[name].colorSpace = THREE.SRGBColorSpace;
  }
  const sprites = Array.from({ length: MANY }, () => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: looks.heart, transparent: true, depthWrite: false }));
    sprite.visible = false;
    parent.add(sprite);
    return sprite;
  });
  return {
    show(marks = []) {
      sprites.forEach((sprite, n) => {
        const m = marks[marks.length - 1 - n];
        sprite.visible = Boolean(m);
        if (!m) return;
        sprite.material.map = looks[m.kind];
        sprite.material.opacity = Math.min(1, (1 - m.age) * 2.5);
        sprite.position.set(m.x - half + Math.sin(m.age * 6 + n) * 0.08, m.y, m.z - half);
        sprite.scale.setScalar(0.52 * Math.min(1, m.age * 7));
      });
    },
    dispose() {
      sprites.forEach((sprite) => {
        parent.remove(sprite);
        sprite.material.dispose();
      });
      Object.values(looks).forEach((texture) => texture.dispose());
    },
  };
}
