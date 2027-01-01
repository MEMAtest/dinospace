// What a face is doing, from the numbers of the tracker. Every face is different at rest, so each one is measured
// against itself.
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const REST = Object.freeze({ mouth: 0, brow: 0, smile: 0, shut: 0, lookX: 0, lookY: 0, yaw: 0, pitch: 0, roll: 0 });

export function newReader() {
  let base = null,
    before = 0;
  // `shapes` is { name: 0..1 }, `pose` is { yaw, pitch, roll } in radians as he sees himself: right is right in the mirror.
  return (shapes, pose, at) => {
    const v = (name) => shapes[name] ?? 0,
      now = {
        mouth: v('jawOpen'),
        brow: (v('browInnerUp') * 2 + v('browOuterUpLeft') + v('browOuterUpRight')) / 4,
        smile: (v('mouthSmileLeft') + v('mouthSmileRight')) / 2,
        shut: Math.min(v('eyeBlinkLeft'), v('eyeBlinkRight')),
      },
      gone = Math.min(1, Math.max(0, (at - before) / 1000));
    before = at;
    base ??= {
      brow: Math.min(0.45, now.brow),
      smile: Math.min(0.25, now.smile),
      mouth: Math.min(0.12, now.mouth),
      shut: Math.min(0.35, now.shut),
    };
    for (const key of Object.keys(base)) {
      // Down to his calm face quickly, up again very slowly: a long smile stays a smile.
      const most = { brow: 0.5, smile: 0.3, mouth: 0.14, shut: 0.45 }[key];
      base[key] +=
        (Math.min(most, now[key]) - base[key]) * (now[key] < base[key] ? 1 - Math.exp(-gone * 5) : 1 - Math.exp(-gone / 12));
    }
    const over = (key, full) => clamp((now[key] - base[key] - 0.03) / Math.max(0.12, full - base[key]));
    // Right and up as he sees himself in the mirror.
    const lookX = v('eyeLookOutLeft') + v('eyeLookInRight') - v('eyeLookInLeft') - v('eyeLookOutRight'),
      lookY = v('eyeLookUpLeft') + v('eyeLookUpRight') - v('eyeLookDownLeft') - v('eyeLookDownRight');
    return {
      lookX: Math.max(-1, Math.min(1, lookX)),
      lookY: Math.max(-1, Math.min(1, lookY)),
      mouth: over('mouth', 0.5),
      brow: over('brow', 0.72),
      smile: over('smile', 0.72),
      shut: over('shut', 0.72),
      ...pose,
    };
  };
}
// Is he doing what the picture shows? 0 is not at all, 1 is all of it.
export function matches(look, mood) {
  switch (look) {
    case 'roar':
      return clamp(mood.mouth / 0.6);
    case 'smile':
      return clamp(mood.smile / 0.5) * (mood.mouth > 0.75 ? 0.5 : 1);
    case 'wow':
      return clamp(mood.brow / 0.42);
    case 'sleep':
      return clamp(mood.shut / 0.55);
    case 'left':
      return clamp(-mood.yaw / 0.36);
    case 'right':
      return clamp(mood.yaw / 0.36);
    case 'lean':
      return clamp(Math.abs(mood.roll) / 0.27);
    default:
      return 0;
  }
}
// The same two people stay the same two people, whichever the tracker names first. `was` and `now` are middles [x, y].
export function sameOrder(was, now) {
  const far = (a, b) => (a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0);
  if (now.length === 2 && was[0] && was[1])
    return far(was[0], now[0]) + far(was[1], now[1]) <= far(was[0], now[1]) + far(was[1], now[0]) ? [0, 1] : [1, 0];
  if (now.length === 2) return now[0][0] <= now[1][0] ? [0, 1] : [1, 0];
  if (now.length === 1 && was[0] && was[1]) return far(was[1], now[0]) < far(was[0], now[0]) ? [null, 0] : [0, null];
  return now.length ? [0, null] : [null, null];
}
