// Each material is one repeating tile, drawn the same way on a picture area, a
// brush stroke, a stamp and its own button. `dark` and `light` are lines;
// `blobs` (dark) and `glints` (light) are filled shapes.
export const TEXTURES = [
  { id: 'smooth', label: 'Smooth' },
  { id: 'fur', label: 'Furry', width: 24, height: 24,
    dark: 'M2 12 Q5 7 3 2 M9 11 Q13 7 13 1 M17 13 Q21 9 20 3 M3 23 Q8 19 8 14 M13 24 Q16 19 14 15 M20 23 Q24 20 24 15',
    light: 'M6 12 Q9 8 8 3 M14 12 Q17 8 17 2 M1 22 Q4 18 3 14 M10 23 Q12 19 11 14 M17 24 Q21 20 20 16' },
  { id: 'scales', label: 'Scaly', width: 24, height: 24, line: 2.8,
    dark: 'M-12 0 Q0 18 12 0 Q24 18 36 0 M0 12 Q12 30 24 12 M-12 24 Q0 42 12 24 Q24 42 36 24',
    light: 'M5 3 Q12 9 19 3 M-7 15 Q0 21 7 15 M17 15 Q24 21 31 15' },
  { id: 'shiny', label: 'Shiny', width: 46, height: 46, line: 7,
    light: 'M-8 30 L30 -8 M16 54 L54 16',
    glints: 'M14 26 Q16 34 24 36 Q16 38 14 46 Q12 38 4 36 Q12 34 14 26 Z M35 3 Q36 8 41 9 Q36 10 35 15 Q34 10 29 9 Q34 8 35 3 Z' },
  { id: 'spots', label: 'Spotty', width: 30, height: 30,
    blobs: 'M2 8a6 6 0 1 0 12 0a6 6 0 1 0 -12 0Z M18 22a5 5 0 1 0 10 0a5 5 0 1 0 -10 0Z M22 5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0Z M5 24a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0Z' },
  { id: 'grain', label: 'Wood', width: 36, height: 26, line: 2.6,
    dark: 'M0 5 Q9 0 18 5 T36 5 M0 15 Q9 10 18 15 T36 15 M0 23 Q9 20 18 23 T36 23',
    light: 'M0 9 Q9 4 18 9 T36 9' },
  { id: 'metal', label: 'Metal', width: 32, height: 16,
    dark: 'M0 5 h18 M22 5 h8 M8 13 h22',
    light: 'M0 2 h32 M4 9 h16 M24 9 h8' },
];
export const isTexture = (id) => TEXTURES.some((texture) => texture.id === id);

export const STAMPS = [
  { id: 'star', label: 'Star', path: 'M0 -26 L8 -8 L27 -7 L13 6 L17 25 L0 15 L-17 25 L-13 6 L-27 -7 L-8 -8 Z' },
  { id: 'heart', label: 'Heart', path: 'M0 26 C-8 17 -27 7 -27 -8 C-27 -25 -8 -29 0 -13 C8 -29 27 -25 27 -8 C27 7 8 17 0 26 Z' },
  { id: 'foot', label: 'Footprint', path: 'M0 29 C-13 29 -15 15 -9 9 L-29 -13 L-8 -5 L0 -31 L8 -5 L29 -13 L9 9 C15 15 13 29 0 29 Z' },
  { id: 'flower', label: 'Flower', path: 'M0 -9 C-23 -33 23 -33 0 -9 C31 -22 43 8 10 8 C31 37 -5 39 -3 12 C-23 39 -40 9 -10 4 C-42 -14 -12 -34 0 -9 Z' },
  { id: 'leaf', label: 'Leaf', path: 'M-23 19 Q-27 -21 26 -24 Q26 24 -18 23 L11 -7 L-22 25 Z' },
  { id: 'fish', label: 'Fish', path: 'M-28 -15 L-13 -4 Q4 -26 28 0 Q4 26 -13 4 L-28 15 Q-22 0 -28 -15 Z M14 -5 a3 3 0 1 0 .1 0 Z' },
  { id: 'spark', label: 'Sparkle', path: 'M0 -30 Q5 -6 29 0 Q5 6 0 30 Q-5 6 -29 0 Q-5 -6 0 -30 Z' },
  { id: 'moon', label: 'Moon', path: 'M8 -27 C-31 -25 -33 26 7 28 C18 28 25 23 28 17 C-6 20 -14 -17 8 -27 Z' },
  { id: 'patch', label: 'Badge', path: 'M0 -27 L24 -17 L24 12 Q13 25 0 29 Q-13 25 -24 12 L-24 -17 Z' },
];
export const STAMP_SCALES = [0.75, 1, 1.45];
export const stampPath = (kind) => STAMPS.find(({ id }) => id === kind).path;
