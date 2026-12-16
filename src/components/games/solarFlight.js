// Match the camera to the shorter side, leaving room for Saturn's rings.
export function inspectionDistance(radius, ringed, fov, aspect) {
  const radians = fov * Math.PI / 360;
  const aperture = Math.atan(Math.tan(radians) * Math.min(1, aspect));
  return radius * (ringed ? 2.32 : 1.21) / Math.sin(aperture);
}

// Leave the current orbit, coast in an arc and slow down on arrival.
export function flightPose(elapsed) {
  const t = Math.max(0, Math.min(1, elapsed / 1640));
  return { progress: t*t*(3-2*t), lift: 4*t*(1-t), landed: t === 1 };
}

export function nextDiscovery(planet, facts, seen, last) {
  const fresh = planet.facts.findIndex((_, i) => seen
    ? !seen.includes(i)
    : !facts[planet.name + '-' + i]);
  return fresh >= 0 ? fresh : (last + 1) % planet.facts.length;
}
