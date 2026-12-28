import { PLACES } from '../../data/parkMap.ts';
import { frame, loop } from '../../games/coaster/track.ts';
import { railway } from '../../games/coaster/railway.ts';
import { ARENA_RADIUS } from './bumperPhysics.ts';

// View the loop from the north side of the park, clear of the scoreboard.
// Keep the entire railway beyond the fence and its ring of trees.
export function parkPlacement() {
  const site = PLACES.find(p => p.id === 'bumper-cars')!;
  const yaw = Math.PI - .38;
  const size = .042;
  const c = Math.cos(yaw) * size, s = Math.sin(yaw) * size;
  // Anchor the crown above the left-hand flags in the starting view.
  const crown = frame(loop.top).center;
  const x = -29 - crown.x * c - crown.z * s;
  const z = crown.x * s - crown.z * c;
  const clearance = ARENA_RADIUS + 9;
  let setback = 65;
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
