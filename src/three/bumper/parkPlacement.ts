import { PLACES } from '../../data/parkMap.ts';
import { railway } from '../../games/coaster/railway.ts';
import { ARENA_RADIUS } from './bumperPhysics.ts';

// Face the castle just to the side of the scoreboard. Keep every cross
// section outside the fence and its ring of trees, even on the return loop.
export function parkPlacement() {
  const site = PLACES.find(p => p.id === 'bumper-cars')!;
  const gate = PLACES.find(p => p.zone === 'park' && p.id === 'gate')!;
  const yaw = Math.atan2(gate.x - site.x, site.y - gate.y) + .68;
  const size = .046;
  const c = Math.cos(yaw) * size, s = Math.sin(yaw) * size;
  const x = -site.x * c - site.y * s;
  const z = site.x * s - site.y * c;
  const clearance = ARENA_RADIUS + 9;
  let setback = clearance;
  for (const { base, tieLeft, tieRight } of railway) {
    for (const point of [base, tieLeft, tieRight]) {
      const u = x + c * point.x + s * point.z;
      if (Math.abs(u) >= clearance) continue;
      const v = z - s * point.x + c * point.z;
      // Solve u² + (v - setback)² >= clearance² on the far side of the rink.
      setback = Math.max(setback, v + Math.sqrt(clearance ** 2 - u ** 2));
    }
  }
  return { site, yaw, size, x, z: z - setback };
}
