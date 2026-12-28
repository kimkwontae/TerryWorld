import paths from './paradePaths.json' with { type: 'json' };

// The home map bakes the perspective taper into the ground. In world space
// the walkway stays a constant width. Its two stone rims are 3 units wide.
export const promenade = paths.park;
export const pathWidth = 32;
export const curbWidth = 3;

export function nearPromenade(x: number, z: number, margin: number) {
  const limit = (pathWidth / 2 + curbWidth + margin) ** 2;
  return promenade.some(([u, v], i) => {
    const next = promenade[(i + 1) % promenade.length];
    const dx = next[0] - u, dz = next[1] - v;
    const t = Math.min(1, Math.max(0, ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz)));
    return (x - u - t * dx) ** 2 + (z - v - t * dz) ** 2 < limit;
  });
}

export const lamps = promenade.flatMap(([x, z], i, path) => {
  if (i % 8) return [];
  const [u, v] = path[(i + 1) % path.length];
  const k = (pathWidth / 2 + curbWidth + 5) / Math.hypot(u - x, v - z);
  return [{ x: x + (v - z) * k, z: z - (u - x) * k }];
});
